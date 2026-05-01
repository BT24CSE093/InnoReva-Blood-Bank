import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  ActivityIndicator, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow } from '../lib/theme';
import api from '../services/api';

// react-native-maps is only available in dev builds, not Expo Go
// We do a safe dynamic import so the app never crashes in Expo Go
let MapView: any = null;
let Marker: any = null;
let Circle: any = null;
let PROVIDER_GOOGLE: any = null;

try {
  const RNMaps = require('react-native-maps');
  // Handle both ESM and CommonJS require patterns
  MapView = RNMaps.default || RNMaps.MapView || RNMaps;
  Marker = RNMaps.Marker;
  Circle = RNMaps.Circle;
  PROVIDER_GOOGLE = RNMaps.PROVIDER_GOOGLE;
  
  if (!MapView || typeof MapView === 'object' && !MapView.displayName && !RNMaps.default) {
    // If MapView still looks like a module object rather than a component
    if (RNMaps.MapView) MapView = RNMaps.MapView;
  }
} catch (err) {
  console.log('Map loading error:', err);
  // react-native-maps not available (Expo Go or Web) — fallback list view will be used
}

const MAP_AVAILABLE = !!MapView;

// ─── Types ───────────────────────────────────────────────────────────────────
type RadiusFilter = 5 | 10 | 25 | 0; // 0 = all

interface MapMarker {
  id: string;
  name: string;
  role: string;
  bloodGroup?: string;
  location: string;
  lat: number;
  lng: number;
  isAvailable?: boolean;
  verified?: boolean;
  distance?: number;
}

interface RequestMarker {
  id: string;
  patientName: string;
  bloodGroup: string;
  hospital: string;
  location: string;
  urgency: string;
  status: string;
  lat: number;
  lng: number;
  distance?: number;
}

// ─── Haversine (client-side fallback) ────────────────────────────────────────
const haversine = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// ─── Marker config ────────────────────────────────────────────────────────────
const ROLE_CONFIG: Record<string, { emoji: string; color: string; label: string }> = {
  donor:     { emoji: '🩸', color: Colors.primary,   label: 'Donor' },
  hospital:  { emoji: '🏥', color: '#2E7D32',        label: 'Hospital' },
  bloodbank: { emoji: '🏦', color: '#1565C0',        label: 'Blood Bank' },
  ngo:       { emoji: '🤝', color: '#6A1B9A',        label: 'NGO' },
  receiver:  { emoji: '🆘', color: Colors.warningMid, label: 'Receiver' },
  request:   { emoji: '🆘', color: Colors.dangerMid, label: 'Request' },
};

const URGENCY_COLORS: Record<string, string> = {
  Critical: Colors.dangerMid,
  Urgent:   Colors.warningMid,
  Normal:   Colors.successMid,
};

const RADIUS_OPTIONS: { label: string; value: RadiusFilter }[] = [
  { label: '5 km',  value: 5 },
  { label: '10 km', value: 10 },
  { label: '25 km', value: 25 },
  { label: 'All',   value: 0 },
];

// ─── Main Component ───────────────────────────────────────────────────────────
interface Props {
  onBack?: () => void;
}

