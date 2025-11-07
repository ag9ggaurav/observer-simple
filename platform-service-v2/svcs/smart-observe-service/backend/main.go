package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/yourusername/observe-platform/svcs/smart-observe-service/backend/handlers"
	"github.com/yourusername/observe-platform/svcs/smart-observe-service/backend/middleware"
	"github.com/yourusername/observe-platform/svcs/smart-observe-service/backend/models"
	"github.com/yourusername/observe-platform/svcs/smart-observe-service/backend/syncer"
)

func main() {
	// Load configuration
	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	// Initialize database
	if err := models.InitDB(); err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}

	// Setup Gin
	router := gin.Default()

	// CORS middleware
	router.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Health checks
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "healthy", "service": "smart-observe"})
	})

	router.GET("/ready", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ready", "service": "smart-observe"})
	})

	router.GET("/api/v1/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "healthy", "service": "smart-observe"})
	})

	// API routes
	v1 := router.Group("/api/v1")
	v1.Use(middleware.AuthMiddleware())
	{
		// Metrics routes
		metrics := v1.Group("/metrics")
		{
			metrics.GET("", handlers.ListMetrics)
			metrics.POST("", handlers.CreateMetric)
			metrics.GET("/:id", handlers.GetMetric)
			metrics.PUT("/:id", handlers.UpdateMetric)
			metrics.DELETE("/:id", handlers.DeleteMetric)
			metrics.POST("/:id/calculate-cost", handlers.CalculateCost)
			metrics.POST("/:id/approve", handlers.ApproveMetric)
		}

		// Sync routes
		sync := v1.Group("/sync")
		{
			sync.POST("", handlers.TriggerSync)
		}

		// Teams routes
		teams := v1.Group("/teams")
		{
			teams.GET("", handlers.ListTeams)
			teams.POST("", handlers.CreateTeam)
		}

		// Services routes
		services := v1.Group("/services")
		{
			services.GET("", handlers.ListServices)
			services.POST("", handlers.CreateService)
		}

		// Projects routes
		projects := v1.Group("/projects")
		{
			projects.GET("", handlers.ListProjects)
			projects.POST("", handlers.CreateProject)
			projects.GET("/:id", handlers.GetProject)
			projects.DELETE("/:id", handlers.DeleteProject)
			projects.POST("/:id/regenerate-token", handlers.RegenerateToken)
			projects.POST("/:id/suspend", handlers.SuspendProject)
			projects.POST("/:id/activate", handlers.ActivateProject)
			projects.POST("/sync-tokens", handlers.SyncAllTokensToHelm)
		}
	}

	// Serve static frontend files
	router.Static("/static", "./frontend/build/static")
	router.StaticFile("/favicon.ico", "./frontend/build/favicon.ico")
	router.StaticFile("/manifest.json", "./frontend/build/manifest.json")

	// Serve index.html for all non-API routes (SPA routing)
	router.NoRoute(func(c *gin.Context) {
		c.File("./frontend/build/index.html")
	})

	// Start ConfigMap syncer in background
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	namespace := os.Getenv("K8S_NAMESPACE")
	if namespace == "" {
		namespace = "custom-metrics"
	}

	configMapName := os.Getenv("FILTER_CONFIGMAP_NAME")
	if configMapName == "" {
		configMapName = "otel-gateway-config"
	}

	syncIntervalStr := os.Getenv("SYNC_INTERVAL")
	syncInterval, _ := time.ParseDuration(syncIntervalStr)
	if syncInterval == 0 {
		syncInterval = 30 * time.Second
	}

	syncerInstance, err := syncer.NewConfigMapSyncer(namespace, configMapName, syncInterval)
	if err != nil {
		log.Printf("Warning: Failed to initialize ConfigMap syncer: %v", err)
	} else {
		handlers.SetSyncer(syncerInstance)
		go syncerInstance.Start(ctx)
		log.Printf("ConfigMap syncer started (interval: %v)", syncInterval)
	}

	// Create server
	srv := &http.Server{
		Addr:    ":" + port,
		Handler: router,
	}

	// Graceful shutdown
	go func() {
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Failed to start server: %v", err)
		}
	}()

	log.Printf("🚀 Smart Observe Service started on port %s", port)

	// Wait for interrupt signal
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("Shutting down server...")

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer shutdownCancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Fatal("Server forced to shutdown:", err)
	}

	log.Println("Server exited")
}
