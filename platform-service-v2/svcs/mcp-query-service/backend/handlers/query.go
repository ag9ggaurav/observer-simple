package handlers

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
)

// McpQueryRequest represents a natural language query request
type McpQueryRequest struct {
	Question string `json:"question" binding:"required"`
}

// McpQueryResponse represents the query response
type McpQueryResponse struct {
	PromQL string                 `json:"promql"`
	Data   map[string]interface{} `json:"data"`
}

// ThresholdRule represents a monitoring threshold
type ThresholdRule struct {
	Name              string  `json:"name" binding:"required"`
	Metric            string  `json:"metric" binding:"required"`
	Query             string  `json:"query" binding:"required"`
	WarningThreshold  float64 `json:"warningThreshold" binding:"required"`
	CriticalThreshold float64 `json:"criticalThreshold" binding:"required"`
	Comparison        string  `json:"comparison"`
	DashboardID       string  `json:"dashboardId,omitempty"`
	PanelID           int     `json:"panelId,omitempty"`
	Status            string  `json:"status,omitempty"`
}

// In-memory storage for thresholds (use database in production)
var thresholds []ThresholdRule

// HandleMcpQuery handles natural language metric queries
func HandleMcpQuery(c *gin.Context) {
	var req McpQueryRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Convert natural language to PromQL
	promql, err := naturalLanguageToPromQL(req.Question)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Could not convert query: %v", err)})
		return
	}

	// Query Prometheus
	prometheusURL := "http://prometheus:9090"
	queryURL := fmt.Sprintf("%s/api/v1/query?query=%s", prometheusURL, promql)

	resp, err := http.Get(queryURL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Prometheus query failed: %v", err)})
		return
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to read response"})
		return
	}

	var promData map[string]interface{}
	if err := json.Unmarshal(body, &promData); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to parse Prometheus response"})
		return
	}

	c.JSON(http.StatusOK, McpQueryResponse{
		PromQL: promql,
		Data:   promData,
	})
}

// naturalLanguageToPromQL converts natural language to PromQL
func naturalLanguageToPromQL(question string) (string, error) {
	question = strings.ToLower(strings.TrimSpace(question))

	// Pattern matching for common queries
	patterns := []struct {
		pattern *regexp.Regexp
		builder func([]string) string
	}{
		{
			regexp.MustCompile(`cpu usage.*?(\w+[\w-]*)`),
			func(matches []string) string {
				return fmt.Sprintf(`rate(container_cpu_usage_seconds_total{pod=~"%s.*"}[5m])`, matches[1])
			},
		},
		{
			regexp.MustCompile(`memory.*?(\w+[\w-]*)`),
			func(matches []string) string {
				return fmt.Sprintf(`container_memory_usage_bytes{pod=~"%s.*"}`, matches[1])
			},
		},
		{
			regexp.MustCompile(`request count.*?(\w+[\w-]*)`),
			func(matches []string) string {
				return fmt.Sprintf(`rate(http_requests_total{service="%s"}[5m])`, matches[1])
			},
		},
		{
			regexp.MustCompile(`error rate.*?(\w+[\w-]*)`),
			func(matches []string) string {
				return fmt.Sprintf(`rate(http_requests_total{service="%s",status=~"5.."}[5m])`, matches[1])
			},
		},
		{
			regexp.MustCompile(`latency.*?(\w+[\w-]*)`),
			func(matches []string) string {
				return fmt.Sprintf(`histogram_quantile(0.95, rate(http_request_duration_seconds_bucket{service="%s"}[5m]))`, matches[1])
			},
		},
		{
			regexp.MustCompile(`(95th percentile|p95).*latency`),
			func(matches []string) string {
				return `histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))`
			},
		},
		{
			regexp.MustCompile(`all.*metrics|show.*metrics`),
			func(matches []string) string {
				return `{__name__=~".+"}`
			},
		},
	}

	for _, p := range patterns {
		matches := p.pattern.FindStringSubmatch(question)
		if matches != nil {
			return p.builder(matches), nil
		}
	}

	return "", fmt.Errorf("could not parse question: %s", question)
}

// HandleAddThreshold adds a new monitoring threshold
func HandleAddThreshold(c *gin.Context) {
	var threshold ThresholdRule
	if err := c.ShouldBindJSON(&threshold); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Set default comparison if not provided
	if threshold.Comparison == "" {
		threshold.Comparison = ">"
	}

	// Initialize status
	threshold.Status = "ok"

	// Add to in-memory storage
	thresholds = append(thresholds, threshold)

	// In production, also:
	// 1. Store in database
	// 2. Create Grafana alert rule
	// 3. Schedule monitoring job

	c.JSON(http.StatusCreated, gin.H{
		"message":   "Threshold added successfully",
		"threshold": threshold,
	})
}

// HandleGetThresholds returns all configured thresholds
func HandleGetThresholds(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"thresholds": thresholds,
		"count":      len(thresholds),
	})
}

// HandleCheckThreshold checks current value against threshold
func HandleCheckThreshold(c *gin.Context) {
	var req struct {
		Query string `json:"query" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Query Prometheus for current value
	prometheusURL := "http://prometheus:9090"
	queryURL := fmt.Sprintf("%s/api/v1/query?query=%s", prometheusURL, req.Query)

	resp, err := http.Get(queryURL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Prometheus query failed"})
		return
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to read response"})
		return
	}

	var promData map[string]interface{}
	if err := json.Unmarshal(body, &promData); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to parse response"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"query": req.Query,
		"data":  promData,
	})
}
