import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Shadows } from '../theme/colors';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  tierBadge?: string;
  rightElement?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  tierBadge,
  rightElement,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Ensure sufficient top clearance below center punch-hole / notch camera on Android & iOS
  const fallbackStatusBarHeight =
    Platform.OS === 'android' ? RNStatusBar.currentHeight || 32 : 44;
  const topInset = Math.max(insets.top, fallbackStatusBarHeight);

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: topInset + 14 }]}>
      <View style={styles.innerRow}>
        <View style={styles.leftCluster}>
          {showBack && (
            <TouchableOpacity
              onPress={handleBack}
              style={styles.backButton}
              activeOpacity={0.75}
              accessibilityLabel="Go back"
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={Colors.onDarkSurface}
              />
            </TouchableOpacity>
          )}
          <View style={styles.titleBlock}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        {tierBadge ? (
          <View style={styles.tierPill}>
            <View style={styles.medalIconCircle}>
              <MaterialCommunityIcons
                name="medal"
                size={15}
                color={Colors.bronzeIcon}
              />
            </View>
            <Text style={styles.tierText}>{tierBadge}</Text>
          </View>
        ) : (
          rightElement || null
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.darkSurface,
    paddingBottom: 16,
    paddingHorizontal: 18,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  titleBlock: {
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.darkSurfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.onDarkSurface,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.onDarkSurfaceMuted,
    marginTop: 2,
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bronzeBadgeBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 6,
  },
  medalIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.bronzeBadgeText,
  },
});
