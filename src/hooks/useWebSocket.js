import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for WebSocket connection with auto-reconnect
 * @param {string} url - WebSocket URL
 * @param {Object} options - Options { onMessage, onOpen, onClose, onError, reconnectInterval, reconnectAttempts }
 * @returns {Object} - { isConnected, sendMessage, closeConnection }
 */
export const useWebSocket = (url, options = {}) => {
  const {
    onMessage,
    onOpen,
    onClose,
    onError,
    reconnectInterval = 5000,
    reconnectAttempts = Infinity,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectCountRef = useRef(0);
  const reconnectTimeoutRef = useRef(null);
  const shouldConnectRef = useRef(true);

  const connect = useCallback(() => {
    if (!url || !shouldConnectRef.current) return;

    try {
      wsRef.current = new WebSocket(url);

      wsRef.current.onopen = (event) => {
        console.log(`✅ WebSocket connected: ${url}`);
        setIsConnected(true);
        reconnectCountRef.current = 0;
        
        if (onOpen) {
          onOpen(event);
        }
      };

      wsRef.current.onmessage = (event) => {
        if (onMessage) {
          try {
            const data = JSON.parse(event.data);
            onMessage(data);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
            onMessage(event.data);
          }
        }
      };

      wsRef.current.onerror = (event) => {
        console.error(`❌ WebSocket error: ${url}`, event);
        
        if (onError) {
          onError(event);
        }
      };

      wsRef.current.onclose = (event) => {
        console.log(`🔌 WebSocket disconnected: ${url}`);
        setIsConnected(false);
        
        if (onClose) {
          onClose(event);
        }

        // Attempt to reconnect
        if (
          shouldConnectRef.current &&
          reconnectCountRef.current < reconnectAttempts
        ) {
          reconnectCountRef.current += 1;
          console.log(
            `Reconnecting... Attempt ${reconnectCountRef.current}/${reconnectAttempts}`
          );
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, reconnectInterval);
        }
      };
    } catch (error) {
      console.error('Error creating WebSocket:', error);
      if (onError) {
        onError(error);
      }
    }
  }, [url, onMessage, onOpen, onClose, onError, reconnectInterval, reconnectAttempts]);

  const sendMessage = useCallback((message) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const data = typeof message === 'string' ? message : JSON.stringify(message);
      wsRef.current.send(data);
      return true;
    } else {
      console.warn('WebSocket is not connected');
      return false;
    }
  }, []);

  const closeConnection = useCallback(() => {
    shouldConnectRef.current = false;
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    if (wsRef.current) {
      wsRef.current.close();
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      closeConnection();
    };
  }, [connect, closeConnection]);

  return {
    isConnected,
    sendMessage,
    closeConnection,
  };
};

export default useWebSocket;

