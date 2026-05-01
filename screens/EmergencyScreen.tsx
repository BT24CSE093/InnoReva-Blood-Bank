import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow, bloodGroups } from '../lib/theme';
import { BloodGroupPill, LoadingOverlay } from '../components/UIComponents';
import api from '../services/api';

interface Props { onBack: () => void; onSubmit: () => void; }

export default function EmergencyScreen({ onBack, onSubmit }: Props) {
  const [bloodGroup, setBloodGroup] = useState('');
  const [location, setLocation] = useState('Andheri, Mumbai');
  const [coords, setCoords] = useState<{lat: number, lng: number} | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const pulse    = useRef(new Animated.Value(1)).current;
  const bgFade   = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(bgFade, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.08, duration: 800, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
    ])).start();
  }, []);

  const detectLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Enable location to detect your current area.');
        setLocating(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const [addr] = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude
      });
      
      const addressStr = addr ? `${addr.district || addr.city || ''}, ${addr.region || ''}`.replace(/^, /, '') : 'Detected location';
      setLocation(addressStr);
      setCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    } catch (err) {
      console.log(err);
      Alert.alert('Error', 'Could not detect location. Please type it manually.');
    } finally {
      setLocating(false);
    }
  };

  const handleSubmit = async () => {
    if (!bloodGroup) { setErrors({ bloodGroup: 'Select blood group' }); return; }
    setErrors({});
    setSubmitting(true);
    try {
      await api.post('/requests', {
        patientName: 'Emergency Request',
        bloodGroup,
        quantity: 1,
        hospital: 'Nearest Hospital',
        location,
        lat: coords?.lat || null,
        lng: coords?.lng || null,
        urgency: 'Critical',
        isEmergency: true,
        contactPhone: 'Hidden',
        notes: 'Emergency Broadcast'
      });
      setSubmitting(false);
      setSubmitted(true);
      Animated.spring(successScale, { toValue: 1, tension: 60, friction: 6, useNativeDriver: true }).start();
    } catch (err) {
      console.error(err);
      setSubmitting(false);
      Alert.alert('Error', 'Failed to send broadcast');
    }
  };

  if (submitted) {
    return (
      <View style={s.successBg}>
        <LinearGradient colors={['#8E0000', '#C62828'] as [string, string]} style={StyleSheet.absoluteFill} />
        <Animated.View style={[s.successCard, { transform: [{ scale: successScale }] }]}>
          <View style={s.successIcon}>
            <Ionicons name="checkmark-circle" size={72} color={Colors.successMid} />
          </View>
          <Text style={s.successTitle}>Emergency Sent!</Text>
          <Text style={s.successDesc}>
            Your emergency request for <Text style={{ fontWeight: FontWeight.bold }}>{bloodGroup}</Text> blood has been broadcast to all nearby donors and blood banks.
          </Text>
          <View style={s.successStats}>
            <View style={s.successStat}><Text style={s.successStatNum}>6</Text><Text style={s.successStatLabel}>Donors Notified</Text></View>
            <View style={s.successStatDiv} />
            <View style={s.successStat}><Text style={s.successStatNum}>3</Text><Text style={s.successStatLabel}>Blood Banks</Text></View>
            <View style={s.successStatDiv} />
            <View style={s.successStat}><Text style={s.successStatNum}>~8 min</Text><Text style={s.successStatLabel}>Est. Response</Text></View>
          </View>
          <TouchableOpacity style={s.successBtn} onPress={onSubmit}>
            <Text style={s.successBtnText}>Back to Home</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  }

  return (
    <Animated.View style={[{ flex: 1 }, { opacity: bgFade }]}>
      <LinearGradient colors={['#8E0000', '#B71C1C', '#C62828']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

            {/* Header */}
            <View style={s.header}>
              <TouchableOpacity onPress={onBack} style={s.backBtn}>
                <Ionicons name="arrow-back" size={22} color={Colors.white} />
              </TouchableOpacity>
              <View style={s.headerCenter}>
                <Animated.View style={[s.sirenWrap, { transform: [{ scale: pulse }] }]}>
                  <Text style={s.sirenEmoji}>🚨</Text>
                </Animated.View>
                <Text style={s.headerTitle}>EMERGENCY REQUEST</Text>
                <Text style={s.headerSub}>Broadcast to all nearby donors instantly</Text>
              </View>
            </View>

            {/* Form Card */}
            <View style={s.card}>
              {/* Blood Group */}
              <View style={s.fieldWrap}>
                <Text style={s.fieldLabel}>Blood Group Needed *</Text>
                <View style={s.bgGrid}>
                  {bloodGroups.map(g => (
                    <BloodGroupPill
                      key={g} group={g}
                      selected={bloodGroup === g}
                      onPress={() => { setBloodGroup(g); setErrors({}); }}
                      size="md"
                    />
                  ))}
                </View>
                {errors.bloodGroup && <Text style={s.errText}>{errors.bloodGroup}</Text>}
              </View>

              {/* Location */}
              <View style={s.fieldWrap}>
                <Text style={s.fieldLabel}>Your Location</Text>
                <TouchableOpacity style={s.locationBox} onPress={detectLocation}>
                  <Ionicons name="location" size={18} color={Colors.primary} />
                  <Text style={s.locationText} numberOfLines={1}>{location}</Text>
                  {locating
                    ? <Text style={s.detectingText}>Detecting...</Text>
                    : <View style={s.autoDetectBtn}><Ionicons name="navigate" size={13} color={Colors.primary} /><Text style={s.autoDetectText}>Auto</Text></View>
                  }
                </TouchableOpacity>
              </View>

              {/* Info strip */}
              <View style={s.infoStrip}>
                <Ionicons name="flash" size={14} color={Colors.warningMid} />
                <Text style={s.infoText}>
                  This will immediately notify all eligible donors within 10 km and nearby blood banks.
                </Text>
              </View>

              {/* Submit */}
              <TouchableOpacity style={s.submitBtn} onPress={handleSubmit} activeOpacity={0.85}>
                <LinearGradient colors={['#B71C1C', '#FF1744']} style={s.submitGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <Ionicons name="warning" size={20} color={Colors.white} />
                  <Text style={s.submitText}>SEND EMERGENCY REQUEST</Text>
                </LinearGradient>
              </TouchableOpacity>

              <Text style={s.disclaimer}>Only use for genuine emergencies. False requests may result in account suspension.</Text>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <LoadingOverlay visible={submitting} message="Broadcasting emergency..." />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: 48 },
  header: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.xxl, alignItems: 'center' },
  backBtn: { position: 'absolute', left: Spacing.xl, top: Spacing.md, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20 },
  headerCenter: { alignItems: 'center', paddingTop: Spacing.xl },
  sirenWrap: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  sirenEmoji: { fontSize: 40 },
  headerTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.black, color: Colors.white, letterSpacing: 2 },
  headerSub: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.8)', marginTop: 6, textAlign: 'center' },
  card: { marginHorizontal: Spacing.xl, backgroundColor: Colors.white, borderRadius: Radius.xxl, padding: Spacing.xxl, ...Shadow.xl },
  fieldWrap: { marginBottom: Spacing.xl },
  fieldLabel: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: Spacing.md },
  bgGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  errText: { fontSize: FontSize.xs, color: Colors.danger, marginTop: Spacing.sm },
  locationBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.primaryBg, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1.5, borderColor: Colors.primaryLight },
  locationText: { flex: 1, fontSize: FontSize.md, color: Colors.text },
  detectingText: { fontSize: FontSize.xs, color: Colors.textSecondary },
  autoDetectBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryBg, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: Colors.primaryLight },
  autoDetectText: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.bold },
  infoStrip: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: Colors.limitedBg, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.xl, borderLeftWidth: 3, borderLeftColor: Colors.warningMid },
  infoText: { flex: 1, fontSize: FontSize.xs, color: Colors.warning, lineHeight: 18 },
  submitBtn: { borderRadius: Radius.xl, overflow: 'hidden', ...Shadow.emergency, marginBottom: Spacing.lg },
  submitGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 18 },
  submitText: { fontSize: FontSize.lg, fontWeight: FontWeight.black, color: Colors.white, letterSpacing: 1 },
  disclaimer: { fontSize: FontSize.xs, color: Colors.textLight, textAlign: 'center', lineHeight: 18 },
  // Success
  successBg: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  successCard: { backgroundColor: Colors.white, borderRadius: Radius.xxl, padding: Spacing.xxl, marginHorizontal: Spacing.xl, alignItems: 'center', ...Shadow.xl },
  successIcon: { marginBottom: Spacing.lg },
  successTitle: { fontSize: FontSize.huge, fontWeight: FontWeight.black, color: Colors.text, marginBottom: Spacing.md },
  successDesc: { fontSize: FontSize.md, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xl },
  successStats: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surfaceAlt, borderRadius: Radius.lg, padding: Spacing.lg, width: '100%', marginBottom: Spacing.xl },
  successStat: { flex: 1, alignItems: 'center' },
  successStatNum: { fontSize: FontSize.xl, fontWeight: FontWeight.extrabold, color: Colors.primary },
  successStatLabel: { fontSize: FontSize.xxs, color: Colors.textSecondary, textAlign: 'center', marginTop: 2 },
  successStatDiv: { width: 1, height: 36, backgroundColor: Colors.border },
  successBtn: { backgroundColor: Colors.primary, borderRadius: Radius.xl, paddingHorizontal: Spacing.xxxl, paddingVertical: Spacing.lg, ...Shadow.red },
  successBtnText: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.white },
});
