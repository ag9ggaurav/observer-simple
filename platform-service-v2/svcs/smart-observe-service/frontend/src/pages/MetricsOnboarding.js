import React, { useState, useEffect } from 'react';
import { createMetric, getTeams, getServices, calculateCost } from '../api';
import { useNavigate } from 'react-router-dom';

function MetricsOnboarding() {
  const navigate = useNavigate();
  const [teams, setTeams] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [showCost, setShowCost] = useState(false);
  const [costData, setCostData] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'counter',
    unit: '',
    dimensions: {},
    estimated_data_rate: 100,
    team_id: '',
    service_id: '',
  });

  const [dimensions, setDimensions] = useState([{ key: '', value: '' }]);

  useEffect(() => {
    fetchTeamsAndServices();
  }, []);

  const fetchTeamsAndServices = async () => {
    try {
      const [teamsRes, servicesRes] = await Promise.all([
        getTeams(),
        getServices(),
      ]);
      
      console.log('Teams fetched:', teamsRes.data.teams);
      console.log('Services fetched:', servicesRes.data.services);
      
      setTeams(teamsRes.data.teams || []);
      setServices(servicesRes.data.services || []);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load teams and services. Please refresh the page.');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (error && name === 'name') {
      setError('');
    }
  };

  const validateMetricName = (name) => {
    // Must start with one of the required prefixes
    const validPrefixes = ['custom_', 'application_', 'business_', 'platform_'];
    const hasValidPrefix = validPrefixes.some(prefix => name.startsWith(prefix));
    
    if (!hasValidPrefix) {
      return 'Metric name must start with: custom_, application_, business_, or platform_';
    }
    
    // Check pattern: only lowercase letters, numbers, underscores after prefix
    const pattern = /^(custom|application|business|platform)_[a-z0-9_]+$/;
    if (!pattern.test(name)) {
      return 'Metric name can only contain lowercase letters, numbers, and underscores after the prefix';
    }
    
    return null;
  };

  const handleDimensionChange = (index, field, value) => {
    const newDimensions = [...dimensions];
    newDimensions[index][field] = value;
    setDimensions(newDimensions);

    // Update formData
    const dimensionsObj = {};
    newDimensions.forEach(dim => {
      if (dim.key && dim.value) {
        dimensionsObj[dim.key] = dim.value;
      }
    });
    setFormData(prev => ({ ...prev, dimensions: dimensionsObj }));
  };

  const addDimension = () => {
    setDimensions([...dimensions, { key: '', value: '' }]);
  };

  const removeDimension = (index) => {
    const newDimensions = dimensions.filter((_, i) => i !== index);
    setDimensions(newDimensions);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    console.log('Form submitted with data:', formData);
    
    // Validate metric name before submission
    const nameError = validateMetricName(formData.name);
    if (nameError) {
      setError(nameError);
      console.error('Validation error:', nameError);
      return;
    }
    
    setLoading(true);

    try {
      console.log('Creating metric...');
      const response = await createMetric(formData);
      console.log('Create metric response:', response);
      
      setSuccess('Metric created successfully!');
      
      // Calculate cost
      const metricId = response.data.id || response.data.ID;
      console.log('Calculating cost for metric:', metricId);
      
      const costRes = await calculateCost(metricId);
      console.log('Cost calculation response:', costRes);
      
      setCostData(costRes.data);
      setShowCost(true);

      // Reset form after 3 seconds
      setTimeout(() => {
        navigate('/smart-observe/metrics');
      }, 3000);
    } catch (err) {
      console.error('Error submitting metric:', err);
      console.error('Error response:', err.response);
      setError(err.response?.data?.error || err.message || 'Failed to create metric');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <button className="back-button" onClick={() => navigate('/smart-observe')}>
        ← Back to Smart Observe
      </button>

      <h2 style={{ marginBottom: '30px', marginTop: '20px' }}>Onboard New Metric</h2>

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Metric Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="e.g., custom_api_requests_total"
              required
              style={{
                borderColor: formData.name && validateMetricName(formData.name) ? '#e74c3c' : undefined
              }}
            />
            <small style={{ color: '#7f8c8d', fontSize: '12px' }}>
              Must start with: <strong>custom_</strong>, <strong>application_</strong>, <strong>business_</strong>, or <strong>platform_</strong>
              <br />
              Only lowercase letters, numbers, and underscores allowed
            </small>
            {formData.name && validateMetricName(formData.name) && (
              <div style={{ color: '#e74c3c', fontSize: '13px', marginTop: '5px' }}>
                ⚠️ {validateMetricName(formData.name)}
              </div>
            )}
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Describe what this metric measures"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group">
              <label>Type *</label>
              <select name="type" value={formData.type} onChange={handleInputChange} required>
                <option value="counter">Counter</option>
                <option value="gauge">Gauge</option>
                <option value="histogram">Histogram</option>
                <option value="summary">Summary</option>
              </select>
            </div>

            <div className="form-group">
              <label>Unit</label>
              <input
                type="text"
                name="unit"
                value={formData.unit}
                onChange={handleInputChange}
                placeholder="e.g., requests, bytes, seconds"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Dimensions / Labels</label>
            {dimensions.map((dim, index) => (
              <div key={index} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                <input
                  type="text"
                  value={dim.key}
                  onChange={(e) => handleDimensionChange(index, 'key', e.target.value)}
                  placeholder="Dimension name (e.g., endpoint)"
                  style={{ flex: 1 }}
                />
                <input
                  type="text"
                  value={dim.value}
                  onChange={(e) => handleDimensionChange(index, 'value', e.target.value)}
                  placeholder="Example value"
                  style={{ flex: 1 }}
                />
                {dimensions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeDimension(index)}
                    className="btn btn-danger"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={addDimension} className="btn btn-primary">
              Add Dimension
            </button>
          </div>

          <div className="form-group">
            <label>Estimated Data Rate (events/second) *</label>
            <input
              type="number"
              name="estimated_data_rate"
              value={formData.estimated_data_rate}
              onChange={handleInputChange}
              min="1"
              required
            />
            <small style={{ color: '#7f8c8d', fontSize: '12px' }}>
              How many data points per second will this metric generate?
            </small>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group">
              <label>Team *</label>
              <select name="team_id" value={formData.team_id} onChange={handleInputChange} required>
                <option value="">Select team</option>
                {teams.map(team => (
                  <option key={team.id} value={team.id}>{team.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Service *</label>
              <select name="service_id" value={formData.service_id} onChange={handleInputChange} required>
                <option value="">Select service</option>
                {services.map(service => (
                  <option key={service.id} value={service.id}>{service.name}</option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-success" disabled={loading} style={{ marginRight: '10px' }}>
            {loading ? 'Submitting...' : 'Submit Metric'}
          </button>
          <button type="button" onClick={() => navigate('/metrics')} className="btn">
            Cancel
          </button>
        </form>
      </div>

      {showCost && costData && (
        <div className="cost-display">
          <h3>💰 Cost Estimate</h3>
          <div className="cost-amount">${costData.estimated_cost_usd?.toFixed(2)}/month</div>
          <p style={{ opacity: 0.9 }}>Metric: {costData.metric_name}</p>
          <div className="cost-breakdown">
            <div className="cost-item">
              <div className="cost-item-label">Ingestion</div>
              <div className="cost-item-value">${costData.breakdown?.ingestion_cost?.toFixed(2)}</div>
            </div>
            <div className="cost-item">
              <div className="cost-item-label">Storage</div>
              <div className="cost-item-value">${costData.breakdown?.storage_cost?.toFixed(2)}</div>
            </div>
            <div className="cost-item">
              <div className="cost-item-label">Querying</div>
              <div className="cost-item-value">${costData.breakdown?.query_cost?.toFixed(2)}</div>
            </div>
          </div>
          <p style={{ marginTop: '15px', fontSize: '12px', opacity: 0.8 }}>
            Cardinality: {costData.cardinality} | Data Rate: {costData.data_rate} events/sec
          </p>
        </div>
      )}
    </div>
  );
}

export default MetricsOnboarding;
