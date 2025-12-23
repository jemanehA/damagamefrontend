import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';
import { useAuthStore } from '../store/authStore';
import { ConnectionStatus, PlayerColor, Move, MatchStatus } from '../types';
import { validateMove, getValidMoves } from '../game/rules';
import GameBoard from '../components/GameBoard';
import { theme } from '../config/theme';
import Layout from '../components/Layout';

export default function GameScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { matchId } = route.params as { matchId: string };

  const {
    match,
    gameState,
    selectedPiece,
    transport,
    connectionStatus,
    myColor,
    opponentName,
    setMatch,
    setGameState,
    setSelectedPiece,
    setMyColor,
    makeMove,
    reset,
  } = useGameStore();

  const { user } = useAuthStore();
  const [validMoves, setValidMoves] = useState<Move[]>([]);
  const [pendingJoinRequests, setPendingJoinRequests] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState(60); // 60 seconds timer
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!match) {
      // Load match if not set
      navigation.goBack();
      return;
    }

    // Set myColor from match data if not set
    if (match.players && user?.id && !myColor) {
      const myPlayer = match.players.find((p) => p.userId === user.id);
      if (myPlayer) {
        setMyColor(myPlayer.color);
      }
    }

    // Initialize game state from match if not set
    if (!gameState && match.state) {
      setGameState(match.state);
    }

    // Setup transport message handlers
    if (transport) {
      const handleMessage = (message: any) => {
        console.log('GameScreen received message:', message.type, message);
        
        if (message.type === 'ERROR') {
          console.error('Error from server:', message.payload?.message);
          Alert.alert('Error', message.payload?.message || 'An error occurred');
        } else if (message.type === 'MOVE_APPLIED' || message.type === 'SYNC_STATE') {
          const newState = message.payload?.state || message.payload || message.state;
          if (newState) {
            console.log('Updating game state:', newState);
            setGameState(newState);
            setSelectedPiece(null);
          }
        } else if (message.type === 'JOIN_REQUESTS') {
          // New join requests for this match
          console.log('Received join requests:', message.payload?.joinRequests);
          const requests = message.payload?.joinRequests || [];
          if (requests.length > 0) {
            setPendingJoinRequests(requests);
          }
        } else if (message.type === 'JOIN_REQUEST_APPROVED') {
          // A join request was approved
          const approvedMatch = message.payload?.match;
          if (approvedMatch) {
            setMatch(approvedMatch);
            setGameState(approvedMatch.state);
            Alert.alert('Success', 'Player joined! Game starting...');
          }
          setPendingJoinRequests([]);
        } else if (message.type === 'MATCH_STARTED') {
          // Match started - both players joined
          Alert.alert('Match Started', 'Both players are ready! Game begins.');
        } else if (message.type === 'PLAYER_CONNECTED') {
          // Player connected to WebSocket
          console.log('Player connected:', message.payload?.userId);
        }
      };

      transport.onMessage(handleMessage);

      // Request sync on mount
      if (match.id) {
        transport.send({
          type: 'REQUEST_RESYNC',
          matchId: match.id,
          senderId: user?.id || '',
          moveNumber: 0,
        }).catch((error) => {
          console.error('Failed to request resync:', error);
        });

        // If user is the match creator and match is waiting, request join requests
        const isCreator = match.players[0]?.userId === user?.id;
        if (isCreator && match.status === 'WAITING') {
          transport.send({
            type: 'REQUEST_JOIN_REQUESTS',
            matchId: match.id,
            senderId: user?.id || '',
            moveNumber: 0,
          });
        }
      }
    }

    return () => {
      // Cleanup
    };
  }, [match, transport]);

  useEffect(() => {
    if (gameState && selectedPiece) {
      const moves = getValidMoves(
        gameState,
        selectedPiece.row,
        selectedPiece.col
      );
      setValidMoves(moves);
    } else {
      setValidMoves([]);
    }
  }, [gameState, selectedPiece]);

  // Calculate game state flags (used throughout component)
  const isMyTurn = gameState?.currentTurn === myColor;
  const isGameOver = gameState?.isGameOver || false;
  const isWaitingForOpponent = match?.status === MatchStatus.WAITING && match?.players.length === 1;
  const isMatchInProgress = match?.status === MatchStatus.IN_PROGRESS;

  const handleTimeOut = async () => {
    if (!transport || !match) return;

    Alert.alert('Time Up!', 'You ran out of time. You lose!');
    
    // Send resign/timeout event
    try {
      await transport.send({
        type: 'RESIGN',
        matchId: match.id,
        senderId: user?.id || '',
        moveNumber: match.lastMoveNumber,
      });
    } catch (error) {
      console.error('Failed to send timeout:', error);
    }
    
    // Reset and go back
    reset();
    navigation.goBack();
  };

  // Timer effect - reset and start timer when turn changes
  useEffect(() => {
    if (!isMatchInProgress || isGameOver || !gameState || !myColor) {
      // Clear timer if game is not in progress or over
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    // Reset timer when it's my turn
    if (isMyTurn) {
      setTimeLeft(60);
      
      // Clear existing timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      // Start countdown
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Time's up - player loses
            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }
            handleTimeOut();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      // Not my turn - clear timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isMyTurn, isMatchInProgress, isGameOver, gameState, myColor, transport, match, user?.id, reset, navigation]);

  const handleCellPress = (row: number, col: number) => {
    console.log('handleCellPress called:', { row, col, myColor, currentTurn: gameState?.currentTurn, selectedPiece });
    
    if (!gameState || !myColor) {
      console.log('Missing gameState or myColor');
      return;
    }

    // Check if it's my turn
    if (gameState.currentTurn !== myColor) {
      Alert.alert('Not Your Turn', 'Wait for your opponent to move');
      return;
    }

    const piece = gameState.board[row][col];

    // If clicking on my piece, select it
    if (piece && piece.color === myColor) {
      console.log('Selecting piece:', { row, col, color: piece.color });
      setSelectedPiece({ row, col });
      return;
    }

    // If a piece is selected, try to make a move
    if (selectedPiece) {
      const move: Move = {
        from: selectedPiece,
        to: { row, col },
      };

      console.log('Attempting move:', move);

      // Validate move
      const validation = validateMove(gameState, move);
      if (!validation.valid) {
        console.log('Move validation failed:', validation.error);
        Alert.alert('Invalid Move', validation.error || 'Cannot move here');
        setSelectedPiece(null);
        return;
      }

      console.log('Move validated, calling handleMakeMove');
      // Make the move
      handleMakeMove(move);
    }
  };

  const handleMakeMove = async (move: Move) => {
    console.log('handleMakeMove called:', { move, matchId: match?.id, transport: !!transport });
    
    if (!transport || !match) {
      console.error('Missing transport or match');
      Alert.alert('Error', 'Not connected to game');
      return;
    }

    try {
      console.log('Calling makeMove from store');
      await makeMove(move);
      console.log('Move sent successfully');
      setSelectedPiece(null);
    } catch (error) {
      console.error('Move error:', error);
      Alert.alert('Error', 'Failed to make move. Please try again.');
    }
  };

  const handleResign = () => {
    Alert.alert(
      'Resign Game',
      'Are you sure you want to resign?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Resign',
          style: 'destructive',
          onPress: async () => {
            if (transport && match) {
              await transport.send({
                type: 'RESIGN',
                matchId: match.id,
                senderId: user?.id || '',
                moveNumber: match.lastMoveNumber,
              });
            }
            reset();
            navigation.goBack();
          },
        },
      ]
    );
  };

  const handleApproveJoinRequest = async (joinRequestId: string) => {
    if (!transport) return;

    try {
      await transport.send({
        type: 'APPROVE_JOIN_REQUEST',
        matchId: match?.id || '',
        senderId: user?.id || '',
        moveNumber: 0,
        payload: { joinRequestId },
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to approve join request');
      console.error('Approve error:', error);
    }
  };

  const handleRejectJoinRequest = async (joinRequestId: string) => {
    if (!transport) return;

    try {
      await transport.send({
        type: 'REJECT_JOIN_REQUEST',
        matchId: match?.id || '',
        senderId: user?.id || '',
        moveNumber: 0,
        payload: { joinRequestId },
      });
      // Remove from pending list
      setPendingJoinRequests((prev) => prev.filter((r) => r.id !== joinRequestId));
    } catch (error) {
      Alert.alert('Error', 'Failed to reject join request');
      console.error('Reject error:', error);
    }
  };

  const getConnectionStatusText = () => {
    switch (connectionStatus) {
      case ConnectionStatus.CONNECTED:
        return 'Connected';
      case ConnectionStatus.CONNECTING:
        return 'Connecting...';
      case ConnectionStatus.RECONNECTING:
        return 'Reconnecting...';
      case ConnectionStatus.DISCONNECTED:
        return 'Disconnected';
      default:
        return 'Unknown';
    }
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case ConnectionStatus.CONNECTED:
        return theme.colors.success;
      case ConnectionStatus.CONNECTING:
      case ConnectionStatus.RECONNECTING:
        return theme.colors.primary;
      case ConnectionStatus.DISCONNECTED:
        return theme.colors.error;
      default:
        return theme.colors.textSecondary;
    }
  };

  if (!gameState || !match) {
    return (
      <Layout headerTitle="Loading Game...">
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading game...</Text>
        </View>
      </Layout>
    );
  }

  const headerRight = (
    <View style={styles.statusContainer}>
      <View
        style={[
          styles.statusIndicator,
          { backgroundColor: getConnectionStatusColor() },
        ]}
      />
      <Text style={styles.statusText}>{getConnectionStatusText()}</Text>
    </View>
  );

  return (
    <Layout headerTitle="Game" headerRight={headerRight} scrollable={true}>
      <View style={styles.content}>

      {/* Waiting for opponent - show invite code */}
      {isWaitingForOpponent && match.inviteCode && (
        <View style={styles.inviteContainer}>
          <Text style={styles.inviteTitle}>Waiting for opponent to join</Text>
          <Text style={styles.inviteCodeLabel}>Share this invite code:</Text>
          <Text style={styles.inviteCode}>{match.inviteCode}</Text>
          <Text style={styles.inviteHint}>
            Your friend can join using this code
          </Text>
        </View>
      )}

      {/* Pending join requests */}
      {pendingJoinRequests.length > 0 && (
        <View style={styles.joinRequestsContainer}>
          <Text style={styles.joinRequestsTitle}>Join Requests</Text>
          {pendingJoinRequests.map((request) => (
            <View key={request.id} style={styles.joinRequestItem}>
              <Text style={styles.joinRequestText}>
                {request.user?.username || request.user?.phone || 'Unknown user'} wants to join
              </Text>
              <View style={styles.joinRequestButtons}>
                <TouchableOpacity
                  style={[styles.joinRequestButton, styles.approveButton]}
                  onPress={() => handleApproveJoinRequest(request.id)}
                >
                  <Text style={styles.joinRequestButtonText}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.joinRequestButton, styles.rejectButton]}
                  onPress={() => handleRejectJoinRequest(request.id)}
                >
                  <Text style={styles.joinRequestButtonText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      <View style={styles.gameInfo}>
        <View style={styles.playerInfo}>
          <Text style={styles.playerLabel}>
            {myColor === PlayerColor.WHITE ? 'You (White)' : 'You (Black)'}
          </Text>
          <Text style={styles.pieceCount}>
            Pieces: {myColor === PlayerColor.WHITE ? gameState.whitePieces : gameState.blackPieces}
          </Text>
        </View>

        {isMatchInProgress && (
          <View style={styles.turnIndicator}>
            <Text style={styles.turnText}>
              {isGameOver
                ? `Game Over - ${gameState.winner === myColor ? 'You Win!' : 'You Lose!'}`
                : isMyTurn
                ? 'Your Turn'
                : "Opponent's Turn"}
            </Text>
            {!isGameOver && isMyTurn && (
              <View style={styles.timerContainer}>
                <Text style={[
                  styles.timerText,
                  timeLeft <= 10 && styles.timerTextDanger
                ]}>
                  {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                </Text>
              </View>
            )}
          </View>
        )}

        {opponentName && (
          <View style={styles.playerInfo}>
            <Text style={styles.playerLabel}>
              {opponentName} ({myColor === PlayerColor.WHITE ? 'Black' : 'White'})
            </Text>
            <Text style={styles.pieceCount}>
              Pieces: {myColor === PlayerColor.WHITE ? gameState.blackPieces : gameState.whitePieces}
            </Text>
          </View>
        )}
      </View>

      {isMatchInProgress && (
        <View style={styles.boardContainer}>
          <GameBoard
            gameState={gameState}
            myColor={myColor}
            selectedPiece={selectedPiece}
            onCellPress={handleCellPress}
          />
        </View>
      )}

      <View style={styles.actions}>
        {isMatchInProgress && (
          <TouchableOpacity
            style={[styles.button, styles.resignButton]}
            onPress={handleResign}
            disabled={isGameOver}
          >
            <Text style={styles.buttonText}>Resign</Text>
          </TouchableOpacity>
        )}
      </View>
      </View>
    </Layout>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.md,
  },
  loadingContainer: {
    padding: theme.spacing.lg,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: theme.spacing.xs,
  },
  statusText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.fontSize.sm,
  },
  inviteContainer: {
    backgroundColor: theme.colors.card,
    margin: theme.spacing.md,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  inviteTitle: {
    fontSize: theme.typography.fontSize.lg,
    color: theme.colors.text,
    fontWeight: 'bold',
    marginBottom: theme.spacing.md,
  },
  inviteCodeLabel: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  inviteCode: {
    fontSize: theme.typography.fontSize.xxl,
    color: theme.colors.primary,
    fontWeight: 'bold',
    letterSpacing: 4,
    marginBottom: theme.spacing.sm,
  },
  inviteHint: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  joinRequestsContainer: {
    backgroundColor: theme.colors.card,
    margin: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  joinRequestsTitle: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.sm,
  },
  joinRequestItem: {
    marginBottom: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  joinRequestText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  joinRequestButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  joinRequestButton: {
    flex: 1,
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    marginHorizontal: theme.spacing.xs,
    alignItems: 'center',
  },
  approveButton: {
    backgroundColor: theme.colors.success,
  },
  rejectButton: {
    backgroundColor: theme.colors.error,
  },
  joinRequestButtonText: {
    color: theme.colors.white,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: '600',
  },
  gameInfo: {
    padding: theme.spacing.md,
  },
  playerInfo: {
    marginBottom: theme.spacing.sm,
  },
  playerLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
  },
  pieceCount: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.fontSize.sm,
  },
  turnIndicator: {
    backgroundColor: theme.colors.card,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginVertical: theme.spacing.md,
    alignItems: 'center',
  },
  turnText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.lg,
    fontWeight: 'bold',
    marginBottom: theme.spacing.xs,
  },
  timerContainer: {
    marginTop: theme.spacing.sm,
    alignItems: 'center',
  },
  timerText: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  timerTextDanger: {
    color: theme.colors.error,
  },
  boardContainer: {
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  actions: {
    padding: theme.spacing.md,
  },
  button: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  resignButton: {
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  buttonText: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
  },
  loadingText: {
    color: theme.colors.text,
    fontSize: theme.typography.fontSize.md,
    textAlign: 'center',
  },
});
