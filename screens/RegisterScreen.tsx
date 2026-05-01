import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow, bloodGroups } from '../lib/theme';
import { Button, Input, LoadingOverlay, BloodGroupPill } from '../components/UIComponents';
import { useApp } from '../lib/context';

const ROLES = [
  { key: 'donor',    label: 'Donor',    emoji: '💉', desc: 'I want to donate blood', color: Colors.primary },
  { key: 'receiver', label: 'Receiver', emoji: '🏥', desc: 'I need blood',            color: '#1565C0' },
];

interface Props { onBack: () => void; onSuccess: () => void; }

export default function RegisterScreen({ onBack, onSuccess }: Props) {
  const { register } = useApp();
  const [step, setStep] = useState(1);
  const [coords, setCoords] = useState<{lat: number, lng: number, address: string} | null>(null);
  const [role, setRole] = useState('donor');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  React.useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          const [addr] = await Location.reverseGeocodeAsync({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude
          });
          
          let addressStr = 'Unknown Location';
          if (addr) {
            addressStr = `${addr.district || addr.city || ''}, ${addr.region || addr.subregion || ''}`.replace(/^, /, '');
          }

          setCoords({
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
            address: addressStr || 'Unknown Location'
          });
        }
      } catch (err) {
        console.log('Location capture failed', err);
      }
    })();
  }, []);

  const v1 = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Name is required';
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) e.email = 'Valid email required';
    if (!phone.trim()) e.phone = 'Phone required';
    return e;
  };
  const v2 = () => {
    const e: Record<string, string> = {};
    if (!bloodGroup) e.bloodGroup = 'Select your blood group';
    if (!password || password.length < 6) e.password = 'Min 6 characters';
    if (password !== confirmPass) e.confirmPass = 'Passwords do not match';
    return e;
  };

  const handleNext = () => { const e = v1(); if (Object.keys(e).length) { setErrors(e); return; } setErrors({}); setStep(2); };
  const handleRegister = async () => {
    const e = v2(); if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    const result = await register({
      name, email, password, phone, bloodGroup, role, 
      location: coords?.address || 'Unknown Location',
      lat: coords?.lat || null,
      lng: coords?.lng || null
    });
    setLoading(false);
    if (result.success) {
      onSuccess();
    } else {
      const msg = result.message || 'Registration failed.';
      if (msg.toLowerCase().includes('email')) {
        setErrors({ email: msg });
        setStep(1);
      } else {
        setErrors({ general: msg });
      }
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={s.header}>
          <TouchableOpacity onPress={step === 1 ? onBack : () => setStep(1)} style={s.backBtn}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Create Account</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Stepper */}
        <View style={s.stepper}>
          {[1, 2].map(n => (
            <React.Fragment key={n}>
              <View style={[s.stepDot, step >= n && s.stepDotActive]}>
                {step > n
                  ? <Ionicons name="checkmark" size={14} color={Colors.white} />
                  : <Text style={[s.stepNum, step === n && s.stepNumActive]}>{n}</Text>
                }
              </View>
              {n < 2 && <View style={[s.stepLine, step > n && s.stepLineActive]} />}
            </React.Fragment>
          ))}
        </View>

        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {step === 1 && (
            <View style={s.card}>
              <Text style={s.stepTitle}>Who are you?</Text>
              <Text style={s.stepDesc}>Choose your role to get started</Text>

              <View style={s.roleRow}>
                {ROLES.map(r => (
                  <TouchableOpacity key={r.key} style={[s.roleCard, role === r.key && { borderColor: r.color, backgroundColor: r.color + '10' }]} onPress={() => setRole(r.key)}>
                    <Text style={s.roleEmoji}>{r.emoji}</Text>
                    <Text style={[s.roleLabel, role === r.key && { color: r.color }]}>{r.label}</Text>
                    <Text style={s.roleDesc}>{r.desc}</Text>
                    {role === r.key && <View style={[s.roleCheck, { backgroundColor: r.color }]}><Ionicons name="checkmark" size={10} color={Colors.white} /></View>}
                  </TouchableOpacity>
                ))}
              </View>

              <Input label="Full Name" placeholder="Your full name" value={name} onChangeText={setName} autoCapitalize="words" error={errors.name} icon={<Ionicons name="person-outline" size={18} color={Colors.textSecondary} />} />
              <Input label="Email" placeholder="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" error={errors.email} icon={<Ionicons name="mail-outline" size={18} color={Colors.textSecondary} />} />
              <Input label="Phone" placeholder="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={errors.phone} icon={<Ionicons name="call-outline" size={18} color={Colors.textSecondary} />} />
              <Button title="Continue →" onPress={handleNext} size="lg" gradient />
            </View>
          )}

          {step === 2 && (
            <View style={s.card}>
              <Text style={s.stepTitle}>Medical Details</Text>
              <Text style={s.stepDesc}>Select your blood group</Text>
              
              {errors.general && (
                <View style={{ backgroundColor: Colors.danger+'10', padding: 12, borderRadius: Radius.md, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.danger+'30' }}>
                  <Text style={{ color: Colors.danger, fontSize: FontSize.sm, fontWeight: FontWeight.medium }}>{errors.general}</Text>
                </View>
              )}

              {/* Blood group pill selector */}
              <Text style={s.bgLabel}>Blood Group</Text>
              <View style={s.bgGrid}>
                {bloodGroups.map(g => (
                  <BloodGroupPill key={g} group={g} selected={bloodGroup === g} onPress={() => setBloodGroup(g)} size="md" />
                ))}
              </View>
              {errors.bloodGroup && <Text style={s.errText}>{errors.bloodGroup}</Text>}

              <Input label="Password" placeholder="Create a password" value={password} onChangeText={setPassword} secureTextEntry error={errors.password} icon={<Ionicons name="lock-closed-outline" size={18} color={Colors.textSecondary} />} />
              <Input label="Confirm Password" placeholder="Re-enter password" value={confirmPass} onChangeText={setConfirmPass} secureTextEntry error={errors.confirmPass} icon={<Ionicons name="lock-closed-outline" size={18} color={Colors.textSecondary} />} />

              <View style={s.terms}>
                <Ionicons name="shield-checkmark-outline" size={14} color={Colors.successMid} />
                <Text style={s.termsText}>By registering you agree to our Terms & Privacy Policy</Text>
              </View>
              <Button title="Create Account" onPress={handleRegister} loading={loading} size="lg" gradient />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      <LoadingOverlay visible={loading} message="Creating account..." />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.lg, backgroundColor: Colors.white, gap: 0 },
  stepDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.grey200, alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: Colors.primary },
  stepNum: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.textSecondary },
  stepNumActive: { color: Colors.white },
  stepLine: { width: 60, height: 2, backgroundColor: Colors.grey200 },
  stepLineActive: { backgroundColor: Colors.primary },
  scroll: { padding: Spacing.xl, paddingBottom: 48 },
  card: { backgroundColor: Colors.white, borderRadius: Radius.xxl, padding: Spacing.xxl, ...Shadow.md, borderWidth: 1, borderColor: Colors.border },
  stepTitle: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: 4 },
  stepDesc: { fontSize: FontSize.md, color: Colors.textSecondary, marginBottom: Spacing.xl },
  roleRow: { flexDirection: 'row', gap: 12, marginBottom: Spacing.xl },
  roleCard: { flex: 1, alignItems: 'center', padding: Spacing.lg, borderRadius: Radius.lg, borderWidth: 2, borderColor: Colors.border, backgroundColor: Colors.surfaceAlt, position: 'relative' },
  roleEmoji: { fontSize: 28, marginBottom: 8 },
  roleLabel: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: 2 },
  roleDesc: { fontSize: FontSize.xs, color: Colors.textSecondary, textAlign: 'center' },
  roleCheck: { position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  bgLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.text, marginBottom: Spacing.md },
  bgGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: Spacing.lg },
  errText: { fontSize: FontSize.xs, color: Colors.danger, marginTop: -8, marginBottom: Spacing.md },
  terms: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: Spacing.xl },
  termsText: { flex: 1, fontSize: FontSize.xs, color: Colors.textSecondary, lineHeight: 18 },
});
