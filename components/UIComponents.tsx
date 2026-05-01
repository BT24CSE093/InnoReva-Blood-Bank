import React, { useRef } from 'react';
import {
  View, Text, TouchableOpacity, TextInput, ActivityIndicator,
  StyleSheet, ViewStyle, TextStyle, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../lib/theme';

// ─── Button ───────────────────────────────────────────────────────────────────
export const Button: React.FC<{
  title: string; onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg'; loading?: boolean; disabled?: boolean;
  icon?: React.ReactNode; style?: ViewStyle; textStyle?: TextStyle;
  fullWidth?: boolean; gradient?: boolean;
}> = ({ title, onPress, variant = 'primary', size = 'md', loading, disabled, icon, style, textStyle, fullWidth = true, gradient }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const onIn  = () => Animated.spring(scale, { toValue: 0.96, useNativeDriver: true }).start();
  const onOut = () => Animated.spring(scale, { toValue: 1,    useNativeDriver: true }).start();

  const cfg = {
    primary:   { bg: Colors.primary,   text: Colors.white, border: Colors.primary,   shadow: Shadow.red },
    secondary: { bg: Colors.primaryBg, text: Colors.primary, border: Colors.primaryLight, shadow: Shadow.sm },
    outline:   { bg: 'transparent',    text: Colors.primary, border: Colors.primary,   shadow: {} },
    ghost:     { bg: 'transparent',    text: Colors.primary, border: 'transparent',    shadow: {} },
    danger:    { bg: Colors.danger,    text: Colors.white, border: Colors.danger,     shadow: Shadow.red },
    success:   { bg: Colors.successMid,text: Colors.white, border: Colors.successMid, shadow: Shadow.sm },
  }[variant];

  const h = { sm: 38, md: 48, lg: 56 }[size];
  const fs = { sm: FontSize.sm, md: FontSize.md, lg: FontSize.lg }[size];

  const inner = (
    <View style={[btnS.inner, { height: h }]}>
      {loading ? <ActivityIndicator color={cfg.text} size="small" /> : (
        <>
          {icon && <View style={{ marginRight: 8 }}>{icon}</View>}
          <Text style={[btnS.label, { color: cfg.text, fontSize: fs }, textStyle]}>{title}</Text>
        </>
      )}
    </View>
  );

  return (
    <View style={[fullWidth && { width: '100%' }]}>
      <TouchableOpacity
        onPress={onPress} disabled={disabled || loading} activeOpacity={0.9}
        style={[
          btnS.btn,
          { backgroundColor: cfg.bg, borderColor: cfg.border, opacity: disabled ? 0.5 : 1 },
          cfg.shadow, style,
        ]}
      >
        {gradient && variant === 'primary'
          ? <LinearGradient colors={Colors.gradientPrimary as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={btnS.gradient}>{inner}</LinearGradient>
          : inner
        }
      </TouchableOpacity>
    </View>
  );
};
const btnS = StyleSheet.create({
  btn: { borderRadius: Radius.xl, borderWidth: 1.5, overflow: 'hidden' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl },
  gradient: { flex: 1 },
  label: { fontWeight: FontWeight.bold, letterSpacing: 0.3 },
});

// ─── Input ────────────────────────────────────────────────────────────────────
export const Input: React.FC<{
  label?: string; placeholder?: string; value: string;
  onChangeText: (t: string) => void; secureTextEntry?: boolean;
  keyboardType?: any; returnKeyType?: any; icon?: React.ReactNode;
  error?: string; multiline?: boolean; numberOfLines?: number;
  editable?: boolean; style?: ViewStyle; autoCapitalize?: any;
  rightIcon?: React.ReactNode;
}> = ({ label, placeholder, value, onChangeText, secureTextEntry, keyboardType, returnKeyType, icon, error, multiline, numberOfLines, editable = true, style, autoCapitalize = 'none', rightIcon }) => {
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={[inpS.wrap, style]}>
      {label && <Text style={inpS.label}>{label}</Text>}
      <View style={[inpS.box, focused && inpS.focused, error ? inpS.errBox : null, !editable && inpS.disabled]}>
        {icon && <View style={inpS.iconL}>{icon}</View>}
        <TextInput
          style={[inpS.input, multiline && { height: 80, textAlignVertical: 'top', paddingTop: 12 }]}
          placeholder={placeholder} placeholderTextColor={Colors.textLight}
          value={value} onChangeText={onChangeText}
          secureTextEntry={secureTextEntry} keyboardType={keyboardType}
          returnKeyType={returnKeyType} onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)} multiline={multiline}
          numberOfLines={numberOfLines} editable={editable} autoCapitalize={autoCapitalize}
        />
        {rightIcon && <View style={inpS.iconR}>{rightIcon}</View>}
      </View>
      {error && <Text style={inpS.err}>{error}</Text>}
    </View>
  );
};
const inpS = StyleSheet.create({
  wrap: { marginBottom: Spacing.lg },
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.text, marginBottom: 6, letterSpacing: 0.2 },
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surfaceAlt, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, minHeight: 52 },
  focused: { borderColor: Colors.primary, backgroundColor: Colors.white },
  errBox: { borderColor: Colors.danger },
  disabled: { opacity: 0.6, backgroundColor: Colors.grey100 },
  iconL: { marginRight: Spacing.sm },
  iconR: { marginLeft: Spacing.sm },
  input: { flex: 1, fontSize: FontSize.md, color: Colors.text, paddingVertical: 12 },
  err: { fontSize: FontSize.xs, color: Colors.danger, marginTop: 4 },
});