export default function MapScreen({ onBack }: Props) {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);

  const [donors, setDonors] = useState<MapMarker[]>([]);
  const [hospitals, setHospitals] = useState<MapMarker[]>([]);
  const [requests, setRequests] = useState<RequestMarker[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [radius, setRadius] = useState<RadiusFilter>(10);
  const [showDonors, setShowDonors] = useState(true);
  const [showHospitals, setShowHospitals] = useState(true);
  const [showRequests, setShowRequests] = useState(true);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const mapRef = useRef<any>(null);
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Request location permission ──
  const requestLocation = useCallback(async () => {
    setLocationLoading(true);
    setLocationError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Location permission denied. Please enable it in Settings to see nearby donors.');
        setLocationLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setUserLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    } catch (err) {
      setLocationError('Could not get your location. Make sure GPS is enabled.');
    } finally {
      setLocationLoading(false);
    }
  }, []);

  // ── Fetch map data from backend ──
  const fetchMapData = useCallback(async () => {
    setDataLoading(true);
    try {
      const params: Record<string, any> = { roles: 'donor,hospital,ngo,bloodbank' };
      if (userLocation) {
        params.lat = userLocation.lat;
        params.lng = userLocation.lng;
        if (radius > 0) params.radius = radius;
      }

      const [usersRes, reqsRes] = await Promise.all([
        api.get('/users/map-data', { params }),
        api.get('/requests'),
      ]);

      const allUsers: MapMarker[] = usersRes.data;
      setDonors(allUsers.filter(u => u.role === 'donor'));
      setHospitals(allUsers.filter(u => ['hospital', 'ngo', 'bloodbank'].includes(u.role)));

      const allReqs: any[] = reqsRes.data;
      const reqsWithCoords: RequestMarker[] = allReqs
        .filter((r: any) => r.lat != null && r.lng != null && r.status === 'Pending')
        .map((r: any) => ({
          id: r._id,
          patientName: r.patientName,
          bloodGroup: r.bloodGroup,
          hospital: r.hospital,
          location: r.location,
          urgency: r.urgency,
          status: r.status,
          lat: r.lat,
          lng: r.lng,
          distance: userLocation ? haversine(userLocation.lat, userLocation.lng, r.lat, r.lng) : undefined,
        }));
      setRequests(reqsWithCoords);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error('Map data fetch error:', err);
    } finally {
      setDataLoading(false);
    }
  }, [userLocation, radius]);

  useEffect(() => { requestLocation(); }, []);
  useEffect(() => {
    if (!locationLoading) fetchMapData();
  }, [locationLoading, radius]);

  // Auto-refresh every 60 seconds
  useEffect(() => {
    refreshIntervalRef.current = setInterval(() => fetchMapData(), 60000);
    return () => { if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current); };
  }, [fetchMapData]);

  const centerOnUser = () => {
    if (mapRef.current && userLocation) {
      mapRef.current.animateToRegion({
        latitude: userLocation.lat,
        longitude: userLocation.lng,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }, 800);
    }
  };

  const allVisibleMarkers = [
    ...(showDonors ? donors : []),
    ...(showHospitals ? hospitals : []),
  ];

  // ── Render Marker Pin ──
  const renderCallout = (item: MapMarker | RequestMarker, type: 'user' | 'request') => {
    if (type === 'request') {
      const r = item as RequestMarker;
      return (
        <View style={s.callout}>
          <Text style={s.calloutTitle}>{r.patientName}</Text>
          <Text style={[s.calloutSub, { color: URGENCY_COLORS[r.urgency] }]}>{r.urgency} · {r.bloodGroup}</Text>
          <Text style={s.calloutMeta}>{r.hospital}</Text>
          {r.distance != null && <Text style={s.calloutDist}>{r.distance.toFixed(1)} km away</Text>}
        </View>
      );
    }
    const u = item as MapMarker;
    const cfg = ROLE_CONFIG[u.role] || ROLE_CONFIG.donor;
    return (
      <View style={s.callout}>
        <Text style={s.calloutTitle}>{cfg.emoji} {u.name}</Text>
        {u.bloodGroup && u.bloodGroup !== 'N/A' && (
          <Text style={[s.calloutSub, { color: cfg.color }]}>{u.bloodGroup} · {cfg.label}</Text>
        )}
        {!u.bloodGroup || u.bloodGroup === 'N/A' ? (
          <Text style={[s.calloutSub, { color: cfg.color }]}>{cfg.label}</Text>
        ) : null}
        <Text style={s.calloutMeta}>{u.location}</Text>
        {u.distance != null && <Text style={s.calloutDist}>{u.distance.toFixed(1)} km away</Text>}
        {u.role === 'donor' && (
          <Text style={[s.calloutAvail, { color: u.isAvailable ? Colors.successMid : Colors.grey500 }]}>
            {u.isAvailable ? '● Available' : '○ Unavailable'}
          </Text>
        )}
      </View>
    );
  };

  // ── Loading / Error States ──
  if (locationLoading) {
    return (
      <SafeAreaView style={s.safe} edges={['top']}>
        {onBack && <TouchableOpacity style={s.backBtn} onPress={onBack}><Ionicons name="arrow-back" size={22} color={Colors.text} /></TouchableOpacity>}
        <View style={s.centerState}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={s.stateText}>Getting your location...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (locationError) {
    return (
      <SafeAreaView style={s.safe} edges={['top']}>
        {onBack && <TouchableOpacity style={s.backBtn} onPress={onBack}><Ionicons name="arrow-back" size={22} color={Colors.text} /></TouchableOpacity>}
        <View style={s.centerState}>
          <Text style={{ fontSize: 48, marginBottom: 16 }}>📍</Text>
          <Text style={s.stateTitle}>Location Needed</Text>
          <Text style={s.stateText}>{locationError}</Text>
          <TouchableOpacity style={s.retryBtn} onPress={requestLocation}>
            <Text style={s.retryBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Expo Go fallback (list view) ──
  if (!MAP_AVAILABLE) {
    return (
      <SafeAreaView style={s.safe} edges={['top']}>
        <View style={s.header}>
          {onBack && <TouchableOpacity onPress={onBack} style={s.backBtn}><Ionicons name="arrow-back" size={22} color={Colors.text} /></TouchableOpacity>}
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle}>Nearby Donors</Text>
            <Text style={s.headerSub}>Map view requires a dev build · Showing list</Text>
          </View>
          <TouchableOpacity onPress={fetchMapData} style={s.refreshBtn}>
            <Ionicons name="refresh" size={18} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Radius filter */}
        <View style={s.filterRow}>
          {RADIUS_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt.value}
              style={[s.filterPill, radius === opt.value && s.filterPillActive]}
              onPress={() => setRadius(opt.value)}
            >
              <Text style={[s.filterPillText, radius === opt.value && s.filterPillTextActive]}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {dataLoading ? (
          <View style={s.centerState}><ActivityIndicator size="large" color={Colors.primary} /></View>
        ) : (
          <FlatList
            data={[
              ...donors.map(d => ({ ...d, type: 'donor' as const })),
              ...hospitals.map(h => ({ ...h, type: 'hospital' as const })),
              ...requests.map(r => ({ id: r.id, name: r.patientName, role: 'request', bloodGroup: r.bloodGroup, location: r.hospital, lat: r.lat, lng: r.lng, distance: r.distance, type: 'request' as const, urgency: (r as any).urgency })),
            ].sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999))}
            keyExtractor={item => item.id}
            contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            ListEmptyComponent={
              <View style={s.centerState}>
                <Text style={{ fontSize: 40 }}>🗺️</Text>
                <Text style={s.stateTitle}>No Results</Text>
                <Text style={s.stateText}>No donors or hospitals found nearby.</Text>
              </View>
            }
            renderItem={({ item }) => {
              const cfg = ROLE_CONFIG[item.role] || ROLE_CONFIG.donor;
              return (
                <View style={[s.listCard, { borderLeftColor: cfg.color }]}>
                  <View style={[s.listIcon, { backgroundColor: cfg.color + '18' }]}>
                    <Text style={{ fontSize: 22 }}>{cfg.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.listName}>{item.name}</Text>
                    <Text style={[s.listRole, { color: cfg.color }]}>{cfg.label}{item.bloodGroup && item.bloodGroup !== 'N/A' ? ` · ${item.bloodGroup}` : ''}</Text>
                    <Text style={s.listLocation}>{item.location}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    {item.distance != null && (
                      <Text style={s.listDist}>{item.distance.toFixed(1)} km</Text>
                    )}
                    {item.role === 'donor' && (
                      <View style={[s.availDot, { backgroundColor: (item as any).isAvailable ? Colors.successMid : Colors.grey400 }]} />
                    )}
                  </View>
                </View>
              );
            }}
          />
        )}
      </SafeAreaView>
    );
  }

  // ── Full Map View (dev build only) ──
  const initialRegion = userLocation
    ? { latitude: userLocation.lat, longitude: userLocation.lng, latitudeDelta: 0.1, longitudeDelta: 0.1 }
    : { latitude: 19.08, longitude: 72.88, latitudeDelta: 0.2, longitudeDelta: 0.2 };

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={initialRegion}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {/* Radius circle */}
        {userLocation && radius > 0 && (
          <Circle
            center={{ latitude: userLocation.lat, longitude: userLocation.lng }}
            radius={radius * 1000}
            strokeColor={Colors.primary + '60'}
            fillColor={Colors.primary + '10'}
          />
        )}

        {/* Donor markers */}
        {showDonors && donors.map(d => (
          <Marker
            key={d.id}
            coordinate={{ latitude: d.lat, longitude: d.lng }}
            onPress={() => setSelectedMarkerId(d.id)}
          >
            <View style={[s.pin, { backgroundColor: d.isAvailable ? Colors.primary : Colors.grey400 }]}>
              <Text style={s.pinEmoji}>🩸</Text>
            </View>
            {/* Callout is shown natively via react-native-maps Callout */}
          </Marker>
        ))}

        {/* Hospital / NGO / Blood Bank markers */}
        {showHospitals && hospitals.map(h => {
          const cfg = ROLE_CONFIG[h.role] || ROLE_CONFIG.hospital;
          return (
            <Marker
              key={h.id}
              coordinate={{ latitude: h.lat, longitude: h.lng }}
            >
              <View style={[s.pin, { backgroundColor: cfg.color }]}>
                <Text style={s.pinEmoji}>{cfg.emoji}</Text>
              </View>
            </Marker>
          );
        })}

        {/* Request markers */}
        {showRequests && requests.map(r => (
          <Marker
            key={r.id}
            coordinate={{ latitude: r.lat, longitude: r.lng }}
          >
            <View style={[s.pin, { backgroundColor: URGENCY_COLORS[r.urgency] || Colors.warningMid }]}>
              <Text style={s.pinEmoji}>🆘</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      {/* Overlay UI */}
      <SafeAreaView style={s.overlay} edges={['top']} pointerEvents="box-none">
        {/* Header */}
        <View style={s.mapHeader}>
          {onBack && (
            <TouchableOpacity style={s.mapHeaderBtn} onPress={onBack}>
              <Ionicons name="arrow-back" size={20} color={Colors.text} />
            </TouchableOpacity>
          )}
          <View style={s.mapHeaderTitle}>
            <Text style={s.headerTitle}>Live Map</Text>
            {lastRefreshed && (
              <Text style={s.headerSub}>Updated {lastRefreshed.toLocaleTimeString()}</Text>
            )}
          </View>
          <TouchableOpacity style={s.mapHeaderBtn} onPress={fetchMapData} disabled={dataLoading}>
            {dataLoading
              ? <ActivityIndicator size="small" color={Colors.primary} />
              : <Ionicons name="refresh" size={20} color={Colors.primary} />}
          </TouchableOpacity>
        </View>

        {/* Radius filter */}
        <View style={s.filterRow}>
          {RADIUS_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt.value}
              style={[s.filterPill, radius === opt.value && s.filterPillActive]}
              onPress={() => setRadius(opt.value)}
            >
              <Text style={[s.filterPillText, radius === opt.value && s.filterPillTextActive]}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Legend toggles (bottom) */}
        <View style={s.legend}>
          <TouchableOpacity style={[s.legendBtn, showDonors && { backgroundColor: Colors.primary }]} onPress={() => setShowDonors(p => !p)}>
            <Text style={s.legendEmoji}>🩸</Text>
            <Text style={[s.legendText, showDonors && { color: Colors.white }]}>Donors ({donors.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.legendBtn, showHospitals && { backgroundColor: '#2E7D32' }]} onPress={() => setShowHospitals(p => !p)}>
            <Text style={s.legendEmoji}>🏥</Text>
            <Text style={[s.legendText, showHospitals && { color: Colors.white }]}>Hospitals ({hospitals.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.legendBtn, showRequests && { backgroundColor: Colors.dangerMid }]} onPress={() => setShowRequests(p => !p)}>
            <Text style={s.legendEmoji}>🆘</Text>
            <Text style={[s.legendText, showRequests && { color: Colors.white }]}>Requests ({requests.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.legendBtn} onPress={centerOnUser}>
            <Ionicons name="navigate" size={16} color={Colors.primary} />
            <Text style={s.legendText}>Me</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'box-none' } as any,
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 10 },
  mapHeader: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing.lg, marginTop: Spacing.sm, backgroundColor: Colors.white + 'EE', borderRadius: Radius.xl, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, gap: 8, ...Shadow.md },
  mapHeaderBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.grey100, alignItems: 'center', justifyContent: 'center' },
  mapHeaderTitle: { flex: 1 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.grey100, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  headerSub: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 1 },
  refreshBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center' },

  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: Spacing.lg, marginTop: Spacing.sm },
  filterPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.white + 'EE', borderWidth: 1.5, borderColor: Colors.border, ...Shadow.xs },
  filterPillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterPillText: { fontSize: FontSize.xs, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  filterPillTextActive: { color: Colors.white, fontWeight: FontWeight.bold },

  legend: { position: 'absolute', bottom: 90, left: Spacing.lg, right: Spacing.lg, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  legendBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.white + 'EE', borderWidth: 1, borderColor: Colors.border, ...Shadow.sm },
  legendEmoji: { fontSize: 14 },
  legendText: { fontSize: FontSize.xs, color: Colors.text, fontWeight: FontWeight.medium },

  // Map pins
  pin: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: Colors.white, ...Shadow.md },
  pinEmoji: { fontSize: 18 },

  // Callout
  callout: { width: 180, padding: Spacing.sm, backgroundColor: Colors.white, borderRadius: Radius.md },
  calloutTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text },
  calloutSub: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold, marginTop: 2 },
  calloutMeta: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 2 },
  calloutDist: { fontSize: FontSize.xxs, color: Colors.primary, fontWeight: FontWeight.bold, marginTop: 4 },
  calloutAvail: { fontSize: FontSize.xxs, fontWeight: FontWeight.semibold, marginTop: 4 },

  // List view (Expo Go fallback)
  listCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md, borderLeftWidth: 3, ...Shadow.sm },
  listIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  listName: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  listRole: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold, marginTop: 2 },
  listLocation: { fontSize: FontSize.xxs, color: Colors.textSecondary, marginTop: 2 },
  listDist: { fontSize: FontSize.sm, fontWeight: FontWeight.extrabold, color: Colors.primary },
  availDot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },

  // Loading / Error
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxl },
  stateTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.text, marginTop: 12, marginBottom: 8 },
  stateText: { fontSize: FontSize.md, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  retryBtn: { marginTop: Spacing.xl, backgroundColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: 32, paddingVertical: 12 },
  retryBtnText: { fontSize: FontSize.md, color: Colors.white, fontWeight: FontWeight.bold },
});
