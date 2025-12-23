import { io, Socket } from 'socket.io-client';
import { Transport, ConnectionStatus, GameMessage } from '../types';
import { API_CONFIG } from '../config/api';
import { apiService } from '../services/api';

export class WebSocketTransport implements Transport {
  private socket: Socket | null = null;
  private status: ConnectionStatus = ConnectionStatus.DISCONNECTED;
  private messageCallbacks: Array<(message: GameMessage) => void> = [];
  private statusCallbacks: Array<(status: ConnectionStatus) => void> = [];
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private connectPromise: Promise<void> | null = null;

  async connect(): Promise<void> {
    if (this.socket?.connected) {
      return;
    }

    // If already connecting, return the same promise
    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.setStatus(ConnectionStatus.CONNECTING);

    this.connectPromise = new Promise((resolve, reject) => {
      try {
        const tokenPromise = apiService.getAccessToken();
        
        tokenPromise.then((token) => {
          if (!token) {
            this.connectPromise = null;
            this.setStatus(ConnectionStatus.DISCONNECTED);
            reject(new Error('No access token available'));
            return;
          }

          this.socket = io(API_CONFIG.wsURL, {
            auth: { token },
            transports: ['websocket'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            reconnectionAttempts: this.maxReconnectAttempts,
          });

          this.setupSocketHandlers(resolve, reject);
        }).catch((error) => {
          this.connectPromise = null;
          this.setStatus(ConnectionStatus.DISCONNECTED);
          reject(error);
        });
      } catch (error) {
        this.connectPromise = null;
        this.setStatus(ConnectionStatus.DISCONNECTED);
        reject(error);
      }
    });

    return this.connectPromise;
  }

  private setupSocketHandlers(
    onConnect?: () => void,
    onError?: (error: Error) => void
  ) {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
      this.setStatus(ConnectionStatus.CONNECTED);
      this.sendHello();
      this.connectPromise = null;
      onConnect?.();
    });

