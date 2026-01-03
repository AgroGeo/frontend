/**
 * WebSocket Service for real-time updates
 * Handles weather updates, notifications, and other real-time data
 */

class WebSocketService {
  constructor() {
    this.connections = new Map();
    this.reconnectAttempts = new Map();
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 5000; // 5 seconds
  }

  /**
   * Connect to a WebSocket endpoint
   * @param {string} channel - Channel name (e.g., 'weather', 'notifications')
   * @param {Object} handlers - Event handlers { onMessage, onOpen, onClose, onError }
   * @returns {WebSocket} WebSocket instance
   */
  connect(channel, handlers = {}) {
    const { onMessage, onOpen, onClose, onError } = handlers;

    // Close existing connection if any
    if (this.connections.has(channel)) {
      this.disconnect(channel);
    }

    // Determine WebSocket URL
    const wsUrl = this.getWebSocketUrl(channel);
    
    try {
      const ws = new WebSocket(wsUrl);

      ws.onopen = (event) => {
        console.log(`✅ WebSocket connected: ${channel}`);
        this.reconnectAttempts.set(channel, 0);
        if (onOpen) onOpen(event);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (onMessage) onMessage(data);
        } catch (error) {
          console.error(`Error parsing WebSocket message (${channel}):`, error);
          if (onMessage) onMessage(event.data);
        }
      };

      ws.onerror = (event) => {
        console.error(`❌ WebSocket error: ${channel}`, event);
        if (onError) onError(event);
      };

      ws.onclose = (event) => {
        console.log(`🔌 WebSocket disconnected: ${channel}`);
        this.connections.delete(channel);
        if (onClose) onClose(event);

        // Attempt reconnection
        this.attemptReconnect(channel, handlers);
      };

      this.connections.set(channel, ws);
      return ws;
    } catch (error) {
      console.error(`Error creating WebSocket (${channel}):`, error);
      if (onError) onError(error);
      return null;
    }
  }

  /**
   * Disconnect from a WebSocket channel
   * @param {string} channel - Channel name
   */
  disconnect(channel) {
    if (this.connections.has(channel)) {
      const ws = this.connections.get(channel);
      ws.close();
      this.connections.delete(channel);
      this.reconnectAttempts.delete(channel);
      console.log(`🔴 WebSocket manually disconnected: ${channel}`);
    }
  }

  /**
   * Disconnect all WebSocket connections
   */
  disconnectAll() {
    this.connections.forEach((ws, channel) => {
      this.disconnect(channel);
    });
  }

  /**
   * Send message to a WebSocket channel
   * @param {string} channel - Channel name
   * @param {*} message - Message to send (will be JSON stringified)
   * @returns {boolean} Success status
   */
  send(channel, message) {
    if (this.connections.has(channel)) {
      const ws = this.connections.get(channel);
      if (ws.readyState === WebSocket.OPEN) {
        const data = typeof message === 'string' ? message : JSON.stringify(message);
        ws.send(data);
        return true;
      }
    }
    console.warn(`Cannot send message: WebSocket ${channel} not connected`);
    return false;
  }

  /**
   * Check if channel is connected
   * @param {string} channel - Channel name
   * @returns {boolean} Connection status
   */
  isConnected(channel) {
    if (this.connections.has(channel)) {
      const ws = this.connections.get(channel);
      return ws.readyState === WebSocket.OPEN;
    }
    return false;
  }

  /**
   * Attempt to reconnect to a channel
   * @param {string} channel - Channel name
   * @param {Object} handlers - Event handlers
   */
  attemptReconnect(channel, handlers) {
    const attempts = this.reconnectAttempts.get(channel) || 0;

    if (attempts < this.maxReconnectAttempts) {
      this.reconnectAttempts.set(channel, attempts + 1);
      console.log(
        `🔄 Reconnecting to ${channel}... Attempt ${attempts + 1}/${this.maxReconnectAttempts}`
      );

      setTimeout(() => {
        this.connect(channel, handlers);
      }, this.reconnectInterval);
    } else {
      console.error(
        `❌ Max reconnection attempts reached for ${channel}. Giving up.`
      );
      this.reconnectAttempts.delete(channel);
    }
  }

  /**
   * Get WebSocket URL for a channel
   * @param {string} channel - Channel name
   * @returns {string} WebSocket URL
   */
  getWebSocketUrl(channel) {
    // Check environment variable
    if (import.meta.env.VITE_WS_BASE_URL) {
      return `${import.meta.env.VITE_WS_BASE_URL}/${channel}/`;
    }

    // Determine based on current location
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const isProduction =
      window.location.hostname.includes('netlify.app') ||
      window.location.hostname.includes('netlify.com') ||
      import.meta.env.PROD;

    if (isProduction) {
      // Production WebSocket URL (update with your actual WebSocket server)
      return `wss://vickyrpatle2002.pythonanywhere.com/ws/${channel}/`;
    } else {
      // Development WebSocket URL
      return `ws://localhost:8000/ws/${channel}/`;
    }
  }
}

// Create singleton instance
const websocketService = new WebSocketService();

export default websocketService;

