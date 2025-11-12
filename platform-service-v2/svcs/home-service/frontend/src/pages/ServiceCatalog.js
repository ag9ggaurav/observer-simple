import React, { useEffect, useState } from 'react';
import { getServices } from '../api';
import './ServiceCatalog.css';

function ServiceCatalog() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      const response = await getServices();
      setServices(response.data.services || []);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching services:', err);
      setError('Failed to load services');
      setLoading(false);
    }
  };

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

  if (loading) {
    return (
      <div className="service-catalog">
        <div className="catalog-header">
          <img src="/gruve-logo.svg" alt="Gruve" className="brand-logo" />
          <h1>Infra Services</h1>
          <p className="catalog-subtitle">Loading services...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="service-catalog">
        <div className="catalog-header">
          <img src="/gruve-logo.svg" alt="Gruve" className="brand-logo" />
          <h1>Infra Services</h1>
          <p className="catalog-subtitle" style={{ color: 'red' }}>{error}</p>
        </div>
      </div>
    );
  }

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