// ─── Card ─────────────────────────────────────────────────────────────────────
export const Card: React.FC<{ children: React.ReactNode; style?: ViewStyle; onPress?: () => void; padding?: number }> = ({ children, style, onPress, padding = Spacing.lg }) => {
  if (onPress) return (
    <TouchableOpacity style={[cardS.card, { padding }, style]} onPress={onPress} activeOpacity={0.92}>{children}</TouchableOpacity>
  );
  return <View style={[cardS.card, { padding }, style]}>{children}</View>;
};
const cardS = StyleSheet.create({
  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, ...Shadow.md, borderWidth: 1, borderColor: Colors.border },
});

// ─── StatusBadge ──────────────────────────────────────────────────────────────
export const StatusBadge: React.FC<{ status: string; size?: 'sm' | 'md' }> = ({ status, size = 'sm' }) => {
  const map: Record<string, { bg: string; text: string }> = {
    Pending:   { bg: '#FFF3E0', text: '#E65100' },
    Accepted:  { bg: '#E8F5E9', text: '#2E7D32' },
    Completed: { bg: '#E3F2FD', text: '#1565C0' },
    Rejected:  { bg: '#FFEBEE', text: '#C62828' },
    Cancelled: { bg: '#FFEBEE', text: '#C62828' },
    Critical:  { bg: '#FFEBEE', text: '#C62828' },
    Urgent:    { bg: '#FFF3E0', text: '#E65100' },
    Normal:    { bg: '#E8F5E9', text: '#2E7D32' },
    Available: { bg: '#E8F5E9', text: '#2E7D32' },
    Limited:   { bg: '#FFF3E0', text: '#E65100' },
    'In Transit': { bg: '#E3F2FD', text: '#1565C0' },
    Delivered: { bg: '#E8F5E9', text: '#2E7D32' },
  };
  const c = map[status] ?? { bg: Colors.grey200, text: Colors.grey700 };
  return (
    <View style={[sbS.badge, { backgroundColor: c.bg }, size === 'sm' && sbS.sm]}>
      <Text style={[sbS.text, { color: c.text }, size === 'sm' && sbS.textSm]}>{status}</Text>
    </View>
  );
};
const sbS = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
  sm: { paddingHorizontal: 8, paddingVertical: 2 },
  text: { fontSize: FontSize.sm, fontWeight: FontWeight.bold },
  textSm: { fontSize: FontSize.xs },
});

