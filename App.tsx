import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated, Platform,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';

import { AppProvider, useApp } from './lib/context';
import { Colors, FontSize, FontWeight, Shadow, Spacing, Radius } from './lib/theme';

import SplashScreen         from './screens/SplashScreen';
import LoginScreen          from './screens/LoginScreen';
import RegisterScreen       from './screens/RegisterScreen';
import HomeScreen           from './screens/HomeScreen';
import DonorDashboard       from './screens/DonorDashboard';
import BloodRequestScreen   from './screens/BloodRequestScreen';
import SearchScreen         from './screens/SearchScreen';
import AdminPanel           from './screens/AdminPanel';
import NotificationsScreen  from './screens/NotificationsScreen';
import ProfileScreen        from './screens/ProfileScreen';
import EmergencyScreen      from './screens/EmergencyScreen';
import RequestDetailScreen  from './screens/RequestDetailScreen';
import MapScreen            from './screens/MapScreen';

type AuthScreen   = 'login' | 'register';
type TabScreen    = 'home' | 'search' | 'map' | 'notifications' | 'profile';
type OverlayKey   = 'none' | 'donor' | 'request' | 'admin' | 'emergency' | 'requestDetail';

// ─── Tab Bar ─────────────────────────────────────────────────────────────────
const TabBar: React.FC<{
  active: TabScreen;
  onChange: (t: TabScreen) => void;
  unread: number;
}> = ({ active, onChange, unread }) => {
  const TABS = [
    { key: 'home',          icon: 'home',          label: 'Home'    },
    { key: 'search',        icon: 'search',        label: 'Search'  },
    { key: 'map',           icon: 'map',           label: 'Map'     },
    { key: 'notifications', icon: 'notifications', label: 'Alerts'  },
    { key: 'profile',       icon: 'person',        label: 'Profile' },
  ] as const;

  return (
    <View style={tb.bar}>
      {TABS.map((t, i) => {
        const isActive = active === t.key;
        // Leave gap at index 2 (after Map tab) for the FAB
        if (i === 3) return (
          <React.Fragment key={t.key}>
            <View style={tb.fabGap} />
            <TabItem tab={t} isActive={isActive} onPress={() => onChange(t.key)} badge={t.key === 'notifications' ? unread : 0} />
          </React.Fragment>
        );
        return <TabItem key={t.key} tab={t} isActive={isActive} onPress={() => onChange(t.key)} badge={0} />;
      })}
    </View>
  );
};

const TabItem: React.FC<{ tab: { key: string; icon: string; label: string }; isActive: boolean; onPress: () => void; badge: number }> = ({ tab, isActive, onPress, badge }) => (
  <TouchableOpacity style={tb.tab} onPress={onPress} activeOpacity={0.7}>
    <View style={[tb.iconWrap, isActive && tb.iconWrapActive]}>
      <Ionicons name={(isActive ? tab.icon : `${tab.icon}-outline`) as any} size={21} color={isActive ? Colors.white : Colors.textSecondary} />
      {badge > 0 && (
        <View style={tb.badge}><Text style={tb.badgeText}>{badge > 9 ? '9+' : badge}</Text></View>
      )}
    </View>
    <Text style={[tb.label, isActive && tb.labelActive]}>{tab.label}</Text>
  </TouchableOpacity>
);

const tb = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'flex-end',
    backgroundColor: Colors.white,
    borderTopWidth: 1, borderTopColor: Colors.border,
    paddingBottom: Platform.OS === 'ios' ? 22 : 10,
    paddingTop: 8, paddingHorizontal: Spacing.sm,
    ...Shadow.lg,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  fabGap: { width: 64 },
  iconWrap: { width: 44, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  iconWrapActive: { backgroundColor: Colors.primary },
  label: { fontSize: FontSize.xxs, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  labelActive: { color: Colors.primary, fontWeight: FontWeight.bold },
  badge: { position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: Colors.emergency, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { fontSize: 9, color: Colors.white, fontWeight: FontWeight.bold },
});

// ─── Emergency FAB ────────────────────────────────────────────────────────────
const EmergencyFAB: React.FC<{ onPress: () => void }> = ({ onPress }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  const ring  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.1, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1,   duration: 700, useNativeDriver: true }),
    ])).start();

    Animated.loop(Animated.sequence([
      Animated.timing(ring, { toValue: 1, duration: 1200, useNativeDriver: true }),
      Animated.timing(ring, { toValue: 0, duration: 0,    useNativeDriver: true }),
    ])).start();
  }, []);

  return (
    <View style={fab.wrap}>
      {/* Ripple ring */}
      <Animated.View style={[fab.ring, {
        transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.8] }) }],
        opacity: ring.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 0.2, 0] }),
      }]} />
      <Animated.View style={[fab.btn, { transform: [{ scale: pulse }] }]}>
        <TouchableOpacity style={fab.inner} onPress={onPress} activeOpacity={0.85}>
          <Text style={fab.icon}>🚨</Text>
          <Text style={fab.label}>SOS</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const fab = StyleSheet.create({
  wrap: { position: 'absolute', bottom: Platform.OS === 'ios' ? 30 : 18, alignSelf: 'center', alignItems: 'center', zIndex: 99 },
  ring: { position: 'absolute', width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.emergency, opacity: 0.4 },
  btn: { width: 64, height: 64, borderRadius: 32, ...Shadow.emergency },
  inner: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.emergency, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: Colors.white },
  icon: { fontSize: 20 },
  label: { fontSize: 9, fontWeight: FontWeight.black, color: Colors.white, letterSpacing: 1 },
});

