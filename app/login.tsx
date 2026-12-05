import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useAppStore } from '../src/store/authStore';
import { Colors, Shadows } from '../src/theme/colors';
import { CompanyLogo } from '../src/components/CompanyLogo';

/**
 * Screen 0.2 - Vendor Login Screen
 * Features:
 * 1. Registered Vendor Mobile Number validation against Google Sheet
 * 2. Auto-OTP Read & Fill (SMS Retriever simulation + native autofill attributes)
 * 3. Automatic verification & sign-in issuing a 24-Hour Session Token
 * 4. Optional Google Sheets Web App URL configuration panel
 */
export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? RNStatusBar.currentHeight || 32 : 44
  );

  const requestOtp = useAppStore(state => state.requestOtp);
  const verifyOtpAndSignIn = useAppStore(state => state.verifyOtpAndSignIn);

  const [mobile, setMobile] = useState('6092455237');
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [autoReadStatus, setAutoReadStatus] = useState<string>('');
  const [incomingSmsBanner, setIncomingSmsBanner] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(t => clearTimeout(t));
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach(t => clearTimeout(t));
    timersRef.current = [];
  };

  const triggerAutoOtpReadAndSignIn = (targetMobile: string, code: string) => {
    clearTimers();
    const chars = code.padEnd(4, '0').slice(0, 4).split('');

    setAutoReadStatus('Listening for incoming SMS OTP...');

    // Step 1: Show simulated SMS Retriever notification banner
    const t1 = setTimeout(() => {
      setIncomingSmsBanner(
        `PACKER-SOLUTIONS: Your Partner Login OTP is ${code}. Valid for 10 mins. Auto-reading...`
      );
      setAutoReadStatus('SMS detected! Auto-filling OTP digits...');
    }, 550);

    // Step 2: Fill digits sequentially like native SMS auto-fill
    chars.forEach((digit, idx) => {
      const tDigit = setTimeout(() => {
        setOtpDigits(prev => {
          const next = [...prev];
          next[idx] = digit;
          return next;
        });
      }, 950 + idx * 180);
      timersRef.current.push(tDigit);
    });

    // Step 3: Automatically validate OTP and sign in with 24h session token
    const tVerify = setTimeout(async () => {
      setAutoReadStatus(
        'OTP auto-verified! Issuing 24-hour partner session token...'
      );
      setLoading(true);
      try {
        await verifyOtpAndSignIn(targetMobile, code);
        router.replace('/(tabs)');
      } catch (err: any) {
        setErrorMsg(err?.message || 'OTP verification failed');
        setLoading(false);
      }
    }, 950 + 4 * 180 + 350);

    timersRef.current.push(t1, tVerify);
  };

  const handleRequestOtp = async () => {
    setErrorMsg(null);
    const cleaned = mobile.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit partner mobile number.');
      return;
    }

    setLoading(true);
    try {
      const { otp } = await requestOtp(cleaned);
      setLoading(false);
      setOtpDigits(['', '', '', '']);
      setStep('otp');
      triggerAutoOtpReadAndSignIn(cleaned, otp);
    } catch (err: any) {
      setLoading(false);
      setErrorMsg(err?.message || 'Unable to request OTP.');
    }
  };

  const handleManualVerify = async () => {
    const code = otpDigits.join('');
    if (code.length !== 4) {
      setErrorMsg('Please enter all 4 OTP digits.');
      return;
    }
    clearTimers();
    setLoading(true);
    try {
      await verifyOtpAndSignIn(mobile, code);
      router.replace('/(tabs)');
    } catch (err: any) {
      setLoading(false);
      setErrorMsg(err?.message || 'OTP verification failed');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Brand Hero with Company Logo */}
        <View style={[styles.heroHeader, { paddingTop: topInset + 22 }]}>
          <View style={styles.heroTopRow}>
            <View style={styles.logoTitleCluster}>
              <CompanyLogo size={62} elevated />
              <View>
                <Text style={styles.heroTitle}>PackerSolutions</Text>
                <Text style={styles.heroTagline}>
                  Effortless Moves, Perfect Homes
                </Text>
              </View>
            </View>
          </View>
          <Text style={styles.heroSubtitle}>
            Sign in to manage shifting orders, dispatch offers & fleet schedules
          </Text>

          {/* Incoming SMS Auto-Read Banner */}
          {incomingSmsBanner && (
            <View style={styles.smsBanner}>
              <View style={styles.smsIconCircle}>
                <MaterialCommunityIcons
                  name="message-text-clock"
                  size={18}
                  color={Colors.brandBlue}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.smsHeaderLabel}>
                  AUTO-OTP SMS RETRIEVER • NOW
                </Text>
                <Text style={styles.smsBodyText}>{incomingSmsBanner}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Main Auth Card */}
        <View style={styles.authCard}>
          {step === 'mobile' ? (
            <>
              <View style={styles.cardHeaderBlock}>
                <Text style={styles.cardTitle}>Partner Sign In</Text>
                <Text style={styles.cardSubtitle}>
                  Enter your registered vendor mobile number for instant
                  Auto-OTP verification
                </Text>
              </View>

              <Text style={styles.inputLabel}>REGISTERED MOBILE NUMBER</Text>
              <View style={styles.phoneInputWrapper}>
                <View style={styles.countryCodeBox}>
                  <Text style={styles.countryCodeText}>🇮🇳 +91</Text>
                </View>
                <TextInput
                  style={styles.phoneInput}
                  value={mobile}
                  onChangeText={txt => setMobile(txt.replace(/\D/g, ''))}
                  placeholder="6092455237"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  accessibilityLabel="Registered Mobile Number"
                />
                {mobile.length === 10 && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={Colors.emerald}
                    style={{ marginRight: 12 }}
                  />
                )}
              </View>

              {/* Demo Vendor Quick Fill Pill */}
              <View style={styles.demoVendorRow}>
                <MaterialCommunityIcons
                  name="account-check-outline"
                  size={15}
                  color={Colors.brandBlue}
                />
                <Text style={styles.demoVendorText}>
                  Demo Vendor: <Text style={{ fontWeight: '800' }}>Karuneswaran K</Text> (6092455237)
                </Text>
              </View>

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Ionicons
                    name="alert-circle"
                    size={16}
                    color={Colors.roseDark}
                  />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleRequestOtp}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <>
                    <Text style={styles.primaryButtonText}>
                      Send OTP & Auto-Verify
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={18}
                      color={Colors.electricLimeText}
                    />
                  </>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.otpHeaderRow}>
                <TouchableOpacity
                  onPress={() => {
                    clearTimers();
                    setStep('mobile');
                    setIncomingSmsBanner(null);
                  }}
                  style={styles.editNumberBtn}
                >
                  <Ionicons
                    name="arrow-back"
                    size={16}
                    color={Colors.brandBlue}
                  />
                  <Text style={styles.editNumberText}>Change Number</Text>
                </TouchableOpacity>

                <View style={styles.autoFillBadge}>
                  <MaterialCommunityIcons
                    name="cellphone-message"
                    size={14}
                    color={Colors.emeraldDark}
                  />
                  <Text style={styles.autoFillBadgeText}>Auto-OTP Active</Text>
                </View>
              </View>

              <Text style={styles.cardTitle}>Auto-Verifying OTP</Text>
              <Text style={styles.cardSubtitle}>
                Reading 4-digit OTP sent to{' '}
                <Text style={{ fontWeight: '700', color: Colors.textPrimary }}>
                  +91 {mobile}
                </Text>
              </Text>

              {/* 4-Digit OTP Boxes */}
              <View style={styles.otpBoxesRow}>
                {otpDigits.map((digit, index) => (
                  <View
                    key={index}
                    style={[
                      styles.otpBox,
                      digit !== '' && styles.otpBoxFilled,
                    ]}
                  >
                    <TextInput
                      style={styles.otpDigitText}
                      value={digit}
                      maxLength={1}
                      keyboardType="number-pad"
                      textContentType="oneTimeCode"
                      autoComplete="sms-otp"
                      onChangeText={val => {
                        const clean = val.replace(/\D/g, '');
                        setOtpDigits(prev => {
                          const next = [...prev];
                          next[index] = clean;
                          return next;
                        });
                      }}
                    />
                  </View>
                ))}
              </View>

              {/* Live Auto-Read Progress Indicator */}
              <View style={styles.autoReadProgressCard}>
                <ActivityIndicator size="small" color={Colors.brandBlue} />
                <Text style={styles.autoReadProgressText}>
                  {autoReadStatus || 'Auto-filling OTP & signing in...'}
                </Text>
              </View>

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Ionicons
                    name="alert-circle"
                    size={16}
                    color={Colors.roseDark}
                  />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleManualVerify}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryButtonText}>
                  {loading ? 'Signing In...' : 'Verify & Sign In Now'}
                </Text>
                <Ionicons
                  name="checkmark-done"
                  size={18}
                  color={Colors.white}
                />
              </TouchableOpacity>
            </>
          )}

          {/* Session Lifespan Info Strip */}
          <View style={styles.sessionInfoFooter}>
            <MaterialCommunityIcons
              name="clock-check-outline"
              size={16}
              color={Colors.textSecondary}
            />
            <Text style={styles.sessionInfoText}>
              Session remains valid for <Text style={{ fontWeight: '700' }}>24 hours</Text> with automatic token refresh.
            </Text>
          </View>
        </View>

        {/* Logistics Tagline on White/Light Background */}
        <View style={styles.logisticsTaglineContainer}>
          <Text style={styles.logisticsTaglineText}>
            Reliable Relocation • On-Time Delivery • Seamless Logistics
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 36,
  },
  heroHeader: {
    backgroundColor: Colors.navyDeep,
    paddingTop: Platform.OS === 'ios' ? 60 : 42,
    paddingBottom: 48,
    paddingHorizontal: 22,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  logoTitleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroTagline: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.amberGold,
    marginTop: 2,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 6,
    lineHeight: 19,
  },
  smsBanner: {
    marginTop: 18,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderLeftWidth: 4,
    borderLeftColor: Colors.brandBlue,
    ...Shadows.elevated,
  },
  smsIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.brandBlueLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smsHeaderLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.brandBlue,
    letterSpacing: 0.6,
  },
  smsBodyText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  authCard: {
    backgroundColor: Colors.surface,
    marginHorizontal: 18,
    marginTop: -26,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.elevated,
  },
  cardHeaderBlock: {
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  phoneInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  countryCodeBox: {
    paddingHorizontal: 14,
    paddingVertical: 15,
    backgroundColor: '#E2E8F0',
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  countryCodeText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.8,
  },
  demoVendorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: Colors.brandBlueLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  demoVendorText: {
    fontSize: 12,
    color: Colors.brandBlueDark,
    fontWeight: '600',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.roseLight,
    padding: 12,
    borderRadius: 12,
    marginTop: 14,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.roseDark,
    flex: 1,
  },
  primaryButton: {
    marginTop: 18,
    backgroundColor: Colors.electricLime,
    borderRadius: 999,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...Shadows.card,
  },
  primaryButtonText: {
    color: Colors.electricLimeText,
    fontSize: 15,
    fontWeight: '900',
  },
  otpHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  editNumberBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editNumberText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.brandBlue,
  },
  autoFillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.emeraldLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  autoFillBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emeraldDark,
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginVertical: 20,
  },
  otpBox: {
    flex: 1,
    height: 60,
    borderRadius: 14,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxFilled: {
    backgroundColor: Colors.brandBlueLight,
    borderColor: Colors.brandBlue,
  },
  otpDigitText: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    width: '100%',
  },
  autoReadProgressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  autoReadProgressText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    flex: 1,
  },
  sessionInfoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  sessionInfoText: {
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
  },
  logisticsTaglineContainer: {
    marginTop: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  logisticsTaglineText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    textAlign: 'center',
    letterSpacing: 0.4,
  },
});
