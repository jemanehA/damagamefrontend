import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { theme } from '../config/theme';
import Layout from '../components/Layout';
import { userService, UserStats } from '../services/user.service';
import { authService } from '../services/auth.service';

export default function HomeScreen() {
  const navigation = useNavigation();
  const { user, logout, isAuthenticated } = useAuthStore();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [loading, setLoading] = useState(true);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated || !user) {
      navigation.navigate('PhoneLogin' as never);
    }
  }, [isAuthenticated, user, navigation]);

  // Load user stats
  useEffect(() => {
    if (isAuthenticated && user) {
      loadStats();
    }
  }, [isAuthenticated, user]);

  const loadStats = async () => {
    try {
      const statsData = await userService.getStats();
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load stats:', error);
      // Set default stats if API fails
      setStats({
        wins: 0,
        losses: 0,
        draws: 0,
        totalGames: 0,
        winRate: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  const performLogout = async () => {
    console.log('Performing logout...');
    try {
      // Call auth service logout (API call)
      try {
        await authService.logout();
      } catch (error) {
        console.error('Logout API error (continuing anyway):', error);
      }
      
      // Call store logout (clear local state)
      await logout();
      
      console.log('Logout successful, navigating to login');
      
      // Navigate to login
      navigation.navigate('PhoneLogin' as never);
    } catch (error) {
      console.error('Logout error:', error);
      // Still logout even if there's an error
      await logout();
      navigation.navigate('PhoneLogin' as never);
    }
  };

  const handleLogout = () => {
    console.log('Logout button clicked');
    // Close menu first
    setShowMenu(false);
    
    // Show confirmation
    if (Platform.OS === 'web') {
      // On web, use window.confirm
      if (window.confirm('Are you sure you want to logout?')) {
        performLogout();
      } else {
        console.log('Logout cancelled');
      }
    } else {
      // On native, use Alert
      Alert.alert(
        'Logout',
        'Are you sure you want to logout?',
        [
          { 
            text: 'Cancel', 
            style: 'cancel',
            onPress: () => console.log('Logout cancelled')
          },
          {
            text: 'Logout',
            style: 'destructive',
            onPress: performLogout,
          },
        ],
        { cancelable: true }
      );
    }
  };

  // Show nothing if not authenticated (will redirect)
  if (!isAuthenticated || !user) {
    return null;
  }

  const displayName = user?.username || user?.phone || 'Player';
  const coinsEarned = stats?.totalGames ? stats.totalGames * 100 : 4000; // Placeholder calculation

  return (
    <Layout showHeader={false} contentStyle={styles.content}>
      {/* Custom Header Section */}
      <View style={styles.header}>
          <View style={styles.profileSection}>
            {/* Profile Avatar */}
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.username}>{displayName}</Text>
              <Text style={styles.coinsText}>Coins earned {coinsEarned}</Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <View style={styles.statsSection}>
              <Text style={styles.gamesPlayedLabel}>Games played</Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Wins</Text>
                  <Text style={styles.statValue}>{stats?.wins || 0}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Draw</Text>
                  <Text style={styles.statValue}>{stats?.draws || 0}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Losses</Text>
                  <Text style={styles.statValue}>{stats?.losses || 0}</Text>
                </View>
              </View>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.menuButton}
                onPress={() => setShowMenu(true)}
              >
                <Text style={styles.menuIcon}>⋯</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.langButton}>
                <Text style={styles.langText}>Eng</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Game Logo Section */}
        <View style={styles.logoSection}>
          {/* Checkers Pieces Stack */}
          <View style={styles.checkersStack}>
            <View style={[styles.checkerPiece, styles.checkerLight, { zIndex: 6, left: 0, bottom: 0 }]} />
            <View style={[styles.checkerPiece, styles.checkerDark, { zIndex: 5, left: 8, bottom: 8 }]} />
            <View style={[styles.checkerPiece, styles.checkerLight, { zIndex: 4, left: 16, bottom: 16 }]} />
            <View style={[styles.checkerPiece, styles.checkerDark, { zIndex: 3, left: 24, bottom: 24 }]} />
            <View style={[styles.checkerPiece, styles.checkerLight, { zIndex: 2, left: 32, bottom: 32 }]} />
            <View style={[styles.checkerPiece, styles.checkerDark, { zIndex: 1, left: 40, bottom: 40 }]} />
          </View>

          {/* Game Title Banner */}
          <View style={styles.titleBanner}>
            <Text style={styles.titleIcon}>♜</Text>
            <Text style={styles.titleText}>09</Text>
            <Text style={styles.titleIcon}>♞</Text>
          </View>

          {/* Subtitle */}
          <Text style={styles.subtitle}>ንጉስ ይሁኑ</Text>

          {/* Decorative Dots */}
          <View style={styles.decorativeDots}>
            <View style={styles.dot} />
            <View style={[styles.dot, { marginLeft: 20 }]} />
            <View style={[styles.dot, { marginLeft: 40 }]} />
            <View style={[styles.dot, { marginLeft: 60 }]} />
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.actionButton, styles.buttonHalf]}
              onPress={() => navigation.navigate('OnlineLobby' as never)}
            >
              <Text style={styles.actionButtonText}>Create new game</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.buttonHalf]}
              onPress={() => navigation.navigate('OnlineLobby' as never)}
            >
              <Text style={styles.actionButtonText}>Join Game</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => Alert.alert('Coming Soon', 'Play with computer feature coming soon!')}
          >
            <Text style={styles.actionButtonText}>play with computer</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => Alert.alert('Coming Soon', 'Public game feature coming soon!')}
          >
            <Text style={styles.actionButtonText}>Public Game</Text>
          </TouchableOpacity>
        </View>

      {/* Menu Modal */}
      <Modal
        visible={showMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowMenu(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowMenu(false)}
        >
          <View style={styles.menuDropdown}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setShowMenu(false);
                navigation.navigate('Profile' as never);
              }}
            >
              <Text style={styles.menuItemText}>Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.menuItem, styles.menuItemLast]}
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <Text style={[styles.menuItemText, styles.menuItemTextDanger]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </Layout>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 0,
  },
  // Header Styles
  header: {
    backgroundColor: theme.colors.primary,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingTop: 25,
    paddingBottom: 25,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    shadowColor: theme.colors.primary,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  profileInfo: {
    flex: 1,
  },
  username: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 6,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  coinsText: {
    fontSize: theme.typography.fontSize.md,
    color: theme.colors.white,
    opacity: 0.95,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  statsSection: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  gamesPlayedLabel: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.white,
    marginBottom: theme.spacing.xs,
    opacity: 0.9,
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.lg,
  },
  statItem: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    minWidth: 50,
  },
  statLabel: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.white,
    opacity: 0.9,
    marginBottom: 4,
    fontWeight: '500',
  },
  statValue: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.white,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  menuIcon: {
    fontSize: 20,
    color: theme.colors.white,
    fontWeight: 'bold',
  },
  langButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  langText: {
    color: theme.colors.white,
    fontSize: theme.typography.fontSize.sm,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  // Logo Section
  logoSection: {
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.lg,
  },
  checkersStack: {
    position: 'relative',
    width: 80,
    height: 80,
    marginBottom: theme.spacing.lg,
    alignSelf: 'center',
  },
  checkerPiece: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: theme.colors.border,
    position: 'absolute',
  },
  checkerLight: {
    backgroundColor: '#D4AF37',
  },
  checkerDark: {
    backgroundColor: '#8B4513',
  },
  titleBanner: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.borderRadius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
    minWidth: 200,
  },
  titleIcon: {
    fontSize: 28,
    color: theme.colors.white,
    marginHorizontal: theme.spacing.md,
  },
  titleText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: theme.colors.white,
    fontFamily: theme.typography.fontFamily.bold,
  },
  subtitle: {
    fontSize: theme.typography.fontSize.xl,
    color: theme.colors.primary,
    fontWeight: '600',
    marginBottom: theme.spacing.md,
  },
  decorativeDots: {
    flexDirection: 'row',
    marginTop: theme.spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
  },
  // Action Buttons
  actionButtons: {
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  actionButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  buttonHalf: {
    flex: 1,
  },
  actionButtonText: {
    color: theme.colors.white,
    fontSize: theme.typography.fontSize.lg,
    fontWeight: '600',
  },
  // Menu Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 70,
    paddingRight: theme.spacing.lg,
  },
  menuDropdown: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    minWidth: 180,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.primary,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  menuItem: {
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemIcon: {
    fontSize: 20,
  },
  menuItemText: {
    color: theme.colors.white,
    fontSize: theme.typography.fontSize.md,
    fontWeight: '600',
    marginLeft: theme.spacing.sm,
  },
  menuItemTextDanger: {
    color: theme.colors.error,
    fontWeight: '700',
  },
});

