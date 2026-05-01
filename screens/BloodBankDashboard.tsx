import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow } from '../lib/theme';
import { Card, SectionHeader, StatusBadge, BloodGroupPill } from '../components/UIComponents';
import { useApp } from '../lib/context';
import { BloodInventory } from '../lib/data';

interface Props {
  onAddStock: () => void;
}

export default function BloodBankDashboard({ onAddStock }: Props) {
  const { user, inventory: contextInventory, refreshing } = useApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'inventory' | 'transfers' | 'banks'>('overview');
  const [transfers, setTransfers] = useState<any[]>([]);
  const [partnerBanks, setPartnerBanks] = useState<any[]>([]);

  const inventory: BloodInventory[] = contextInventory;
  const totalUnits = inventory.reduce((a, b) => a + b.units, 0);
  const lowStock = inventory.filter(i => i.units < 15);

  const tabs = [
    { key: 'overview',   label: 'Overview',  icon: 'grid-outline' },
    { key: 'inventory',  label: 'Inventory', icon: 'water-outline' },
    { key: 'transfers',  label: 'Transfers', icon: 'swap-horizontal-outline' },
    { key: 'banks',      label: 'Network',   icon: 'business-outline' },
  ] as const;

  const transferStatusColor = (s: string) => {
    if (s === 'Delivered') return Colors.success;
    if (s === 'In Transit') return '#1565C0';
    return Colors.warning;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.orgIcon}>
            <Ionicons name="water" size={22} color={Colors.white} />
          </View>
          <View>
            <Text style={styles.headerTitle} numberOfLines={1}>{user?.name}</Text>
            <View style={styles.verifiedRow}>
              <Ionicons name="checkmark-circle" size={12} color="#CE93D8" />
              <Text style={styles.verifiedText}>Accredited Blood Bank</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity style={styles.addStockBtn} onPress={onAddStock}>
          <Ionicons name="add" size={18} color={Colors.white} />
          <Text style={styles.addStockText}>Add Stock</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {tabs.map(t => (
          <TouchableOpacity key={t.key} style={[styles.tabItem, activeTab === t.key && styles.tabActive]} onPress={() => setActiveTab(t.key)}>
            <Ionicons name={t.icon as any} size={15} color={activeTab === t.key ? '#6A1B9A' : Colors.textSecondary} />
            <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <>
            {/* Hero stock card */}
            <View style={styles.heroCard}>
              <View style={styles.heroBg} />
              <View style={styles.heroContent}>
                <View>
                  <Text style={styles.heroLabel}>Total Blood Stock</Text>
                  <Text style={styles.heroNum}>{totalUnits}</Text>
                  <Text style={styles.heroUnit}>units available</Text>
                </View>
                <View style={styles.heroRight}>
                  <View style={styles.heroStat}>
                    <Text style={styles.heroStatNum}>{inventory.length}</Text>
                    <Text style={styles.heroStatLabel}>Blood Types</Text>
                  </View>
                  <View style={styles.heroStatDivider} />
                  <View style={styles.heroStat}>
                    <Text style={[styles.heroStatNum, { color: lowStock.length > 0 ? '#FFCDD2' : '#C8E6C9' }]}>{lowStock.length}</Text>
                    <Text style={styles.heroStatLabel}>Low Stock</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Low stock alerts */}
            {lowStock.length > 0 && (
              <>
                <SectionHeader title="⚠️ Low Stock Alerts" />
                {lowStock.map(item => (
                  <Card key={item.bloodGroup} style={[styles.alertCard] as any}>
                    <View style={styles.alertRow}>
                      <BloodGroupPill group={item.bloodGroup} size="sm" />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.alertTitle}>{item.bloodGroup} — Only {item.units} units left</Text>
                        <Text style={styles.alertSub}>Critically low — request replenishment</Text>
                      </View>
                      <TouchableOpacity style={styles.restockBtn} onPress={onAddStock}>
                        <Text style={styles.restockBtnText}>Restock</Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                ))}
              </>
            )}

            {/* Org info */}
            <Card style={styles.infoCard}>
              <Text style={styles.sectionTitle}>Blood Bank Information</Text>
              {[
                { icon: 'location-outline',      label: 'Location',          value: user?.location },
                { icon: 'call-outline',          label: 'Phone',             value: user?.phone },
                { icon: 'mail-outline',          label: 'Email',             value: user?.email },
                { icon: 'document-text-outline', label: 'License No.',       value: user?.licenseNo },
                { icon: 'time-outline',          label: 'Operating Hours',   value: user?.operatingHours },
                { icon: 'archive-outline',       label: 'Storage Capacity',  value: `${user?.capacity?.toLocaleString() ?? '5,000'} units` },
              ].map((row, i) => (
                <View key={i} style={styles.infoRow}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons name={row.icon as any} size={15} color='#6A1B9A' />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>{row.label}</Text>
                    <Text style={styles.infoValue}>{row.value || '—'}</Text>
                  </View>
                </View>
              ))}
            </Card>

            {/* Recent transfers */}
            <SectionHeader title="Recent Transfers" action="View All" onAction={() => setActiveTab('transfers')} />
            {transfers.slice(0, 3).map((t, i) => (
              <Card key={t.id} style={styles.transferCard}>
                <View style={styles.transferRow}>
                  <BloodGroupPill group={t.bloodGroup} size="sm" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.transferFlow}>
                      <Text style={styles.transferOrg} numberOfLines={1}>{t.from}</Text>
                      <Ionicons name="arrow-forward" size={13} color={Colors.textSecondary} />
                      <Text style={styles.transferOrg} numberOfLines={1}>{t.to}</Text>
                    </View>
                    <Text style={styles.transferMeta}>{t.units} unit(s) · {t.date}</Text>
                  </View>
                  <View style={[styles.transferStatusDot, { backgroundColor: transferStatusColor(t.status) }]} />
                </View>
              </Card>
            ))}
          </>
        )}

        {/* INVENTORY */}
        {activeTab === 'inventory' && (
          <>
            <Card style={styles.invSummary}>
              <Text style={styles.invSummaryTitle}>Total Stock · {user?.name}</Text>
              <Text style={styles.invSummaryNum}>{totalUnits} <Text style={styles.invSummaryUnit}>units</Text></Text>
              <Text style={styles.invSummaryDate}>Capacity: {user?.capacity?.toLocaleString() ?? '5,000'} units</Text>
            </Card>

            {inventory.map(item => (
              <Card key={item.bloodGroup} style={styles.invCard}>
                <View style={styles.invRow}>
                  <BloodGroupPill group={item.bloodGroup} size="md" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.invGroup}>{item.bloodGroup} Blood</Text>
                    <Text style={styles.invDate}>Updated: {item.lastUpdated}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.invUnits, item.units < 15 && { color: Colors.danger }]}>{item.units}</Text>
                    <Text style={styles.invUnitLabel}>units</Text>
                    {item.units < 15 && <Text style={styles.lowTag}>LOW</Text>}
                  </View>
                </View>
                <View style={styles.invBar}>
                  <View style={[styles.invBarFill, {
                    width: `${Math.min((item.units / 120) * 100, 100)}%`,
                    backgroundColor: item.units < 15 ? Colors.danger : item.units < 30 ? Colors.warning : '#6A1B9A',
                  }]} />
                </View>
              </Card>
            ))}

            <TouchableOpacity style={[styles.addBtn, { backgroundColor: '#6A1B9A' }]} onPress={onAddStock}>
              <Ionicons name="add-circle" size={18} color={Colors.white} />
              <Text style={styles.addBtnText}>Add / Update Stock</Text>
            </TouchableOpacity>
          </>
        )}

        {/* TRANSFERS */}
        {activeTab === 'transfers' && (
          <>
            <Text style={styles.sectionNote}>{transfers.length} transfer records</Text>
            {transfers.map((t, i) => (
              <Card key={t.id} style={styles.transferCard}>
                <View style={styles.transferRow}>
                  <BloodGroupPill group={t.bloodGroup} size="sm" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.transferFlow}>
                      <Text style={styles.transferOrg} numberOfLines={1}>{t.from}</Text>
                      <Ionicons name="arrow-forward" size={13} color={Colors.textSecondary} />
                      <Text style={styles.transferOrg} numberOfLines={1}>{t.to}</Text>
                    </View>
                    <Text style={styles.transferMeta}>{t.units} unit(s) · {t.date}</Text>
                  </View>
                  <StatusBadge status={t.status} />
                </View>
              </Card>
            ))}
          </>
        )}

        {/* NETWORK */}
        {activeTab === 'banks' && (
          <>
            <Text style={styles.sectionNote}>Partner blood banks in your network</Text>
            {partnerBanks.length === 0 ? (
              <Text style={{ textAlign: 'center', color: Colors.textSecondary, marginVertical: Spacing.xl }}>
                No partner banks in your network yet
              </Text>
            ) : (
              partnerBanks.map(bank => (
                <Card key={bank.id} style={styles.bankCard}>
                  <View style={styles.bankHeader}>
                    <View style={styles.bankIcon}>
                      <Ionicons name="water" size={20} color='#6A1B9A' />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <View style={styles.bankNameRow}>
                        <Text style={styles.bankName}>{bank.name}</Text>
                        {bank.verified && (
                          <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
                        )}
                      </View>
                      <Text style={styles.bankMeta}>{bank.location} · {bank.distance}</Text>
                      <Text style={styles.bankMeta}>{bank.operatingHours}</Text>
                    </View>
                  </View>
                  <View style={styles.bankFooter}>
                    <TouchableOpacity style={styles.bankContactBtn}
                      onPress={() => Alert.alert('Contact', `Call: ${bank.phone}`)}>
                      <Ionicons name="call-outline" size={13} color='#6A1B9A' />
                      <Text style={styles.bankContactText}>Contact</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.bankTransferBtn}>
                      <Ionicons name="swap-horizontal-outline" size={13} color={Colors.white} />
                      <Text style={styles.bankTransferText}>Request Transfer</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              ))
            )}
          </>
        )}

      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, backgroundColor: '#6A1B9A' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  orgIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white, maxWidth: 160 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedText: { fontSize: FontSize.xs, color: '#CE93D8' },
  addStockBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  addStockText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.white },
  tabBar: { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.grey200 },
  tabItem: { flex: 1, flexDirection: 'column', alignItems: 'center', gap: 2, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: '#6A1B9A' },
  tabLabel: { fontSize: 10, color: Colors.textSecondary },
  tabLabelActive: { color: '#6A1B9A', fontWeight: FontWeight.bold },
  scroll: { padding: Spacing.xl, paddingBottom: Spacing.massive },
  heroCard: { borderRadius: Radius.xl, overflow: 'hidden', marginBottom: Spacing.xl, ...Shadow.lg },
  heroBg: { ...StyleSheet.absoluteFillObject, backgroundColor: '#6A1B9A' },
  heroContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.xl },
  heroLabel: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.8)' },
  heroNum: { fontSize: FontSize.display, fontWeight: FontWeight.extrabold, color: Colors.white },
  heroUnit: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.7)' },
  heroRight: { flexDirection: 'row', alignItems: 'center' },
  heroStat: { alignItems: 'center', paddingHorizontal: Spacing.lg },
  heroStatNum: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: Colors.white },
  heroStatLabel: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.7)' },
  heroStatDivider: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.3)' },
  alertCard: { marginBottom: Spacing.sm, borderLeftWidth: 3, borderLeftColor: Colors.danger },
  alertRow: { flexDirection: 'row', alignItems: 'center' },
  alertTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.text },
  alertSub: { fontSize: FontSize.xs, color: Colors.danger, marginTop: 2 },
  restockBtn: { backgroundColor: Colors.primaryLight, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: Colors.primary },
  restockBtnText: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.bold },
  infoCard: { marginBottom: Spacing.xl },
  sectionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.grey100 },
  infoIconWrap: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F3E5F5', alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  infoValue: { fontSize: FontSize.sm, fontWeight: FontWeight.medium, color: Colors.text },
  transferCard: { marginBottom: Spacing.sm },
  transferRow: { flexDirection: 'row', alignItems: 'center' },
  transferFlow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  transferOrg: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.text, maxWidth: 90 },
  transferMeta: { fontSize: FontSize.xs, color: Colors.textSecondary },
  transferStatusDot: { width: 10, height: 10, borderRadius: 5 },
  invSummary: { alignItems: 'center', padding: Spacing.xl, marginBottom: Spacing.lg, backgroundColor: '#F3E5F5' },
  invSummaryTitle: { fontSize: FontSize.sm, color: Colors.textSecondary },
  invSummaryNum: { fontSize: FontSize.display, fontWeight: FontWeight.extrabold, color: '#6A1B9A' },
  invSummaryUnit: { fontSize: FontSize.xl, fontWeight: FontWeight.regular },
  invSummaryDate: { fontSize: FontSize.xs, color: Colors.textLight, marginTop: 2 },
  invCard: { marginBottom: Spacing.sm },
  invRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  invGroup: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  invDate: { fontSize: FontSize.xs, color: Colors.textSecondary },
  invUnits: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: Colors.text },
  invUnitLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  lowTag: { fontSize: 9, color: Colors.danger, fontWeight: FontWeight.bold },
  invBar: { height: 6, backgroundColor: Colors.grey200, borderRadius: 3, overflow: 'hidden' },
  invBarFill: { height: 6, borderRadius: 3 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: Radius.xl, height: 50, marginTop: Spacing.lg, ...Shadow.md },
  addBtnText: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white },
  sectionNote: { fontSize: FontSize.sm, color: Colors.textSecondary, marginBottom: Spacing.md },
  bankCard: { marginBottom: Spacing.sm },
  bankHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  bankIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F3E5F5', alignItems: 'center', justifyContent: 'center' },
  bankNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bankName: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  bankMeta: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 1 },
  bankInventoryRow: { flexDirection: 'row', gap: 6, marginBottom: Spacing.md, flexWrap: 'wrap' },
  bankInvChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.md, backgroundColor: Colors.grey100, alignItems: 'center' },
  bankInvChipLow: { backgroundColor: Colors.dangerLight },
  bankInvGroup: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.text },
  bankInvUnits: { fontSize: FontSize.xs, color: Colors.textSecondary },
  bankInvMore: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.md, backgroundColor: Colors.grey200, justifyContent: 'center' },
  bankInvMoreText: { fontSize: FontSize.xs, color: Colors.textSecondary },
  bankFooter: { flexDirection: 'row', gap: 10, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.grey100 },
  bankContactBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, borderWidth: 1.5, borderColor: '#6A1B9A' },
  bankContactText: { fontSize: FontSize.xs, color: '#6A1B9A', fontWeight: FontWeight.bold },
  bankTransferBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: '#6A1B9A' },
  bankTransferText: { fontSize: FontSize.xs, color: Colors.white, fontWeight: FontWeight.bold },
});
