package models

import (
	"encoding/json"
	"log"
	"os"
	"time"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

var db *gorm.DB

// Metric represents a custom metric definition
type Metric struct {
	ID                string            `gorm:"primaryKey" json:"id"`
	Name              string            `gorm:"uniqueIndex;not null" json:"name" binding:"required"`
	Description       string            `json:"description"`
	Type              string            `gorm:"not null" json:"type" binding:"required,oneof=counter gauge histogram summary"`
	Unit              string            `json:"unit"`
	DimensionsJSON    string            `gorm:"type:text;column:dimensions" json:"-"` // Store as JSON string in DB
	Dimensions        map[string]string `gorm:"-" json:"dimensions"`                  // For API
	Cardinality       int               `json:"cardinality"`
	SamplingRate      float64           `json:"sampling_rate"`
	EstimatedDataRate int64             `json:"estimated_data_rate"` // events per second
	TeamID            string            `gorm:"not null" json:"team_id" binding:"required"`
	ServiceID         string            `gorm:"not null" json:"service_id" binding:"required"`
	Status            string            `gorm:"default:pending" json:"status"` // pending, active, deprecated
	CostEstimate      float64           `json:"cost_estimate"`
	CreatedAt         time.Time         `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt         time.Time         `gorm:"autoUpdateTime" json:"updated_at"`
	CreatedBy         string            `json:"created_by"`
}

// BeforeSave GORM hook to convert map to JSON string
func (m *Metric) BeforeSave(tx *gorm.DB) error {
	if m.Dimensions != nil {
		data, err := json.Marshal(m.Dimensions)
		if err != nil {
			return err
		}
		m.DimensionsJSON = string(data)
	}
	return nil
}

// AfterFind GORM hook to convert JSON string back to map
func (m *Metric) AfterFind(tx *gorm.DB) error {
	if m.DimensionsJSON != "" {
		var dimensions map[string]string
		if err := json.Unmarshal([]byte(m.DimensionsJSON), &dimensions); err != nil {
			return err
		}
		m.Dimensions = dimensions
	}
	return nil
}

// Team represents a team/organization
type Team struct {
	ID         string    `gorm:"primaryKey" json:"id"`
	Name       string    `gorm:"not null" json:"name" binding:"required"`
	Email      string    `json:"email"`
	CostCenter string    `json:"cost_center"`
	Budget     float64   `json:"budget"`
	CreatedAt  time.Time `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt  time.Time `gorm:"autoUpdateTime" json:"updated_at"`
}

// Service represents a service/application
type Service struct {
	ID          string    `gorm:"primaryKey" json:"id"`
	Name        string    `gorm:"not null" json:"name" binding:"required"`
	Description string    `json:"description"`
	TeamID      string    `json:"team_id"`
	Environment string    `json:"environment"` // dev, staging, production
	CreatedAt   time.Time `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt   time.Time `gorm:"autoUpdateTime" json:"updated_at"`
}

// Project represents an onboarded project with API token
type Project struct {
	ID          string    `gorm:"primaryKey" json:"id"`
	Name        string    `gorm:"uniqueIndex;not null" json:"name" binding:"required"`
	Description string    `json:"description"`
	TeamID      string    `gorm:"not null" json:"team_id" binding:"required"`
	APIToken    string    `gorm:"uniqueIndex;not null" json:"api_token"` // Token hash for authentication
	TokenPlain  string    `gorm:"-" json:"token_plain,omitempty"`        // Only returned on creation
	Environment string    `json:"environment"`                           // dev, staging, production
	Status      string    `gorm:"default:active" json:"status"`          // active, suspended
	CreatedAt   time.Time `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt   time.Time `gorm:"autoUpdateTime" json:"updated_at"`
	CreatedBy   string    `json:"created_by"`
}

// GetDB returns the database instance
func GetDB() *gorm.DB {
	return db
}

// InitDB initializes the database connection
func InitDB() error {
	var err error

	// Get database path from environment, default to metrics.db
	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		dbPath = "metrics.db"
	}

	log.Printf("Initializing database at: %s", dbPath)

	// Use SQLite for development, can be swapped for PostgreSQL/MySQL in production
	db, err = gorm.Open(sqlite.Open(dbPath), &gorm.Config{})
	if err != nil {
		return err
	}

	// Auto-migrate the schemas
	err = db.AutoMigrate(&Metric{}, &Team{}, &Service{}, &Project{})
	if err != nil {
		return err
	}

	log.Println("Database initialized successfully")

	// Seed initial data
	seedData()

	return nil
}

// seedData populates initial teams and services
func seedData() {
	// Check if teams already exist
	var count int64
	db.Model(&Team{}).Count(&count)
	if count > 0 {
		return // Already seeded
	}

	// Create default teams
	teams := []Team{
		{
			ID:         "team-platform",
			Name:       "Platform Team",
			Email:      "platform@company.com",
			CostCenter: "CC-001",
			Budget:     10000,
		},
		{
			ID:         "team-product",
			Name:       "Product Team",
			Email:      "product@company.com",
			CostCenter: "CC-002",
			Budget:     15000,
		},
	}

	for _, team := range teams {
		db.Create(&team)
	}

	// Create default services
	services := []Service{
		{
			ID:          "svc-api-gateway",
			Name:        "API Gateway",
			Description: "Main API Gateway service",
		},
		{
			ID:          "svc-user-service",
			Name:        "User Service",
			Description: "User management service",
		},
		{
			ID:          "svc-payment",
			Name:        "Payment Service",
			Description: "Payment processing service",
		},
	}

	for _, service := range services {
		db.Create(&service)
	}

	log.Println("Database seeded with initial data")
}
