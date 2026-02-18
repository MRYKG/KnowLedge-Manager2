import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BotMonitor = ({ botId }) => {
  const [botStatus, setBotStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/v1/recall/${botId}/status`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setBotStatus(response.data.data);
      } catch (error) {
        console.error('Error fetching bot status:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 10000); // Poll every 10s

    return () => clearInterval(interval);
  }, [botId]);

  const endInterview = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/v1/recall/${botId}/end`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Bot is leaving the meeting');
    } catch (error) {
      alert('Error ending interview');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      created: 'bg-gray-500',
      joining: 'bg-yellow-500',
      in_meeting: 'bg-green-500',
      recording: 'bg-blue-500',
      leaving: 'bg-orange-500',
      completed: 'bg-green-700',
      failed: 'bg-red-500'
    };
    return colors[status] || 'bg-gray-500';
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Bot Monitor</h2>
        <span className={`px-4 py-2 rounded-full text-white ${getStatusColor(botStatus?.status)}`}>
          {botStatus?.status?.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-gray-50 rounded">
          <p className="text-sm text-gray-600">Bot ID</p>
          <p className="font-mono text-sm">{botStatus?.botId}</p>
        </div>
        <div className="p-4 bg-gray-50 rounded">
          <p className="text-sm text-gray-600">Candidate</p>
          <p className="font-medium">{botStatus?.candidateEmail}</p>
        </div>
        <div className="p-4 bg-gray-50 rounded">
          <p className="text-sm text-gray-600">Meeting URL</p>
          <a href={botStatus?.meetingUrl} target="_blank" rel="noopener noreferrer" 
             className="text-blue-600 text-sm truncate block">
            {botStatus?.meetingUrl}
          </a>
        </div>
        <div className="p-4 bg-gray-50 rounded">
          <p className="text-sm text-gray-600">Created At</p>
          <p className="text-sm">{new Date(botStatus?.createdAt).toLocaleString()}</p>
        </div>
      </div>

      {botStatus?.recording && (
        <div className="mb-6 p-4 bg-blue-50 rounded">
          <h3 className="font-semibold mb-2">Recording Available</h3>
          <div className="space-y-2">
            {botStatus.recording.videoUrl && (
              <a href={botStatus.recording.videoUrl} target="_blank" rel="noopener noreferrer"
                 className="block text-blue-600 text-sm">
                📹 Download Video
              </a>
            )}
            {botStatus.recording.audioUrl && (
              <a href={botStatus.recording.audioUrl} target="_blank" rel="noopener noreferrer"
                 className="block text-blue-600 text-sm">
                🎵 Download Audio
              </a>
            )}
            <p className="text-sm text-gray-600">
              Duration: {Math.floor(botStatus.recording.duration / 60)} minutes
            </p>
          </div>
        </div>
      )}

      {botStatus?.analysis && (
        <div className="mb-6 p-4 bg-green-50 rounded">
          <h3 className="font-semibold mb-2">Analysis Complete</h3>
          <p className="text-2xl font-bold text-green-700 mb-2">
            Score: {botStatus.analysis.score}/100
          </p>
          {botStatus.analysis.reportUrl && (
            <a href={botStatus.analysis.reportUrl} target="_blank" rel="noopener noreferrer"
               className="inline-block px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
              📄 Download Report
            </a>
          )}
        </div>
      )}

      {['in_meeting', 'recording'].includes(botStatus?.status) && (
        <button
          onClick={endInterview}
          className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700"
        >
          End Interview
        </button>
      )}
    </div>
  );
};

export default BotMonitor;
