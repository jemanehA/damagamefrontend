import { ConnectionStatus, GameMessage } from '../types';

export interface Transport {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  send(message: GameMessage): Promise<void>;
  onMessage(callback: (message: GameMessage) => void): void;
  onStatusChange(callback: (status: ConnectionStatus) => void): void;
  getStatus(): ConnectionStatus;
}