// ─── BloodGroupPill ─────────────────────────────────────────────────────────────────
export const BloodGroupPill: React.FC<{ group: string; size?: 'xs' | 'sm' | 'md' | 'lg'; selected?: boolean; onPress?: () => void }> = ({ group, size = 'md', selected, onPress }) => {
  const dim = { xs: 28, sm: 36, md: 44, lg: 56 }[size];
  const fs  = { xs: FontSize.xxs, sm: FontSize.xs, md: FontSize.sm, lg: FontSize.lg }[size];
  const Wrap: any = onPress ? TouchableOpacity : View;
  return (
    <Wrap onPress={onPress} activeOpacity={0.8} style={[
      bgpS.pill, { width: dim, height: dim, borderRadius: dim / 2 },
      selected ? bgpS.selected : bgpS.unselected,
    ]}>
      <Text style={[bgpS.text, { fontSize: fs }, selected && bgpS.textSelected]}>{group}</Text>
    </Wrap>
  );
};
const bgpS = StyleSheet.create({
  pill: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  unselected: { backgroundColor: Colors.primaryBg, borderColor: Colors.primaryLight },
  selected: { backgroundColor: Colors.primary, borderColor: Colors.primary, ...Shadow.red },
  text: { fontWeight: FontWeight.extrabold, color: Colors.primary },
  textSelected: { color: Colors.white },
});

// ─── VerifiedBadge ────────────────────────────────────────────────────────────────
export const VerifiedBadge: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <View style={[vbS.wrap, { width: size, height: size, borderRadius: size / 2 }]}>
    <Ionicons name="checkmark" size={size * 0.65} color={Colors.white} />
  </View>
);
const vbS = StyleSheet.create({
  wrap: { backgroundColor: Colors.infoMid, alignItems: 'center', justifyContent: 'center' },
});

// ─── RatingStars ──────────────────────────────────────────────────────────────────
export const RatingStars: React.FC<{ rating: number; size?: number }> = ({ rating, size = 12 }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
    {[1, 2, 3, 4, 5].map(i => (
      <Ionicons key={i} name={i <= Math.round(rating) ? 'star' : 'star-outline'} size={size} color="#F59E0B" />
    ))}
    <Text style={{ fontSize: size, color: Colors.textSecondary, marginLeft: 2, fontWeight: FontWeight.semibold }}>{rating.toFixed(1)}</Text>
  </View>
);

// ─── SectionHeader ─────────────────────────────────────────────────────────────
export const SectionHeader: React.FC<{ title: string; action?: string; onAction?: () => void; style?: ViewStyle }> = ({ title, action, onAction, style }) => (
  <View style={[shS.row, style]}>
    <Text style={shS.title}>{title}</Text>
    {action && <TouchableOpacity onPress={onAction}><Text style={shS.action}>{action}</Text></TouchableOpacity>}
  </View>
);
const shS = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  action: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.primary },
});

// ─── EmptyState ───────────────────────────────────────────────────────────────
export const EmptyState: React.FC<{ icon: React.ReactNode; title: string; message: string; action?: string; onAction?: () => void }> = ({ icon, title, message, action, onAction }) => (
  <View style={esS.wrap}>
    <View style={esS.iconWrap}>{icon}</View>
    <Text style={esS.title}>{title}</Text>
    <Text style={esS.msg}>{message}</Text>
    {action && <TouchableOpacity style={esS.btn} onPress={onAction}><Text style={esS.btnText}>{action}</Text></TouchableOpacity>}
  </View>
);
const esS = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: Spacing.xxxl },
  iconWrap: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.lg },
  title: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center', marginBottom: Spacing.sm },
  msg: { fontSize: FontSize.md, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  btn: { marginTop: Spacing.lg, backgroundColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: Spacing.xxl, paddingVertical: Spacing.md },
  btnText: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.md },
});

