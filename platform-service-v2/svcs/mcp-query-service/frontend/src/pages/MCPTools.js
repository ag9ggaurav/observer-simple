import React, { useState, useEffect } from 'react';
import { getMCPInfo, listMCPResources, listMCPTools, callMCPTool } from '../api';
import './MCPTools.css';

function MCPTools() {
  const [serverInfo, setServerInfo] = useState(null);
  const [resources, setResources] = useState([]);
  const [tools, setTools] = useState([]);
  const [selectedTool, setSelectedTool] = useState(null);
  const [toolInput, setToolInput] = useState('{}');
  const [toolOutput, setToolOutput] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('tools');

  useEffect(() => {
    loadMCPInfo();
  }, []);

  const loadMCPInfo = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load server info
      const infoResponse = await getMCPInfo();
      setServerInfo(infoResponse.data);

      // Load resources and tools
      const [resourcesRes, toolsRes] = await Promise.all([
        listMCPResources(),
        listMCPTools()
      ]);

      setResources(resourcesRes.data.result.resources || []);
      setTools(toolsRes.data.result.tools || []);
    } catch (err) {
      setError('Failed to load MCP server info: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToolSelect = (tool) => {
    setSelectedTool(tool);
    setToolOutput(null);
    
    // Generate example input based on tool schema
    const exampleInput = generateExampleInput(tool);
    setToolInput(JSON.stringify(exampleInput, null, 2));
  };

  const generateExampleInput = (tool) => {
    if (!tool.inputSchema || !tool.inputSchema.properties) return {};
    
    const example = {};
    const props = tool.inputSchema.properties;
    
    // Generate example values based on tool
    if (tool.name === 'query_metrics') {
      return { query: 'up' };
    } else if (tool.name === 'detect_anomalies') {
      return {
        metric: 'node_cpu_seconds_total',
        algorithm: 'isolation_forest',
        sensitivity: 0.1
      };
    } else if (tool.name === 'create_alert') {
      return {
        name: 'High CPU Alert',
        metric: 'node_cpu_utilisation',
        condition: {
          type: 'threshold',
          operator: '>',
          value: 0.8
        },
        severity: 'warning'
      };
    } else if (tool.name === 'list_alerts') {
      return { status: 'all' };
    } else if (tool.name === 'check_alert') {
      return { alert_id: '1' };
    }
    
    // Generic example generation
    Object.keys(props).forEach(key => {
      const prop = props[key];
      if (prop.type === 'string') {
        example[key] = prop.enum ? prop.enum[0] : 'example';
      } else if (prop.type === 'number') {
        example[key] = 0.5;
      } else if (prop.type === 'object') {
        example[key] = {};
      }
    });
    
    return example;
  };

  const handleExecuteTool = async () => {
    if (!selectedTool) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const args = JSON.parse(toolInput);
      const response = await callMCPTool(selectedTool.name, args);
      
      setToolOutput(response.data);
    } catch (err) {
      setError('Tool execution failed: ' + err.message);
      setToolOutput(null);
    } finally {
      setLoading(false);
    }
  };

  const renderServerInfo = () => {
    if (!serverInfo) return null;

    return (
      <div className="info-card">
        <h3>🤖 MCP Server Information</h3>
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Server Name:</span>
            <span className="info-value">{serverInfo.name}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Version:</span>
            <span className="info-value">{serverInfo.version}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Protocol:</span>
            <span className="info-value">{serverInfo.protocol_version}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Capabilities:</span>
            <div className="capabilities-list">
              {serverInfo.capabilities && Object.keys(serverInfo.capabilities).map(cap => (
                <span key={cap} className="capability-badge">
                  {cap}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderResources = () => {
    return (
      <div className="resources-section">
        <h3>📦 MCP Resources</h3>
        <p className="section-description">
          Resources represent read-only data sources that AI assistants can access.
        </p>
        <div className="resources-list">
          {resources.map((resource, idx) => (
            <div key={idx} className="resource-card">
              <div className="resource-header">
                <span className="resource-uri">{resource.uri}</span>
                {resource.mimeType && (
                  <span className="resource-mime">{resource.mimeType}</span>
                )}
              </div>
              {resource.name && (
                <div className="resource-name">{resource.name}</div>
              )}
              {resource.description && (
                <div className="resource-description">{resource.description}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTools = () => {
    return (
      <div className="tools-section">
        <h3>🔧 MCP Tools</h3>
        <p className="section-description">
          Tools allow AI assistants to execute actions on your observability platform.
        </p>
        <div className="tools-grid">
          <div className="tools-list">
            {tools.map((tool, idx) => (
              <div
                key={idx}
                className={`tool-item ${selectedTool?.name === tool.name ? 'selected' : ''}`}
                onClick={() => handleToolSelect(tool)}
              >
                <div className="tool-name">{tool.name}</div>
                <div className="tool-description">{tool.description}</div>
              </div>
            ))}
          </div>
          
          {selectedTool && (
            <div className="tool-executor">
              <div className="executor-header">
                <h4>{selectedTool.name}</h4>
                <button 
                  className="execute-btn"
                  onClick={handleExecuteTool}
                  disabled={loading}
                >
                  {loading ? '⏳ Running...' : '▶️ Execute Tool'}
                </button>
              </div>
              
              <div className="tool-schema">
                <h5>Input Schema:</h5>
                <pre>{JSON.stringify(selectedTool.inputSchema, null, 2)}</pre>
              </div>

              <div className="tool-input">
                <h5>Tool Arguments:</h5>
                <textarea
                  value={toolInput}
                  onChange={(e) => setToolInput(e.target.value)}
                  placeholder="Enter JSON arguments"
                  rows={10}
                />
              </div>

              {toolOutput && (
                <div className="tool-output">
                  <h5>Tool Output:</h5>
                  <pre className="output-json">
                    {JSON.stringify(toolOutput, null, 2)}
                  </pre>
                </div>
              )}

              {error && (
                <div className="tool-error">
                  <strong>Error:</strong> {error}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mcp-tools-page">
      <div className="page-header">
        <h1>🤖 Model Context Protocol (MCP)</h1>
        <p className="page-subtitle">
          Expose observability data and tools to AI assistants via standardized MCP protocol
        </p>
      </div>

      {renderServerInfo()}

      <div className="mcp-tabs">
        <button
          className={`mcp-tab ${activeTab === 'tools' ? 'active' : ''}`}
          onClick={() => setActiveTab('tools')}
        >
          🔧 Tools
        </button>
        <button
          className={`mcp-tab ${activeTab === 'resources' ? 'active' : ''}`}
          onClick={() => setActiveTab('resources')}
        >
          📦 Resources
        </button>
      </div>

      <div className="mcp-content">
        {loading && !serverInfo && (
          <div className="loading-state">Loading MCP server...</div>
        )}
        
        {activeTab === 'tools' && renderTools()}
        {activeTab === 'resources' && renderResources()}
      </div>
    </div>
  );
}

export default MCPTools;
