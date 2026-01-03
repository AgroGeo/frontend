import { useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for polling data at regular intervals
 * @param {Function} callback - Function to call on each poll
 * @param {number} interval - Polling interval in milliseconds
 * @param {Object} options - Options { enabled, immediate }
 * @returns {Object} - { start, stop, restart }
 */
export const usePolling = (callback, interval = 5000, options = {}) => {
  const { enabled = true, immediate = true } = options;
  const intervalRef = useRef(null);
  const callbackRef = useRef(callback);

  // Update callback ref when callback changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    stop(); // Clear any existing interval
    
    // Call immediately if requested
    if (immediate) {
      callbackRef.current();
    }
    
    // Set up polling
    intervalRef.current = setInterval(() => {
      callbackRef.current();
    }, interval);
  }, [interval, immediate, stop]);

  const restart = useCallback(() => {
    start();
  }, [start]);

  useEffect(() => {
    if (enabled) {
      start();
    } else {
      stop();
    }

    return () => {
      stop();
    };
  }, [enabled, start, stop]);

  return {
    start,
    stop,
    restart,
  };
};

/**
 * Custom hook for conditional polling based on visibility
 * Pauses when tab is not visible
 */
export const useVisibilityPolling = (callback, interval = 5000, options = {}) => {
  const { enabled = true } = options;
  
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.log('🛌 Tab hidden, pausing polling');
      } else {
        console.log('👁️ Tab visible, resuming polling');
        if (enabled) {
          callback();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [callback, enabled]);

  return usePolling(callback, interval, { ...options, enabled: enabled && !document.hidden });
};

export default usePolling;

