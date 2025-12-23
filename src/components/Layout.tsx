import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { theme } from '../config/theme';

interface LayoutProps {
  children: React.ReactNode;
  showHeader?: boolean;
  showFooter?: boolean;
  headerTitle?: string;
  headerRight?: React.ReactNode;
  scrollable?: boolean;
  contentStyle?: any;
}

export default function Layout({
  children,
  showHeader = true,
  showFooter = true,
  headerTitle,
  headerRight,
  scrollable = true,
  contentStyle,
}: LayoutProps) {
  const navigation = useNavigation();
  const route = useRoute();

  // Don't show header/footer on certain screens
  const hideOnScreens = ['Splash', 'PhoneLogin', 'Register'];
  const shouldHideHeader = hideOnScreens.includes(route.name) || !showHeader;
  const shouldHideFooter = hideOnScreens.includes(route.name) || !showFooter;

  // Don't show back button on Home screen
  const showBackButton = route.name !== 'Home' && shouldHideHeader === false;

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home' as never);
    }
  };

  const handleScoreboard = () => {
    // TODO: Navigate to scoreboard when implemented
    console.log('Scoreboard clicked');
  };

  const handleShop = () => {
    // TODO: Navigate to shop when implemented
    console.log('Shop clicked');
  };

  const content = scrollable ? (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={[styles.contentContainer, contentStyle]}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.contentContainer, contentStyle]}>{children}</View>
  );

  return (
    <ImageBackground
      source={require('../../assets/images/damabackground.png')}
      style={styles.background}
      resizeMode="repeat"
      imageStyle={styles.backgroundImage}
    >
      <View style={styles.container}>
        {/* Header */}
        {!shouldHideHeader && (
          <View style={styles.header}>
            {showBackButton && (
              <TouchableOpacity
                style={styles.backButton}
                onPress={handleBack}
                activeOpacity={0.7}
              >
                <Text style={styles.backIcon}>◀</Text>
              </TouchableOpacity>
            )}
            {headerTitle && (
              <Text style={styles.headerTitle} numberOfLines={1}>
                {headerTitle}
              </Text>
            )}
            {!headerTitle && showBackButton && <View style={styles.headerSpacer} />}
            {headerRight && <View style={styles.headerRight}>{headerRight}</View>}
          </View>
        )}

        {/* Main Content */}
        <View style={styles.content}>{content}</View>

        {/* Footer Navigation */}
        {!shouldHideFooter && (
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.footerItem}
              onPress={handleScoreboard}
              activeOpacity={0.7}
            >
              <View style={styles.footerIcon}>
                <Text style={styles.scoreboardIcon}>📊</Text>
                <Text style={styles.scoreboardText}>2:0</Text>
              </View>
              <Text style={styles.footerLabel}>Score board</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.footerItem}
              onPress={handleShop}
              activeOpacity={0.7}
            >
              <View style={styles.footerIcon}>
                <Text style={styles.shopIcon}>🛒</Text>
              </View>
              <Text style={styles.footerLabel}>Shop</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: theme.colors.background,
  },
  backgroundImage: {
    opacity: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingTop: 10,
    paddingBottom: theme.spacing.sm,
    backgroundColor: 'rgba(15, 15, 15, 0.85)',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  backIcon: {
    fontSize: 20,
    color: theme.colors.primary,
    fontWeight: 'bold',
    lineHeight: 20,
  },
  headerTitle: {
    flex: 1,
    fontSize: theme.typography.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.white,
    textAlign: 'center',
  },
  headerSpacer: {
    flex: 1,
  },
  headerRight: {
    marginLeft: theme.spacing.sm,
  },
  content: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(26, 26, 26, 0.95)',
    paddingVertical: theme.spacing.md,
    paddingBottom: 30,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  footerItem: {
    alignItems: 'center',
    flex: 1,
  },
  footerIcon: {
    width: 50,
    height: 50,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  scoreboardIcon: {
    fontSize: 24,
  },
  scoreboardText: {
    fontSize: 10,
    color: theme.colors.white,
    fontWeight: 'bold',
  },
  shopIcon: {
    fontSize: 24,
  },
  footerLabel: {
    color: theme.colors.white,
    fontSize: theme.typography.fontSize.sm,
  },
});
