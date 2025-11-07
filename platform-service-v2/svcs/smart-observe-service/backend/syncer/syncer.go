package syncer

import (
	"context"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/yourusername/observe-platform/svcs/smart-observe-service/backend/models"
	"gopkg.in/yaml.v3"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/client-go/kubernetes"
	"k8s.io/client-go/rest"
	"k8s.io/client-go/tools/clientcmd"
)

// ConfigMapSyncer handles syncing approved metrics to OTel ConfigMap
type ConfigMapSyncer struct {
	clientset     *kubernetes.Clientset
	namespace     string
	configMapName string
	syncInterval  time.Duration
}

// NewConfigMapSyncer creates a new ConfigMap syncer
func NewConfigMapSyncer(namespace, configMapName string, syncInterval time.Duration) (*ConfigMapSyncer, error) {
	var config *rest.Config
	var err error

	// Try in-cluster config first
	config, err = rest.InClusterConfig()
	if err != nil {
		// Fall back to kubeconfig for local development
		log.Printf("Not running in cluster, trying kubeconfig...")

		kubeconfig := os.Getenv("KUBECONFIG")
		if kubeconfig == "" {
			homeDir, err := os.UserHomeDir()
			if err != nil {
				return nil, fmt.Errorf("failed to get home directory: %w", err)
			}
			kubeconfig = filepath.Join(homeDir, ".kube", "config")
		}

		config, err = clientcmd.BuildConfigFromFlags("", kubeconfig)
		if err != nil {
			return nil, fmt.Errorf("failed to create kubeconfig: %w", err)
		}
		log.Printf("Using kubeconfig from: %s", kubeconfig)
	} else {
		log.Printf("Using in-cluster config")
	}

	// Create clientset
	clientset, err := kubernetes.NewForConfig(config)
	if err != nil {
		return nil, fmt.Errorf("failed to create kubernetes clientset: %w", err)
	}

	return &ConfigMapSyncer{
		clientset:     clientset,
		namespace:     namespace,
		configMapName: configMapName,
		syncInterval:  syncInterval,
	}, nil
}

// Start begins the sync loop in a background goroutine
func (s *ConfigMapSyncer) Start(ctx context.Context) {
	log.Printf("Starting ConfigMap syncer (interval: %v)", s.syncInterval)

	ticker := time.NewTicker(s.syncInterval)
	defer ticker.Stop()

	// Initial sync
	if err := s.SyncMetrics(ctx); err != nil {
		log.Printf("Initial sync failed: %v", err)
	}

	// Periodic sync
	for {
		select {
		case <-ctx.Done():
			log.Println("ConfigMap syncer stopped")
			return
		case <-ticker.C:
			if err := s.SyncMetrics(ctx); err != nil {
				log.Printf("Sync failed: %v", err)
			}
		}
	}
}

// syncMetrics syncs approved metrics to the OTel ConfigMap
func (s *ConfigMapSyncer) SyncMetrics(ctx context.Context) error {
	log.Println("Syncing approved metrics to ConfigMap...")

	// Get approved/active metrics
	approvedMetrics := s.getApprovedMetrics()

	if len(approvedMetrics) == 0 {
		log.Println("No approved metrics to sync")
		return nil
	}

	// Get existing ConfigMap
	cm, err := s.clientset.CoreV1().ConfigMaps(s.namespace).Get(
		ctx,
		s.configMapName,
		metav1.GetOptions{},
	)
	if err != nil {
		return fmt.Errorf("failed to get ConfigMap: %w", err)
	}

	// Get the OTel config YAML
	configYAML, exists := cm.Data["config.yaml"]
	if !exists {
		return fmt.Errorf("config.yaml not found in ConfigMap")
	}

	// Parse the YAML
	var config map[string]interface{}
	if err := yaml.Unmarshal([]byte(configYAML), &config); err != nil {
		return fmt.Errorf("failed to parse config.yaml: %w", err)
	}

	// Update the filter processor with approved metric names
	changed, err := s.updateFilterProcessor(config, approvedMetrics)
	if err != nil {
		return fmt.Errorf("failed to update filter processor: %w", err)
	}

	// Only update ConfigMap if something changed
	if !changed {
		log.Println("No changes detected, skipping ConfigMap update")
		return nil
	}

	// Marshal back to YAML
	updatedYAML, err := yaml.Marshal(config)
	if err != nil {
		return fmt.Errorf("failed to marshal updated config: %w", err)
	}

	// Update ConfigMap
	cm.Data["config.yaml"] = string(updatedYAML)

	_, err = s.clientset.CoreV1().ConfigMaps(s.namespace).Update(
		ctx,
		cm,
		metav1.UpdateOptions{},
	)
	if err != nil {
		return fmt.Errorf("failed to update ConfigMap: %w", err)
	}

	log.Printf("Successfully synced %d approved metrics to ConfigMap", len(approvedMetrics))

	// Trigger OTel Gateway restart to pick up new config
	if err := s.restartOTelGateway(ctx); err != nil {
		log.Printf("Warning: Failed to restart OTel Gateway: %v", err)
	}

	return nil
}