// ─── SkeletonLoader ───────────────────────────────────────────────────────────────
export const SkeletonBox: React.FC<{ width?: number | string; height?: number; radius?: number; style?: ViewStyle }> = ({ width = '100%', height = 16, radius = Radius.sm, style }) => {
  const anim = useRef(new Animated.Value(0.4)).current;
  React.useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(anim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
    ])).start();
  }, []);
  return <Animated.View style={[{ width: width as any, height, borderRadius: radius, backgroundColor: Colors.grey200 }, { opacity: anim }, style]} />;
};

// ─── SelectPicker ─────────────────────────────────────────────────────────────
export const SelectPicker: React.FC<{ label?: string; value: string; options: string[]; onSelect: (v: string) => void; placeholder?: string; icon?: React.ReactNode; error?: string }> = ({ label, value, options, onSelect, placeholder, icon, error }) => {
  const [open, setOpen] = React.useState(false);
  return (
    <View style={[spS.wrap, { zIndex: open ? 100 : 1 }]}>
      {label && <Text style={spS.label}>{label}</Text>}
      <TouchableOpacity style={[spS.trigger, error && spS.triggerErr]} onPress={() => setOpen(!open)} activeOpacity={0.8}>
        {icon && <View style={{ marginRight: 8 }}>{icon}</View>}
        <Text style={[spS.val, !value && { color: Colors.textLight }]}>{value || placeholder || 'Select...'}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textSecondary} />
      </TouchableOpacity>
      {error && <Text style={spS.err}>{error}</Text>}
      {open && (
        <View style={spS.drop}>
          {options.map(opt => (
            <TouchableOpacity key={opt} style={[spS.opt, value === opt && spS.optSel]} onPress={() => { onSelect(opt); setOpen(false); }}>
              <Text style={[spS.optText, value === opt && spS.optTextSel]}>{opt}</Text>
              {value === opt && <Ionicons name="checkmark" size={16} color={Colors.primary} />}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};
const spS = StyleSheet.create({
  wrap: { marginBottom: Spacing.lg },
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.text, marginBottom: 6 },
  trigger: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surfaceAlt, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, height: 52 },
  triggerErr: { borderColor: Colors.danger },
  val: { flex: 1, fontSize: FontSize.md, color: Colors.text },
  err: { fontSize: FontSize.xs, color: Colors.danger, marginTop: 4 },
  drop: { position: 'absolute', top: 82, left: 0, right: 0, backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, ...Shadow.lg, maxHeight: 220 },
  opt: { paddingHorizontal: Spacing.lg, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: Colors.borderLight, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optSel: { backgroundColor: Colors.primaryBg },
  optText: { fontSize: FontSize.md, color: Colors.text },
  optTextSel: { color: Colors.primary, fontWeight: FontWeight.bold },
});

// ─── Divider ─────────────────────────────────────────────────────────────────────
export const Divider: React.FC<{ style?: ViewStyle }> = ({ style }) => (
  <View style={[{ height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.md }, style]} />
);

// ─── LoadingOverlay ───────────────────────────────────────────────────────────
export const LoadingOverlay: React.FC<{ visible: boolean; message?: string }> = ({ visible, message }) => {
  if (!visible) return null;
  return (
    <View style={loS.overlay}>
      <View style={loS.box}>
        <ActivityIndicator size="large" color={Colors.primary} />
        {message && <Text style={loS.msg}>{message}</Text>}
      </View>
    </View>
  );
};
const loS = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.overlay, alignItems: 'center', justifyContent: 'center', zIndex: 999 },
  box: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.xxl, alignItems: 'center', minWidth: 160, ...Shadow.xl },
  msg: { marginTop: Spacing.md, color: Colors.textSecondary, fontSize: FontSize.md },
});

// ─── AvailabilityDot ─────────────────────────────────────────────────────────────
export const AvailabilityDot: React.FC<{ units: number; size?: number }> = ({ units, size = 10 }) => {
  const color = units >= 30 ? Colors.successMid : units >= 10 ? Colors.warningMid : Colors.dangerMid;
  const anim = useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    if (units < 10) {
      Animated.loop(Animated.sequence([
        Animated.timing(anim, { toValue: 0.3, duration: 600, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])).start();
    }
  }, [units]);
  return <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: anim }} />;
};
