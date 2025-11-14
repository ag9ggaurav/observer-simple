import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import Header from './components/Header';
import QueryInterface from './pages/QueryInterface';
import AnomalyDashboard from './pages/AnomalyDashboard';
import AlertManager from './pages/AlertManager';
import MCPTools from './pages/MCPTools';
import './App.css';

function TabNavigation() {
  const location = useLocation();

  const tabs = [
    { path: '/', label: '🔍 Query Interface', exact: true },
    { path: '/anomaly', label: '📊 Anomaly Detection' },
    { path: '/alerts', label: '🚨 Alert Manager' },
    { path: '/mcp', label: '🤖 MCP Tools' }
  ];

  const isActive = (tab) => {
    if (tab.exact) {
      return location.pathname === tab.path;
    }
    return location.pathname.startsWith(tab.path);
  };

  return (
    <nav className="tab-navigation">
      <div className="tabs-container">
        {tabs.map((tab) => (
          <Link
            key={tab.path}
            to={tab.path}
            className={`tab-link ${isActive(tab) ? 'active' : ''}`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function App() {
  useEffect(() => {
    // Check for token in URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const user = urlParams.get('user');
    
    if (token && user) {
      // Store token and user in localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', decodeURIComponent(user));
      
      // Remove token from URL for security
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const isAuthenticated = () => {
    return localStorage.getItem('token') !== null;
  };

  if (!isAuthenticated()) {
    // Determine the home service URL based on environment
    const homeServiceUrl = process.env.REACT_APP_HOME_SERVICE_URL || 
                          window.location.protocol + '//' + window.location.hostname + ':30080';
    
    return (
      <div style={{ padding: '50px', textAlign: 'center' }}>
        <h2>Authentication Required</h2>
        <p>Please login at the Home Service to access MCP Query</p>
        <a href={`${homeServiceUrl}/login`} style={{ color: '#007bff' }}>
          Go to Login
        </a>
      </div>
    );
  }

  return (
    <Router>
      <div className="App">
        <Header />
        <TabNavigation />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<QueryInterface />} />
            <Route path="/anomaly" element={<AnomalyDashboard />} />
            <Route path="/alerts" element={<AlertManager />} />
            <Route path="/mcp" element={<MCPTools />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
