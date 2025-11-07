import React from 'react';
import { Link } from 'react-router-dom';

function Header({ user, onLogout }) {
  return (
    <div className="header">
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '30px' }}>
          <h1>📊 Metrics Platform</h1>
          <nav style={{ display: 'flex', gap: '20px' }}>
            <Link to="/services" style={{ color: 'white', textDecoration: 'none', fontWeight: '500' }}>
              Services
            </Link>
            <Link to="/smart-observe" style={{ color: 'white', textDecoration: 'none', fontWeight: '500' }}>
              Smart Observe
            </Link>
            <Link to="/mcp-query" style={{ color: 'white', textDecoration: 'none', fontWeight: '500' }}>
              MCP Query
            </Link>
          </nav>
        </div>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span>Welcome, {user.username}</span>
            <button className="btn btn-danger" onClick={onLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Header;
