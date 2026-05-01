import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow, urgencyConfig } from '../lib/theme';
import { Card, StatusBadge, BloodGroupPill, Divider, Button } from '../components/UIComponents';
import api from '../services/api';

interface Props { requestId: string; onBack: () => void; onRespond: () => void; isAdmin?: boolean; }

export default function RequestDetailScreen({ requestId, onBack, onRespond, isAdmin }: Props) {
  const [req, setReq] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequest();
  }, [requestId]);

  const fetchRequest = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/requests/${requestId}`);
      setReq(data);
      setStatus(data.status);
    } catch (err) {
      console.log('Error fetching request details', err);
      Alert.alert('Error', 'Failed to load request details');
    }
    setLoading(false);
  };

  const updateStatus = async (newStatus: string) => {
    try {
      await api.patch(`/requests/${requestId}/status`, { status: newStatus });
      setStatus(newStatus);
      if (newStatus === 'Accepted') onRespond();
    } catch (err) {
      Alert.alert('Error', 'Failed to update request status');
    }
  };

  const handleHelp = () => {
    Alert.alert('Confirm Response', `Are you sure you want to respond to this ${req?.urgency?.toLowerCase() || 'blood'} request?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Yes, I Can Help', onPress: () => updateStatus('Accepted') },
    ]);
  };

  const handleAdminAction = (action: 'Accepted' | 'Rejected') => {
    Alert.alert(`${action === 'Accepted' ? 'Approve' : 'Reject'} Request`, `Confirm ${action.toLowerCase()} this request?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: action === 'Rejected' ? 'destructive' : 'default', onPress: () => updateStatus(action) },
    ]);
  };

  if (loading || !req) {
    return (
      <SafeAreaView style={s.safe} edges={['top']}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 18, color: Colors.textSecondary }}>Loading request details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const urg = urgencyConfig[req.urgency as keyof typeof urgencyConfig] || urgencyConfig.Normal;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Header */}
      <View style={[s.header, { backgroundColor: urg.color }]}>
        <LinearGradient colors={[urg.color, urg.color + 'CC']} style={StyleSheet.absoluteFill} />
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <View style={s.headerContent}>
          <View style={s.urgencyTag}>
            <Text style={s.urgencyEmoji}>{urg.icon}</Text>
            <Text style={s.urgencyText}>{req.urgency} Priority</Text>
          </View>
          <Text style={s.headerTitle}>{req.patientName}</Text>
          <Text style={s.headerSub}>{req.hospital}</Text>
        </View>
        <View style={s.headerMeta}>
          <BloodGroupPill group={req.bloodGroup} size="md" selected />
          <View style={s.headerMetaRight}>
            <Text style={s.headerMetaUnits}>{req.quantity} unit{req.quantity > 1 ? 's' : ''}</Text>
            <Text style={s.headerMetaLabel}>needed</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Status tracker */}
        <Card style={s.trackerCard}>
          <Text style={s.trackerTitle}>Request Status</Text>
          <View style={s.tracker}>
            {(['Pending', 'Accepted', 'Completed'] as const).map((st, i) => {
              const steps = ['Pending', 'Accepted', 'Completed'];
              const currentIdx = steps.indexOf(status);
              const done = i <= currentIdx && status !== 'Rejected';
              return (
                <React.Fragment key={st}>
                  <View style={s.trackerStep}>
                    <View style={[s.trackerDot, done && s.trackerDotDone, status === 'Rejected' && i === 0 && s.trackerDotRejected]}>
                      {done ? <Ionicons name="checkmark" size={12} color={Colors.white} /> : <View style={s.trackerDotInner} />}
                    </View>
                    <Text style={[s.trackerLabel, done && s.trackerLabelDone]}>{st}</Text>
                  </View>
                  {i < 2 && <View style={[s.trackerLine, done && i < currentIdx && s.trackerLineDone]} />}
                </React.Fragment>
              );
            })}
          </View>
          {status === 'Rejected' && (
            <View style={s.rejectedBadge}><Text style={s.rejectedText}>This request has been rejected</Text></View>
          )}
        </Card>

        {/* Details */}
        <Card style={s.detailCard}>
          <Text style={s.sectionTitle}>Request Details</Text>
          <Divider style={{ marginTop: 0 }} />
          {[
            { icon: 'person-outline',        label: 'Patient',       value: req.patientName },
            { icon: 'water-outline',         label: 'Blood Group',   value: req.bloodGroup },
            { icon: 'flask-outline',         label: 'Quantity',      value: `${req.quantity} unit(s)` },
            { icon: 'business-outline',      label: 'Hospital',      value: req.hospital },
            { icon: 'location-outline',      label: 'Location',      value: req.location },
            { icon: 'call-outline',          label: 'Contact',       value: req.contactPhone },
            { icon: 'calendar-outline',      label: 'Date Required', value: new Date(req.requiredBy || req.createdAt).toLocaleDateString() },
            { icon: 'time-outline',          label: 'Posted At',     value: new Date(req.createdAt).toLocaleString() },
            { icon: 'person-circle-outline', label: 'Requested By',  value: req.requestedBy?.name || 'User' },
          ].map((row, i) => (
            <View key={i} style={s.detailRow}>
              <View style={s.detailIcon}><Ionicons name={row.icon as any} size={16} color={Colors.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.detailLabel}>{row.label}</Text>
                <Text style={s.detailValue}>{row.value}</Text>
              </View>
            </View>
          ))}
          {req.notes && (
            <View style={s.notesBox}>
              <Text style={s.notesLabel}>Additional Notes</Text>
              <Text style={s.notesText}>{req.notes}</Text>
            </View>
          )}
        </Card>

        {/* Actions */}
        <View style={s.actionsWrap}>
          {status === 'Pending' && !isAdmin && (
            <>
              <Button title="I Can Help" onPress={handleHelp} size="lg" gradient
                icon={<Ionicons name="heart" size={18} color={Colors.white} />} />
              <View style={{ height: 10 }} />
              <Button title="Share Request" onPress={() => Alert.alert('Share', 'Sharing...')} variant="outline" size="md"
                icon={<Ionicons name="share-outline" size={16} color={Colors.primary} />} />
            </>
          )}
          {isAdmin && status === 'Pending' && (
            <View style={s.adminActions}>
              <Button title="Approve" onPress={() => handleAdminAction('Accepted')} variant="success" size="lg" fullWidth={false}
                style={{ flex: 1 }} icon={<Ionicons name="checkmark" size={16} color={Colors.white} />} />
              <Button title="Reject" onPress={() => handleAdminAction('Rejected')} variant="danger" size="lg" fullWidth={false}
                style={{ flex: 1 }} icon={<Ionicons name="close" size={16} color={Colors.white} />} />
            </View>
          )}
          {status !== 'Pending' && (
            <View style={[s.statusBanner, { backgroundColor: status === 'Accepted' ? Colors.availableBg : status === 'Rejected' ? Colors.criticalBg : Colors.infoBg }]}>
              <Ionicons name={status === 'Accepted' ? 'checkmark-circle' : status === 'Rejected' ? 'close-circle' : 'checkmark-done-circle'} size={22}
                color={status === 'Accepted' ? Colors.successMid : status === 'Rejected' ? Colors.dangerMid : Colors.infoMid} />
              <Text style={[s.statusBannerText, { color: status === 'Accepted' ? Colors.successMid : status === 'Rejected' ? Colors.dangerMid : Colors.infoMid }]}>
                {status === 'Accepted' ? 'You responded to this request' : status === 'Rejected' ? 'This request was rejected' : 'Request fulfilled successfully'}
              </Text>
            </View>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { paddingBottom: Spacing.xxl, overflow: 'hidden' },
  backBtn: { margin: Spacing.lg, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20 },
  headerContent: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  urgencyTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'flex-start', borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 5, marginBottom: 12 },
  urgencyEmoji: { fontSize: 14 },
  urgencyText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.white, letterSpacing: 0.5 },
  headerTitle: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.white, marginBottom: 4 },
  headerSub: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.8)' },
  headerMeta: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: Spacing.xl },
  headerMetaRight: { alignItems: 'center' },
  headerMetaUnits: { fontSize: FontSize.xxxl, fontWeight: FontWeight.extrabold, color: Colors.white },
  headerMetaLabel: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.75)' },
  scroll: { padding: Spacing.xl, paddingBottom: 48 },
  trackerCard: { marginBottom: Spacing.lg },
  trackerTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.lg },
  tracker: { flexDirection: 'row', alignItems: 'center' },
  trackerStep: { alignItems: 'center', gap: 6 },
  trackerDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.grey200, alignItems: 'center', justifyContent: 'center' },
  trackerDotDone: { backgroundColor: Colors.successMid },
  trackerDotRejected: { backgroundColor: Colors.dangerMid },
  trackerDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.grey400 },
  trackerLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  trackerLabelDone: { color: Colors.successMid, fontWeight: FontWeight.bold },
  trackerLine: { flex: 1, height: 2, backgroundColor: Colors.grey200, marginBottom: 20 },
  trackerLineDone: { backgroundColor: Colors.successMid },
  rejectedBadge: { backgroundColor: Colors.criticalBg, borderRadius: Radius.md, padding: Spacing.sm, marginTop: Spacing.md },
  rejectedText: { fontSize: FontSize.xs, color: Colors.dangerMid, textAlign: 'center', fontWeight: FontWeight.semibold },
  detailCard: { marginBottom: Spacing.lg },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.sm },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  detailIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center' },
  detailLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  detailValue: { fontSize: FontSize.md, fontWeight: FontWeight.medium, color: Colors.text, marginTop: 1 },
  notesBox: { backgroundColor: Colors.surfaceAlt, borderRadius: Radius.md, padding: Spacing.md, marginTop: Spacing.md },
  notesLabel: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold, color: Colors.textSecondary, marginBottom: 4 },
  notesText: { fontSize: FontSize.md, color: Colors.text, lineHeight: 22 },
  actionsWrap: { gap: 0 },
  adminActions: { flexDirection: 'row', gap: 12 },
  statusBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: Radius.lg, padding: Spacing.lg },
  statusBannerText: { fontSize: FontSize.md, fontWeight: FontWeight.semibold },
});
