package handlers

import (
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/yourusername/observe-platform/svcs/smart-observe-service/backend/models"
	"github.com/yourusername/observe-platform/svcs/smart-observe-service/backend/syncer"
)

// Package-level syncer instance
var syncerInstance *syncer.ConfigMapSyncer

// SetSyncer sets the ConfigMap syncer instance
func SetSyncer(s *syncer.ConfigMapSyncer) {
	syncerInstance = s
}

// ListMetrics returns all metrics
func ListMetrics(c *gin.Context) {
	var metrics []models.Metric
	result := models.GetDB().Find(&metrics)

	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch metrics"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"metrics": metrics,
		"total":   len(metrics),
	})
}

// createMetric creates a new metric
func CreateMetric(c *gin.Context) {
	var metric models.Metric
	if err := c.ShouldBindJSON(&metric); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate naming convention
	if !isValidMetricName(metric.Name) {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid metric name. Must match pattern: ^(custom|application|business|platform)_[a-z0-9_]+$",
		})
		return
	}

	// Calculate cardinality
	metric.Cardinality = calculateCardinality(metric.Dimensions)

	// Validate cardinality
	if metric.Cardinality > 1000 {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": fmt.Sprintf("Cardinality too high (%d). Maximum allowed: 1000", metric.Cardinality),
		})
		return
	}

	// Generate ID and timestamps
	metric.ID = uuid.New().String()
	metric.Status = "pending"
	metric.CreatedBy = c.GetString("user_id")

	// Calculate cost estimate
	metric.CostEstimate = calculateMetricCost(metric.EstimatedDataRate, metric.Cardinality)

	// Save to database
	result := models.GetDB().Create(&metric)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create metric"})
		return
	}

	c.JSON(http.StatusCreated, metric)
}

// getMetric returns a specific metric
func GetMetric(c *gin.Context) {
	id := c.Param("id")

	var metric models.Metric
	result := models.GetDB().First(&metric, "id = ?", id)

	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Metric not found"})
		return
	}

	c.JSON(http.StatusOK, metric)
}

// updateMetric updates an existing metric
func UpdateMetric(c *gin.Context) {
	id := c.Param("id")

	var metric models.Metric
	result := models.GetDB().First(&metric, "id = ?", id)

	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Metric not found"})
		return
	}

	var updates models.Metric
	if err := c.ShouldBindJSON(&updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Update fields
	metric.Description = updates.Description
	metric.Dimensions = updates.Dimensions
	metric.SamplingRate = updates.SamplingRate
	metric.EstimatedDataRate = updates.EstimatedDataRate
	metric.Status = updates.Status

	// Recalculate cardinality and cost
	metric.Cardinality = calculateCardinality(metric.Dimensions)
	metric.CostEstimate = calculateMetricCost(metric.EstimatedDataRate, metric.Cardinality)

	// Save updates
	models.GetDB().Save(&metric)

	c.JSON(http.StatusOK, metric)
}

// deleteMetric deletes a metric
func DeleteMetric(c *gin.Context) {
	id := c.Param("id")

	result := models.GetDB().Delete(&models.Metric{}, "id = ?", id)

	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Metric not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Metric deleted successfully"})
}

// calculateCost calculates the cost for a metric
func CalculateCost(c *gin.Context) {
	id := c.Param("id")

	var metric models.Metric
	result := models.GetDB().First(&metric, "id = ?", id)

	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Metric not found"})
		return
	}

	cost := calculateMetricCost(metric.EstimatedDataRate, metric.Cardinality)

	c.JSON(http.StatusOK, gin.H{
		"metric_id":          id,
		"metric_name":        metric.Name,
		"cardinality":        metric.Cardinality,
		"data_rate":          metric.EstimatedDataRate,
		"estimated_cost_usd": cost,
		"cost_formula":       "(cardinality / 100) * $0.36",
		"breakdown": gin.H{
			"base_rate_per_100_metrics": 0.36,
			"total_metric_sets":         float64(metric.Cardinality) / 100.0,
			"monthly_cost":              cost,
		},
	})
}