// ─── Main Navigator ───────────────────────────────────────────────────────────
function AppNavigator() {
  const { isLoggedIn, logout, activeRole } = useApp();
  const [showSplash,    setShowSplash]    = useState(true);
  const [authScreen,    setAuthScreen]    = useState<AuthScreen>('login');
  const [activeTab,     setActiveTab]     = useState<TabScreen>('home');
  const [overlay,       setOverlay]       = useState<OverlayKey>('none');
  const [detailId,      setDetailId]      = useState('r1');
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  // Reset to home tab & close overlays whenever login state changes
  useEffect(() => {
    setActiveTab('home');
    setOverlay('none');
    setAuthScreen('login');
  }, [isLoggedIn]);

  const switchTab = (tab: TabScreen) => {
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 100, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
    setActiveTab(tab);
    setOverlay('none');
  };

  const openOverlay = (key: OverlayKey, id?: string) => {
    if (id) setDetailId(id);
    setOverlay(key);
  };

  const closeOverlay = () => setOverlay('none');

  const handleLogout = () => {
    // logout() sets isLoggedIn=false which instantly re-renders AppNavigator to show the Login screen
    logout();
  };

  // ── Splash ──
  if (showSplash) return <SplashScreen onFinish={() => setShowSplash(false)} />;

  // ── Auth ──
  if (!isLoggedIn) {
    if (authScreen === 'register') return <RegisterScreen onBack={() => setAuthScreen('login')} onSuccess={() => setAuthScreen('login')} />;
    return <LoginScreen onNavigateRegister={() => setAuthScreen('register')} onLoginSuccess={() => {}} />;
  }

  // ── Full-screen overlays (no tab bar, no FAB) ──
  if (overlay === 'emergency') return <EmergencyScreen onBack={closeOverlay} onSubmit={closeOverlay} />;
  if (overlay === 'request')   return <BloodRequestScreen onBack={closeOverlay} onSuccess={closeOverlay} />;
  if (overlay === 'admin')     return <AdminPanel onBack={closeOverlay} onViewRequest={id => openOverlay('requestDetail', id)} />;
  if (overlay === 'requestDetail') return <RequestDetailScreen requestId={detailId} onBack={closeOverlay} onRespond={closeOverlay} isAdmin={activeRole === 'admin'} />;
  if (overlay === 'donor') return (
    <View style={{ flex: 1 }}>
      <View style={appS.subHeader}>
        <TouchableOpacity onPress={closeOverlay} style={appS.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={appS.subHeaderTitle}>Donor Dashboard</Text>
        <View style={{ width: 40 }} />
      </View>
      <DonorDashboard onDonateNow={() => openOverlay('request')} />
    </View>
  );

  // ── Tab content ──
  const renderTab = () => {
    switch (activeTab) {
      case 'home': return (
        <HomeScreen
          onRequestBlood={() => openOverlay('request')}
          onDonateBlood={() => openOverlay('donor')}
          onSearch={() => switchTab('search')}
          onAdmin={() => openOverlay('admin')}
          onViewRequest={id => openOverlay('requestDetail', id)}
          onEmergency={() => openOverlay('emergency')}
          onViewMap={() => switchTab('map')}
        />
      );
      case 'search':        return <SearchScreen />;
      case 'map':           return <MapScreen />;
      case 'notifications': return <NotificationsScreen />;
      case 'profile':       return <ProfileScreen onLogout={handleLogout} />;
      default:              return null;
    }
  };

  return (
    <View style={appS.root}>
      <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim }]}>
        {renderTab()}
      </Animated.View>

      {/* Bottom Tab Bar */}
      <TabBar active={activeTab} onChange={switchTab} unread={2} />

      {/* Floating Emergency FAB */}
      <EmergencyFAB onPress={() => openOverlay('emergency')} />
    </View>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [fontsLoaded] = useFonts({ ...Ionicons.font });
  if (!fontsLoaded) return (
    <View style={{ flex: 1, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: Colors.white, fontSize: 32 }}>🩸</Text>
    </View>
  );

  return (
    <SafeAreaProvider>
      <AppProvider>
        <AppNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const appS = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  subHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
    ...Shadow.sm,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  subHeaderTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
});
