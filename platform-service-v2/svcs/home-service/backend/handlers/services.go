package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

type Service struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
	Icon        string `json:"icon"`
	Color       string `json:"color"`
	Path        string `json:"path"`
	Active      bool   `json:"active"`
	External    bool   `json:"external,omitempty"`
}

func ListServices(c *gin.Context) {
	services := []Service{
		{
			ID:          "smart-observe",
			Name:        "Smart Observe",
			Description: "Intelligent metrics onboarding and observability platform",
			Icon:        "📊",
			Color:       "#0066CC",
			Path:        "/smart-observe",
			Active:      true,
		},
		{
			ID:          "grafana",
			Name:        "Grafana",
			Description: "Metrics visualization and dashboard management",
			Icon:        "📈",
			Color:       "#FF6B00",
			Path:        "/grafana",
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
			Active:      true,
		},
	}

	c.JSON(http.StatusOK, gin.H{
		"services": services,
		"count":    len(services),
	})
}
