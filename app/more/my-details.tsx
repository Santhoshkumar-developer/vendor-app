import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '../../src/components/AppHeader';
import { useAppStore } from '../../src/store/authStore';
import { Colors, Shadows } from '../../src/theme/colors';

/**
 * Screen 3.1 - My Details Screen (Sub-screen of More)
 * Preserves all 5 read-only vendor profile fields in a modern KYC identity design:
 * 1. Name -> Karuneswaran K
 * 2. Mobile -> 6092455237
 * 3. Legal Name -> Karuneswaran
 * 4. Trade Name -> KKM P&M (MB)
 * 5. Active -> true
 */
export default function MyDetailsScreen() {
  const vendor = useAppStore(state => state.vendor);

  const profileFields = [
    {
      label: 'Name',
      value: vendor.name,
      icon: 'account-circle-outline' as const,
      caption: 'Authorized Partner Representative',
    },
    {
      label: 'Mobile',
      value: vendor.mobile,
      icon: 'cellphone-check' as const,
      caption: 'Registered OTP & Dispatch Number',
    },
    {
      label: 'Legal Name',
      value: vendor.legal_name,
      icon: 'certificate-outline' as const,
      caption: 'PAN / GST Legal Entity Holder',
    },
    {
      label: 'Trade Name',
      value: vendor.trade_name,
      icon: 'storefront-outline' as const,
      caption: 'Operating Packers & Movers Brand',
    },
    {
      label: 'Active',
      value: String(vendor.active),
      icon: 'shield-check-outline' as const,
      caption: 'Partner Dispatch Eligibility Status',
      isStatus: true,
    },
  ];

  return (
    <View style={styles.screen}>
      <AppHeader
        title="My Details"
        subtitle="Verified Partner KYC & Business Identity"
        showBack
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Top Verified Partner Banner */}
        <View style={styles.kycBanner}>
          <View style={styles.kycBadgeIcon}>
            <MaterialCommunityIcons
              name="check-decagram"
              size={26}
              color={Colors.emerald}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.kycBannerTitle}>
              PackerSolutions Verified Partner
            </Text>
            <Text style={styles.kycBannerSub}>
              Vendor ID: {vendor.vendor_id} • {vendor.tier}
            </Text>
          </View>
        </View>

        {/* 5 Profile Data Cards */}
        {profileFields.map(field => (
          <View key={field.label} style={styles.fieldCard}>
            <View style={styles.fieldHeaderRow}>
              <View style={styles.labelCluster}>
                <MaterialCommunityIcons
                  name={field.icon}
                  size={18}
                  color={Colors.brandBlue}
                />
                <Text style={styles.fieldLabel}>{field.label}</Text>
              </View>
              <Ionicons
                name="lock-closed-outline"
                size={14}
                color={Colors.textMuted}
              />
            </View>

            <View style={styles.valueContainer}>
              <Text
                style={[
                  styles.fieldValue,
                  field.isStatus && { color: Colors.emeraldDark },
                ]}
              >
                {field.value}
              </Text>
              {field.isStatus && (
                <View style={styles.activeDotBadge}>
                  <View style={styles.greenDot} />
                  <Text style={styles.activeDotText}>Verified Active</Text>
                </View>
              )}
            </View>

            <Text style={styles.fieldCaption}>{field.caption}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 36,
  },
  kycBanner: {
    backgroundColor: Colors.navyDeep,
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
    ...Shadows.card,
  },
  kycBadgeIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kycBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.white,
  },
  kycBannerSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  fieldCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  fieldHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  labelCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  valueContainer: {
    backgroundColor: Colors.brandBlueLight,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.brandBlueSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  activeDotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.emeraldLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  greenDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.emerald,
  },
  activeDotText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emeraldDark,
  },
  fieldCaption: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
  },
});
