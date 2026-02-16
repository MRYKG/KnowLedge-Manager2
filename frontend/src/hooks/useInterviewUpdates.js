import { useState, useEffect, useCallback } from 'react';
import api from '../api/index.js';

export const useInterviewUpdates = (initialData = []) => {
  const [interviews, setInterviews] = useState(initialData);
  const [loading, setLoading] = useState(false);

  const fetchInterviews = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/interviews?limit=100');
      const data = response.data.data?.interviews || [];
      setInterviews(data);
    } catch (error) {
      // Silently fail if backend is not available
      if (error.code === 'ERR_NETWORK' || error.code === 'ERR_CONNECTION_REFUSED') {
        console.warn('Backend not available, skipping interview updates');
      } else {
        console.error('Error fetching interviews:', error);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const addInterview = useCallback((newInterview) => {
    setInterviews(prev => [newInterview, ...prev]);
  }, []);

  const updateInterview = useCallback((updatedInterview) => {
    setInterviews(prev => 
      prev.map(interview => 
        interview._id === updatedInterview._id ? updatedInterview : interview
      )
    );
  }, []);

  const triggerRefresh = useCallback(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  // Poll for updates every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchInterviews();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchInterviews]);

  // Refresh on tab visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchInterviews();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchInterviews]);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  return {
    interviews,
    loading,
    addInterview,
    updateInterview,
    triggerRefresh,
    fetchInterviews
  };
};