import React, { useState, useEffect } from 'react';
import { getProjects, createProject, getTeams, deleteProject, regenerateToken, suspendProject, activateProject } from '../api';
import './ProjectOnboarding.css';

function ProjectOnboarding() {
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [newToken, setNewToken] = useState('');
  const [newProject, setNewProject] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    team_id: '',
    environment: 'production',
    created_by: 'admin@company.com'
  });

  useEffect(() => {
    fetchProjects();
    fetchTeams();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await getProjects();
      setProjects(response.data.projects || []);
    } catch (err) {
      setError('Failed to fetch projects');
    }
  };

  const fetchTeams = async () => {
    try {
      const response = await getTeams();
      setTeams(response.data.teams || []);
    } catch (err) {
      console.error('Failed to fetch teams:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await createProject(formData);

      setNewToken(response.data.token);
      setNewProject(response.data.project);
      setShowTokenModal(true);
      setSuccess('Project created successfully!');
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        team_id: '',
        environment: 'production',
        created_by: 'admin@company.com'
      });

      // Refresh project list
      fetchProjects();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateToken = async (projectId) => {
    if (!window.confirm('Are you sure you want to regenerate the token? The old token will be invalidated.')) {
      return;
    }

    try {
      const response = await regenerateToken(projectId);

      setNewToken(response.data.token);
      setNewProject(response.data.project);
      setShowTokenModal(true);
      setSuccess('Token regenerated successfully!');
    } catch (err) {
      setError('Failed to regenerate token');
    }
  };

  const handleSuspend = async (projectId) => {
    try {
      await suspendProject(projectId);
      setSuccess('Project suspended');
      fetchProjects();
    } catch (err) {
      setError('Failed to suspend project');
    }
  };

  const handleActivate = async (projectId) => {
    try {
      await activateProject(projectId);
      setSuccess('Project activated');
      fetchProjects();
    } catch (err) {
      setError('Failed to activate project');
    }
  };

  const handleDelete = async (projectId) => {
    if (!window.confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      return;
    }

    try {
      await deleteProject(projectId);
      setSuccess('Project deleted');
      fetchProjects();
    } catch (err) {
      setError('Failed to delete project');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setSuccess('Copied to clipboard!');
    setTimeout(() => setSuccess(''), 2000);
  };

  const generateCurlCommand = () => {
    if (!newProject || !newToken) return '';
    return `curl -u "${newProject.name}:${newToken}" -X POST http://localhost:30318/v1/metrics -H "Content-Type: application/json" -d '{"resourceMetrics":[]}'`;
  };

  const generatePythonCode = () => {
    if (!newProject || !newToken) return '';
    return `from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
import base64

# Your project credentials
project_name = "${newProject.name}"
api_token = "${newToken}"

# Create auth header
credentials = f"{project_name}:{api_token}"
auth_header = base64.b64encode(credentials.encode()).decode()

# Create exporter
exporter = OTLPMetricExporter(
    endpoint='http://localhost:30318/v1/metrics',
    headers={'Authorization': f'Basic {auth_header}'}
)`;
  };

  return (
    <div className="project-onboarding" style={{ paddingTop: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <div className="header">
        <h1>🚀 Project Onboarding</h1>
        <p>Onboard new projects and manage API tokens for metrics ingestion</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Create Project Form */}
      <div className="card">
        <h2>Create New Project</h2>
        <form onSubmit={handleSubmit} className="onboarding-form">
          <div className="form-group">
            <label>Project Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              placeholder="my-awesome-project"
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Production monitoring for my application"
              rows="3"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Team *</label>
              <select
                value={formData.team_id}
                onChange={(e) => setFormData({ ...formData, team_id: e.target.value })}
                required
              >
                <option value="">Select team</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Environment</label>
              <select
                value={formData.environment}
                onChange={(e) => setFormData({ ...formData, environment: e.target.value })}
              >
                <option value="development">Development</option>
                <option value="staging">Staging</option>
                <option value="production">Production</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating...' : 'Create Project & Generate Token'}
          </button>
        </form>
      </div>

      {/* Projects List */}
      <div className="card">
        <h2>Active Projects ({projects.length})</h2>
        <div className="projects-grid">
          {projects.map((project) => (
            <div key={project.id} className={`project-card ${project.status}`}>
              <div className="project-header">
                <h3>{project.name}</h3>
                <span className={`badge badge-${project.status}`}>{project.status}</span>
              </div>
              
              <p className="project-description">{project.description}</p>
              
              <div className="project-details">
                <div><strong>Environment:</strong> {project.environment}</div>
                <div><strong>Team ID:</strong> {project.team_id}</div>
                <div><strong>Created:</strong> {new Date(project.created_at).toLocaleDateString()}</div>
              </div>

              <div className="project-actions">
                <button
                  onClick={() => handleRegenerateToken(project.id)}
                  className="btn btn-sm btn-warning"
                >
                  🔄 Regenerate Token
                </button>
                
                {project.status === 'active' ? (
                  <button
                    onClick={() => handleSuspend(project.id)}
                    className="btn btn-sm btn-secondary"
                  >
                    ⏸️ Suspend
                  </button>
                ) : (
                  <button
                    onClick={() => handleActivate(project.id)}
                    className="btn btn-sm btn-success"
                  >
                    ▶️ Activate
                  </button>
                )}
                
                <button
                  onClick={() => handleDelete(project.id)}
                  className="btn btn-sm btn-danger"
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Token Modal */}
      {showTokenModal && (
        <div className="modal-overlay" onClick={() => setShowTokenModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🔑 API Token Generated</h2>
              <button onClick={() => setShowTokenModal(false)} className="close-btn">×</button>
            </div>
            
            <div className="modal-body">
              <div className="warning-box">
                <strong>⚠️ IMPORTANT:</strong> Save this token now! It will not be shown again.
              </div>

              <div className="token-display">
                <label>Project Name:</label>
                <div className="code-block">
                  {newProject?.name}
                  <button onClick={() => copyToClipboard(newProject?.name)} className="copy-btn">
                    📋 Copy
                  </button>
                </div>

                <label>API Token:</label>
                <div className="code-block">
                  <code>{newToken}</code>
                  <button onClick={() => copyToClipboard(newToken)} className="copy-btn">
                    📋 Copy
                  </button>
                </div>
              </div>

              <div className="usage-examples">
                <h3>Usage Examples</h3>
                
                <div className="example">
                  <label>curl Command:</label>
                  <div className="code-block">
                    <pre>{generateCurlCommand()}</pre>
                    <button onClick={() => copyToClipboard(generateCurlCommand())} className="copy-btn">
                      📋 Copy
                    </button>
                  </div>
                </div>

                <div className="example">
                  <label>Python Code:</label>
                  <div className="code-block">
                    <pre>{generatePythonCode()}</pre>
                    <button onClick={() => copyToClipboard(generatePythonCode())} className="copy-btn">
                      📋 Copy
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button onClick={() => setShowTokenModal(false)} className="btn btn-primary">
                I've Saved the Token
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectOnboarding;
