import { create } from 'zustand';
import { GameState, Move, Match, PlayerColor, ConnectionStatus } from '../types';
import { Transport } from '../transports/Transport';

interface GameStateStore {
  match: Match | null;
  gameState: GameState | null;
  selectedPiece: { row: number; col: number } | null;
  transport: Transport | null;
  connectionStatus: ConnectionStatus;
  myColor: PlayerColor | null;
  opponentName: string | null;

  setMatch: (match: Match) => void;
  setGameState: (state: GameState) => void;
  setSelectedPiece: (piece: { row: number; col: number } | null) => void;
  setTransport: (transport: Transport | null) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  setMyColor: (color: PlayerColor) => void;
  setOpponentName: (name: string) => void;
  makeMove: (move: Move) => Promise<void>;
  reset: () => void;
}

export const useGameStore = create<GameStateStore>((set, get) => ({
  match: null,
  gameState: null,
  selectedPiece: null,
  transport: null,
  connectionStatus: ConnectionStatus.DISCONNECTED,
  myColor: null,
  opponentName: null,

  setMatch: (match) => set({ match }),
  setGameState: (state) => set({ gameState: state }),
  setSelectedPiece: (piece) => set({ selectedPiece: piece }),
  setTransport: (transport) => set({ transport }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  setMyColor: (color) => set({ myColor: color }),
  setOpponentName: (name) => set({ opponentName: name }),

  makeMove: async (move: Move) => {
    const { match, transport } = get();
    if (!match || !transport) {
      throw new Error('Match or transport not initialized');
    }

    await transport.send({
      type: 'MAKE_MOVE',
      matchId: match.id,
      senderId: '', // Will be set by transport if needed
      moveNumber: match.lastMoveNumber + 1,
      payload: move,
    });
  },

  reset: () => {
    set({
      match: null,
      gameState: null,
      selectedPiece: null,
      transport: null,
      connectionStatus: ConnectionStatus.DISCONNECTED,
      myColor: null,
      opponentName: null,
    });
  },
}));


