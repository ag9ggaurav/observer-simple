import React, { useState } from 'react';
import './SystemDiagram.css';

function SystemDiagram() {
  const [selectedService, setSelectedService] = useState(null);

  const services = {
    'home-service': {
      name: 'Home Service',
      icon: '🏠',
      color: '#4CAF50',
      port: '30080',
      tech: ['Go', 'Gin', 'React'],
      responsibilities: [
        'User Authentication & Authorization',
        'Service Discovery & Routing',
        'Token Management',
        'Service Catalog Display'
      ],
      endpoints: [
        'POST /api/v1/auth/login',
        'GET /api/v1/services'
      ],
      connections: ['smart-observe', 'mcp-query', 'grafana']
    },
    'smart-observe': {
      name: 'Smart Observe Service',
      icon: '📊',
      color: '#2196F3',
      port: '30081',
      tech: ['Go', 'Gin', 'React', 'PostgreSQL'],
      responsibilities: [
        'Metrics Onboarding & Management',
        'Team & Project Management',
        'Whitelisting & Cost Tracking',
        'Metrics Discovery'
      ],
      endpoints: [
        'POST /api/v1/projects',
        'POST /api/v1/metrics/onboard',
        'GET /api/v1/metrics',
        'GET /api/v1/teams'
      ],
      connections: ['postgresql', 'prometheus']
    },
    'mcp-query': {
      name: 'MCP Query Service',
      icon: '🤖',
      color: '#9C27B0',
      port: '30082',
      tech: ['Python', 'FastAPI', 'React', 'SQLAlchemy'],
      responsibilities: [
        'Model Context Protocol (MCP) Implementation',
        'PromQL Query Interface',
        'Anomaly Detection (ML)',
        'Alert Management',
        'AI Integration'
      ],
      endpoints: [
        'POST /api/v1/mcp',
        'GET /api/v1/mcp/info',
        'POST /api/v1/query',
        'POST /api/v1/anomaly/detect',
        'POST /api/v1/alerts'
      ],
      connections: ['prometheus', 'postgresql']
    },
    'grafana': {
      name: 'Grafana',
      icon: '📈',
      color: '#FF6B00',
      port: '30083',
      tech: ['Go', 'TypeScript', 'React'],
      responsibilities: [
        'Metrics Visualization',
        'Dashboard Management',
        'Alerting & Notifications',
        'Data Source Integration'
      ],
      endpoints: [
        '/api/datasources',
        '/api/dashboards',
        '/api/alerts'
      ],
      connections: ['prometheus']
    },
    'prometheus': {
      name: 'Prometheus',
      icon: '🔥',
      color: '#E6522C',
      port: '9090',
      tech: ['Go', 'PromQL'],
      responsibilities: [
        'Metrics Storage (TSDB)',
        'Time Series Data Collection',
        'PromQL Query Engine',
        'Service Discovery'
      ],
      endpoints: [
        '/api/v1/query',
        '/api/v1/query_range',
        '/api/v1/series',
        '/api/v1/labels'
      ],
      connections: ['otel-gateway']
    },
    'postgresql': {
      name: 'PostgreSQL',
      icon: '🐘',
      color: '#336791',
      port: '5432',
      tech: ['PostgreSQL 15'],
      responsibilities: [
        'Relational Data Storage',
        'Projects & Teams Metadata',
        'Metrics Metadata',
        'Alert Configurations',
        'User Data'
      ],
      endpoints: [
        'postgres://observe-db:5432'
      ],
      connections: []
    },
    'otel-gateway': {
      name: 'OTEL Gateway',
      icon: '🚪',
      color: '#425CC7',
      port: '4317',
      tech: ['Go', 'OpenTelemetry'],
      responsibilities: [
        'Metrics Collection Gateway',
        'Data Processing & Filtering',
        'Protocol Translation',
        'Load Balancing'
      ],
      endpoints: [
        ':4317 (gRPC)',
        ':4318 (HTTP)',
        ':8888 (metrics)'
      ],
      connections: ['otel-agent']
    },
    'otel-agent': {
      name: 'OTEL Agent',
      icon: '📡',
      color: '#00B8D9',
      port: '4317',
      tech: ['Go', 'OpenTelemetry'],
      responsibilities: [
        'Node-level Metrics Collection',
        'Host Metrics Scraping',
        'Local Data Aggregation',
        'Forward to Gateway'
      ],
      endpoints: [
        ':4317 (gRPC)',
        ':8888 (metrics)'
      ],
      connections: []
    }
  };

  const dataFlow = [
    { from: 'Applications', to: 'otel-agent', label: 'Metrics/Traces', color: '#00B8D9' },
    { from: 'otel-agent', to: 'otel-gateway', label: 'OTLP', color: '#425CC7' },
    { from: 'otel-gateway', to: 'prometheus', label: 'Remote Write', color: '#E6522C' },
    { from: 'prometheus', to: 'smart-observe', label: 'Metrics Metadata', color: '#2196F3' },
    { from: 'prometheus', to: 'mcp-query', label: 'PromQL Queries', color: '#9C27B0' },
    { from: 'prometheus', to: 'grafana', label: 'Data Source', color: '#FF6B00' },
    { from: 'home-service', to: 'smart-observe', label: 'Auth Token', color: '#4CAF50' },
    { from: 'home-service', to: 'mcp-query', label: 'Auth Token', color: '#4CAF50' },
    { from: 'smart-observe', to: 'postgresql', label: 'SQL Queries', color: '#336791' },
    { from: 'mcp-query', to: 'postgresql', label: 'SQL Queries', color: '#336791' }
  ];

  return (
    <div className="system-diagram-page">
      <div className="diagram-header">
        <h1>🏗️ System Architecture Diagram</h1>
        <p className="diagram-subtitle">
          Comprehensive view of the Observability Platform architecture and service interactions
        </p>
      </div>

      {/* Architecture Overview */}
      <div className="architecture-overview">
        <div className="overview-card">
          <h3>🎯 Platform Overview</h3>
          <div className="overview-stats">
            <div className="stat-item">
              <div className="stat-number">8</div>
              <div className="stat-label">Services</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">3</div>
              <div className="stat-label">Frontend Apps</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">5</div>
              <div className="stat-label">Backend APIs</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">K8s</div>
              <div className="stat-label">Orchestration</div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Architecture Diagram */}
      <div className="diagram-container">
        <h2>Service Topology</h2>
        
        {/* Layer 1: User-Facing Services */}
        <div className="service-layer">
          <div className="layer-label">User-Facing Layer</div>
          <div className="service-row">
            {['home-service', 'smart-observe', 'mcp-query', 'grafana'].map(key => {
              const service = services[key];
              return (
                <div
                  key={key}
                  className={`service-box ${selectedService === key ? 'selected' : ''}`}
                  style={{ borderColor: service.color }}
                  onClick={() => setSelectedService(selectedService === key ? null : key)}
                >
                  <div className="service-icon" style={{ backgroundColor: service.color }}>
                    {service.icon}
                  </div>
                  <div className="service-name">{service.name}</div>
                  <div className="service-port">:{service.port}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Connection Arrows */}
        <div className="connection-indicator">↓</div>

        {/* Layer 2: Data Collection */}
        <div className="service-layer">
          <div className="layer-label">Data Collection Layer</div>
          <div className="service-row">
            {['otel-gateway', 'otel-agent'].map(key => {
              const service = services[key];
              return (
                <div
                  key={key}
                  className={`service-box ${selectedService === key ? 'selected' : ''}`}
                  style={{ borderColor: service.color }}
                  onClick={() => setSelectedService(selectedService === key ? null : key)}
                >
                  <div className="service-icon" style={{ backgroundColor: service.color }}>
                    {service.icon}
                  </div>
                  <div className="service-name">{service.name}</div>
                  <div className="service-port">:{service.port}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Connection Arrows */}
        <div className="connection-indicator">↓</div>

        {/* Layer 3: Storage & Backend */}
        <div className="service-layer">
          <div className="layer-label">Storage & Backend Layer</div>
          <div className="service-row">
            {['prometheus', 'postgresql'].map(key => {
              const service = services[key];
              return (
                <div
                  key={key}
                  className={`service-box ${selectedService === key ? 'selected' : ''}`}
                  style={{ borderColor: service.color }}
                  onClick={() => setSelectedService(selectedService === key ? null : key)}
                >
                  <div className="service-icon" style={{ backgroundColor: service.color }}>
                    {service.icon}
                  </div>
                  <div className="service-name">{service.name}</div>
                  <div className="service-port">:{service.port}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Service Details Panel */}
      {selectedService && (
        <div className="service-details-panel">
          <div className="panel-header" style={{ backgroundColor: services[selectedService].color }}>
            <div className="panel-icon">{services[selectedService].icon}</div>
            <div>
              <h2>{services[selectedService].name}</h2>
              <p>Port: {services[selectedService].port}</p>
            </div>
            <button className="close-btn" onClick={() => setSelectedService(null)}>✕</button>
          </div>

          <div className="panel-content">
            <div className="detail-section">
              <h3>🛠️ Technology Stack</h3>
              <div className="tech-tags">
                {services[selectedService].tech.map((tech, idx) => (
                  <span key={idx} className="tech-tag">{tech}</span>
                ))}
              </div>
            </div>

            <div className="detail-section">
              <h3>📋 Responsibilities</h3>
              <ul className="responsibilities-list">
                {services[selectedService].responsibilities.map((resp, idx) => (
                  <li key={idx}>{resp}</li>
                ))}
              </ul>
            </div>

            <div className="detail-section">
              <h3>🔌 API Endpoints</h3>
              <div className="endpoints-list">
                {services[selectedService].endpoints.map((endpoint, idx) => (
                  <code key={idx} className="endpoint-item">{endpoint}</code>
                ))}
              </div>
            </div>

            {services[selectedService].connections.length > 0 && (
              <div className="detail-section">
                <h3>🔗 Connections</h3>
                <div className="connections-list">
                  {services[selectedService].connections.map((conn, idx) => (
                    <span
                      key={idx}
                      className="connection-badge"
                      onClick={() => setSelectedService(conn)}
                    >
                      {services[conn]?.icon} {services[conn]?.name || conn}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Data Flow Diagram */}
      <div className="data-flow-section">
        <h2>📊 Data Flow</h2>
        <div className="flow-diagram">
          {dataFlow.map((flow, idx) => (
            <div key={idx} className="flow-item">
              <div className="flow-source">{flow.from}</div>
              <div className="flow-arrow" style={{ backgroundColor: flow.color }}>
                <span className="flow-label">{flow.label}</span>
              </div>
              <div className="flow-target">{flow.to}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Service Flow Diagram */}
      <div className="service-flow-section">
        <h2>🔄 Service Communication Flow</h2>
        <div className="service-flow-container">
          {/* User to Home Service */}
          <div className="flow-row">
            <div className="flow-node" style={{ borderColor: '#34495e' }}>
              <div className="flow-node-icon">👤</div>
              <div className="flow-node-name">User</div>
              <div className="flow-node-port">Browser</div>
            </div>
            <div className="flow-connector">
              <span className="flow-connector-arrow">→</span>
              <span className="flow-connector-label">Login Request</span>
            </div>
            <div className="flow-node" style={{ borderColor: '#4CAF50' }}>
              <div className="flow-node-icon">{services['home-service'].icon}</div>
              <div className="flow-node-name">{services['home-service'].name}</div>
              <div className="flow-node-port">:{services['home-service'].port}</div>
            </div>
          </div>

          {/* Home Service to Other Services */}
          <div className="flow-row">
            <div className="flow-node" style={{ borderColor: '#4CAF50' }}>
              <div className="flow-node-icon">{services['home-service'].icon}</div>
              <div className="flow-node-name">{services['home-service'].name}</div>
              <div className="flow-node-port">Auth Token</div>
            </div>
            <div className="flow-connector">
              <span className="flow-connector-arrow">→</span>
              <span className="flow-connector-label">Authenticated</span>
            </div>
            <div className="flow-node" style={{ borderColor: '#2196F3' }}>
              <div className="flow-node-icon">{services['smart-observe'].icon}</div>
              <div className="flow-node-name">{services['smart-observe'].name}</div>
              <div className="flow-node-port">:{services['smart-observe'].port}</div>
            </div>
          </div>

          {/* Smart Observe to Resources */}
          <div className="flow-row">
            <div className="flow-node" style={{ borderColor: '#2196F3' }}>
              <div className="flow-node-icon">{services['smart-observe'].icon}</div>
              <div className="flow-node-name">{services['smart-observe'].name}</div>
            </div>
            <div className="flow-connector">
              <span className="flow-connector-arrow">→</span>
              <span className="flow-connector-label">PromQL</span>
            </div>
            <div className="flow-node" style={{ borderColor: '#E6522C' }}>
              <div className="flow-node-icon">{services['prometheus'].icon}</div>
              <div className="flow-node-name">{services['prometheus'].name}</div>
              <div className="flow-node-port">:{services['prometheus'].port}</div>
            </div>
            <div className="flow-connector">
              <span className="flow-connector-arrow">→</span>
              <span className="flow-connector-label">SQL</span>
            </div>
            <div className="flow-node" style={{ borderColor: '#336791' }}>
              <div className="flow-node-icon">{services['postgresql'].icon}</div>
              <div className="flow-node-name">{services['postgresql'].name}</div>
              <div className="flow-node-port">:{services['postgresql'].port}</div>
            </div>
          </div>

          {/* MCP Query Service Flow */}
          <div className="flow-row">
            <div className="flow-node" style={{ borderColor: '#9C27B0' }}>
              <div className="flow-node-icon">{services['mcp-query'].icon}</div>
              <div className="flow-node-name">{services['mcp-query'].name}</div>
              <div className="flow-node-port">MCP Tools</div>
            </div>
            <div className="flow-connector">
              <span className="flow-connector-arrow">→</span>
              <span className="flow-connector-label">Query Metrics</span>
            </div>
            <div className="flow-node" style={{ borderColor: '#E6522C' }}>
              <div className="flow-node-icon">{services['prometheus'].icon}</div>
              <div className="flow-node-name">{services['prometheus'].name}</div>
            </div>
            <div className="flow-connector">
              <span className="flow-connector-arrow">→</span>
              <span className="flow-connector-label">ML Analysis</span>
            </div>
            <div className="flow-node" style={{ borderColor: '#9C27B0' }}>
              <div className="flow-node-icon">🧠</div>
              <div className="flow-node-name">Anomaly Detection</div>
            </div>
          </div>
        </div>
      </div>

      {/* State Transition Diagram */}
      <div className="state-transition-section">
        <h2>⚡ OTEL Data Pipeline</h2>
        <div className="state-container">
          {/* Layer 1: Collection */}
          <div className="state-layer" style={{ borderLeftColor: '#00B8D9' }}>
            <div className="state-layer-title" style={{ color: '#00B8D9' }}>
              <span>📡</span> Layer 1: Metrics Collection
            </div>
            <div className="state-layer-content">
              <div className="state-node" style={{ borderColor: '#00B8D9', color: '#00B8D9' }}>
                Applications
              </div>
              <span style={{ fontSize: '2em', color: '#00B8D9' }}>→</span>
              <div className="state-node" style={{ borderColor: '#00B8D9', color: '#00B8D9' }}>
                OTEL Agent (DaemonSet)
              </div>
            </div>
            <div className="state-description">
              <strong>Process:</strong> Applications emit metrics/traces → OTEL Agent scrapes metrics from:
              <ul>
                <li>kubeletstats (node metrics)</li>
                <li>Prometheus endpoints (local exporters)</li>
                <li>Application /metrics endpoints</li>
              </ul>
            </div>
          </div>

          <div className="state-arrow-down">↓</div>

          {/* Layer 2: Aggregation */}
          <div className="state-layer" style={{ borderLeftColor: '#425CC7' }}>
            <div className="state-layer-title" style={{ color: '#425CC7' }}>
              <span>🚪</span> Layer 2: Gateway Aggregation
            </div>
            <div className="state-layer-content">
              <div className="state-node" style={{ borderColor: '#425CC7', color: '#425CC7' }}>
                OTEL Agent
              </div>
              <span style={{ fontSize: '2em', color: '#425CC7' }}>→</span>
              <div className="state-node" style={{ borderColor: '#425CC7', color: '#425CC7' }}>
                OTEL Gateway
              </div>
              <span style={{ fontSize: '2em', color: '#425CC7' }}>→</span>
              <div className="state-node" style={{ borderColor: '#425CC7', color: '#425CC7' }}>
                K8s Service Discovery
              </div>
            </div>
            <div className="state-description">
              <strong>Process:</strong> OTEL Gateway receives OTLP from agents + directly scrapes:
              <ul>
                <li>DCGM Exporter (GPU metrics) via <code>nvidia-dcgm-exporter.gpu-operator.svc:9400</code></li>
                <li>Platform API metrics</li>
                <li>Other Kubernetes-discovered endpoints</li>
              </ul>
            </div>
          </div>

          <div className="state-arrow-down">↓</div>

          {/* Layer 3: Storage */}
          <div className="state-layer" style={{ borderLeftColor: '#E6522C' }}>
            <div className="state-layer-title" style={{ color: '#E6522C' }}>
              <span>🔥</span> Layer 3: Time Series Storage
            </div>
            <div className="state-layer-content">
              <div className="state-node" style={{ borderColor: '#E6522C', color: '#E6522C' }}>
                OTEL Gateway
              </div>
              <span style={{ fontSize: '2em', color: '#E6522C' }}>→</span>
              <div className="state-node" style={{ borderColor: '#E6522C', color: '#E6522C' }}>
                Prometheus (Remote Write)
              </div>
            </div>
            <div className="state-description">
              <strong>Process:</strong> Gateway sends metrics to Prometheus via Remote Write API
              <ul>
                <li>15-day retention</li>
                <li>TSDB storage</li>
                <li>PromQL query interface</li>
              </ul>
            </div>
          </div>

          <div className="state-arrow-down">↓</div>

          {/* Layer 4: Visualization */}
          <div className="state-layer" style={{ borderLeftColor: '#FF6B00' }}>
            <div className="state-layer-title" style={{ color: '#FF6B00' }}>
              <span>📈</span> Layer 4: Query & Visualization
            </div>
            <div className="state-layer-content">
              <div className="state-node" style={{ borderColor: '#2196F3', color: '#2196F3' }}>
                Smart Observe
              </div>
              <div className="state-node" style={{ borderColor: '#9C27B0', color: '#9C27B0' }}>
                MCP Query
              </div>
              <div className="state-node" style={{ borderColor: '#FF6B00', color: '#FF6B00' }}>
                Grafana
              </div>
            </div>
            <div className="state-description">
              <strong>Process:</strong> Services query Prometheus for metrics:
              <ul>
                <li><strong>Smart Observe:</strong> Metrics metadata, onboarding, cost tracking</li>
                <li><strong>MCP Query:</strong> AI-powered queries, anomaly detection, alerts</li>
                <li><strong>Grafana:</strong> Dashboards, visualizations, alerting</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Deployment Info */}
      <div className="deployment-info">
        <h2>🚀 Deployment Architecture</h2>
        <div className="deployment-grid">
          <div className="deployment-card">
            <h3>☸️ Kubernetes Cluster</h3>
            <ul>
              <li><strong>Namespace:</strong> observe-system</li>
              <li><strong>Nodes:</strong> k8s-master</li>
              <li><strong>Services:</strong> NodePort (30080-30083)</li>
              <li><strong>Volumes:</strong> PersistentVolumeClaims</li>
            </ul>
          </div>

          <div className="deployment-card">
            <h3>🐳 Container Platform</h3>
            <ul>
              <li><strong>Runtime:</strong> Docker</li>
              <li><strong>Registry:</strong> Local Registry</li>
              <li><strong>Base Images:</strong> Alpine, Node, Python, Go</li>
              <li><strong>Multi-stage:</strong> Builds for optimization</li>
            </ul>
          </div>

          <div className="deployment-card">
            <h3>🔒 Security</h3>
            <ul>
              <li><strong>Auth:</strong> JWT Token-based</li>
              <li><strong>RBAC:</strong> Kubernetes RBAC</li>
              <li><strong>Secrets:</strong> K8s Secrets (SMTP, DB)</li>
              <li><strong>Network:</strong> Pod-to-Pod encryption</li>
            </ul>
          </div>

          <div className="deployment-card">
            <h3>📦 Data Storage</h3>
            <ul>
              <li><strong>Metrics:</strong> Prometheus TSDB</li>
              <li><strong>Metadata:</strong> PostgreSQL 15</li>
              <li><strong>Persistence:</strong> PVC (50Gi/100Gi)</li>
              <li><strong>Retention:</strong> 15 days (metrics)</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Technology Legend */}
      <div className="tech-legend">
        <h2>🎨 Technology Legend</h2>
        <div className="legend-grid">
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#4CAF50' }}></div>
            <span>Go + Gin Framework</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#2196F3' }}></div>
            <span>React Frontend</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#9C27B0' }}></div>
            <span>Python + FastAPI</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#336791' }}></div>
            <span>PostgreSQL Database</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#E6522C' }}></div>
            <span>Prometheus TSDB</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#425CC7' }}></div>
            <span>OpenTelemetry</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SystemDiagram;
