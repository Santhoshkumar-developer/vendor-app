import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppStore } from '../src/store/authStore';
import { Colors } from '../src/theme/colors';
import { AppImages } from '../src/constants/images';

/**
 * Screen 0.1 - Initial Splash Screen
 * Validates 24-hour session expiry & triggers token refresh before routing.
 */
export default function SplashScreen() {
  const router = useRouter();
  const initializeAndValidateSession = useAppStore(
    state => state.initializeAndValidateSession
  );
  const sessionStatusMessage = useAppStore(
    state => state.sessionStatusMessage
  );

  const scaleAnim = useRef(new Animated.Value(0.88)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    let isMounted = true;
    const boot = async () => {
      const hasValidSession = await initializeAndValidateSession();
      setTimeout(() => {
        if (!isMounted) return;
        if (hasValidSession) {
          router.replace('/(tabs)');
        } else {
          router.replace('/login');
        }
      }, 1200);
    };

    boot();
    return () => {
      isMounted = false;
    };
  }, [initializeAndValidateSession, opacityAnim, router, scaleAnim]);

  return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <Animated.View
          style={[
            styles.centerContent,
            { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View style={styles.topRow}>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveBadgeText}>Live</Text>
            </View>
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>v2.43.0</Text>
            </View>
          </View>

          <View style={styles.logoEmblem}>
            <Image
              source={AppImages.heroParcelCourier}
              style={styles.logoEmblemImage}
              resizeMode="cover"
            />
          </View>

          <View style={styles.stepperRow}>
            <View style={styles.stepPillActive} />
            <View style={styles.stepDot} />
            <View style={styles.stepDot} />
          </View>

          <Text style={styles.brandTitle}>PackerSolutions{'\n'}Partner Dispatch</Text>
          <Text style={styles.brandSubtitle}>
            Accept live shifting & cargo offers, inspect survey specs, and manage your daily fleet schedule in one place.
          </Text>
        </Animated.View>

        <View style={styles.footer}>
          <View style={styles.loaderBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.statusText}>{sessionStatusMessage}</Text>
          </View>
        </View>
      </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.darkSurface,
    justifyContent: 'space-between',
    paddingVertical: 54,
    paddingHorizontal: 22,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.successContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  liveBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.onSuccessContainer,
  },
  versionBadge: {
    backgroundColor: Colors.darkSurfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  versionBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onDarkSurface,
  },
  logoEmblem: {
    width: '100%',
    height: 240,
    borderRadius: 20,
    backgroundColor: Colors.darkSurfaceElevated,
    borderWidth: 1,
    borderColor: Colors.darkSurfaceElevated,
    overflow: 'hidden',
    marginBottom: 24,
  },
  logoEmblemImage: {
    width: '100%',
    height: '100%',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  stepPillActive: {
    width: 32,
    height: 8,
    borderRadius: 999,
    backgroundColor: Colors.primary,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.darkSurfaceElevated,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.onDarkSurface,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 14,
    color: Colors.onDarkSurfaceMuted,
    marginTop: 10,
    lineHeight: 20,
  },
  footer: {
    width: '100%',
    alignItems: 'center',
  },
  loaderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.darkSurfaceElevated,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    width: '100%',
    justifyContent: 'center',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onDarkSurface,
  },
});