    this.socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
      this.setStatus(ConnectionStatus.DISCONNECTED);
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      this.connectPromise = null;
      if (this.reconnectAttempts === 0) {
        // First connection attempt failed
        this.setStatus(ConnectionStatus.DISCONNECTED);
        onError?.(new Error('Failed to connect to server'));
      } else {
        // Reconnection attempt
        this.handleReconnect();
      }
    });

    // Game messages
    this.socket.on('MOVE_APPLIED', (data: any) => {
      console.log('MOVE_APPLIED received:', data);
      this.handleMessage({
        type: 'MOVE_APPLIED',
        matchId: data.matchId,
        senderId: data.senderId || '',
        moveNumber: data.moveNumber,
        payload: data,
      });
    });

    this.socket.on('SYNC_STATE', (data: any) => {
      this.handleMessage({
        type: 'SYNC_STATE',
        matchId: data.matchId || '',
        senderId: '',
        moveNumber: data.moveNumber || 0,
        payload: data,
      });
    });

    this.socket.on('ERROR', (data: any) => {
      console.error('WebSocket ERROR received:', data);
      this.handleMessage({
        type: 'ERROR',
        matchId: data.matchId || '',
        senderId: '',
        moveNumber: 0,
        payload: data,
      });
    });

    this.socket.on('PONG', () => {
      // Heartbeat response - connection is alive
    });

    this.socket.on('PLAYER_CONNECTED', (data: any) => {
      this.handleMessage({
        type: 'PLAYER_CONNECTED',
        matchId: data.matchId || '',
        senderId: data.userId || '',
        moveNumber: 0,
        payload: data,
      });
    });

    this.socket.on('PLAYER_DISCONNECTED', (data: any) => {
      this.handleMessage({
        type: 'PLAYER_DISCONNECTED',
        matchId: data.matchId || '',
        senderId: data.userId || '',
        moveNumber: 0,
        payload: data,
      });
    });

    this.socket.on('MATCH_STARTED', (data: any) => {
      this.handleMessage({
        type: 'MATCH_STARTED',
        matchId: data.matchId || '',
        senderId: '',
        moveNumber: 0,
        payload: data,
      });
    });

    this.socket.on('JOIN_REQUESTS', (data: any) => {
      this.handleMessage({
        type: 'JOIN_REQUESTS',
        matchId: data.matchId || '',
        senderId: '',
        moveNumber: 0,
        payload: data,
      });
    });

    this.socket.on('JOIN_REQUEST_APPROVED', (data: any) => {
      this.handleMessage({
        type: 'JOIN_REQUEST_APPROVED',
        matchId: data.matchId || '',
        senderId: '',
        moveNumber: 0,
        payload: data,
      });
    });

    this.socket.on('JOIN_REQUEST_REJECTED', (data: any) => {
      this.handleMessage({
        type: 'JOIN_REQUEST_REJECTED',
        matchId: data.matchId || '',
        senderId: '',
        moveNumber: 0,
        payload: data,
      });
    });

    this.socket.on('MATCH_FOUND', (data: any) => {
      this.handleMessage({
        type: 'MATCH_FOUND',
        matchId: data.matchId || '',
        senderId: '',
        moveNumber: 0,
        payload: data,
      });
    });

    this.socket.on('GAME_OVER', (data: any) => {
      this.handleMessage({
        type: 'GAME_OVER',
        matchId: data.matchId || '',
        senderId: '',
        moveNumber: 0,
        payload: data,
      });
    });

    // Start heartbeat
    this.startHeartbeat();
  }

  private sendHello() {
    if (this.socket?.connected) {
      this.socket.emit('HELLO', { version: '1.0.0' });
    }
  }

  private startHeartbeat() {
    setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit('PING');
      }
    }, 5000); // Every 5 seconds
  }

  private handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.setStatus(ConnectionStatus.DISCONNECTED);
      return;
    }

    this.setStatus(ConnectionStatus.RECONNECTING);
    this.reconnectAttempts++;

    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    
    this.reconnectTimeout = setTimeout(() => {
      this.connect();
    }, delay);
  }

  private handleMessage(message: GameMessage) {
    this.messageCallbacks.forEach((callback) => callback(message));
  }

  private setStatus(status: ConnectionStatus) {
    if (this.status !== status) {
      this.status = status;
      this.statusCallbacks.forEach((callback) => callback(status));
    }
  }

  async disconnect(): Promise<void> {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    this.connectPromise = null;

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    this.setStatus(ConnectionStatus.DISCONNECTED);
  }

  async send(message: GameMessage): Promise<void> {
    if (!this.socket?.connected) {
      throw new Error('WebSocket not connected');
    }

    // Map our message format to Socket.IO events
    const eventName = message.type;
    
    // For different message types, format the data appropriately
    if (message.type === 'JOIN_MATCH') {
      this.socket.emit(eventName, {
        matchId: message.matchId,
      });
    } else if (message.type === 'MAKE_MOVE') {
      console.log('Sending MAKE_MOVE:', { matchId: message.matchId, move: message.payload });
      this.socket.emit(eventName, {
        matchId: message.matchId,
        move: message.payload,
      });
    } else if (message.type === 'REQUEST_RESYNC') {
      this.socket.emit(eventName, {
        matchId: message.matchId,
      });
    } else if (message.type === 'REQUEST_JOIN_REQUESTS') {
      this.socket.emit(eventName, {
        matchId: message.matchId,
      });
    } else if (message.type === 'APPROVE_JOIN_REQUEST') {
      this.socket.emit(eventName, {
        joinRequestId: message.payload?.joinRequestId,
      });
    } else if (message.type === 'REJECT_JOIN_REQUEST') {
      this.socket.emit(eventName, {
        joinRequestId: message.payload?.joinRequestId,
      });
    } else {
      // Default: send payload as-is
      this.socket.emit(eventName, {
        matchId: message.matchId,
        ...message.payload,
        moveNumber: message.moveNumber,
      });
    }
  }

  onMessage(callback: (message: GameMessage) => void): void {
    this.messageCallbacks.push(callback);
  }

  onStatusChange(callback: (status: ConnectionStatus) => void): void {
    this.statusCallbacks.push(callback);
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }
}
