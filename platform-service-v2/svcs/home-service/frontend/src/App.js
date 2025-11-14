import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import ServiceCatalog from './pages/ServiceCatalog';
import SystemDiagram from './pages/SystemDiagram';

function App() {
  const isAuthenticated = () => {
    return localStorage.getItem('token') !== null;
  };

  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route 
            path="/services" 
            element={
              isAuthenticated() ? <ServiceCatalog /> : <Navigate to="/login" />
            } 
          />
          {/* System Diagram - accessible directly via /system-diagram */}
          <Route 
            path="/system-diagram" 
            element={<SystemDiagram />} 
          />
          <Route path="/" element={<Navigate to="/services" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
