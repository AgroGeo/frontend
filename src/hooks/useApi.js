import { useState, useCallback } from 'react';
import { useApp } from '@contexts/AppContext';

/**
 * Custom hook for API calls with loading, error handling, and language injection
 * @param {Function} apiFunction - The API function to call
 * @param {Object} options - Options { onSuccess, onError, immediate }
 * @returns {Object} - { data, loading, error, execute, reset }
 */
export const useApi = (apiFunction, options = {}) => {
  const { onSuccess, onError, immediate = false } = options;
  const { language } = useApp();
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiFunction(...args);
      setData(result);
      
      if (onSuccess) {
        onSuccess(result);
      }
      
      return result;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'An error occurred';
      setError(errorMessage);
      
      if (onError) {
        onError(err);
      }
      
      throw err;
    } finally {
      setLoading(false);
    }
  }, [apiFunction, onSuccess, onError]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  // Execute immediately if requested
  useCallback(() => {
    if (immediate) {
      execute();
    }
  }, [])();

  return {
    data,
    loading,
    error,
    execute,
    reset,
  };
};

/**
 * Hook for making simple API calls with automatic execution
 * @param {Function} apiFunction - The API function to call
 * @param {Array} dependencies - Dependencies that trigger re-fetch
 * @returns {Object} - { data, loading, error, refetch }
 */
export const useFetch = (apiFunction, dependencies = []) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiFunction();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [apiFunction]);

  useCallback(() => {
    fetchData();
  }, [fetchData, ...dependencies])();

  return {
    data,
    loading,
    error,
    refetch: fetchData,
  };
};

export default useApi;

