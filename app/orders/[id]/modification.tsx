import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../../../src/components/AppHeader';
import { AccordionCard } from '../../../src/components/AccordionCard';
import { useAppStore } from '../../../src/store/authStore';
import { Colors } from '../../../src/theme/colors';

/**
 * Screen 3.2.1.1 - Order Modification Screen
 * Preserves the 4 collapsible accordion sections from `3.2.1.1`:
 * 1. "Items" (Inventory list of shifted goods)
 * 2. "Locations" (Updates to pickup or drop address points & floor access)
 * 3. "AddOns" (Additional services: bubble wrap, cartons, carpentry)
 * 4. "ShiftingTime" (Rescheduled shifting window or slot changes)
 */
export default function OrderModificationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const getModificationById = useAppStore(state => state.getModificationById);

  const bookingId = Array.isArray(id) ? id[0] : id || 'PNM089254990';
  const mod = getModificationById(bookingId);

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Order Modification"
        subtitle={`Revision Diff Log • Booking ${bookingId}`}
        showBack
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Info Helper Banner */}
        <View style={styles.helperBanner}>
          <Ionicons
            name="git-compare-outline"
            size={18}
            color={Colors.brandBlue}
          />
          <Text style={styles.helperBannerText}>
            Tap any category below to inspect before-and-after changes synced
            from the OrderModifications sheet.
          </Text>
        </View>

        {/* 1. Items Accordion */}
        <AccordionCard
          title="Items"
          subtitle="Household inventory & quantity revisions"
          badgeCount={mod.items.length}
          iconName="sofa-Single-outline"
          iconColor={Colors.brandBlue}
          iconBg={Colors.brandBlueLight}
          defaultExpanded
        >
          {mod.items.map((entry, idx) => (
            <View
              key={idx}
              style={[
                styles.historyRow,
                idx === mod.items.length - 1 && styles.historyRowLast,
              ]}
            >
              <Text style={styles.historyDateText}>
                {entry.modifiedAt || 'Tue, 09 Jun 2026 12:52 pm'}
              </Text>
              <Text style={styles.historyDescText}>
                {entry.changeType === 'Removed'
                  ? `removed items: ${entry.previousQty} ${entry.item}`
                  : entry.changeType === 'Added'
                  ? `added items: ${entry.updatedQty} ${entry.item}`
                  : `updated items: from ${entry.previousQty} ${entry.item} to ${entry.updatedQty} ${entry.item}`}
              </Text>
            </View>
          ))}
        </AccordionCard>

        {/* 2. Locations Accordion */}
        <AccordionCard
          title="Locations"
          subtitle="Pickup/drop address, floor & lift revisions"
          badgeCount={mod.locations.length}
          iconName="map-marker-radius-outline"
          iconColor={Colors.emeraldDark}
          iconBg={Colors.emeraldLight}
          defaultExpanded
        >
          {mod.locations.map((loc, idx) => (
            <View
              key={idx}
              style={[
                styles.historyRow,
                idx === mod.locations.length - 1 && styles.historyRowLast,
              ]}
            >
              <Text style={styles.historyDateText}>
                {loc.modifiedAt || 'Tue, 09 Jun 2026 12:52 pm'}
              </Text>
              <Text style={styles.historyDescText}>
                updated {loc.field} from {loc.previous} to {loc.updated}
              </Text>
            </View>
          ))}
        </AccordionCard>

        {/* 3. AddOns Accordion */}
        <AccordionCard
          title="AddOns"
          subtitle="Packing materials, bubble wrap & carpentry"
          badgeCount={mod.addons.length}
          iconName="package-up"
          iconColor={Colors.amberDark}
          iconBg={Colors.amberLight}
          defaultExpanded
        >
          {mod.addons.map((addon, idx) => (
            <View
              key={idx}
              style={[
                styles.historyRow,
                idx === mod.addons.length - 1 && styles.historyRowLast,
              ]}
            >
              <Text style={styles.historyDateText}>
                {addon.modifiedAt || 'Tue, 09 Jun 2026 12:52 pm'}
              </Text>
              <Text style={styles.historyDescText}>
                {addon.status}: {addon.name} ({addon.previous} → {addon.updated})
              </Text>
            </View>
          ))}
        </AccordionCard>

        {/* 4. ShiftingTime Accordion */}
        <AccordionCard
          title="ShiftingTime"
          subtitle="Scheduled reporting slot & date changes"
          badgeCount={mod.shiftingTime.length}
          iconName="clock-time-four-outline"
          iconColor={Colors.indigoAccent}
          iconBg="#EEF2FF"
        >
          {mod.shiftingTime.map((slot, idx) => (
            <View key={idx} style={styles.diffBlock}>
              <Text style={styles.diffItemTitle}>{slot.field}</Text>
              <View style={styles.beforeAfterBox}>
                <Text style={styles.beforeText}>Original: {slot.previous}</Text>
                <Text style={styles.afterText}>Updated: {slot.updated}</Text>
              </View>
            </View>
          ))}
        </AccordionCard>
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
    paddingBottom: 38,
  },
  helperBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.brandBlueLight,
    borderWidth: 1,
    borderColor: Colors.brandBlueSoft,
    padding: 13,
    borderRadius: 14,
    marginBottom: 16,
  },
  helperBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.brandBlueDark,
    flex: 1,
    lineHeight: 17,
  },
  diffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
    gap: 10,
  },
  diffBlock: {
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  diffItemTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  diffComparisonText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  updatedHighlight: {
    fontWeight: '800',
    color: Colors.brandBlue,
  },
  changePill: {
    backgroundColor: Colors.brandBlueLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  changePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.brandBlue,
  },
  beforeAfterBox: {
    marginTop: 6,
    gap: 4,
  },
  beforeText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  afterText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.emeraldDark,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  historyRowLast: {
    borderBottomWidth: 0,
  },
  historyDateText: {
    width: 125,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  historyDescText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textPrimary,
    lineHeight: 19,
  },
});
