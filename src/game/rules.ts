import { GameState, Piece, PlayerColor, Move } from '../types';

const BOARD_SIZE = 8;

// Check if a position is valid and on a dark square (playable square)
export function isValidPosition(row: number, col: number): boolean {
  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) {
    return false;
  }
  // Only dark squares are playable (where row + col is odd)
  return (row + col) % 2 === 1;
}

export function getValidMoves(
  state: GameState,
  row: number,
  col: number
): Move[] {
  const piece = state.board[row][col];
  if (!piece || piece.color !== state.currentTurn) {
    return [];
  }

  const moves: Move[] = [];
  const directions = piece.isKing
    ? [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]
    : piece.color === PlayerColor.WHITE
    ? [
        [1, -1],
        [1, 1],
      ]
    : [
        [-1, -1],
        [-1, 1],
      ];

  // Check for capture moves first (mandatory in Dama)
  const captureMoves = getCaptureMoves(state, row, col, piece);
  if (captureMoves.length > 0) {
    return captureMoves;
  }

  // Regular moves
  for (const [dr, dc] of directions) {
    const newRow = row + dr;
    const newCol = col + dc;

    if (
      isValidPosition(newRow, newCol) &&
      state.board[newRow][newCol] === null
    ) {
      moves.push({
        from: { row, col },
        to: { row: newRow, col: newCol },
      });
    }
  }

  return moves;
}

function getCaptureMoves(
  state: GameState,
  row: number,
  col: number,
  piece: Piece
): Move[] {
  const moves: Move[] = [];
  const directions = piece.isKing
    ? [
        [-2, -2],
        [-2, 2],
        [2, -2],
        [2, 2],
      ]
    : piece.color === PlayerColor.WHITE
    ? [
        [2, -2],
        [2, 2],
      ]
    : [
        [-2, -2],
        [-2, 2],
      ];

  for (const [dr, dc] of directions) {
    const newRow = row + dr;
    const newCol = col + dc;
    const middleRow = row + dr / 2;
    const middleCol = col + dc / 2;

    if (!isValidPosition(newRow, newCol)) continue;

    const middlePiece = state.board[middleRow][middleCol];
    const targetCell = state.board[newRow][newCol];

    if (
      targetCell === null &&
      middlePiece &&
      middlePiece.color !== piece.color
    ) {
      moves.push({
        from: { row, col },
        to: { row: newRow, col: newCol },
        captures: [{ row: middleRow, col: middleCol }],
      });
    }
  }

  return moves;
}

export function validateMove(state: GameState, move: Move): {
  valid: boolean;
  error?: string;
} {
  const { from, to } = move;

  if (
    !isValidPosition(from.row, from.col) ||
    !isValidPosition(to.row, to.col)
  ) {
    return { valid: false, error: 'Invalid position' };
  }

  const piece = state.board[from.row][from.col];
  if (!piece) {
    return { valid: false, error: 'No piece at source position' };
  }

  if (piece.color !== state.currentTurn) {
    return { valid: false, error: 'Not your turn' };
  }

  if (state.board[to.row][to.col] !== null) {
    return { valid: false, error: 'Destination is occupied' };
  }

  // Check if source and destination are on dark squares
  if (!isValidPosition(from.row, from.col) || !isValidPosition(to.row, to.col)) {
    return { valid: false, error: 'Can only move on dark squares' };
  }

  // Get all valid moves for this piece
  const validMoves = getValidMoves(state, from.row, from.col);

  // Check if this move is in the valid moves list
  const isValid = validMoves.some(
    (m) => m.to.row === to.row && m.to.col === to.col
  );

  if (!isValid) {
    // Check if there are mandatory captures
    const captureMoves = getCaptureMoves(state, from.row, from.col, piece);
    if (captureMoves.length > 0) {
      return { valid: false, error: 'You must capture when possible' };
    }
    return { valid: false, error: 'Invalid move' };
  }

  return { valid: true };
}

export function applyMove(state: GameState, move: Move): GameState {
  const { from, to, captures, becomesKing } = move;
  const piece = state.board[from.row][from.col]!;

  const newBoard = state.board.map((row) => row.map((cell) => cell));

  newBoard[from.row][from.col] = null;

  const newPiece: Piece = {
    ...piece,
    row: to.row,
    col: to.col,
    isKing: becomesKing || piece.isKing || shouldBecomeKing(to.row, piece.color),
  };
  newBoard[to.row][to.col] = newPiece;

  // Remove captured pieces
  if (captures) {
    captures.forEach(({ row, col }) => {
      newBoard[row][col] = null;
    });
  }

  // Check if more captures are possible from the new position (multi-capture)
  const hasMoreCaptures = captures && captures.length > 0 
    ? getCaptureMoves({ ...state, board: newBoard }, to.row, to.col, newPiece).length > 0
    : false;

  const newState: GameState = {
    board: newBoard,
    // If there was a capture and more captures are possible, keep the same turn
    // Otherwise, switch turns
    currentTurn: hasMoreCaptures
      ? state.currentTurn
      : state.currentTurn === PlayerColor.WHITE
      ? PlayerColor.BLACK
      : PlayerColor.WHITE,
    moveNumber: state.moveNumber + 1,
    whitePieces: countPieces({ ...state, board: newBoard }, PlayerColor.WHITE),
    blackPieces: countPieces({ ...state, board: newBoard }, PlayerColor.BLACK),
    isGameOver: false,
  };

  if (isGameOver(newState)) {
    newState.isGameOver = true;
    newState.winner = determineWinner(newState);
  }

  return newState;
}

export function shouldBecomeKing(row: number, color: PlayerColor): boolean {
  // White becomes king when reaching row 7 (opponent's home row)
  // Black becomes king when reaching row 0 (opponent's home row)
  return (
    (color === PlayerColor.WHITE && row === BOARD_SIZE - 1) ||
    (color === PlayerColor.BLACK && row === 0)
  );
}

function countPieces(state: GameState, color: PlayerColor): number {
  let count = 0;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = state.board[row][col];
      if (piece && piece.color === color) {
        count++;
      }
    }
  }
  return count;
}

function isGameOver(state: GameState): boolean {
  if (state.whitePieces === 0 || state.blackPieces === 0) {
    return true;
  }

  const currentPlayer = state.currentTurn;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = state.board[row][col];
      if (piece && piece.color === currentPlayer) {
        const moves = getValidMoves(state, row, col);
        if (moves.length > 0) {
          return false;
        }
      }
    }
  }

  return true;
}

function determineWinner(state: GameState): PlayerColor | undefined {
  if (state.whitePieces === 0) {
    return PlayerColor.BLACK;
  }
  if (state.blackPieces === 0) {
    return PlayerColor.WHITE;
  }

  const currentPlayer = state.currentTurn;
  const hasMoves = hasAnyValidMoves(state, currentPlayer);
  if (!hasMoves) {
    return currentPlayer === PlayerColor.WHITE
      ? PlayerColor.BLACK
      : PlayerColor.WHITE;
  }

  return undefined;
}

function hasAnyValidMoves(state: GameState, color: PlayerColor): boolean {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = state.board[row][col];
      if (piece && piece.color === color) {
        const moves = getValidMoves(state, row, col);
        if (moves.length > 0) {
          return true;
        }
      }
    }
  }
  return false;
}


