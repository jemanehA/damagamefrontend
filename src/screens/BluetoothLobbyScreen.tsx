import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BluetoothTransport } from '../transports/BluetoothTransport';
import { useGameStore } from '../store/gameStore';
import { matchService } from '../services/match.service';
import { MatchType, PlayerColor } from '../types';
import { theme } from '../config/theme';
import { BluetoothDevice } from '../transports/BluetoothTransport';
import Layout from '../components/Layout';

// Try to import Bluetooth module (only works with Expo Dev Client)
let RNBluetoothClassic: any = null;
try {
  RNBluetoothClassic = require('react-native-bluetooth-classic');
} catch (e) {
  console.warn('Bluetooth not available in Expo managed workflow');
}

export default function BluetoothLobbyScreen() {
  const navigation = useNavigation();
  const { setMatch, setTransport, setMyColor, setGameState, setOpponentName } = useGameStore();

  const [devices, setDevices] = useState<BluetoothDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [bluetoothEnabled, setBluetoothEnabled] = useState(false);

  useEffect(() => {
    checkBluetooth();
    loadBondedDevices();
  }, []);

  const checkBluetooth = async () => {
    if (!RNBluetoothClassic) {
      setBluetoothEnabled(false);
      return;
    }
    try {
      const enabled = await RNBluetoothClassic.isBluetoothEnabled();
      setBluetoothEnabled(enabled);
    } catch (error) {
      console.error('Bluetooth check error:', error);
      setBluetoothEnabled(false);
    }
  };

  const loadBondedDevices = async () => {
    if (!RNBluetoothClassic) {
      setDevices([]);
      return;
    }
    try {
      const bonded = await RNBluetoothClassic.getBondedDevices();
      setDevices(bonded);
    } catch (error) {
      console.error('Failed to load devices:', error);
      setDevices([]);
    }
  };

  const handleHostGame = async () => {
    try {
      // Create match
      const match = await matchService.createMatch(MatchType.BLUETOOTH);
      
      // Set up transport (will be connected when opponent joins)
      const transport = new BluetoothTransport();
      setTransport(transport);
      setMatch(match);
      setMyColor(PlayerColor.WHITE);
      
      Alert.alert(
        'Hosting Game',
        'Waiting for opponent to connect via Bluetooth...',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create game');
      console.error('Host game error:', error);
    }
  };

  const handleJoinDevice = async (device: BluetoothDevice) => {
    try {
      const transport = new BluetoothTransport();
      transport.setDevice(device);
      
      await transport.connect();
      
      // Create match and join
      const match = await matchService.createMatch(MatchType.BLUETOOTH);
      await matchService.joinMatch(match.id);
      
      setTransport(transport);
      setMatch(match);
      setMyColor(PlayerColor.BLACK);
      setOpponentName(device.name || 'Opponent');
      
      // Navigate to game
      navigation.navigate('Game' as never, { matchId: match.id } as never);
    } catch (error) {
      Alert.alert('Error', 'Failed to connect to device');
      console.error('Join device error:', error);
    }
  };

  const scanForDevices = async () => {
    if (!RNBluetoothClassic) {
      Alert.alert(
        'Bluetooth Not Available',
        'Bluetooth requires Expo Dev Client. Please build a custom development client or use online multiplayer instead.'
      );
      return;
    }

    if (!bluetoothEnabled) {
      Alert.alert('Bluetooth Disabled', 'Please enable Bluetooth');
      return;
    }

    setScanning(true);
    try {
      await RNBluetoothClassic.requestBluetoothEnabled();
      const bonded = await RNBluetoothClassic.getBondedDevices();
      setDevices(bonded);
    } catch (error) {
      Alert.alert('Error', 'Failed to scan for devices');
    } finally {
      setScanning(false);
    }
  };

  if (!RNBluetoothClassic) {
    return (
      <Layout headerTitle="Bluetooth Lobby">
        <View style={styles.container}>
          <Text style={styles.title}>Bluetooth Lobby</Text>
        <Text style={styles.errorText}>
          Bluetooth is not available in Expo managed workflow.{'\n\n'}
          To use Bluetooth features:{'\n'}
          1. Create an Expo Dev Client build{'\n'}
          2. Install react-native-bluetooth-classic{'\n'}
          3. Use online multiplayer instead (works without custom build)
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
        </View>
      </Layout>
    );
  }

  if (!bluetoothEnabled) {
    return (
      <Layout headerTitle="Bluetooth Lobby">
        <View style={styles.container}>
          <Text style={styles.title}>Bluetooth Lobby</Text>
        <Text style={styles.errorText}>
          Bluetooth is not enabled. Please enable Bluetooth in settings.
        </Text>
        <TouchableOpacity style={styles.button} onPress={checkBluetooth}>
          <Text style={styles.buttonText}>Check Again</Text>
        </TouchableOpacity>
        </View>
      </Layout>
    );
  }

  return (
    <Layout headerTitle="Bluetooth Multiplayer">
      <View style={styles.container}>
        <Text style={styles.title}>Bluetooth Multiplayer</Text>

      <TouchableOpacity style={styles.hostButton} onPress={handleHostGame}>
        <Text style={styles.hostButtonText}>Host Game</Text>
      </TouchableOpacity>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR</Text>
        <View style={styles.dividerLine} />
      </View>

      <View style={styles.devicesSection}>
        <View style={styles.devicesHeader}>
          <Text style={styles.devicesTitle}>Available Devices</Text>
          <TouchableOpacity
            style={styles.scanButton}
            onPress={scanForDevices}
            disabled={scanning}
          >
            {scanning ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <Text style={styles.scanButtonText}>Scan</Text>
            )}
          </TouchableOpacity>
        </View>

        <FlatList
          data={devices}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.deviceItem}
              onPress={() => handleJoinDevice(item)}
            >
              <View>
                <Text style={styles.deviceName}>{item.name || 'Unknown Device'}</Text>
                <Text style={styles.deviceAddress}>{item.address}</Text>
              </View>
              <Text style={styles.connectText}>Connect →</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No devices found. Tap Scan to search.
            </Text>
          }
        />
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
  hostButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  hostButtonText: {
    color: theme.colors.white,
    fontSize: theme.typography.fontSize.lg,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: theme.spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  dividerText: {
    color: theme.colors.textSecondary,
    marginHorizontal: theme.spacing.md,
  },
  devicesSection: {
    flex: 1,
  },
  devicesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  devicesTitle: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.text,
    fontWeight: '600',
  },
  scanButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  scanButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.sm,
  },
  deviceItem: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deviceName: {
    color: theme.colors.text,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
  },
  deviceAddress: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.spacing.xs,
  },
  connectText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.md,
  },
  emptyText: {
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.xl,
  },
  button: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.md,
  },
  buttonText: {
    color: theme.colors.text,
    fontSize: theme.typography.fontSize.md,
  },
  errorText: {
    color: theme.colors.error,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
});
