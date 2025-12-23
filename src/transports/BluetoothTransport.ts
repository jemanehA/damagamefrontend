// Note: react-native-bluetooth-classic requires custom native build
// For Expo managed workflow, Bluetooth functionality will be limited
// To use Bluetooth, you need to create an Expo Dev Client build
let RNBluetoothClassic: any = null;
try {
  RNBluetoothClassic = require('react-native-bluetooth-classic');
} catch (e) {
  console.warn('react-native-bluetooth-classic not available. Bluetooth features will be disabled.');
}

export interface BluetoothDevice {
  id: string;
  name: string;
  address: string;
  isConnected(): boolean;
  connect(): Promise<boolean>;
  disconnect(): Promise<boolean>;
  onDataReceived(callback: (data: { data: string }) => void): { remove(): void };
  write(data: string): Promise<void>;
}

interface BluetoothEventSubscription {
  remove(): void;
}

import { Transport, ConnectionStatus, GameMessage } from '../types';

export class BluetoothTransport implements Transport {
  private device: BluetoothDevice | null = null;
  private status: ConnectionStatus = ConnectionStatus.DISCONNECTED;
  private messageCallbacks: Array<(message: GameMessage) => void> = [];
  private statusCallbacks: Array<(status: ConnectionStatus) => void> = [];
  private dataSubscription: BluetoothEventSubscription | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private lastPongTime: number = 0;

  async connect(): Promise<void> {
    if (!RNBluetoothClassic) {
      throw new Error('Bluetooth not available. Please use Expo Dev Client for Bluetooth support.');
    }

    if (this.device?.isConnected()) {
      return;
    }

    this.setStatus(ConnectionStatus.CONNECTING);

    try {
      // Check if Bluetooth is enabled
      const enabled = await RNBluetoothClassic.isBluetoothEnabled();
      if (!enabled) {
        throw new Error('Bluetooth is not enabled');
      }

      // Device should be set before calling connect
      if (!this.device) {
        throw new Error('No device selected');
      }

      // Connect to device
      const connected = await this.device.connect();
      if (!connected) {
        throw new Error('Failed to connect to device');
      }

      this.setupDataListener();
      this.startHeartbeat();
      this.setStatus(ConnectionStatus.CONNECTED);
    } catch (error) {
      console.error('Bluetooth connection error:', error);
      this.setStatus(ConnectionStatus.DISCONNECTED);
      throw error;
    }
  }

  setDevice(device: BluetoothDevice) {
    this.device = device;
  }

  private setupDataListener() {
    if (!this.device) return;

    this.dataSubscription = this.device.onDataReceived((data) => {
      try {
        const message: GameMessage = JSON.parse(data.data);
        this.handleMessage(message);
      } catch (error) {
        console.error('Failed to parse Bluetooth message:', error);
      }
    });
  }

  private startHeartbeat() {
    this.lastPongTime = Date.now();

    this.heartbeatInterval = setInterval(() => {
      if (Date.now() - this.lastPongTime > 15000) {
        // No pong received in 15 seconds
        this.setStatus(ConnectionStatus.RECONNECTING);
      } else {
        this.setStatus(ConnectionStatus.CONNECTED);
      }

      // Send ping
      this.send({
        type: 'PING',
        matchId: '',
        senderId: '',
        moveNumber: 0,
      });
    }, 5000);
  }

  private handleMessage(message: GameMessage) {
    if (message.type === 'PONG') {
      this.lastPongTime = Date.now();
      return;
    }

    this.messageCallbacks.forEach((callback) => callback(message));
  }

  private setStatus(status: ConnectionStatus) {
    if (this.status !== status) {
      this.status = status;
      this.statusCallbacks.forEach((callback) => callback(status));
    }
  }

  async disconnect(): Promise<void> {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    if (this.dataSubscription) {
      this.dataSubscription.remove();
      this.dataSubscription = null;
    }

    if (this.device?.isConnected()) {
      await this.device.disconnect();
    }

    this.device = null;
    this.setStatus(ConnectionStatus.DISCONNECTED);
  }

  async send(message: GameMessage): Promise<void> {
    if (!this.device?.isConnected()) {
      throw new Error('Bluetooth not connected');
    }

    const jsonMessage = JSON.stringify(message);
    await this.device.write(jsonMessage);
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

  async discoverDevices(): Promise<BluetoothDevice[]> {
    if (!RNBluetoothClassic) {
      throw new Error('Bluetooth not available. Please use Expo Dev Client for Bluetooth support.');
    }

    const enabled = await RNBluetoothClassic.isBluetoothEnabled();
    if (!enabled) {
      throw new Error('Bluetooth is not enabled');
    }

    const devices = await RNBluetoothClassic.getBondedDevices();
    return devices;
  }
}
