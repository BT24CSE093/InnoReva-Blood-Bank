import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  KeyboardAvoidingView, Platform, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow } from '../lib/theme';
import { Button, Input, LoadingOverlay } from '../components/UIComponents';
import { useApp } from '../lib/context';

const DEMOS = [
  { label: 'Donor',    email: 'arjun@email.com',          icon: 'heart',   color: Colors.primary },
  { label: 'Receiver', email: 'sneha@email.com',           icon: 'person',  color: '#1565C0' },
  { label: 'Admin',    email: 'admin@innorevabb.com',      icon: 'shield',  color: '#E65100' },
];

interface Props { onNavigateRegister: () => void; onLoginSuccess: () => void; }

export default function LoginScreen({ onNavigateRegister, onLoginSuccess }: Props) {
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPass, setShowPass] = useState(false);
  const shakeX = useRef(new Animated.Value(0)).current;

  const shake = () => Animated.sequence([
    Animated.timing(shakeX, { toValue: 10, duration: 70, useNativeDriver: true }),
    Animated.timing(shakeX, { toValue: -10, duration: 70, useNativeDriver: true }),
    Animated.timing(shakeX, { toValue: 6, duration: 70, useNativeDriver: true }),
    Animated.timing(shakeX, { toValue: 0, duration: 70, useNativeDriver: true }),
  ]).start();

  const validate = () => {
    const e: Record<string, string> = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email';
    if (!password) e.password = 'Password is required';
    else if (password.length < 6) e.password = 'Minimum 6 characters';
    return e;
  };

  const handleLogin = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); shake(); return; }
    setErrors({});
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      onLoginSuccess();
    } else {
      setErrors({ email: result.message || 'Invalid credentials or network error' });
      shake();
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

          {/* Header gradient */}
          <View style={s.headerWrap}>
            <LinearGradient colors={['#8E0000', '#C62828']} style={s.headerBg} />
            <View style={s.bgCircle1} />
            <View style={s.bgCircle2} />
            <View style={s.logoWrap}>
              <View style={s.logoCircle}>
                <Text style={s.logoEmoji}>🩸</Text>
              </View>
            </View>
            <Text style={s.brand}>InnoReva</Text>
            <Text style={s.tagline}>Blood Bank Management</Text>
          </View>

          {/* Form */}
          <Animated.View style={[s.card, { transform: [{ translateX: shakeX }] }]}>
            <Text style={s.title}>Welcome Back</Text>
            <Text style={s.desc}>Sign in to save lives today</Text>

            <Input
              label="Email Address" placeholder="Enter your email"
              value={email} onChangeText={setEmail}
              keyboardType="email-address" error={errors.email}
              icon={<Ionicons name="mail-outline" size={18} color={Colors.textSecondary} />}
            />

            <Input
              label="Password" placeholder="Enter your password"
              value={password} onChangeText={setPassword}
              secureTextEntry={!showPass} error={errors.password}
              icon={<Ionicons name="lock-closed-outline" size={18} color={Colors.textSecondary} />}
              rightIcon={
                <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              }
            />

            <TouchableOpacity style={s.forgotWrap}>
              <Text style={s.forgot}>Forgot Password?</Text>
            </TouchableOpacity>

            <Button title="Sign In" onPress={handleLogin} loading={loading} size="lg" gradient />

            {/* Demo chips */}
            <View style={s.demoSection}>
              <View style={s.demoSeparator}>
                <View style={s.demoLine} />
                <Text style={s.demoLabel}>Quick Demo Access</Text>
                <View style={s.demoLine} />
              </View>
              <View style={s.demoRow}>
                {DEMOS.map(d => (
                  <TouchableOpacity
                    key={d.label}
                    style={[s.demoChip, { borderColor: d.color }]}
                    onPress={() => { setEmail(d.email); setPassword('demo1234'); }}
                  >
                    <View style={[s.demoChipIcon, { backgroundColor: d.color + '18' }]}>
                      <Ionicons name={d.icon as any} size={13} color={d.color} />
                    </View>
                    <Text style={[s.demoChipText, { color: d.color }]}>{d.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Animated.View>

          <View style={s.registerRow}>
            <Text style={s.registerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={onNavigateRegister}>
              <Text style={s.registerLink}>Register Now</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <LoadingOverlay visible={loading} message="Signing in..." />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, paddingBottom: 32 },
  headerWrap: { height: 240, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 32, overflow: 'hidden' },
  headerBg: { ...StyleSheet.absoluteFillObject },
  bgCircle1: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.06)', top: -60, right: -40 },
  bgCircle2: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.05)', bottom: 0, left: -30 },
  logoWrap: { marginBottom: 12 },
  logoCircle: { width: 76, height: 76, borderRadius: 38, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center', ...Shadow.xl },
  logoEmoji: { fontSize: 34 },
  brand: { fontSize: FontSize.xxxl, fontWeight: FontWeight.black, color: Colors.white, letterSpacing: 1 },
  tagline: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  card: { marginHorizontal: Spacing.xl, marginTop: -24, backgroundColor: Colors.white, borderRadius: Radius.xxl, padding: Spacing.xxl, ...Shadow.xl, borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.xl },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: 4 },
  desc: { fontSize: FontSize.md, color: Colors.textSecondary, marginBottom: Spacing.xxl },
  forgotWrap: { alignSelf: 'flex-end', marginBottom: Spacing.xl, marginTop: -Spacing.sm },
  forgot: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.semibold },
  demoSection: { marginTop: Spacing.xl },
  demoSeparator: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: Spacing.md },
  demoLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  demoLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  demoRow: { flexDirection: 'row', gap: 8 },
  demoChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: Radius.full, borderWidth: 1.5, backgroundColor: Colors.white },
  demoChipIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  demoChipText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  registerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingBottom: 16 },
  registerText: { fontSize: FontSize.md, color: Colors.textSecondary },
  registerLink: { fontSize: FontSize.md, color: Colors.primary, fontWeight: FontWeight.bold },
});
