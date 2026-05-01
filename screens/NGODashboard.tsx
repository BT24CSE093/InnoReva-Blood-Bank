import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow } from '../lib/theme';
import { Card, SectionHeader, StatusBadge } from '../components/UIComponents';
import { useApp } from '../lib/context';
import { BloodCamp } from '../lib/data';

interface Props {
  onOrganiseCamp: () => void;
}

export default function NGODashboard({ onOrganiseCamp }: Props) {
  const { user, donors } = useApp();
  const [camps, setCamps] = useState<BloodCamp[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'camps' | 'donors' | 'impact'>('overview');

  const upcoming  = camps.filter(c => c.status === 'Upcoming').length;
  const ongoing   = camps.filter(c => c.status === 'Ongoing').length;
  const completed = camps.filter(c => c.status === 'Completed').length;
  const totalCollected = camps.reduce((a, c) => a + c.collectedUnits, 0);

  const campStatusColor = (s: BloodCamp['status']) =>
    s === 'Upcoming' ? '#1565C0' : s === 'Ongoing' ? Colors.success : Colors.grey600;

  const tabs = [
    { key: 'overview', label: 'Overview', icon: 'grid-outline' },
    { key: 'camps',    label: 'Camps',    icon: 'calendar-outline' },
    { key: 'donors',   label: 'Donors',   icon: 'people-outline' },
    { key: 'impact',   label: 'Impact',   icon: 'trending-up-outline' },
  ] as const;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.orgIcon}>
            <Ionicons name="people" size={22} color={Colors.white} />
          </View>
          <View>
            <Text style={styles.headerTitle} numberOfLines={1}>{user?.name}</Text>
            <View style={styles.verifiedRow}>
              <Ionicons name="checkmark-circle" size={12} color="#A5D6A7" />
              <Text style={styles.verifiedText}>Verified NGO</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity style={styles.campBtn} onPress={onOrganiseCamp}>
          <Ionicons name="add" size={18} color={Colors.white} />
          <Text style={styles.campBtnText}>New Camp</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {tabs.map(t => (
          <TouchableOpacity key={t.key} style={[styles.tabItem, activeTab === t.key && styles.tabActive]} onPress={() => setActiveTab(t.key)}>
            <Ionicons name={t.icon as any} size={15} color={activeTab === t.key ? '#2E7D32' : Colors.textSecondary} />
            <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <>
            <View style={styles.statsGrid}>
              {[
                { label: 'Upcoming',  value: upcoming,       icon: 'calendar',      color: '#1565C0' },
                { label: 'Ongoing',   value: ongoing,        icon: 'radio-button-on', color: Colors.success },
                { label: 'Completed', value: completed,      icon: 'checkmark-done', color: Colors.grey600 },
                { label: 'Units Collected', value: totalCollected, icon: 'water', color: Colors.primary },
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

            {/* Org info */}
            <Card style={styles.infoCard}>
              <Text style={styles.sectionTitle}>Organisation Information</Text>
              {[
                { icon: 'location-outline',      label: 'Location',        value: user?.location },
                { icon: 'call-outline',          label: 'Phone',           value: user?.phone },
                { icon: 'mail-outline',          label: 'Email',           value: user?.email },
                { icon: 'document-text-outline', label: 'NGO Reg. No.',    value: user?.licenseNo },
                { icon: 'time-outline',          label: 'Working Hours',   value: user?.operatingHours },
                { icon: 'globe-outline',         label: 'Website',         value: user?.website },
              ].map((row, i) => (
                <View key={i} style={styles.infoRow}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons name={row.icon as any} size={15} color='#2E7D32' />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>{row.label}</Text>
                    <Text style={styles.infoValue}>{row.value || '—'}</Text>
                  </View>
                </View>
              ))}
            </Card>

            {/* Upcoming camps */}
            <SectionHeader title="Upcoming Camps" action="View All" onAction={() => setActiveTab('camps')} />
            {camps.filter(c => c.status !== 'Completed').map(camp => (
              <Card key={camp.id} style={styles.campCard}>
                <View style={styles.campHeader}>
                  <View style={[styles.campTypeBadge, { backgroundColor: campStatusColor(camp.status) + '18' }]}>
                    <Text style={[styles.campTypeText, { color: campStatusColor(camp.status) }]}>{camp.status}</Text>
                  </View>
                  <Text style={styles.campDate}>{camp.date}</Text>
                </View>
                <Text style={styles.campName}>{camp.name}</Text>
                <View style={styles.campMeta}>
                  <Ionicons name="location-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.campMetaText}>{camp.location}</Text>
                </View>
                <View style={styles.campMeta}>
                  <Ionicons name="time-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.campMetaText}>{camp.time}</Text>
                </View>
                <View style={styles.campProgress}>
                  <Text style={styles.campProgressLabel}>Target: {camp.targetUnits} units</Text>
                  {camp.status === 'Ongoing' && (
                    <Text style={styles.campProgressVal}>{camp.collectedUnits} collected</Text>
                  )}
                </View>
                {camp.status === 'Ongoing' && (
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${(camp.collectedUnits / camp.targetUnits) * 100}%` }]} />
                  </View>
                )}
              </Card>
            ))}
          </>
        )}

        {/* CAMPS */}
        {activeTab === 'camps' && (
          <>
            {camps.map(camp => (
              <Card key={camp.id} style={styles.campCard}>
                <View style={styles.campHeader}>
                  <View style={[styles.campTypeBadge, { backgroundColor: campStatusColor(camp.status) + '18' }]}>
                    <Text style={[styles.campTypeText, { color: campStatusColor(camp.status) }]}>{camp.status}</Text>
                  </View>
                  <Text style={styles.campDate}>{camp.date}</Text>
                </View>
                <Text style={styles.campName}>{camp.name}</Text>
                <View style={styles.campMeta}>
                  <Ionicons name="location-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.campMetaText}>{camp.location}</Text>
                </View>
                <View style={styles.campMeta}>
                  <Ionicons name="time-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.campMetaText}>{camp.time}</Text>
                </View>
                <View style={styles.campFooter}>
                  <Text style={styles.campFooterText}>Target: {camp.targetUnits} units</Text>
                  {camp.status === 'Completed' && (
                    <Text style={[styles.campFooterText, { color: Colors.success }]}>✓ {camp.collectedUnits} collected</Text>
                  )}
                  {camp.status === 'Ongoing' && (
                    <Text style={[styles.campFooterText, { color: Colors.primary }]}>{camp.collectedUnits} / {camp.targetUnits}</Text>
                  )}
                </View>
                {(camp.status === 'Ongoing' || camp.status === 'Completed') && (
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, {
                      width: `${Math.min((camp.collectedUnits / camp.targetUnits) * 100, 100)}%`,
                      backgroundColor: camp.status === 'Completed' ? Colors.success : Colors.primary,
                    }]} />
                  </View>
                )}
              </Card>
            ))}
            <TouchableOpacity style={[styles.addBtn, { backgroundColor: '#2E7D32' }]} onPress={onOrganiseCamp}>
              <Ionicons name="add-circle" size={18} color={Colors.white} />
              <Text style={styles.addBtnText}>Organise New Camp</Text>
            </TouchableOpacity>
          </>
        )}

        {/* DONORS */}
        {activeTab === 'donors' && (
          <>
            <Text style={styles.sectionNote}>Registered donors in your network</Text>
            {donors.map((d: any) => (
              <Card key={d.id} style={styles.donorCard}>
                <View style={styles.donorRow}>
                  <View style={styles.donorAvatar}>
                    <Text style={styles.donorAvatarText}>{d.name[0]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.donorName}>{d.name}</Text>
                    <Text style={styles.donorMeta}>{d.bloodGroup} · {d.location}</Text>
                    <Text style={styles.donorMeta}>{d.totalDonations} donations · Last: {d.lastDonation}</Text>
                  </View>
                  <View style={[styles.availDot, { backgroundColor: d.isAvailable ? Colors.success : Colors.grey400 }]} />
                </View>
              </Card>
            ))}
          </>
        )}

        {/* IMPACT */}
        {activeTab === 'impact' && (
          <>
            <Card style={styles.impactHero}>
              <Text style={styles.impactEmoji}>🌟</Text>
              <Text style={styles.impactTitle}>Your Impact</Text>
              <Text style={styles.impactSub}>Lives touched through your blood drives</Text>
            </Card>
            {[
              { label: 'Camps Conducted',  value: '48',   icon: 'calendar',      color: '#1565C0', unit: 'events' },
              { label: 'Units Collected',  value: '3,200',icon: 'water',         color: Colors.primary, unit: 'units' },
              { label: 'Lives Saved',      value: '9,600',icon: 'heart',         color: Colors.danger, unit: 'people' },
              { label: 'Active Donors',    value: '420',  icon: 'people',        color: '#2E7D32', unit: 'donors' },
              { label: 'Partner Hospitals',value: '12',   icon: 'business',      color: '#E65100', unit: 'hospitals' },
              { label: 'Cities Covered',   value: '5',    icon: 'location',      color: '#6A1B9A', unit: 'cities' },
            ].map((item, i) => (
              <Card key={i} style={styles.impactCard}>
                <View style={[styles.impactIcon, { backgroundColor: item.color + '15' }]}>
                  <Ionicons name={item.icon as any} size={24} color={item.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.impactLabel}>{item.label}</Text>
                  <Text style={[styles.impactValue, { color: item.color }]}>{item.value} <Text style={styles.impactUnit}>{item.unit}</Text></Text>
                </View>
              </Card>
            ))}
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, backgroundColor: '#2E7D32' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  orgIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white, maxWidth: 160 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedText: { fontSize: FontSize.xs, color: '#A5D6A7' },
  campBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  campBtnText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.white },
  tabBar: { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.grey200 },
  tabItem: { flex: 1, flexDirection: 'column', alignItems: 'center', gap: 2, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: '#2E7D32' },
  tabLabel: { fontSize: 10, color: Colors.textSecondary },
  tabLabelActive: { color: '#2E7D32', fontWeight: FontWeight.bold },
  scroll: { padding: Spacing.xl, paddingBottom: Spacing.massive },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.xl },
  statCard: { width: '47%', alignItems: 'center' },
  statIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  statNum: { fontSize: FontSize.xxxl, fontWeight: FontWeight.extrabold },
  statLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, textAlign: 'center' },
  infoCard: { marginBottom: Spacing.xl },
  sectionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.grey100 },
  infoIconWrap: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  infoValue: { fontSize: FontSize.sm, fontWeight: FontWeight.medium, color: Colors.text },
  campCard: { marginBottom: Spacing.sm },
  campHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  campTypeBadge: { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  campTypeText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  campDate: { fontSize: FontSize.xs, color: Colors.textSecondary },
  campName: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: 6 },
  campMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 3 },
  campMetaText: { fontSize: FontSize.xs, color: Colors.textSecondary },
  campProgress: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginBottom: 4 },
  campProgressLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  campProgressVal: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.bold },
  campFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginBottom: 6 },
  campFooterText: { fontSize: FontSize.xs, color: Colors.textSecondary },
  progressTrack: { height: 6, backgroundColor: Colors.grey200, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: Colors.primary, borderRadius: 3 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: Radius.xl, height: 50, marginTop: Spacing.lg, ...Shadow.md },
  addBtnText: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white },
  sectionNote: { fontSize: FontSize.sm, color: Colors.textSecondary, marginBottom: Spacing.md },
  donorCard: { marginBottom: Spacing.sm },
  donorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  donorAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  donorAvatarText: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.primary },
  donorName: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  donorMeta: { fontSize: FontSize.xs, color: Colors.textSecondary },
  availDot: { width: 10, height: 10, borderRadius: 5 },
  impactHero: { alignItems: 'center', padding: Spacing.xxl, marginBottom: Spacing.lg, backgroundColor: '#E8F5E9' },
  impactEmoji: { fontSize: 48, marginBottom: 8 },
  impactTitle: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: '#2E7D32' },
  impactSub: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center', marginTop: 4 },
  impactCard: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  impactIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  impactLabel: { fontSize: FontSize.sm, color: Colors.textSecondary },
  impactValue: { fontSize: FontSize.xl, fontWeight: FontWeight.extrabold },
  impactUnit: { fontSize: FontSize.sm, fontWeight: FontWeight.regular, color: Colors.textSecondary },
});
