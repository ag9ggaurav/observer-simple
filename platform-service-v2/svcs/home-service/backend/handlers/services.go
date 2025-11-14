package handlers

import (
	"net/http"
	"os"

	"github.com/gin-gonic/gin"
)

type Service struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
	Icon        string `json:"icon"`
	Color       string `json:"color"`
	Path        string `json:"path"`
	URL         string `json:"url"`
	Active      bool   `json:"active"`
	External    bool   `json:"external,omitempty"`
}

func ListServices(c *gin.Context) {
	// Get service URLs from environment or use defaults
	smartObserveURL := os.Getenv("SMART_OBSERVE_URL")
	if smartObserveURL == "" {
		smartObserveURL = "http://localhost:3001"
	}

	grafanaURL := os.Getenv("GRAFANA_URL")
	if grafanaURL == "" {
		grafanaURL = "http://localhost:3000"
	}

	mcpQueryURL := os.Getenv("MCP_QUERY_URL")
	if mcpQueryURL == "" {
		mcpQueryURL = "http://localhost:3002"
	}

	services := []Service{
		{
			ID:          "smart-observe",
			Name:        "Smart Observe",
			Description: "Intelligent metrics onboarding and observability platform",
			Icon:        "📊",
			Color:       "#0066CC",
			Path:        "/smart-observe",
			URL:         smartObserveURL,
			Active:      true,
		},
		{
			ID:          "grafana",
			Name:        "Grafana",
			Description: "Metrics visualization and dashboard management",
			Icon:        "📈",
			Color:       "#FF6B00",
			Path:        "/grafana",
			URL:         grafanaURL,
			Active:      true,
			External:    true,
		},
		{
			ID:          "mcp-query",
			Name:        "MCP Query",
			Description: "AI-powered metrics querying and threshold monitoring",
			Icon:        "🤖",
			Color:       "#9333EA",
			Path:        "/mcp-query",
			URL:         mcpQueryURL,
			Active:      true,
		},
	}

	c.JSON(http.StatusOK, gin.H{
		"services": services,
		"count":    len(services),
	})
}