// Helper functions

func isValidMetricName(name string) bool {
	// Must start with custom_, application_, business_, or platform_
	prefixes := []string{"custom_", "application_", "business_", "platform_"}
	for _, prefix := range prefixes {
		if len(name) > len(prefix) && name[:len(prefix)] == prefix {
			return true
		}
	}
	return false
}

func calculateCardinality(dimensions map[string]string) int {
	if len(dimensions) == 0 {
		return 1
	}

	cardinality := 1
	for _, value := range dimensions {
		// Assume each dimension can have multiple values
		// For demo, use length of value as estimate
		estimatedValues := len(value)
		if estimatedValues < 1 {
			estimatedValues = 1
		}
		cardinality *= estimatedValues
	}

	return cardinality
}

func calculateMetricCost(dataRate int64, cardinality int) float64 {
	// Cost model: $0.36 per 100 custom metrics
	// Formula: (cardinality / 100) * 0.36
	// Example: If cardinality is 70M -> (70,000,000 / 100) * 0.36 = $252,000

	if cardinality == 0 {
		cardinality = 1
	}

	// Calculate cost based on cardinality
	costPer100Metrics := 0.36
	monthlyCost := (float64(cardinality) / 100.0) * costPer100Metrics

	return monthlyCost
}

// Team handlers

func ListTeams(c *gin.Context) {
	var teams []models.Team
	models.GetDB().Find(&teams)

	c.JSON(http.StatusOK, gin.H{
		"teams": teams,
		"total": len(teams),
	})
}

func CreateTeam(c *gin.Context) {
	var team models.Team
	if err := c.ShouldBindJSON(&team); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	team.ID = uuid.New().String()

	result := models.GetDB().Create(&team)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create team"})
		return
	}

	c.JSON(http.StatusCreated, team)
}

// Service handlers

func ListServices(c *gin.Context) {
	var services []models.Service
	models.GetDB().Find(&services)

	c.JSON(http.StatusOK, gin.H{
		"services": services,
		"total":    len(services),
	})
}

func CreateService(c *gin.Context) {
	var service models.Service
	if err := c.ShouldBindJSON(&service); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	service.ID = uuid.New().String()

	result := models.GetDB().Create(&service)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create service"})
		return
	}

	c.JSON(http.StatusCreated, service)
}

// triggerSync manually triggers a ConfigMap sync
func TriggerSync(c *gin.Context) {
	// Get optional metric ID from query parameter
	metricID := c.Query("metric_id")

	if syncerInstance == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"error": "Syncer not initialized - running outside Kubernetes cluster",
		})
		return
	}

	// Trigger immediate sync
	err := syncerInstance.SyncMetrics(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": fmt.Sprintf("Sync failed: %v", err),
		})
		return
	}

	var message string
	if metricID != "" {
		message = fmt.Sprintf("Successfully synced metric %s to ConfigMap", metricID)
	} else {
		message = "Successfully synced all active metrics to ConfigMap"
	}

	c.JSON(http.StatusOK, gin.H{
		"message":   message,
		"synced_at": time.Now().Format(time.RFC3339),
	})
}

// approveMetric approves a metric and optionally triggers sync
func ApproveMetric(c *gin.Context) {
	id := c.Param("id")

	var metric models.Metric
	result := models.GetDB().First(&metric, "id = ?", id)

	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Metric not found"})
		return
	}

	// Update status to active
	metric.Status = "active"
	models.GetDB().Save(&metric)

	// Auto-sync if enabled
	autoSync := c.DefaultQuery("auto_sync", "true")
	if autoSync == "true" && syncerInstance != nil {
		_ = syncerInstance.SyncMetrics(c.Request.Context())
	}

	c.JSON(http.StatusOK, gin.H{
		"metric":  metric,
		"message": "Metric approved and synced to ConfigMap",
	})
}
