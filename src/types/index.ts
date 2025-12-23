export enum PlayerColor {
  WHITE = 'WHITE',
  BLACK = 'BLACK',
}

export enum MatchType {
  BLUETOOTH = 'BLUETOOTH',
  ONLINE_FRIEND = 'ONLINE_FRIEND',
  ONLINE_RANDOM = 'ONLINE_RANDOM',
}

export enum MatchStatus {
  WAITING = 'WAITING',
  IN_PROGRESS = 'IN_PROGRESS',
  FINISHED = 'FINISHED',
  ABANDONED = 'ABANDONED',
}

export enum ConnectionStatus {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  RECONNECTING = 'RECONNECTING',
}

export interface Piece {
  color: PlayerColor;
  isKing: boolean;
  row: number;
  col: number;
}

export interface GameState {
  board: (Piece | null)[][];
  currentTurn: PlayerColor;
  moveNumber: number;
  whitePieces: number;
  blackPieces: number;
  isGameOver: boolean;
  winner?: PlayerColor;
}

export interface Move {
  from: { row: number; col: number };
  to: { row: number; col: number };
  captures?: Array<{ row: number; col: number }>;
  becomesKing?: boolean;
}

export interface GameMessage {
  type: string;
  matchId: string;
  senderId: string;
  moveNumber: number;
  payload?: any;
}

export interface User {
  id: string;
  phone: string;
  username?: string;
  avatar?: string;
}

export interface Match {
  id: string;
  type: MatchType;
  status: MatchStatus;
  currentTurn: PlayerColor;
  lastMoveNumber: number;
  state: GameState;
  inviteCode?: string;
  players: Array<{
    id: string;
    userId: string;
    color: PlayerColor;
    user: User;
  }>;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}


