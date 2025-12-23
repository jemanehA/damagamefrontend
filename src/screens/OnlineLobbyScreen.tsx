import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { WebSocketTransport } from '../transports/WebSocketTransport';
import { useGameStore } from '../store/gameStore';
import { useAuthStore } from '../store/authStore';
import { matchService } from '../services/match.service';
import { MatchType, PlayerColor, Match } from '../types';
import { theme } from '../config/theme';
import Layout from '../components/Layout';

export default function OnlineLobbyScreen() {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const {
    setMatch,
    setTransport,
    setMyColor,
    setGameState,
    setOpponentName,
    setConnectionStatus,
  } = useGameStore();

  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [matchmaking, setMatchmaking] = useState(false);
  const [availableMatches, setAvailableMatches] = useState<Match[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [showMatchesList, setShowMatchesList] = useState(false);

  const handleCreateFriendMatch = async () => {
    setLoading(true);
    try {
      const match = await matchService.createMatch(MatchType.ONLINE_FRIEND);
      
      const transport = new WebSocketTransport();
      
      // Set up status change handler before connecting
      transport.onStatusChange((status) => {
        setConnectionStatus(status);
      });
      
      // Connect to WebSocket
      await transport.connect();
      
      // Join the match room
      await transport.send({
        type: 'JOIN_MATCH',
        matchId: match.id,
        senderId: user?.id || '',
        moveNumber: 0,
        payload: { matchId: match.id },
      });

      // Set all the state
      setTransport(transport);
      setMatch(match);
      setMyColor(PlayerColor.WHITE);
      setGameState(match.state);

      // Navigate to game screen immediately - will show invite code there
      navigation.navigate('Game' as never, { matchId: match.id } as never);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to create match');
      console.error('Create match error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinByCode = async () => {
    if (!inviteCode.trim()) {
      Alert.alert('Error', 'Please enter an invite code');
      return;
    }

    setLoading(true);
    try {
      const result = await matchService.joinMatchByCode(inviteCode.toUpperCase());
      
      // Connect to WebSocket to listen for approval
      const transport = new WebSocketTransport();
      transport.onStatusChange((status) => {
        setConnectionStatus(status);
      });

      await transport.connect();

      // Listen for join request approval
      transport.onMessage((message) => {
        if (message.type === 'JOIN_REQUEST_APPROVED') {
          const approvedMatch = message.payload?.match;
          if (approvedMatch && approvedMatch.id === result.match.id) {
            console.log('Join request approved! Navigating to game...', approvedMatch);
            
            // Join the match room
            transport.send({
              type: 'JOIN_MATCH',
              matchId: approvedMatch.id,
              senderId: user?.id || '',
              moveNumber: 0,
              payload: { matchId: approvedMatch.id },
            }).then(() => {
              // Set all the state
              setTransport(transport);
              setMatch(approvedMatch);
              // Get my color from match data
              const myPlayer = approvedMatch.players.find((p) => p.userId === user?.id);
              if (myPlayer) {
                setMyColor(myPlayer.color);
              }
              setGameState(approvedMatch.state);
              
              const creator = approvedMatch.players.find((p) => p.userId !== user?.id);
              setOpponentName(creator?.user.username || creator?.user.phone || 'Opponent');
              
              // Navigate to game
              navigation.navigate('Game' as never, { matchId: approvedMatch.id } as never);
            }).catch((error) => {
              console.error('Failed to join match room:', error);
            });
          }
        }
      });
      
      Alert.alert(
        'Join Request Sent',
        'Your join request has been sent. Waiting for the match creator to approve...',
        [{ text: 'OK' }]
      );

      // Store transport for cleanup if needed
      setTransport(transport);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to create join request');
      console.error('Join match error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load available matches
  const loadAvailableMatches = async () => {
    setLoadingMatches(true);
    try {
      const matches = await matchService.listAvailableMatches(MatchType.ONLINE_RANDOM);
      setAvailableMatches(matches);
      setShowMatchesList(true);
    } catch (error) {
      console.error('Failed to load matches:', error);
      Alert.alert('Error', 'Failed to load available matches');
    } finally {
      setLoadingMatches(false);
    }
  };

  // Handle joining a specific match from the list
  const handleJoinMatch = async (match: Match) => {
    setLoading(true);
    try {
      // Create join request for this match
      const result = await matchService.joinMatchByCode(match.inviteCode || '');
      
      // Connect to WebSocket to listen for approval
      const transport = new WebSocketTransport();
      transport.onStatusChange((status) => {
        setConnectionStatus(status);
      });

      await transport.connect();

      // Listen for join request approval
      transport.onMessage((message) => {
        if (message.type === 'JOIN_REQUEST_APPROVED') {
          const approvedMatch = message.payload?.match;
          if (approvedMatch && approvedMatch.id === match.id) {
            console.log('Join request approved! Navigating to game...', approvedMatch);
            
            // Join the match room
            transport.send({
              type: 'JOIN_MATCH',
              matchId: approvedMatch.id,
              senderId: user?.id || '',
              moveNumber: 0,
              payload: { matchId: approvedMatch.id },
            }).then(() => {
              // Set all the state
              setTransport(transport);
              setMatch(approvedMatch);
              // Get my color from match data
              const myPlayer = approvedMatch.players.find((p) => p.userId === user?.id);
              if (myPlayer) {
                setMyColor(myPlayer.color);
              }
              setGameState(approvedMatch.state);
              
              const creator = approvedMatch.players.find((p) => p.userId !== user?.id);
              setOpponentName(creator?.user.username || creator?.user.phone || 'Opponent');
              
              // Navigate to game
              navigation.navigate('Game' as never, { matchId: approvedMatch.id } as never);
            }).catch((error) => {
              console.error('Failed to join match room:', error);
            });
          }
        }
      });
      
      Alert.alert(
        'Join Request Sent',
        'Your join request has been sent. Waiting for the match creator to approve...',
        [{ text: 'OK' }]
      );

      // Store transport for cleanup if needed
      setTransport(transport);
      
      // Reload matches list
      await loadAvailableMatches();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to join match');
      console.error('Join match error:', error);
    } finally {
      setLoading(false);
    }
  };


  const handleQuickMatch = async () => {
    // Show list of available matches instead of random matching
    await loadAvailableMatches();
  };

  return (
    <Layout headerTitle="Online Multiplayer">
      <View style={styles.container}>
        <Text style={styles.title}>Online Multiplayer</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Play with Friend</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={handleCreateFriendMatch}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.white} />
          ) : (
            <Text style={styles.buttonText}>Create Match</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Join by Code</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter invite code"
          placeholderTextColor={theme.colors.textMuted}
          value={inviteCode}
          onChangeText={setInviteCode}
          autoCapitalize="characters"
          editable={!loading}
        />
        <TouchableOpacity
          style={[styles.button, styles.buttonSecondary]}
          onPress={handleJoinByCode}
          disabled={loading || !inviteCode.trim()}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <Text style={[styles.buttonText, styles.buttonTextSecondary]}>
              Join Match
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Find Match</Text>
        <Text style={styles.sectionDescription}>
          Browse available matches to join
        </Text>
        {!showMatchesList ? (
          <TouchableOpacity
            style={styles.button}
            onPress={handleQuickMatch}
            disabled={loadingMatches}
          >
            {loadingMatches ? (
              <ActivityIndicator color={theme.colors.white} />
            ) : (
              <Text style={styles.buttonText}>Show Available Matches</Text>
            )}
          </TouchableOpacity>
        ) : (
          <View>
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary]}
              onPress={() => setShowMatchesList(false)}
              disabled={loadingMatches}
            >
              <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Hide List</Text>
            </TouchableOpacity>
            
            {loadingMatches ? (
              <ActivityIndicator size="large" color={theme.colors.primary} style={styles.loader} />
            ) : availableMatches.length === 0 ? (
              <Text style={styles.emptyText}>No available matches found</Text>
            ) : (
              <FlatList
                data={availableMatches}
                keyExtractor={(item) => item.id}
                style={styles.matchesList}
                renderItem={({ item }) => {
                  const creator = item.players[0]?.user;
                  return (
                    <TouchableOpacity
                      style={styles.matchItem}
                      onPress={() => handleJoinMatch(item)}
                      disabled={loading}
                    >
                      <View style={styles.matchItemContent}>
                        <Text style={styles.matchItemTitle}>
                          Match by {creator?.username || creator?.phone || 'Unknown'}
                        </Text>
                        <Text style={styles.matchItemCode}>Code: {item.inviteCode}</Text>
                        <Text style={styles.matchItemDate}>
                          Created {new Date(item.createdAt).toLocaleString()}
                        </Text>
                      </View>
                      <Text style={styles.matchItemJoin}>Join →</Text>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        )}
      </View>
      </View>
    </Layout>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.lg,
  },
  title: {
    fontSize: theme.typography.fontSize.xl,
    color: theme.colors.text,
    fontWeight: 'bold',
    marginBottom: theme.spacing.xl,
    textAlign: 'center',
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.sm,
  },
  sectionDescription: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  input: {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
    fontSize: theme.typography.fontSize.md,
    marginBottom: theme.spacing.md,
  },
  button: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  buttonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  buttonText: {
    color: theme.colors.white,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
  },
  buttonTextSecondary: {
    color: theme.colors.primary,
  },
  loader: {
    marginVertical: theme.spacing.lg,
  },
  emptyText: {
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    fontSize: theme.typography.fontSize.md,
  },
  matchesList: {
    maxHeight: 400,
    marginTop: theme.spacing.md,
  },
  matchItem: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  matchItemContent: {
    flex: 1,
  },
  matchItemTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  matchItemCode: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  matchItemDate: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.fontSize.xs,
  },
  matchItemJoin: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
    marginLeft: theme.spacing.md,
  },
});
