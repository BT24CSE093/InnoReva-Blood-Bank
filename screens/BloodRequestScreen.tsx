import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow, bloodGroups, urgencyLevels, urgencyConfig } from '../lib/theme';
import { Button, Input, SelectPicker, LoadingOverlay, BloodGroupPill, Card } from '../components/UIComponents';
import api from '../services/api';

interface Props { onBack: () => void; onSuccess: () => void; }

export default function BloodRequestScreen({ onBack, onSuccess }: Props) {
  const [patientName, setPatientName] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [hospital, setHospital] = useState('');
  const [location, setLocation] = useState('');
  const [coords, setCoords] = useState<{lat: number, lng: number} | null>(null);
  const [urgency, setUrgency] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleAutoLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please enable location permissions.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const [addr] = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude
      });
      
      const addressStr = addr ? `${addr.district || addr.city || ''}, ${addr.region || ''}`.replace(/^, /, '') : 'Detected Area';
      setLocation(addressStr);
      setCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    } catch (err) {
      console.log(err);
      Alert.alert('Error', 'Failed to detect location.');
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!patientName.trim()) e.patientName = 'Patient name required';
    if (!bloodGroup) e.bloodGroup = 'Select blood group';
    if (!quantity || parseInt(quantity) < 1) e.quantity = 'Enter valid quantity';
    if (!hospital.trim()) e.hospital = 'Hospital name required';
    if (!location.trim()) e.location = 'Location required';
    if (!urgency) e.urgency = 'Select urgency level';
    if (!phone.trim()) e.phone = 'Contact phone required';
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    try {
      await api.post('/requests', {
        patientName, bloodGroup, quantity: parseInt(quantity), hospital, location, urgency, contactPhone: phone, notes,
        lat: coords?.lat || null,
        lng: coords?.lng || null
      });
      setLoading(false);
      setSubmitted(true);
    } catch (err) {
      setLoading(false);
      alert('Failed to submit request');
    }
  };

  if (submitted) {
    const urg = urgencyConfig[urgency] ?? urgencyConfig.Normal;
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.successWrap}>
          <View style={s.successIcon}><Ionicons name="checkmark-circle" size={80} color={Colors.successMid} /></View>
          <Text style={s.successTitle}>Request Submitted!</Text>
          <Text style={s.successDesc}>Your blood request has been submitted. Nearby donors and blood banks have been notified.</Text>
          <Card style={s.successDetails}>
            {[['Blood Group', bloodGroup], ['Quantity', `${quantity} unit(s)`], ['Hospital', hospital], ['Urgency', urgency], ['Location', location]].map(([l, v], i) => (
              <View key={i} style={s.successRow}>
                <Text style={s.successLabel}>{l}</Text>
                <Text style={[s.successValue, l === 'Urgency' && { color: urg.color }]}>{v}</Text>
              </View>
            ))}
          </Card>
          <Button title="Back to Home" onPress={onSuccess} size="lg" gradient />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={s.header}>
          <LinearGradient colors={['#8E0000', '#C62828']} style={StyleSheet.absoluteFill} />
          <TouchableOpacity onPress={onBack} style={s.backBtn}>
            <Ionicons name="arrow-back" size={22} color={Colors.white} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle}>Request Blood</Text>
            <Text style={s.headerSub}>Fill in the details below</Text>
          </View>
          <Ionicons name="heart" size={28} color="rgba(255,255,255,0.3)" />
        </View>

        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <View style={s.infoBar}>
            <Ionicons name="information-circle" size={16} color={Colors.infoMid} />
            <Text style={s.infoText}>For critical emergencies use the Emergency button for instant broadcast.</Text>
          </View>

          {/* Patient Info */}
          <Card style={s.formCard}>
            <Text style={s.formSection}>👤 Patient Information</Text>
            <Input label="Patient Name" placeholder="Full name of patient" value={patientName} onChangeText={setPatientName} autoCapitalize="words" error={errors.patientName} icon={<Ionicons name="person-outline" size={18} color={Colors.textSecondary} />} />

            <Text style={s.fieldLabel}>Blood Group Required *</Text>
            <View style={s.bgGrid}>
              {bloodGroups.map(g => (
                <BloodGroupPill key={g} group={g} selected={bloodGroup === g} onPress={() => { setBloodGroup(g); setErrors(p => ({ ...p, bloodGroup: '' })); }} size="sm" />
              ))}
            </View>
            {errors.bloodGroup && <Text style={s.errText}>{errors.bloodGroup}</Text>}

            <Input label="Quantity (Units)" placeholder="Number of units" value={quantity} onChangeText={setQuantity} keyboardType="numeric" error={errors.quantity} icon={<Ionicons name="flask-outline" size={18} color={Colors.textSecondary} />} />
            <Input label="Contact Phone" placeholder="Emergency contact number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={errors.phone} icon={<Ionicons name="call-outline" size={18} color={Colors.textSecondary} />} />
          </Card>

          {/* Hospital */}
          <Card style={[s.formCard, { marginTop: Spacing.lg }] as any}>
            <Text style={s.formSection}>🏥 Hospital & Location</Text>
            <Input label="Hospital Name" placeholder="Name of hospital" value={hospital} onChangeText={setHospital} autoCapitalize="words" error={errors.hospital} icon={<Ionicons name="business-outline" size={18} color={Colors.textSecondary} />} />
            <View style={s.locationRow}>
              <View style={{ flex: 1 }}>
                <Input label="Location / Area" placeholder="City, area or address" value={location} onChangeText={setLocation} autoCapitalize="words" error={errors.location} icon={<Ionicons name="location-outline" size={18} color={Colors.textSecondary} />} />
              </View>
              <TouchableOpacity style={s.autoBtn} onPress={handleAutoLocation}>
                <Ionicons name="navigate" size={14} color={Colors.primary} />
                <Text style={s.autoBtnText}>Auto</Text>
              </TouchableOpacity>
            </View>
          </Card>

          {/* Urgency */}
          <Card style={[s.formCard, { marginTop: Spacing.lg }] as any}>
            <Text style={s.formSection}>⚠️ Urgency Level</Text>
            <View style={s.urgencyOptions}>
              {urgencyLevels.map(level => {
                const cfg = urgencyConfig[level];
                const sel = urgency === level;
                return (
                  <TouchableOpacity key={level} style={[s.urgencyOpt, sel && { borderColor: cfg.color, backgroundColor: cfg.bg }]} onPress={() => setUrgency(level)}>
                    <Text style={s.urgencyEmoji}>{cfg.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.urgencyLabel, sel && { color: cfg.color, fontWeight: FontWeight.bold }]}>{level}</Text>
                      <Text style={s.urgencyDesc}>
                        {level === 'Critical' ? 'Life-threatening, immediate response' : level === 'Urgent' ? 'Needed within a few hours' : 'Scheduled, no immediate rush'}
                      </Text>
                    </View>
                    {sel && <Ionicons name="checkmark-circle" size={20} color={cfg.color} />}
                  </TouchableOpacity>
                );
              })}
            </View>
            {errors.urgency && <Text style={s.errText}>{errors.urgency}</Text>}

            <Input label="Additional Notes (Optional)" placeholder="Special requirements or notes..." value={notes} onChangeText={setNotes} multiline numberOfLines={3} autoCapitalize="sentences" icon={<Ionicons name="document-text-outline" size={18} color={Colors.textSecondary} />} />
          </Card>

          <View style={s.submitWrap}>
            <Button title="Submit Request" onPress={handleSubmit} loading={loading} size="lg" gradient icon={<Ionicons name="send" size={18} color={Colors.white} />} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <LoadingOverlay visible={loading} message="Submitting request..." />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.lg, overflow: 'hidden' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20 },
  headerTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.white },
  headerSub: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.75)' },
  scroll: { padding: Spacing.xl, paddingBottom: 60 },
  infoBar: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: Colors.infoBg, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.lg, borderLeftWidth: 3, borderLeftColor: Colors.infoMid },
  infoText: { flex: 1, fontSize: FontSize.xs, color: Colors.infoMid, lineHeight: 18 },
  formCard: {},
  formSection: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.lg },
  fieldLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.text, marginBottom: Spacing.md },
  bgGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.lg },
  errText: { fontSize: FontSize.xs, color: Colors.danger, marginTop: -8, marginBottom: Spacing.md },
  locationRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  autoBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryBg, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 14, borderWidth: 1.5, borderColor: Colors.primaryLight, marginTop: 28 },
  autoBtnText: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.bold },
  urgencyOptions: { gap: 10, marginBottom: Spacing.lg },
  urgencyOpt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.md, borderRadius: Radius.md, borderWidth: 2, borderColor: Colors.border, backgroundColor: Colors.surfaceAlt },
  urgencyEmoji: { fontSize: 22 },
  urgencyLabel: { fontSize: FontSize.md, color: Colors.text },
  urgencyDesc: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 2 },
  submitWrap: { marginTop: Spacing.xxl },
  successWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxl, backgroundColor: Colors.background },
  successIcon: { marginBottom: Spacing.xl },
  successTitle: { fontSize: FontSize.xxxl, fontWeight: FontWeight.extrabold, color: Colors.text, marginBottom: Spacing.md },
  successDesc: { fontSize: FontSize.md, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xxl },
  successDetails: { width: '100%', marginBottom: Spacing.xxl },
  successRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  successLabel: { fontSize: FontSize.sm, color: Colors.textSecondary },
  successValue: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text },
});
