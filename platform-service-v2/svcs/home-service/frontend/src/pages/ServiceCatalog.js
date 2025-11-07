import React from 'react';
import './ServiceCatalog.css';

function ServiceCatalog() {

  const services = [
    {
      id: 'smart-observe',
      name: 'Smart Observe',
      description: 'Intelligent metrics onboarding and observability platform',
      icon: '📊',
      color: '#0066CC',
      url: 'http://localhost:3001',
      active: true
    },
    {
      id: 'grafana',
      name: 'Grafana',
      description: 'Metrics visualization and dashboard management',
      icon: '📈',
      color: '#FF6B00',
      url: process.env.REACT_APP_GRAFANA_URL || 'http://localhost:3000',
      active: true,
      external: true
    },
    {
      id: 'mcp-query',
      name: 'MCP Query',
      description: 'AI-powered metrics querying and threshold monitoring',
      icon: '🤖',
      color: '#9333EA',
      url: 'http://localhost:3002',
      active: true
    }
  ];

  const handleServiceClick = (service) => {
    if (service.active && service.url) {
      // Get token from localStorage and pass it to the service
      const token = localStorage.getItem('token');
      const user = localStorage.getItem('user');
      
      if (token && user) {
        // Pass token and user as URL parameters
        const url = new URL(service.url);
        url.searchParams.set('token', token);
        url.searchParams.set('user', encodeURIComponent(user));
        window.location.href = url.toString();
      } else {
        // No token, just navigate
        window.location.href = service.url;
      }
    }
  };

  return (
    <div className="service-catalog">
      <div className="catalog-header">
        <img src="/gruve-logo.svg" alt="Gruve" className="brand-logo" />
        <h1>Infra Services</h1>
        <p className="catalog-subtitle">Select a service to get started</p>
      </div>

      <div className="services-grid">
        {services.map((service) => (
          <div
            key={service.id}
            className={`service-card ${service.active ? 'active' : 'inactive'}`}
            onClick={() => handleServiceClick(service)}
            style={{ borderTopColor: service.color }}
          >
            <div className="service-icon" style={{ backgroundColor: service.color }}>
              {service.icon}
            </div>
            <h3 className="service-name">{service.name}</h3>
            <p className="service-description">{service.description}</p>
            {!service.active && (
              <div className="coming-soon-badge">Coming Soon</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default ServiceCatalog;
