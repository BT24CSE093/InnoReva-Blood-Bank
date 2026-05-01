import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow } from '../lib/theme';
import { Card, SectionHeader, StatusBadge, BloodGroupPill } from '../components/UIComponents';
import { useApp } from '../lib/context';
import { BloodRequest } from '../lib/data';
import api from '../services/api';

interface Props {
  onNewRequest: () => void;
}

export default function HospitalDashboard({ onNewRequest }: Props) {
  const { user, requests: contextRequests, inventory: contextInventory, fetchHomeData } = useApp();
  const [requests, setRequests] = React.useState<BloodRequest[]>(contextRequests as any);
  const [transfers, setTransfers] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<'overview' | 'requests' | 'inventory' | 'transfers'>('overview');

  React.useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        await fetchHomeData();
        const res = await api.get('/transfers');
        setTransfers(res.data.map((t: any) => ({
          id: t._id,
          bloodGroup: t.bloodGroup,
          units: t.units,
          from: t.from?.name || 'Unknown',
          to: t.to?.name || 'Unknown',
          status: t.status,
          date: new Date(t.createdAt).toLocaleDateString()
        })));
      } catch (err) {
        console.warn('Dashboard fetch err:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [user]);

  const pending   = requests.filter(r => r.status === 'Pending').length;
  const approved  = requests.filter(r => r.status === 'Accepted').length;
  const fulfilled = requests.filter(r => r.status === 'Completed').length;
  const totalUnits = contextInventory.reduce((a, b) => a + (b.units || 0), 0);

  const tabs = [
    { key: 'overview',   label: 'Overview',   icon: 'grid-outline' },
    { key: 'requests',   label: 'Requests',   icon: 'document-text-outline' },
    { key: 'inventory',  label: 'Inventory',  icon: 'water-outline' },
    { key: 'transfers',  label: 'Transfers',  icon: 'swap-horizontal-outline' },
  ] as const;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.orgIcon}>
            <Ionicons name="business" size={22} color={Colors.white} />
          </View>
          <View>
            <Text style={styles.headerTitle} numberOfLines={1}>{user?.name}</Text>
            <View style={styles.verifiedRow}>
              <Ionicons name="checkmark-circle" size={12} color="#A5D6A7" />
              <Text style={styles.verifiedText}>Verified Hospital</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity style={styles.newRequestBtn} onPress={onNewRequest}>
          <Ionicons name="add" size={18} color={Colors.white} />
          <Text style={styles.newRequestText}>New Request</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {tabs.map(t => (
          <TouchableOpacity key={t.key} style={[styles.tabItem, activeTab === t.key && styles.tabActive]} onPress={() => setActiveTab(t.key)}>
            <Ionicons name={t.icon as any} size={15} color={activeTab === t.key ? Colors.primary : Colors.textSecondary} />
            <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <>
            {/* Stats */}
            <View style={styles.statsGrid}>
              {[
                { label: 'Pending',   value: pending,   icon: 'time',             color: Colors.warning },
                { label: 'Approved',  value: approved,  icon: 'checkmark-circle', color: Colors.success },
                { label: 'Fulfilled', value: fulfilled, icon: 'heart',            color: Colors.primary },
                { label: 'Total Units',value: totalUnits,icon: 'water',           color: '#1565C0' },
              ].map((s, i) => (
                <Card key={i} style={styles.statCard} padding={Spacing.md}>
                  <View style={[styles.statIcon, { backgroundColor: s.color + '18' }]}>
                    <Ionicons name={s.icon as any} size={20} color={s.color} />
                  </View>
                  <Text style={[styles.statNum, { color: s.color }]}>{s.value}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </Card>
              ))}
            </View>

            {/* Location & contact */}
            <Card style={styles.infoCard}>
              <Text style={styles.sectionTitle}>Hospital Information</Text>
              {[
                { icon: 'location-outline',      label: 'Location',         value: user?.location },
                { icon: 'call-outline',          label: 'Phone',            value: user?.phone },
                { icon: 'mail-outline',          label: 'Email',            value: user?.email },
                { icon: 'document-text-outline', label: 'License No.',      value: user?.licenseNo },
                { icon: 'time-outline',          label: 'Operating Hours',  value: user?.operatingHours },
              ].map((row, i) => (
                <View key={i} style={styles.infoRow}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons name={row.icon as any} size={15} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>{row.label}</Text>
                    <Text style={styles.infoValue}>{row.value || '—'}</Text>
                  </View>
                </View>
              ))}
            </Card>

            {/* Recent requests */}
            <SectionHeader title="Recent Requests" action="View All" onAction={() => setActiveTab('requests')} />
            {requests.slice(0, 3).map(req => (
              <Card key={req.id} style={styles.reqCard}>
                <View style={styles.reqRow}>
                  <BloodGroupPill group={req.bloodGroup} size="sm" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.reqName}>{req.patientName}</Text>
                    <Text style={styles.reqSub}>{req.quantity} unit(s) · {req.date}</Text>
                  </View>
                  <View style={{ gap: 4, alignItems: 'flex-end' }}>
                    <StatusBadge status={req.urgency} />
                    <StatusBadge status={req.status} />
                  </View>
                </View>
              </Card>
            ))}
          </>
        )}

        {/* REQUESTS */}
        {activeTab === 'requests' && (
          <>
            {requests.map(req => (
              <Card key={req.id} style={styles.reqCard}>
                <View style={styles.reqRow}>
                  <BloodGroupPill group={req.bloodGroup} size="sm" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.reqName}>{req.patientName}</Text>
                    <Text style={styles.reqSub}>{req.hospital}</Text>
                    <Text style={styles.reqSub}>{req.quantity} unit(s) · {req.date}</Text>
                  </View>
                  <View style={{ gap: 4, alignItems: 'flex-end' }}>
                    <StatusBadge status={req.urgency} />
                    <StatusBadge status={req.status} />
                  </View>
                </View>
                <View style={styles.reqContact}>
                  <Ionicons name="call-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.reqContactText}>{req.contactPhone}</Text>
                </View>
              </Card>
            ))}
            <TouchableOpacity style={styles.addBtn} onPress={onNewRequest}>
              <Ionicons name="add-circle" size={18} color={Colors.white} />
              <Text style={styles.addBtnText}>Submit New Request</Text>
            </TouchableOpacity>
          </>
        )}

        {/* INVENTORY */}
        {activeTab === 'inventory' && (
          <>
            <Card style={styles.invSummary}>
              <Text style={styles.invSummaryTitle}>Current Blood Stock</Text>
              <Text style={styles.invSummaryNum}>{totalUnits} <Text style={styles.invSummaryUnit}>units</Text></Text>
            </Card>
            {contextInventory.map(item => (
              <Card key={item.bloodGroup} style={styles.invCard}>
                <View style={styles.invRow}>
                  <BloodGroupPill group={item.bloodGroup} size="md" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.invGroup}>{item.bloodGroup} Blood</Text>
                    <Text style={styles.invDate}>Updated: {item.lastUpdated}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.invUnits, item.units < 10 && { color: Colors.danger }]}>{item.units}</Text>
                    <Text style={styles.invUnitLabel}>units</Text>
                    {item.units < 10 && <Text style={styles.lowTag}>LOW</Text>}
                  </View>
                </View>
                <View style={styles.invBar}>
                  <View style={[styles.invBarFill, {
                    width: `${Math.min((item.units / 60) * 100, 100)}%`,
                    backgroundColor: item.units < 10 ? Colors.danger : item.units < 20 ? Colors.warning : Colors.success,
                  }]} />
                </View>
              </Card>
            ))}
          </>
        )}

        {/* TRANSFERS */}
        {activeTab === 'transfers' && (
          <>
            <TouchableOpacity style={styles.addBtn} onPress={() => {
              Alert.prompt(
                'Request Transfer',
                'Enter blood group and units (e.g. O+ 10):',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Request',
                    onPress: async (val?: string) => {
                      const [group, unitsStr] = (val || '').split(' ');
                      const units = parseInt(unitsStr || '0');
                      if (!group || isNaN(units)) return Alert.alert('Error', 'Format: Group Units (e.g. O+ 10)');
                      try {
                        // Finding the admin/central bank ID logic would go here in a real app.
                        // For now, we use a generic placeholder or the first admin found.
                        await api.post('/transfers', { 
                          bloodGroup: group, 
                          units, 
                          to: user?.id, // current hospital
                          from: '662586cb5f9f688e7b165ad5', // Placeholder Central Bank (InnoReva HQ)
                          urgency: 'Normal',
                          notes: 'Automated Hospital Request'
                        });
                        Alert.alert('Success', 'Transfer request sent to Central Blood Bank.');
                        // Refresh
                        const res = await api.get('/transfers');
                        setTransfers(res.data.map((t: any) => ({
                          id: t._id,
                          bloodGroup: t.bloodGroup,
                          units: t.units,
                          from: t.from?.name || 'InnoReva Central',
                          to: t.to?.name || 'Me',
                          status: t.status,
                          date: new Date(t.createdAt).toLocaleDateString()
                        })));
                      } catch (err) {
                        Alert.alert('Error', 'Failed to send transfer request');
                      }
                    }
                  }
                ],
                'plain-text'
              );
            }}>
              <Ionicons name="swap-horizontal" size={18} color={Colors.white} />
              <Text style={styles.addBtnText}>Request from Central Bank</Text>
            </TouchableOpacity>
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, backgroundColor: '#0277BD' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  orgIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white, maxWidth: 160 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedText: { fontSize: FontSize.xs, color: '#A5D6A7' },
  newRequestBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  newRequestText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.white },
  tabBar: { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.grey200 },
  tabItem: { flex: 1, flexDirection: 'column', alignItems: 'center', gap: 2, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.primary },
  tabLabel: { fontSize: 10, color: Colors.textSecondary },
  tabLabelActive: { color: Colors.primary, fontWeight: FontWeight.bold },
  scroll: { padding: Spacing.xl, paddingBottom: Spacing.massive },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.xl },
  statCard: { width: '47%', alignItems: 'center' },
  statIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  statNum: { fontSize: FontSize.xxxl, fontWeight: FontWeight.extrabold },
  statLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, textAlign: 'center' },
  infoCard: { marginBottom: Spacing.xl },
  sectionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.grey100 },
  infoIconWrap: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  infoValue: { fontSize: FontSize.sm, fontWeight: FontWeight.medium, color: Colors.text },
  reqCard: { marginBottom: Spacing.sm },
  reqRow: { flexDirection: 'row', alignItems: 'center' },
  reqName: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  reqSub: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 1 },
  reqContact: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.grey100, marginTop: Spacing.sm },
  reqContactText: { fontSize: FontSize.xs, color: Colors.textSecondary },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.xl, height: 50, marginTop: Spacing.lg, ...Shadow.red },
  addBtnText: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white },
  invSummary: { alignItems: 'center', padding: Spacing.xl, marginBottom: Spacing.lg },
  invSummaryTitle: { fontSize: FontSize.sm, color: Colors.textSecondary },
  invSummaryNum: { fontSize: FontSize.display, fontWeight: FontWeight.extrabold, color: Colors.primary },
  invSummaryUnit: { fontSize: FontSize.xl, fontWeight: FontWeight.regular },
  invCard: { marginBottom: Spacing.sm },
  invRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  invGroup: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  invDate: { fontSize: FontSize.xs, color: Colors.textSecondary },
  invUnits: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: Colors.text },
  invUnitLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  lowTag: { fontSize: 9, color: Colors.danger, fontWeight: FontWeight.bold },
  invBar: { height: 6, backgroundColor: Colors.grey200, borderRadius: 3, overflow: 'hidden' },
  invBarFill: { height: 6, borderRadius: 3 },
  transfersNote: { fontSize: FontSize.sm, color: Colors.textSecondary, marginBottom: Spacing.lg },
  transferCard: { marginBottom: Spacing.sm },
  transferRow: { flexDirection: 'row', alignItems: 'center' },
  transferFlow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  transferOrg: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.text, maxWidth: 90 },
  transferMeta: { fontSize: FontSize.xs, color: Colors.textSecondary },
});
