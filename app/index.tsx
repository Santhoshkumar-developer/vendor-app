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
      <View style={styles.glowCircleTop} />
      <View style={styles.glowCircleBottom} />

      <Animated.View
        style={[
          styles.centerContent,
          { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={styles.logoEmblem}>
          <Image
            source={AppImages.heroParcelCourier}
            style={styles.logoEmblemImage}
            resizeMode="cover"
          />
        </View>

        <View style={styles.brandBadge}>
          <Text style={styles.brandBadgeText}>PARTNER PORTAL</Text>
        </View>

        <Text style={styles.brandTitle}>PackerSolutions</Text>
        <Text style={styles.brandSubtitle}>
          Vendor Order & Fleet Fulfillment System
        </Text>
      </Animated.View>

      <View style={styles.footer}>
        <View style={styles.loaderBox}>
          <ActivityIndicator size="small" color={Colors.amberGold} />
          <Text style={styles.statusText}>{sessionStatusMessage}</Text>
        </View>
        <Text style={styles.versionText}>
          SDLC Enterprise Build • v2.43.0 • Google Sheets Cloud Sync
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.navyDeep,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 60,
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  glowCircleTop: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(37, 99, 235, 0.18)',
  },
  glowCircleBottom: {
    position: 'absolute',
    bottom: -140,
    left: -90,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoEmblem: {
    width: 112,
    height: 112,
    borderRadius: 30,
    backgroundColor: Colors.royalBlueDeep,
    borderWidth: 2,
    borderColor: Colors.electricLime,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logoEmblemImage: {
    width: '100%',
    height: '100%',
  },
  brandBadge: {
    backgroundColor: Colors.electricLime,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  brandBadgeText: {
    color: Colors.electricLimeText,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: -0.6,
  },
  brandSubtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 8,
    textAlign: 'center',
  },
  footer: {
    width: '100%',
    alignItems: 'center',
    gap: 14,
  },
  loaderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  versionText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
});
