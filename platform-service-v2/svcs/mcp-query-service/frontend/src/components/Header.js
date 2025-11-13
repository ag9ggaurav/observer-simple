import React from 'react';
import { Link } from 'react-router-dom';

function Header() {
  const getHomeServiceUrl = () => {
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    return `${protocol}//${hostname}:30080`;
  };

  const getSmartObserveUrl = () => {
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    return `${protocol}//${hostname}:30081`;
  };

  const handleNavigation = (url) => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
      const fullUrl = new URL(url);
      fullUrl.searchParams.set('token', token);
      fullUrl.searchParams.set('user', encodeURIComponent(user));
      window.location.href = fullUrl.toString();
    } else {
      window.location.href = url;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    const homeServiceUrl = getHomeServiceUrl();
    window.location.href = `${homeServiceUrl}/login`;
  };

  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;

  return (
    <div className="header">
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '30px' }}>
          <h1>🤖 MCP Query</h1>
          <nav style={{ display: 'flex', gap: '20px' }}>
            <a 
              href="#" 
              onClick={(e) => { e.preventDefault(); handleNavigation(`${getHomeServiceUrl()}/services`); }}
              style={{ color: 'white', textDecoration: 'none', fontWeight: '500' }}
            >
              🏠 Home
            </a>
            <a 
              href="#" 
              onClick={(e) => { e.preventDefault(); handleNavigation(getSmartObserveUrl()); }}
              style={{ color: 'white', textDecoration: 'none', fontWeight: '500' }}
            >
              Smart Observe
            </a>
            <Link to="/" style={{ color: 'white', textDecoration: 'none', fontWeight: '500' }}>
              MCP Query
            </Link>
          </nav>
        </div>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span>Welcome, {user.username}</span>
            <button className="btn btn-danger" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Header;
