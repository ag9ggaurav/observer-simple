import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import McpQuery from './pages/McpQuery';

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
    return (
      <div style={{ padding: '50px', textAlign: 'center' }}>
        <h2>Authentication Required</h2>
        <p>Please login at the Home Service to access MCP Query</p>
        <a href="http://localhost:3000/login" style={{ color: '#007bff' }}>
          Go to Login
        </a>
      </div>
    );
  }

  return (
    <Router>
      <div className="App">
        <Header />
        <Routes>
          <Route path="/mcp-query" element={<McpQuery />} />
          <Route path="/" element={<Navigate to="/mcp-query" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
