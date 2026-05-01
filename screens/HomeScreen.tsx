import React, { useRef, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated, Dimensions, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow, getBloodAvailability, SCREEN_WIDTH } from '../lib/theme';
import { Card, SectionHeader, StatusBadge, BloodGroupPill, AvailabilityDot, SkeletonBox } from '../components/UIComponents';
import { useApp } from '../lib/context';
import api from '../services/api';

interface Props {
  onRequestBlood: () => void;
  onDonateBlood: () => void;
  onSearch: () => void;
  onAdmin: () => void;
  onViewRequest: (id: string) => void;
  onEmergency: () => void;
  onViewMap: () => void;
}

export default function HomeScreen({ onRequestBlood, onDonateBlood, onSearch, onAdmin, onViewRequest, onEmergency, onViewMap }: Props) {
  const { user, activeRole, requests, inventory, donors, refreshing, fetchHomeData } = useApp();
  const [greeting, setGreeting] = useState('');

  const emergencyPulse = useRef(new Animated.Value(1)).current;
  const headerFade = useRef(new Animated.Value(0)).current;
  const contentFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening');

    Animated.parallel([
      Animated.timing(headerFade, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(contentFade, { toValue: 1, duration: 800, delay: 200, useNativeDriver: true }),
    ]).start();

    Animated.loop(Animated.sequence([
      Animated.timing(emergencyPulse, { toValue: 1.06, duration: 900, useNativeDriver: true }),
      Animated.timing(emergencyPulse, { toValue: 1, duration: 900, useNativeDriver: true }),
    ])).start();
  }, []);

  const criticalRequests = requests.filter(r => (r.urgency === 'Critical' || r.isEmergency) && r.status === 'Pending');
  const totalUnits = inventory.reduce((a, b) => a + (b.units || 0), 0);
  const availableDonors = 6;

  const availabilityLabel = (units: number) => {
    const s = getBloodAvailability(units);
    return s === 'available' ? { label: 'Available', color: Colors.successMid, bg: Colors.availableBg }
      : s === 'limited' ? { label: 'Limited', color: Colors.warningMid, bg: Colors.limitedBg }
      : { label: 'Critical', color: Colors.dangerMid, bg: Colors.criticalBg };
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* ── Header ── */}
        <Animated.View style={{ opacity: headerFade }}>
          <LinearGradient colors={['#8E0000', '#C62828', '#E53935']} style={s.headerGrad}>
            <View style={s.bgCircle1} />
            <View style={s.bgCircle2} />
            <View style={s.headerRow}>
              <View>
                <Text style={s.greeting}>{greeting},</Text>
                <Text style={s.userName}>
                  {activeRole === 'admin' ? 'Dr. Priya 👋' : `${user?.name?.split(' ')[0] || 'User'} 👋`}
                </Text>
                <View style={s.locationRow}>
                  <Ionicons name="location" size={12} color="rgba(255,255,255,0.8)" />
                  <Text style={s.location}>{user?.location || 'Mumbai'}</Text>
                </View>
              </View>
              <View style={s.headerRight}>
                <BloodGroupPill group={user?.bloodGroup || 'O+'} size="sm" selected />
                <View style={s.avatar}>
                  <Text style={s.avatarText}>{user?.name?.[0] || 'U'}</Text>
                  {user?.verified && <View style={s.verifiedDot}><Ionicons name="checkmark" size={8} color={Colors.white} /></View>}
                </View>
              </View>
            </View>

            {/* Live stats */}
            <View style={s.statsRow}>
              {[
                { label: 'Blood Units', value: totalUnits, icon: 'water', color: '#FFCDD2' },
                { label: 'Donors Nearby', value: availableDonors, icon: 'people', color: '#BBDEFB' },
                { label: 'Active Requests', value: requests.filter(r => r.status === 'Pending').length, icon: 'pulse', color: '#C8E6C9' },
              ].map((stat, i) => (
                <View key={i} style={s.statItem}>
                  <View style={[s.statIcon, { backgroundColor: stat.color + '30' }]}>
                    <Ionicons name={stat.icon as any} size={16} color={stat.color} />
                  </View>
                  <Text style={s.statValue}>{stat.value}</Text>
                  <Text style={s.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View style={{ opacity: contentFade }}>

          {/* ── Emergency Banner ── */}
          {criticalRequests.length > 0 && (
            <Animated.View style={[s.emergencyBanner, { transform: [{ scale: emergencyPulse }] }]}>
              <LinearGradient colors={['#B71C1C', '#FF1744']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <View style={s.emergencyLeft}>
                <View style={s.emergencyIconWrap}>
                  <Text style={{ fontSize: 20 }}>🚨</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.emergencyTitle}>EMERGENCY REQUEST</Text>
                  <Text style={s.emergencyDesc}>
                    {criticalRequests[0].bloodGroup} blood — {criticalRequests[0].hospital}
                  </Text>
                  <Text style={s.emergencyMeta}>{criticalRequests[0].distance} away · {criticalRequests[0].timeAgo}</Text>
                </View>
              </View>
              <TouchableOpacity style={s.emergencyBtn} onPress={() => onViewRequest(criticalRequests[0].id)}>
                <Text style={s.emergencyBtnText}>Respond</Text>
                <Ionicons name="arrow-forward" size={14} color={Colors.emergency} />
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* ── Map Action ── */}
          <TouchableOpacity style={s.mapActionCard} onPress={onViewMap} activeOpacity={0.9}>
            <LinearGradient colors={['#304FFE', '#1A237E'] as [string, string]} style={s.mapActionGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <View style={s.mapActionContent}>
                <View style={s.mapActionIconWrap}>
                  <Ionicons name="map" size={24} color={Colors.white} />
                </View>
                <View style={{ flex: 1, marginLeft: 15 }}>
                  <Text style={s.mapActionTitle}>Explore Nearby Donors</Text>
                  <Text style={s.mapActionSub}>See live locations of donors & hospitals</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.8)" />
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* ── Quick Actions ── */}
          <View style={s.section}>
            <SectionHeader title="Quick Actions" />
            <View style={s.actionsRow}>
              {[
                { label: 'Request\nBlood', icon: 'heart', color: Colors.primary, grad: ['#C62828', '#E53935'] as [string, string], onPress: onRequestBlood },
                { label: 'Donate\nBlood', icon: 'water-outline', color: '#1565C0', grad: ['#1565C0', '#1976D2'] as [string, string], onPress: onDonateBlood },
                { label: 'Search\nBlood', icon: 'search', color: '#2E7D32', grad: ['#2E7D32', '#43A047'] as [string, string], onPress: onSearch },
                ...(activeRole === 'admin' ? [{ label: 'Admin\nPanel', icon: 'shield', color: '#E65100', grad: ['#E65100', '#F57C00'] as [string, string], onPress: onAdmin }] : []),
              ].map((a, i) => (
                <TouchableOpacity key={i} style={s.actionCard} onPress={a.onPress} activeOpacity={0.88}>
                  <LinearGradient colors={a.grad} style={s.actionGrad}>
                    <View style={s.actionIconWrap}>
                      <Ionicons name={a.icon as any} size={24} color={Colors.white} />
                    </View>
                    <Text style={s.actionLabel}>{a.label}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ── Blood Inventory ── */}
          <View style={s.section}>
            <SectionHeader title="Blood Inventory" action="View All" onAction={onSearch} />
            {refreshing ? (
              <View style={s.skeletonRow}>
                {[1,2,3,4].map(i => <SkeletonBox key={i} width={72} height={90} radius={12} />)}
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -Spacing.xl }}>
                <View style={s.inventoryRow}>
                  {inventory.map(item => {
                    const av = availabilityLabel(item.units || 0);
                    const avStatus = getBloodAvailability(item.units || 0);
                    return (
                      <View key={item.bloodGroup} style={[s.invCard, { borderColor: avStatus === 'critical' ? Colors.dangerMid + '60' : Colors.border }]}>
                        <View style={s.invTop}>
                          <AvailabilityDot units={item.units} size={8} />
                          <Text style={s.invTrend}>
                            {item.trend === 'up' ? '↑' : item.trend === 'down' ? '↓' : '—'}
                          </Text>
                        </View>
                        <Text style={s.invGroup}>{item.bloodGroup}</Text>
                        <Text style={[s.invUnits, { color: av.color }]}>{item.units}</Text>
                        <Text style={s.invLabel}>units</Text>
                        <View style={[s.invStatus, { backgroundColor: av.bg }]}>
                          <Text style={[s.invStatusText, { color: av.color }]}>{av.label}</Text>
                        </View>
                        <Text style={s.invTime}>{item.lastUpdated}</Text>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            )}
          </View>

          {/* ── Suggested Donors ── */}
          <View style={s.section}>
            <SectionHeader title="Suggested Donors" action="See All" onAction={onSearch} />
            <Text style={s.sectionSub}>Based on your blood group & location</Text>
            {refreshing ? (
              <>
                <SkeletonBox height={80} radius={12} style={{ marginBottom: 8 }} />
                <SkeletonBox height={80} radius={12} />
              </>
            ) : donors.length === 0 ? (
              <Text style={{ textAlign: 'center', color: Colors.textSecondary, marginVertical: Spacing.xl }}>No donors found nearby</Text>
            ) : (
              donors.slice(0, 3).map((d: any, i) => (
                <TouchableOpacity key={d.id || i} style={s.donorCard} onPress={onSearch} activeOpacity={0.88}>
                  <View style={s.donorAvatar}><Text style={s.donorAvatarText}>{d.name[0]}</Text></View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={s.donorNameRow}>
                      <Text style={s.donorName}>{d.name}</Text>
                      {d.verified && <Ionicons name="checkmark-circle" size={14} color={Colors.infoMid} />}
                    </View>
                    <View style={s.donorMeta}>
                      <BloodGroupPill group={d.bloodGroup} size="xs" selected />
                      <Text style={s.donorDist}><Ionicons name="navigate" size={11} color={Colors.textSecondary} /> {d.location || 'Unknown'}</Text>
                      <Text style={s.donorRating}>⭐ {d.rating || 5.0}</Text>
                    </View>
                  </View>
                  <View style={[s.availPill, { backgroundColor: d.isAvailable !== false ? Colors.availableBg : Colors.grey100 }]}>
                    <View style={[s.availDot, { backgroundColor: d.isAvailable !== false ? Colors.successMid : Colors.grey400 }]} />
                    <Text style={[s.availText, { color: d.isAvailable !== false ? Colors.successMid : Colors.grey500 }]}>
                      {d.isAvailable !== false ? 'Available' : 'Unavailable'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>

          {/* ── Recent Requests ── */}
          <View style={s.section}>
            <SectionHeader title="Recent Requests" action="See All" onAction={onRequestBlood} />
            {refreshing ? (
              <>
                {[1,2,3].map(i => <SkeletonBox key={i} height={72} radius={12} style={{ marginBottom: 8 }} />)}
              </>
            ) : requests.length === 0 ? (
              <Text style={{ textAlign: 'center', color: Colors.textSecondary, marginVertical: Spacing.xl }}>No recent requests found</Text>
            ) : (
              requests.slice(0, 4).map(req => (
                <TouchableOpacity key={(req as any)._id || req.id} style={s.reqCard} onPress={() => onViewRequest((req as any)._id || req.id)} activeOpacity={0.88}>
                  <View style={[s.reqUrgency, {
                    backgroundColor: req.urgency === 'Critical' ? Colors.criticalBg : req.urgency === 'Urgent' ? Colors.limitedBg : Colors.availableBg,
                    borderLeftColor: req.urgency === 'Critical' ? Colors.dangerMid : req.urgency === 'Urgent' ? Colors.warningMid : Colors.successMid,
                  }]}>
                    <BloodGroupPill group={req.bloodGroup} size="xs" selected />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={s.reqName}>{req.patientName}</Text>
                      <Text style={s.reqHosp}>{req.hospital || req.location}</Text>
                      <View style={s.reqMeta}>
                        <Ionicons name="location-outline" size={11} color={Colors.textSecondary} />
                        <Text style={s.reqMetaText}>{req.distance || 'Approx 3km'}</Text>
                        <Text style={s.reqMetaDot}>·</Text>
                        <Text style={s.reqMetaText}>{(req as any).createdAt ? new Date((req as any).createdAt).toLocaleDateString() : req.date}</Text>
                      </View>
                    </View>
                    <View style={{ gap: 4, alignItems: 'flex-end' }}>
                      <StatusBadge status={req.urgency} size="sm" />
                      <StatusBadge status={req.status} size="sm" />
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>

          {/* ── Upcoming Camps ── */}
          <View style={[s.section, { paddingBottom: Spacing.massive }]}>
            <SectionHeader title="Blood Donation Camps" />
            <Text style={{ textAlign: 'center', color: Colors.textSecondary, marginVertical: Spacing.xl }}>No upcoming camps found</Text>
          </View>

        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100 },
  // Map Action
  mapActionCard: { marginHorizontal: Spacing.xl, marginTop: Spacing.lg, borderRadius: Radius.xl, overflow: 'hidden', ...Shadow.md },
  mapActionGrad: { padding: Spacing.lg },
  mapActionContent: { flexDirection: 'row', alignItems: 'center' },
  mapActionIconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  mapActionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white },
  mapActionSub: { fontSize: FontSize.xxs, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  // Header
  headerGrad: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.xxl, overflow: 'hidden' },
  bgCircle1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.06)', top: -60, right: -40 },
  bgCircle2: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.04)', bottom: -20, left: -30 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: Spacing.xl },
  greeting: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.8)' },
  userName: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.white, marginTop: 2 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  location: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.75)' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  avatarText: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.white },
  verifiedDot: { position: 'absolute', bottom: 0, right: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: Colors.infoMid, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.white },
  statsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: Radius.xl, padding: Spacing.md, gap: 0 },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: FontSize.xl, fontWeight: FontWeight.extrabold, color: Colors.white },
  statLabel: { fontSize: FontSize.xxs, color: 'rgba(255,255,255,0.75)', textAlign: 'center' },
  // Emergency
  emergencyBanner: { marginHorizontal: Spacing.xl, marginTop: Spacing.xl, borderRadius: Radius.xl, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, ...Shadow.emergency },
  emergencyLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  emergencyIconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  emergencyTitle: { fontSize: FontSize.xs, fontWeight: FontWeight.black, color: Colors.white, letterSpacing: 1 },
  emergencyDesc: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.white, marginTop: 2 },
  emergencyMeta: { fontSize: FontSize.xxs, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  emergencyBtn: { backgroundColor: Colors.white, borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
  emergencyBtnText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.emergency },
  // Sections
  section: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl },
  sectionSub: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: -Spacing.sm, marginBottom: Spacing.md },
  skeletonRow: { flexDirection: 'row', gap: 10 },
  // Actions
  actionsRow: { flexDirection: 'row', gap: 12 },
  actionCard: { flex: 1, borderRadius: Radius.lg, overflow: 'hidden', ...Shadow.md },
  actionGrad: { padding: Spacing.lg, alignItems: 'center', minHeight: 100, justifyContent: 'space-between' },
  actionIconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.white, textAlign: 'center' },
  // Inventory
  inventoryRow: { flexDirection: 'row', paddingHorizontal: Spacing.xl, gap: 10, paddingBottom: 4 },
  invCard: { width: 80, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.sm, alignItems: 'center', borderWidth: 1, ...Shadow.sm },
  invTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: 4 },
  invTrend: { fontSize: FontSize.sm, color: Colors.textSecondary },
  invGroup: { fontSize: FontSize.md, fontWeight: FontWeight.extrabold, color: Colors.text },
  invUnits: { fontSize: FontSize.xl, fontWeight: FontWeight.extrabold },
  invLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  invStatus: { borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 2, marginTop: 4 },
  invStatusText: { fontSize: 9, fontWeight: FontWeight.bold },
  invTime: { fontSize: 9, color: Colors.textLight, marginTop: 2, textAlign: 'center' },
  // Donors
  donorCard: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md, flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm, ...Shadow.sm, borderWidth: 1, borderColor: Colors.border },
  donorAvatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.primaryLight },
  donorAvatarText: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.primary },
  donorNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  donorName: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  donorMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  donorDist: { fontSize: FontSize.xs, color: Colors.textSecondary },
  donorRating: { fontSize: FontSize.xs, color: Colors.textSecondary },
  availPill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  availDot: { width: 7, height: 7, borderRadius: 4 },
  availText: { fontSize: FontSize.xxs, fontWeight: FontWeight.bold },
  // Requests
  reqCard: { marginBottom: Spacing.sm },
  reqUrgency: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, borderRadius: Radius.lg, borderLeftWidth: 4 },
  reqName: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  reqHosp: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  reqMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  reqMetaText: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  reqMetaDot: { fontSize: FontSize.xxs, color: Colors.textLight },
  // Camps
  campCard: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.sm, ...Shadow.sm, borderWidth: 1, borderColor: Colors.border },
  campStatus: { alignSelf: 'flex-start', borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 8 },
  campStatusText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  campName: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: 6 },
  campMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  campMetaText: { fontSize: FontSize.xs, color: Colors.textSecondary },
  campProgress: { marginTop: Spacing.sm },
  campProgressTrack: { height: 6, backgroundColor: Colors.grey200, borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  campProgressFill: { height: 6, backgroundColor: Colors.successMid, borderRadius: 3 },
  campProgressText: { fontSize: FontSize.xs, color: Colors.textSecondary },
});