// getApprovedMetrics returns all metrics with 'active' status from database
func (s *ConfigMapSyncer) getApprovedMetrics() []models.Metric {
	var approved []models.Metric

	// Query database for active metrics
	models.GetDB().Where("status = ?", "active").Find(&approved)

	return approved
}

// updateFilterProcessor updates the filter processor in the OTel config with approved metric names
// Returns true if the config was modified, false otherwise
func (s *ConfigMapSyncer) updateFilterProcessor(config map[string]interface{}, metrics []models.Metric) (bool, error) {
	// Navigate to processors.filter.metrics.include
	processors, ok := config["processors"].(map[string]interface{})
	if !ok {
		return false, fmt.Errorf("processors not found in config")
	}

	filter, ok := processors["filter"].(map[string]interface{})
	if !ok {
		return false, fmt.Errorf("filter processor not found")
	}

	metricsConfig, ok := filter["metrics"].(map[string]interface{})
	if !ok {
		return false, fmt.Errorf("metrics config not found in filter")
	}

	include, ok := metricsConfig["include"].(map[string]interface{})
	if !ok {
		// Create include section if it doesn't exist
		include = make(map[string]interface{})
		metricsConfig["include"] = include
	}

	// Build list of approved metric names
	metricNames := make([]string, 0, len(metrics)+1)
	for _, metric := range metrics {
		metricNames = append(metricNames, metric.Name)
	}

	// Always include OTel collector internal metrics (with regexp pattern)
	metricNames = append(metricNames, "^otelcol_.*")

	// Check if metric names changed
	existingNames, _ := include["metric_names"].([]interface{})
	if len(existingNames) == len(metricNames) {
		allSame := true
		existingMap := make(map[string]bool)
		for _, name := range existingNames {
			if str, ok := name.(string); ok {
				existingMap[str] = true
			}
		}
		for _, name := range metricNames {
			if !existingMap[name] {
				allSame = false
				break
			}
		}
		if allSame {
			log.Println("models.Metric names unchanged, no update needed")
			return false, nil
		}
	}

	// Update with strict matching (but otelcol_ will use regexp internally)
	include["match_type"] = "strict"
	include["metric_names"] = metricNames

	log.Printf("Updated filter with %d approved metrics: %v", len(metricNames), metricNames)
	return true, nil
}

// generateMetricNamesList creates a simple newline-separated list of approved metric names
func (s *ConfigMapSyncer) generateMetricNamesList(metrics []models.Metric) string {
	var names []string
	for _, metric := range metrics {
		names = append(names, metric.Name)
	}
	return strings.Join(names, "\n")
}

// restartOTelGateway triggers a rolling restart of the OTel Gateway deployment
func (s *ConfigMapSyncer) restartOTelGateway(ctx context.Context) error {
	deploymentName := "otel-collector-gateway"

	deployment, err := s.clientset.AppsV1().Deployments(s.namespace).Get(
		ctx,
		deploymentName,
		metav1.GetOptions{},
	)
	if err != nil {
		return fmt.Errorf("failed to get deployment: %w", err)
	}

	// Update annotation to trigger restart
	if deployment.Spec.Template.Annotations == nil {
		deployment.Spec.Template.Annotations = make(map[string]string)
	}
	deployment.Spec.Template.Annotations["kubectl.kubernetes.io/restartedAt"] = time.Now().Format(time.RFC3339)

	_, err = s.clientset.AppsV1().Deployments(s.namespace).Update(
		ctx,
		deployment,
		metav1.UpdateOptions{},
	)
	if err != nil {
		return fmt.Errorf("failed to update deployment: %w", err)
	}

	log.Printf("Triggered rolling restart of %s deployment", deploymentName)
	return nil
}
