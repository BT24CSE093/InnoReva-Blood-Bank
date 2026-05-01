import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow } from '../lib/theme';
import { Card, BloodGroupPill, Divider, Button, VerifiedBadge, RatingStars, Input } from '../components/UIComponents';
import { useApp } from '../lib/context';

interface Props { onLogout: () => void; }

export default function ProfileScreen({ onLogout }: Props) {
  const { user, activeRole, setRole, updateAvailability } = useApp();
  const [notifs, setNotifs]       = useState(true);
  const [emergency, setEmergency] = useState(true);
  const [location, setLocation]   = useState(false);
  const [available, setAvailable] = useState(user?.isAvailable ?? true);
  const [editModal, setEditModal] = useState(false);
  const [editName, setEditName]   = useState(user?.name ?? '');
  const [editPhone, setEditPhone] = useState(user?.phone ?? '');

  const handleAvailToggle = (val: boolean) => {
    setAvailable(val);
    updateAvailability(val);
    Alert.alert(val ? 'Available' : 'Unavailable', val ? 'You are now marked as available to donate.' : 'You are now marked as unavailable.');
  };

  const handleLogout = () => Alert.alert('Logout', 'Are you sure?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Logout', style: 'destructive', onPress: onLogout },
  ]);

  const isDonor = activeRole === 'donor';

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* Header */}
        <View style={s.profileHeader}>
          <LinearGradient colors={['#8E0000', '#C62828', '#E53935']} style={StyleSheet.absoluteFill} />
          <View style={s.bgCircle} />
          <View style={s.avatarWrap}>
            <View style={s.avatar}>
              <Text style={s.avatarText}>{user?.name?.[0] || 'U'}</Text>
            </View>
            <TouchableOpacity style={s.editAvatarBtn} onPress={() => setEditModal(true)}>
              <Ionicons name="camera" size={14} color={Colors.white} />
            </TouchableOpacity>
          </View>
          <View style={s.nameRow}>
            <Text style={s.profileName}>{user?.name}</Text>
            {user?.verified && <VerifiedBadge size={20} />}
          </View>
          <Text style={s.profileEmail}>{user?.email}</Text>
          <View style={s.rolePill}>
            <Ionicons name={activeRole === 'admin' ? 'shield-checkmark' : activeRole === 'donor' ? 'heart' : 'person'} size={13} color={Colors.white} />
            <Text style={s.rolePillText}>{activeRole.charAt(0).toUpperCase() + activeRole.slice(1)}</Text>
          </View>
          {user?.rating && <View style={{ marginTop: 8 }}><RatingStars rating={user.rating} size={13} /></View>}
        </View>

        {/* Stats */}
        <Card style={s.statsCard}>
          <View style={s.statsRow}>
            {isDonor ? (
              <>
                <View style={s.statItem}>
                  <BloodGroupPill group={user?.bloodGroup || 'O+'} size="md" selected />
                  <Text style={s.statLabel}>Blood Type</Text>
                </View>
                <View style={s.statDivider} />
                <View style={s.statItem}>
                  <Text style={s.statNum}>{user?.totalDonations ?? 8}</Text>
                  <Text style={s.statLabel}>Donations</Text>
                </View>
                <View style={s.statDivider} />
                <View style={s.statItem}>
                  <Text style={s.statNum}>{(user?.totalDonations ?? 8) * 3}</Text>
                  <Text style={s.statLabel}>Lives Saved</Text>
                </View>
              </>
            ) : (
              <>
                <View style={s.statItem}><Text style={s.statNum}>3</Text><Text style={s.statLabel}>Requests</Text></View>
                <View style={s.statDivider} />
                <View style={s.statItem}><Text style={s.statNum}>2</Text><Text style={s.statLabel}>Fulfilled</Text></View>
                <View style={s.statDivider} />
                <View style={s.statItem}><BloodGroupPill group={user?.bloodGroup || 'A+'} size="md" selected /><Text style={s.statLabel}>Blood Type</Text></View>
              </>
            )}
          </View>
        </Card>

        {/* Info */}
        <Card style={s.infoCard}>
          <View style={s.infoCardHeader}>
            <Text style={s.sectionTitle}>Personal Information</Text>
            <TouchableOpacity onPress={() => setEditModal(true)} style={s.editBtn}>
              <Ionicons name="pencil" size={14} color={Colors.primary} />
              <Text style={s.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>
          <Divider style={{ marginTop: 0 }} />
          {[
            { icon: 'person-outline',   label: 'Full Name',     value: user?.name },
            { icon: 'mail-outline',     label: 'Email',         value: user?.email },
            { icon: 'call-outline',     label: 'Phone',         value: user?.phone },
            { icon: 'location-outline', label: 'Location',      value: user?.location },
            ...(isDonor ? [{ icon: 'calendar-outline', label: 'Last Donation', value: user?.lastDonation || 'N/A' }] : []),
            { icon: 'time-outline',     label: 'Member Since',  value: user?.joinedDate || 'N/A' },
          ].map((row, i) => (
            <View key={i} style={s.infoRow}>
              <View style={s.infoIcon}><Ionicons name={row.icon as any} size={16} color={Colors.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.infoLabel}>{row.label}</Text>
                <Text style={s.infoValue}>{row.value}</Text>
              </View>
            </View>
          ))}
        </Card>

        {/* Availability toggle (donors only) */}
        {isDonor && (
          <Card style={s.availCard}>
            <View style={s.availRow}>
              <View style={s.availLeft}>
                <View style={[s.availIcon, { backgroundColor: available ? Colors.availableBg : Colors.grey100 }]}>
                  <Ionicons name="heart" size={18} color={available ? Colors.successMid : Colors.grey400} />
                </View>
                <View>
                  <Text style={s.availTitle}>Donation Availability</Text>
                  <Text style={[s.availSub, { color: available ? Colors.successMid : Colors.textSecondary }]}>
                    {available ? 'You are available to donate' : 'You are not available'}
                  </Text>
                </View>
              </View>
              <Switch value={available} onValueChange={handleAvailToggle}
                trackColor={{ false: Colors.grey300, true: Colors.primaryLight }}
                thumbColor={available ? Colors.primary : Colors.grey400} />
            </View>
          </Card>
        )}

        {/* Preferences */}
        <Card style={s.prefCard}>
          <Text style={s.sectionTitle}>Preferences</Text>
          <Divider style={{ marginTop: 0 }} />
          {[
            { label: 'Push Notifications', sub: 'Receive app notifications', val: notifs, set: setNotifs },
            { label: 'Emergency Alerts',   sub: 'Critical blood request alerts', val: emergency, set: setEmergency },
            { label: 'Location Sharing',   sub: 'Share location with donors', val: location, set: setLocation },
          ].map((item, i) => (
            <View key={i} style={s.prefRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.prefLabel}>{item.label}</Text>
                <Text style={s.prefSub}>{item.sub}</Text>
              </View>
              <Switch value={item.val} onValueChange={item.set}
                trackColor={{ false: Colors.grey300, true: Colors.primaryLight }}
                thumbColor={item.val ? Colors.primary : Colors.grey400} />
            </View>
          ))}
        </Card>

        {/* Menu */}
        <Card style={s.menuCard}>
          {[
            { icon: 'shield-outline',             label: 'Privacy & Security',  onPress: () => Alert.alert('Privacy & Security', 'Your data is encrypted and securely stored. InnoReva does not share personal information with third parties.') },
            { icon: 'help-circle-outline',        label: 'Help & Support',      onPress: () => Alert.alert('Help & Support', 'For assistance, contact us at support@innorevabb.com or call 1800-INNOREVA.') },
            { icon: 'document-text-outline',      label: 'Terms of Service',    onPress: () => Alert.alert('Terms of Service', 'By using InnoReva, you agree to our terms. Blood donation information is used only for connecting donors with recipients.') },
            { icon: 'information-circle-outline', label: 'About InnoReva',      onPress: () => Alert.alert('InnoReva Blood Bank v2.0', 'Built by InnoReva Health Systems.\n\nVersion: 2.0.0\nPowered by React Native & MongoDB Atlas') },
          ].map((item, i, arr) => (
            <React.Fragment key={i}>
              <TouchableOpacity style={s.menuItem} onPress={item.onPress} activeOpacity={0.75}>
                <View style={s.menuIcon}><Ionicons name={item.icon as any} size={18} color={Colors.primary} /></View>
                <Text style={s.menuLabel}>{item.label}</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
              </TouchableOpacity>
              {i < arr.length - 1 && <Divider style={{ marginVertical: 0 }} />}
            </React.Fragment>
          ))}
        </Card>

        <View style={s.logoutWrap}>
          <Button title="Logout" onPress={handleLogout} variant="danger" size="lg"
            icon={<Ionicons name="log-out-outline" size={18} color={Colors.white} />} />
        </View>
        <Text style={s.version}>InnoReva Blood Bank v2.0 · InnoReva Health Systems</Text>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editModal} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditModal(false)}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Input label="Full Name" value={editName} onChangeText={setEditName} placeholder="Your name" autoCapitalize="words" icon={<Ionicons name="person-outline" size={18} color={Colors.textSecondary} />} />
            <Input label="Phone" value={editPhone} onChangeText={setEditPhone} placeholder="Phone number" keyboardType="phone-pad" icon={<Ionicons name="call-outline" size={18} color={Colors.textSecondary} />} />
            <Button title="Save Changes" onPress={() => setEditModal(false)} size="lg" gradient />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 100 },
  profileHeader: { alignItems: 'center', paddingTop: Spacing.xxl, paddingBottom: Spacing.xxxl, overflow: 'hidden' },
  bgCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.06)', top: -60, right: -40 },
  avatarWrap: { position: 'relative', marginBottom: 12 },
  avatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(255,255,255,0.35)' },
  avatarText: { fontSize: FontSize.display, fontWeight: FontWeight.bold, color: Colors.white },
  editAvatarBtn: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryDark, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.white },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  profileName: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.white },
  profileEmail: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.75)', marginBottom: 8 },
  rolePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 6 },
  rolePillText: { fontSize: FontSize.sm, color: Colors.white, fontWeight: FontWeight.semibold },
  statsCard: { margin: Spacing.xl, marginTop: -Spacing.xl },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingVertical: Spacing.sm },
  statItem: { alignItems: 'center', gap: 6 },
  statDivider: { width: 1, height: 40, backgroundColor: Colors.border },
  statNum: { fontSize: FontSize.xl, fontWeight: FontWeight.extrabold, color: Colors.primary },
  statLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  infoCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  infoCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.sm },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryBg, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: Colors.primaryLight },
  editBtnText: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.semibold },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  infoIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  infoValue: { fontSize: FontSize.md, fontWeight: FontWeight.medium, color: Colors.text },
  availCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  availRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  availLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  availIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  availTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  availSub: { fontSize: FontSize.xs, marginTop: 2 },
  prefCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  prefRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  prefLabel: { fontSize: FontSize.md, color: Colors.text, fontWeight: FontWeight.medium },
  prefSub: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 2 },
  menuCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontSize: FontSize.md, color: Colors.text },
  logoutWrap: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  version: { textAlign: 'center', fontSize: FontSize.xxs, color: Colors.textLight, marginBottom: Spacing.xl },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalCard: { backgroundColor: Colors.white, borderTopLeftRadius: Radius.xxxl, borderTopRightRadius: Radius.xxxl, padding: Spacing.xxl, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xl },
  modalTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.text },
});
