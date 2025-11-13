import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMetrics } from '../api';
import './SmartObserve.css';

function SmartObserve() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    activeMetrics: 0,
    pendingMetrics: 0,
    totalCost: 0,
    whitelistedMetrics: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetricsStats();
    
    // Poll for updates every 5 seconds to catch status changes
    const interval = setInterval(() => {
      fetchMetricsStats();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const fetchMetricsStats = async () => {
    try {
      const response = await getMetrics();
      const metrics = response.data.metrics || [];

      // Calculate stats
      const active = metrics.filter(m => m.status === 'active').length;
      const pending = metrics.filter(m => m.status === 'pending').length;
      const whitelisted = metrics.filter(m => m.status === 'active').length; // active = whitelisted
      const totalCost = metrics
        .filter(m => m.status === 'active')
        .reduce((sum, m) => sum + (m.cost_estimate || 0), 0);

      setStats({
        activeMetrics: active,
        pendingMetrics: pending,
        totalCost: totalCost,
        whitelistedMetrics: whitelisted
      });
    } catch (error) {
      console.error('Failed to fetch metrics stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      id: 'onboard',
      title: 'Onboard New Metric',
      description: 'Submit new custom metrics for approval with cost analysis',
      icon: '➕',
      color: '#0066CC',
      path: '/metrics-onboarding'
    },
    {
      id: 'projects',
      title: 'Projects',
      description: 'Onboard projects and manage API tokens for authentication',
      icon: '🔑',
      color: '#7C3AED',
      path: '/projects'
    },
    {
      id: 'metrics-list',
      title: 'Metrics List',
      description: 'View, manage, and delete existing metrics',
      icon: '📋',
      color: '#009CDE',
      path: '/metrics-list'
    },
    {
      id: 'analytics',
      title: 'Metrics Analytics',
      description: 'View metrics usage, cost trends, and insights',
      icon: '📈',
      color: '#00A4E4',
      path: null,
      comingSoon: true
    },
    {
      id: 'governance',
      title: 'Governance Policies',
      description: 'Configure naming conventions and approval workflows',
      icon: '⚙️',
      color: '#0070BA',
      path: null,
      comingSoon: true
    }
  ];

  const displayStats = [
    { label: 'Active Metrics', value: stats.activeMetrics.toString(), color: '#0066CC' },
    { label: 'Pending Approval', value: stats.pendingMetrics.toString(), color: '#FF9900' },
    { label: 'Total Cost/Month', value: `$${stats.totalCost.toFixed(2)}`, color: '#009CDE' },
    { label: 'Whitelisted', value: stats.whitelistedMetrics.toString(), color: '#00A4E4' }
  ];

  return (
    <div className="smart-observe" style={{ paddingTop: '20px' }}>
      <div className="observe-header">
        <div>
          <button className="back-button" onClick={() => {
            const protocol = window.location.protocol;
            const hostname = window.location.hostname;
            const token = localStorage.getItem('token');
            const user = localStorage.getItem('user');
            window.location.href = `${protocol}//${hostname}:30080/services?token=${token}&user=${encodeURIComponent(user)}`;
          }}>
            ← Back to Services
          </button>
          <button 
            className="refresh-button" 
            onClick={() => {
              setLoading(true);
              fetchMetricsStats();
            }}
            style={{
              padding: '8px 16px',
              backgroundColor: '#0066CC',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            🔄 Refresh
          </button>
        </div>
        <div className="header-content">
          <div className="observe-icon">📊</div>
          <div>
            <h1>Smart Observe</h1>
            <p className="observe-subtitle">Intelligent Metrics Onboarding & Observability Platform</p>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        {displayStats.map((stat) => (
          <div key={stat.label} className="stat-card" style={{ borderLeftColor: stat.color }}>
            <div className="stat-value" style={{ color: stat.color }}>
              {loading ? '...' : stat.value}
            </div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="features-section">
        <h2>Quick Actions</h2>
        <div className="features-grid">
          {features.map((feature) => (
            <div
              key={feature.id}
              className={`feature-card ${feature.comingSoon ? 'inactive' : 'active'}`}
              onClick={() => !feature.comingSoon && feature.path && navigate(feature.path)}
              style={{ borderTopColor: feature.color }}
            >
              <div className="feature-icon" style={{ backgroundColor: feature.color }}>
                {feature.icon}
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              {feature.comingSoon && (
                <div className="coming-soon-badge">Coming Soon</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="info-section">
        <div className="info-card">
          <h3>🎯 How It Works</h3>
          <ol>
            <li>Submit your metric through the onboarding form</li>
            <li>System calculates estimated cost based on cardinality</li>
            <li>Metric enters pending approval state</li>
            <li>Once approved, syncer automatically whitelists in OTel</li>
            <li>Start sending metrics - they're now accepted!</li>
          </ol>
        </div>

        <div className="info-card">
          <h3>💰 Cost Model</h3>
          <div style={{ marginBottom: '15px' }}>
            <strong>Pricing Formula:</strong>
            <div style={{ backgroundColor: '#f5f5f5', padding: '10px', borderRadius: '4px', marginTop: '5px', fontFamily: 'monospace' }}>
              Cost = (Cardinality / 100) × $0.36
            </div>
          </div>
          <table className="cost-table">
            <thead>
              <tr>
                <th>Cardinality</th>
                <th>Calculation</th>
                <th>Monthly Cost</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>100</td>
                <td>(100 / 100) × $0.36</td>
                <td>$0.36</td>
              </tr>
              <tr>
                <td>1,000</td>
                <td>(1,000 / 100) × $0.36</td>
                <td>$3.60</td>
              </tr>
              <tr>
                <td>10,000</td>
                <td>(10,000 / 100) × $0.36</td>
                <td>$36.00</td>
              </tr>
              <tr>
                <td>100,000</td>
                <td>(100,000 / 100) × $0.36</td>
                <td>$360.00</td>
              </tr>
              <tr>
                <td>70,000,000</td>
                <td>(70M / 100) × $0.36</td>
                <td>$252,000</td>
              </tr>
            </tbody>
          </table>
          <small style={{ display: 'block', marginTop: '10px', color: '#7f8c8d' }}>
            💡 Rate: $0.36 per 100 custom metrics
          </small>
        </div>
      </div>
    </div>
  );
}

export default SmartObserve;
