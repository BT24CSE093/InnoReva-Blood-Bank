import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow } from '../lib/theme';
import { Card, SectionHeader, StatusBadge, BloodGroupPill, VerifiedBadge, RatingStars } from '../components/UIComponents';
import { useApp } from '../lib/context';
import api from '../services/api';

interface Props { onDonateNow: () => void; }

export default function DonorDashboard({ onDonateNow }: Props) {
  const { user, refreshing } = useApp();
  const progressAnim = useRef(new Animated.Value(0)).current;
  const eligibilityAnim = useRef(new Animated.Value(0)).current;
  const isEligible = (user?.cooldownDays ?? 0) === 0;

  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(progressAnim, { toValue: (user?.totalDonations ?? 0) / 10, duration: 1400, useNativeDriver: false }),
      Animated.timing(eligibilityAnim, { toValue: 1, duration: 800, delay: 300, useNativeDriver: true }),
    ]).start();

    const fetchHistory = async () => {
      setLoading(true);
      try {
        const res = await api.get('/donations/my');
        setHistory(res.data);
      } catch (err) {
        console.warn('History fetch err:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [user]);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* Profile Header */}
        <View style={s.profileHeader}>
          <LinearGradient colors={['#8E0000', '#C62828', '#E53935']} style={StyleSheet.absoluteFill} />
          <View style={s.bgCircle} />
          <View style={s.profileContent}>
            <View style={s.avatarWrap}>
              <View style={s.avatar}><Text style={s.avatarText}>{user?.name?.[0] || 'U'}</Text></View>
              {user?.verified && <View style={s.verifiedBadge}><Ionicons name="checkmark" size={10} color={Colors.white} /></View>}
            </View>
            <View style={{ flex: 1 }}>
              <View style={s.nameRow}>
                <Text style={s.profileName}>{user?.name}</Text>
                {user?.verified && <VerifiedBadge size={18} />}
              </View>
              <Text style={s.profileEmail}>{user?.email}</Text>
              <View style={s.profileMeta}>
                <Ionicons name="location-outline" size={12} color="rgba(255,255,255,0.8)" />
                <Text style={s.profileMetaText}>{user?.location}</Text>
              </View>
              {user?.rating && <RatingStars rating={user.rating} size={12} />}
            </View>
            <BloodGroupPill group={user?.bloodGroup || 'O+'} size="md" selected />
          </View>

          {/* Badges */}
          {user?.badges && user.badges.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.badgesScroll}
              contentContainerStyle={{ paddingHorizontal: Spacing.xl, gap: 8 }}>
              {user.badges.map((b, i) => (
                <View key={i} style={s.badgePill}>
                  <Text style={s.badgePillText}>{b}</Text>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Eligibility Card */}
        <Animated.View style={[s.eligibilityCard, { opacity: eligibilityAnim, transform: [{ translateY: eligibilityAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
          <View style={[s.eligibilityLeft, { backgroundColor: isEligible ? Colors.availableBg : Colors.limitedBg }]}>
            <View style={[s.eligibilityDot, { backgroundColor: isEligible ? Colors.successMid : Colors.warningMid }]} />
            <View style={{ flex: 1 }}>
              <Text style={[s.eligibilityTitle, { color: isEligible ? Colors.successMid : Colors.warningMid }]}>
                {isEligible ? '✅ Eligible to Donate' : '⏳ Cooldown Active'}
              </Text>
              <Text style={s.eligibilityDesc}>
                {isEligible ? 'You can donate blood today!' : `${user?.cooldownDays} days remaining`}
              </Text>
            </View>
            {isEligible && (
              <TouchableOpacity style={s.donateNowBtn} onPress={onDonateNow}>
                <Ionicons name="heart" size={14} color={Colors.white} />
                <Text style={s.donateNowText}>Donate</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>

        {/* Stats */}
        <View style={s.statsRow}>
          {[
            { icon: 'heart',     color: Colors.primary,   value: user?.totalDonations ?? 8, label: 'Donations' },
            { icon: 'calendar',  color: '#1565C0',         value: 'Jan \'25',               label: 'Last Donated' },
            { icon: 'people',    color: '#2E7D32',         value: (user?.totalDonations ?? 8) * 3, label: 'Lives Saved' },
          ].map((stat, i) => (
            <Card key={i} style={s.statCard} padding={Spacing.md}>
              <View style={[s.statIcon, { backgroundColor: stat.color + '15' }]}>
                <Ionicons name={stat.icon as any} size={20} color={stat.color} />
              </View>
              <Text style={[s.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={s.statLabel}>{stat.label}</Text>
            </Card>
          ))}
        </View>

        {/* Donation Goal */}
        <Card style={s.goalCard}>
          <View style={s.goalHeader}>
            <Text style={s.goalTitle}>Annual Donation Goal</Text>
            <Text style={s.goalPercent}>{Math.round(((user?.totalDonations ?? 8) / 10) * 100)}%</Text>
          </View>
          <Text style={s.goalSub}>{user?.totalDonations ?? 8} of 10 donations this year</Text>
          <View style={s.goalTrack}>
            <Animated.View style={[s.goalFill, {
              width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
            }]} />
          </View>
          <View style={s.goalLabels}>
            <Text style={s.goalLabelText}>0</Text>
            <Text style={s.goalLabelText}>Goal: 10 donations</Text>
          </View>
        </Card>

        {/* Cooldown Timer */}
        {!isEligible && (
          <Card style={s.cooldownCard}>
            <View style={s.cooldownHeader}>
              <Ionicons name="time" size={20} color={Colors.warningMid} />
              <Text style={s.cooldownTitle}>Next Eligible Donation</Text>
            </View>
            <View style={s.timerRow}>
              {[{ val: user?.cooldownDays ?? 0, label: 'Days' }, { val: 14, label: 'Hours' }, { val: 32, label: 'Minutes' }].map((t, i) => (
                <React.Fragment key={i}>
                  <View style={s.timerBox}>
                    <Text style={s.timerNum}>{String(t.val).padStart(2, '0')}</Text>
                    <Text style={s.timerLabel}>{t.label}</Text>
                  </View>
                  {i < 2 && <Text style={s.timerColon}>:</Text>}
                </React.Fragment>
              ))}
            </View>
          </Card>
        )}

        {/* Achievements */}
        <SectionHeader title="Achievements" style={{ paddingHorizontal: Spacing.xl }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: 0 }}
          contentContainerStyle={{ paddingHorizontal: Spacing.xl, gap: 12, paddingBottom: 4 }}>
          {[
            { icon: '🥇', label: 'First Donor',   earned: true },
            { icon: '⭐', label: '5 Donations',   earned: true },
            { icon: '🏆', label: 'Life Saver',    earned: true },
            { icon: '💎', label: '10 Donations',  earned: false },
            { icon: '🌟', label: 'Hero Donor',    earned: false },
          ].map((badge, i) => (
            <View key={i} style={[s.achieveCard, !badge.earned && s.achieveCardLocked]}>
              <Text style={[s.achieveEmoji, !badge.earned && { opacity: 0.3 }]}>{badge.icon}</Text>
              <Text style={[s.achieveLabel, !badge.earned && { color: Colors.textLight }]}>{badge.label}</Text>
              {!badge.earned && <Ionicons name="lock-closed" size={12} color={Colors.textLight} />}
            </View>
          ))}
        </ScrollView>

        {/* Donation History */}
        <View style={s.historySection}>
          <SectionHeader title="Donation History" />
          {history.length === 0 ? (
            <Text style={{ textAlign: 'center', marginVertical: Spacing.xl, color: Colors.textSecondary }}>No donations explicitly recorded yet.</Text>
          ) : (
            history.map((item: any) => (
              <Card key={item._id} style={s.historyCard}>
                <View style={s.historyRow}>
                  <View style={s.historyIcon}>
                    <Ionicons name="water" size={18} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.historyHosp}>{item.hospital}</Text>
                    <Text style={s.historyDate}>{new Date(item.createdAt || Date.now()).toLocaleDateString()} · {item.bloodGroup} · {item.units} unit</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <StatusBadge status={item.status || 'Completed'} size="sm" />
                    {item.certificate !== false && (
                      <TouchableOpacity style={s.certBtn} onPress={() => Alert.alert('Certificate', `Donation certificate for ${item.hospital} is ready.`)}>
                        <Ionicons name="ribbon-outline" size={12} color={Colors.infoMid} />
                        <Text style={s.certText}>Cert</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </Card>
            ))
          )}
        </View>

        {isEligible && (
          <View style={s.ctaWrap}>
            <TouchableOpacity style={s.ctaBtn} onPress={onDonateNow} activeOpacity={0.88}>
              <LinearGradient colors={['#C62828', '#E53935']} style={s.ctaGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Ionicons name="heart" size={22} color={Colors.white} />
                <Text style={s.ctaText}>Donate Blood Now</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100 },
  profileHeader: { overflow: 'hidden', paddingBottom: Spacing.xxl },
  bgCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.06)', top: -60, right: -40 },
  profileContent: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: Spacing.xl, paddingTop: Spacing.xxl },
  avatarWrap: { position: 'relative' },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)' },
  avatarText: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.white },
  verifiedBadge: { position: 'absolute', bottom: 0, right: 0, width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.infoMid, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.white },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  profileName: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.white },
  profileEmail: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.75)', marginBottom: 4 },
  profileMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  profileMetaText: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.75)' },
  badgesScroll: { marginTop: -Spacing.sm, paddingBottom: Spacing.sm },
  badgePill: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 5 },
  badgePillText: { fontSize: FontSize.xs, color: Colors.white, fontWeight: FontWeight.semibold },
  eligibilityCard: { marginHorizontal: Spacing.xl, marginTop: -Spacing.lg, marginBottom: Spacing.xl, borderRadius: Radius.xl, overflow: 'hidden', ...Shadow.lg },
  eligibilityLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.lg },
  eligibilityDot: { width: 12, height: 12, borderRadius: 6 },
  eligibilityTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold },
  eligibilityDesc: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  donateNowBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 8, ...Shadow.red },
  donateNowText: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.white },
  statsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl },
  statCard: { flex: 1, alignItems: 'center', gap: 4 },
  statIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: FontSize.xl, fontWeight: FontWeight.extrabold },
  statLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary, textAlign: 'center' },
  goalCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xl },
  goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  goalTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  goalPercent: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.primary },
  goalSub: { fontSize: FontSize.xs, color: Colors.textSecondary, marginBottom: Spacing.md },
  goalTrack: { height: 10, backgroundColor: Colors.grey200, borderRadius: 5, overflow: 'hidden' },
  goalFill: { height: 10, backgroundColor: Colors.primary, borderRadius: 5 },
  goalLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  goalLabelText: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  cooldownCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xl, borderLeftWidth: 3, borderLeftColor: Colors.warningMid },
  cooldownHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.lg },
  cooldownTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  timerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  timerBox: { alignItems: 'center', backgroundColor: Colors.surfaceAlt, borderRadius: Radius.md, padding: Spacing.md, minWidth: 64 },
  timerNum: { fontSize: FontSize.xxxl, fontWeight: FontWeight.black, color: Colors.warningMid },
  timerLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 2 },
  timerColon: { fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: Colors.warningMid, marginBottom: 16 },
  achieveCard: { width: 80, alignItems: 'center', padding: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, ...Shadow.sm, borderWidth: 1, borderColor: Colors.border },
  achieveCardLocked: { backgroundColor: Colors.grey100 },
  achieveEmoji: { fontSize: 28, marginBottom: 6 },
  achieveLabel: { fontSize: FontSize.xxs, color: Colors.text, textAlign: 'center', fontWeight: FontWeight.semibold },
  historySection: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xl },
  historyCard: { marginBottom: Spacing.sm },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center' },
  historyHosp: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  historyDate: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  certBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.infoBg, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  certText: { fontSize: FontSize.xxs, color: Colors.infoMid, fontWeight: FontWeight.bold },
  ctaWrap: { padding: Spacing.xl },
  ctaBtn: { borderRadius: Radius.xl, overflow: 'hidden', ...Shadow.red },
  ctaGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 18 },
  ctaText: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.white },
});
