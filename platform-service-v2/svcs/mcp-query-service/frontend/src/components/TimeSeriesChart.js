import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  ReferenceLine
} from 'recharts';
import { format } from 'date-fns';
import './TimeSeriesChart.css';

function TimeSeriesChart({ data, anomalyIndices = [], title = 'Time Series Data' }) {
  // Transform data for recharts
  const chartData = data.map((point, idx) => ({
    index: idx,
    timestamp: point.timestamp,
    value: parseFloat(point.value),
    isAnomaly: anomalyIndices.includes(idx)
  }));

  // Separate normal and anomaly points
  const normalPoints = chartData.filter(p => !p.isAnomaly);
  const anomalyPoints = chartData.filter(p => p.isAnomaly);

  const formatTimestamp = (timestamp) => {
    try {
      const date = new Date(timestamp * 1000);
      return format(date, 'HH:mm:ss');
    } catch (e) {
      return timestamp;
    }
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="custom-tooltip">
          <p className="tooltip-time">{formatTimestamp(data.timestamp)}</p>
          <p className="tooltip-value">Value: {data.value.toFixed(4)}</p>
          {data.isAnomaly && <p className="tooltip-anomaly">⚠️ Anomaly Detected</p>}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="timeseries-chart-container">
      <h3 className="chart-title">{title}</h3>
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis 
            dataKey="index" 
            label={{ value: 'Time Index', position: 'insideBottom', offset: -5 }}
          />
          <YAxis 
            label={{ value: 'Value', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke="#8884d8" 
            strokeWidth={2}
            dot={false}
            name="Metric Value"
          />
          {anomalyPoints.map((point, idx) => (
            <ReferenceLine
              key={idx}
              x={point.index}
              stroke="red"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      
      {anomalyPoints.length > 0 && (
        <ResponsiveContainer width="100%" height={100}>
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="index" hide />
            <YAxis dataKey="value" hide />
            <Tooltip content={<CustomTooltip />} />
            <Scatter 
              data={anomalyPoints} 
              fill="red" 
              name="Anomalies"
            />
          </ScatterChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default TimeSeriesChart;
