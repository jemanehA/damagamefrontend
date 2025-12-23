import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { GameState, Piece, PlayerColor } from '../types';
import { theme } from '../config/theme';

const BOARD_SIZE = 8;
const CELL_SIZE = 40;

interface GameBoardProps {
  gameState: GameState;
  myColor: PlayerColor | null;
  selectedPiece: { row: number; col: number } | null;
  onCellPress: (row: number, col: number) => void;
}

export default function GameBoard({
  gameState,
  myColor,
  selectedPiece,
  onCellPress,
}: GameBoardProps) {
  const renderPiece = (piece: Piece | null, row: number, col: number) => {
    if (!piece) return null;

    const isMyPiece = piece.color === myColor;
    const isSelected =
      selectedPiece?.row === row && selectedPiece?.col === col;

    return (
      <View
        style={[
          styles.piece,
          piece.color === PlayerColor.WHITE
            ? styles.pieceWhite
            : styles.pieceBlack,
          isMyPiece && styles.pieceMy,
          isSelected && styles.pieceSelected,
        ]}
      >
        {piece.isKing && (
          <View style={styles.kingCrown}>
            <Text style={styles.kingText}>♔</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {gameState.board.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((cell, colIndex) => {
            const isDark = (rowIndex + colIndex) % 2 === 1;
            const piece = cell;

            return (
              <TouchableOpacity
                key={`${rowIndex}-${colIndex}`}
                style={[
                  styles.cell,
                  isDark ? styles.cellDark : styles.cellLight,
                  selectedPiece?.row === rowIndex &&
                    selectedPiece?.col === colIndex &&
                    styles.cellSelected,
                ]}
                onPress={() => onCellPress(rowIndex, colIndex)}
                disabled={!isDark}
              >
                {renderPiece(piece, rowIndex, colIndex)}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellLight: {
    backgroundColor: '#3A3A3A',
  },
  cellDark: {
    backgroundColor: '#2A2A2A',
  },
  cellSelected: {
    backgroundColor: theme.colors.primary,
    opacity: 0.5,
  },
  piece: {
    width: CELL_SIZE * 0.7,
    height: CELL_SIZE * 0.7,
    borderRadius: CELL_SIZE * 0.35,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pieceWhite: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#CCCCCC',
  },
  pieceBlack: {
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#333333',
  },
  pieceMy: {
    borderWidth: 3,
    borderColor: theme.colors.primary,
  },
  pieceSelected: {
    borderWidth: 3,
    borderColor: theme.colors.primary,
    transform: [{ scale: 1.1 }],
  },
  kingCrown: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.white,
  },
  kingText: {
    fontSize: 10,
    color: theme.colors.white,
    fontWeight: 'bold',
  },
});


