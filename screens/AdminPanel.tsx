import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow, getBloodAvailability } from '../lib/theme';
import { Card, SectionHeader, StatusBadge, BloodGroupPill, AvailabilityDot } from '../components/UIComponents';
import api from '../services/api';
import { useApp } from '../lib/context';
import { BloodRequest } from '../lib/data';

interface Props { onBack: () => void; onViewRequest: (id: string) => void; }

const TABS = [
  { key: 'overview',   label: 'Overview',  icon: 'grid-outline' },
  { key: 'requests',   label: 'Requests',  icon: 'document-text-outline' },
  { key: 'inventory',  label: 'Inventory', icon: 'water-outline' },
  { key: 'donors',     label: 'Donors',    icon: 'people-outline' },
] as const;

type Tab = typeof TABS[number]['key'];

export default function AdminPanel({ onBack, onViewRequest }: Props) {
  const { requests, inventory, donors, refreshing, fetchHomeData, fetchDonors, fetchRequests, setRequests } = useApp();
  const [tab, setTab] = useState<Tab>('overview');

  useEffect(() => {
    fetchHomeData();
    fetchDonors({ role: 'donor' });
  }, []);

  const fetchData = fetchHomeData; // Fallback for any refresh trigger

  const updateRequestStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/requests/${id}/status`, { status });
      setRequests((prev: BloodRequest[]) => prev.map(r => (r as any)._id === id || r.id === id ? { ...r, status } : r) as BloodRequest[]);
    } catch (err) {
      Alert.alert('Error', 'Failed to update request status');
    }
  };

  const restockBlood = async (bloodGroup: string) => {
    Alert.prompt(
      `Restock ${bloodGroup}`,
      'Enter new unit count:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: async (val?: string) => {
            const units = parseInt(val || '0');
            if (isNaN(units)) return Alert.alert('Error', 'Invalid count');
            try {
              await api.post('/inventory', { bloodGroup, units, trend: 'up' });
              await fetchHomeData();
              Alert.alert('Success', `${bloodGroup} restocked to ${units} units.`);
            } catch (err) {
              Alert.alert('Error', 'Failed to update inventory');
            }
          }
        }
      ],
      'plain-text',
      '20'
    );
  };

  const approve = (id: string) => Alert.alert('Approve', 'Approve this request?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Approve', onPress: () => updateRequestStatus(id, 'Accepted') },
  ]);
  const reject = (id: string) => Alert.alert('Reject', 'Reject this request?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Reject', style: 'destructive', onPress: () => updateRequestStatus(id, 'Rejected') },
  ]);

  const totalUnits = inventory.reduce((a, b) => a + (b.units || 0), 0);
  const lowStock = inventory.filter(i => (i.units || 0) < 10);
  const pending = requests.filter(r => r.status === 'Pending').length;
  const critical = requests.filter(r => (r.urgency === 'Critical' || r.isEmergency) && r.status === 'Pending').length;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Header */}
      <View style={s.header}>
        <LinearGradient colors={['#E65100', '#F57C00'] as [string, string]} style={StyleSheet.absoluteFill} />
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>Admin Panel</Text>
          <Text style={s.headerSub}>InnoReva Blood Bank System</Text>
        </View>
        <View style={s.adminBadge}><Ionicons name="shield-checkmark" size={18} color={Colors.white} /></View>
      </View>

      {/* Tab bar */}
      <View style={s.tabBar}>
        {TABS.map(t => (
          <TouchableOpacity key={t.key} style={[s.tabItem, tab === t.key && s.tabItemActive]} onPress={() => setTab(t.key)}>
            <Ionicons name={t.icon as any} size={16} color={tab === t.key ? '#E65100' : Colors.textSecondary} />
            <Text style={[s.tabLabel, tab === t.key && s.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <>
            {/* KPI grid */}
            <View style={s.kpiGrid}>
              {[
                { label: 'Total Units',    value: totalUnits, icon: 'water',          color: Colors.primary },
                { label: 'Pending',        value: pending,    icon: 'time',           color: Colors.warningMid },
                { label: 'Critical',       value: critical,   icon: 'warning',        color: Colors.dangerMid },
                { label: 'Low Stock',      value: lowStock.length, icon: 'alert-circle', color: Colors.dangerMid },
                { label: 'Total Donors',   value: donors.length, icon: 'people',  color: Colors.infoMid },
                { label: 'Available',      value: donors.filter(d => d.isAvailable).length, icon: 'heart', color: Colors.successMid },
              ].map((k, i) => (
                <Card key={i} style={s.kpiCard} padding={Spacing.md}>
                  <View style={[s.kpiIcon, { backgroundColor: k.color + '18' }]}>
                    <Ionicons name={k.icon as any} size={18} color={k.color} />
                  </View>
                  <Text style={[s.kpiValue, { color: k.color }]}>{k.value}</Text>
                  <Text style={s.kpiLabel}>{k.label}</Text>
                </Card>
              ))}
            </View>

            {/* Low stock alerts */}
            {lowStock.length > 0 && (
              <>
                <SectionHeader title="⚠️ Low Stock Alerts" />
                {lowStock.map(item => (
                  <Card key={item.bloodGroup} style={[s.alertCard, { borderLeftColor: Colors.dangerMid }] as any}>
                    <View style={s.alertRow}>
                      <BloodGroupPill group={item.bloodGroup} size="sm" selected />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={s.alertTitle}>{item.bloodGroup} — Only {item.units} units left</Text>
                        <Text style={s.alertSub}>Last updated: {item.lastUpdated}</Text>
                      </View>
                      <TouchableOpacity style={s.restockBtn} onPress={() => restockBlood(item.bloodGroup)}>
                        <Text style={s.restockBtnText}>Restock</Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                ))}
              </>
            )}

            {/* Recent critical requests */}
            <SectionHeader title="Critical Requests" style={{ marginTop: Spacing.lg }} />
            {requests.filter(r => r.urgency === 'Critical' || r.isEmergency).slice(0, 3).map(req => (
              <TouchableOpacity key={(req as any)._id || req.id} onPress={() => onViewRequest((req as any)._id || req.id)}>
                <Card style={[s.reqCard, { borderLeftColor: Colors.dangerMid }] as any}>
                  <View style={s.reqRow}>
                    <BloodGroupPill group={req.bloodGroup} size="xs" selected />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={s.reqName}>{req.patientName}</Text>
                      <Text style={s.reqSub}>{req.hospital} · {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : req.date}</Text>
                    </View>
                    <StatusBadge status={req.status} size="sm" />
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* REQUESTS */}
        {tab === 'requests' && (
          <>
            <View style={s.filterRow}>
              {['All', 'Pending', 'Accepted', 'Rejected'].map(f => (
                <TouchableOpacity key={f} style={s.filterChip}><Text style={s.filterChipText}>{f}</Text></TouchableOpacity>
              ))}
            </View>
            {requests.map(req => (
              <TouchableOpacity key={(req as any)._id || req.id} onPress={() => onViewRequest((req as any)._id || req.id)}>
                <Card style={[s.reqCard, req.urgency === 'Critical' && { borderLeftColor: Colors.dangerMid }] as any}>
                  <View style={s.reqRow}>
                    <BloodGroupPill group={req.bloodGroup} size="xs" selected />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={s.reqName}>{req.patientName}</Text>
                      <Text style={s.reqSub}>{req.hospital}</Text>
                      <Text style={s.reqSub}>{req.quantity} unit(s) · {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : req.date}</Text>
                    </View>
                    <View style={{ gap: 4, alignItems: 'flex-end' }}>
                      <StatusBadge status={req.urgency} size="sm" />
                      <StatusBadge status={req.status} size="sm" />
                    </View>
                  </View>
                  {req.status === 'Pending' && (
                    <View style={s.adminActions}>
                      <TouchableOpacity style={s.approveBtn} onPress={() => approve(req.id)}>
                        <Ionicons name="checkmark" size={14} color={Colors.white} />
                        <Text style={s.adminActionText}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={s.rejectBtn} onPress={() => reject(req.id)}>
                        <Ionicons name="close" size={14} color={Colors.white} />
                        <Text style={s.adminActionText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </Card>
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* INVENTORY */}
        {tab === 'inventory' && (
          <>
            <Card style={s.invSummary}>
              <Text style={s.invSummaryTitle}>Total Blood Stock</Text>
              <Text style={s.invSummaryNum}>{totalUnits} <Text style={{ fontSize: FontSize.xl }}>units</Text></Text>
              <Text style={s.invSummaryDate}>Last updated: 2 hrs ago</Text>
            </Card>
            {inventory.map(item => {
              const av = getBloodAvailability(item.units);
              const color = av === 'available' ? Colors.successMid : av === 'limited' ? Colors.warningMid : Colors.dangerMid;
              return (
                <Card key={item.bloodGroup} style={s.invCard}>
                  <View style={s.invRow}>
                    <BloodGroupPill group={item.bloodGroup} size="md" selected />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={s.invGroup}>{item.bloodGroup} Blood</Text>
                      <Text style={s.invDate}>{item.lastUpdated ? new Date(item.lastUpdated).toLocaleDateString() : 'N/A'} · Trend: {item.trend === 'up' ? '↑ Rising' : item.trend === 'down' ? '↓ Falling' : '→ Stable'}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[s.invUnits, { color }]}>{item.units}</Text>
                      <Text style={s.invUnitLabel}>units</Text>
                      <AvailabilityDot units={item.units} size={10} />
                    </View>
                  </View>
                  <View style={s.invBar}>
                    <View style={[s.invBarFill, { width: `${Math.min((item.units / 60) * 100, 100)}%`, backgroundColor: color }]} />
                  </View>
                  <View style={s.invBarLabels}>
                    <Text style={s.invBarLabel}>0</Text>
                    <Text style={[s.invBarLabel, { color }]}>{av.charAt(0).toUpperCase() + av.slice(1)}</Text>
                    <Text style={s.invBarLabel}>60+</Text>
                  </View>
                </Card>
              );
            })}
          </>
        )}

        {/* DONORS */}
        {tab === 'donors' && (
          <>
            <View style={s.donorsSummary}>
              <Text style={s.donorsSummaryText}>
                {donors.filter(d => d.isAvailable).length} of {donors.length} donors currently available
              </Text>
            </View>
            {donors.map(d => (
              <Card key={(d as any)._id || d.id} style={s.donorCard}>
                <View style={s.donorRow}>
                  <View style={s.donorAvatar}><Text style={s.donorAvatarText}>{d.name[0]}</Text></View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={s.donorName}>{d.name}</Text>
                      {d.verified && <Ionicons name="checkmark-circle" size={14} color={Colors.infoMid} />}
                    </View>
                    <Text style={s.donorSub}>{d.bloodGroup} · {d.location} · {d.totalDonations} donations</Text>
                    <Text style={s.donorSub}>Last: {d.lastDonation}</Text>
                  </View>
                  <View style={[s.availDot, { backgroundColor: d.isAvailable ? Colors.successMid : Colors.grey400 }]} />
                </View>
              </Card>
            ))}
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.lg, overflow: 'hidden' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.white },
  headerSub: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.75)' },
  adminBadge: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  tabBar: { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tabItem: { flex: 1, flexDirection: 'column', alignItems: 'center', gap: 2, paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabItemActive: { borderBottomColor: '#E65100' },
  tabLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  tabLabelActive: { color: '#E65100', fontWeight: FontWeight.bold },
  scroll: { padding: Spacing.xl, paddingBottom: 80 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.xl },
  kpiCard: { width: '30%', alignItems: 'center', flexGrow: 1 },
  kpiIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  kpiValue: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold },
  kpiLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary, textAlign: 'center' },
  alertCard: { marginBottom: Spacing.sm, borderLeftWidth: 3 },
  alertRow: { flexDirection: 'row', alignItems: 'center' },
  alertTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.text },
  alertSub: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 2 },
  restockBtn: { backgroundColor: Colors.primaryBg, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: Colors.primaryLight },
  restockBtnText: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.bold },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.lg, flexWrap: 'wrap' },
  filterChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  filterChipText: { fontSize: FontSize.xs, color: Colors.textSecondary },
  reqCard: { marginBottom: Spacing.sm, borderLeftWidth: 3, borderLeftColor: Colors.border },
  reqRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  reqName: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  reqSub: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 1 },
  adminActions: { flexDirection: 'row', gap: 10, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  approveBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: Colors.successMid, borderRadius: Radius.full, paddingVertical: 8 },
  rejectBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: Colors.dangerMid, borderRadius: Radius.full, paddingVertical: 8 },
  adminActionText: { fontSize: FontSize.xs, color: Colors.white, fontWeight: FontWeight.bold },
  invSummary: { alignItems: 'center', padding: Spacing.xl, marginBottom: Spacing.lg, backgroundColor: Colors.primaryBg },
  invSummaryTitle: { fontSize: FontSize.sm, color: Colors.textSecondary },
  invSummaryNum: { fontSize: FontSize.display, fontWeight: FontWeight.black, color: Colors.primary },
  invSummaryDate: { fontSize: FontSize.xxs, color: Colors.textLight, marginTop: 2 },
  invCard: { marginBottom: Spacing.sm },
  invRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  invGroup: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  invDate: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 2 },
  invUnits: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold },
  invUnitLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  invBar: { height: 8, backgroundColor: Colors.grey200, borderRadius: 4, overflow: 'hidden', marginBottom: 4 },
  invBarFill: { height: 8, borderRadius: 4 },
  invBarLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  invBarLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  donorsSummary: { backgroundColor: Colors.primaryBg, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.lg },
  donorsSummaryText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.semibold },
  donorCard: { marginBottom: Spacing.sm },
  donorRow: { flexDirection: 'row', alignItems: 'center' },
  donorAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center' },
  donorAvatarText: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.primary },
  donorName: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  donorSub: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 1 },
  availDot: { width: 10, height: 10, borderRadius: 5 },
});
