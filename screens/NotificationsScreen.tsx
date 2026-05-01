import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow } from '../lib/theme';
import { EmptyState } from '../components/UIComponents';
import { Notification } from '../lib/data';
import api from '../services/api';
import { useApp } from '../lib/context';

export default function NotificationsScreen() {
  const { requests, refreshing, fetchRequests } = useApp();
  const [filter, setFilter] = useState<'all' | 'unread' | 'emergency'>('all');

  // For notifications, we'll keep local state for now as context doesn't have it yet, 
  // but we use the centralized API patterns.
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    const fetchNotifs = async () => {
      setLoading(true);
      try {
        const res = await api.get('/notifications/my');
        const mapped = res.data.map((n: any) => ({
           id: n._id,
           title: n.title,
           message: n.message,
           type: n.type === 'EMERGENCY' ? 'emergency' : n.type === 'APPROVED' ? 'approval' : 'request',
           isRead: n.isRead,
           time: new Date(n.createdAt).toLocaleDateString(),
           actionLabel: n.actionLabel
        }));
        setNotifications(mapped);
      } catch (err) {
        console.warn('Notifications err:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchNotifs();
  }, []);

  const unread = notifications.filter(n => !n.isRead).length;
  const emergencyCount = notifications.filter(n => n.type === 'emergency').length;

  const filtered = notifications.filter(n => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'emergency') return n.type === 'emergency';
    return true;
  });

  const markRead = (id: string) => setNotifications(p => p.map(n => n.id === id ? { ...n, isRead: true } : n));
  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications(p => p.map(n => ({ ...n, isRead: true })));
    } catch(err) {}
  };

  const iconCfg = (type: Notification['type']) => {
    switch (type) {
      case 'emergency': return { name: 'warning',              color: Colors.dangerMid,   bg: Colors.criticalBg };
      case 'approval':  return { name: 'checkmark-circle',     color: Colors.successMid,  bg: Colors.availableBg };
      case 'donation':  return { name: 'heart',                color: Colors.primary,     bg: Colors.primaryBg };
      case 'request':   return { name: 'document-text',        color: Colors.infoMid,     bg: Colors.infoBg };
      case 'reminder':  return { name: 'notifications',        color: Colors.warningMid,  bg: Colors.limitedBg };
      default:          return { name: 'information-circle',   color: Colors.grey600,     bg: Colors.grey100 };
    }
  };

  const renderItem = ({ item }: { item: Notification }) => {
    const ic = iconCfg(item.type);
    const isEmergency = item.type === 'emergency';
    return (
      <TouchableOpacity
        style={[
          s.notifCard,
          !item.isRead && s.unread,
          isEmergency && s.emergencyCard,
        ]}
        onPress={() => markRead(item.id)}
        activeOpacity={0.88}
      >
        {!item.isRead && <View style={[s.unreadDot, { backgroundColor: isEmergency ? Colors.emergency : Colors.primary }]} />}
        <View style={[s.notifIcon, { backgroundColor: ic.bg }]}>
          <Ionicons name={ic.name as any} size={22} color={ic.color} />
        </View>
        <View style={s.notifBody}>
          <View style={s.notifHeader}>
            <Text style={[s.notifTitle, !item.isRead && s.notifTitleBold, isEmergency && s.emergencyTitle]} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={s.notifTime}>{item.time}</Text>
          </View>
          <Text style={s.notifMsg} numberOfLines={2}>{item.message}</Text>

          {/* Action buttons */}
          {item.actionLabel && !item.isRead && (
            <View style={s.actionRow}>
              <TouchableOpacity
                style={[s.actionBtn, { backgroundColor: isEmergency ? Colors.emergency : Colors.primary }]}
                onPress={async () => {
                  markRead(item.id);
                  if (item.type === 'emergency' || item.type === 'request') {
                    try {
                      await api.post(`/notifications/${item.id}/read`);
                    } catch(e) {}
                    Alert.alert('Responded', 'Your response has been recorded. A coordinator will contact you shortly.');
                  } else {
                    Alert.alert(item.actionLabel || 'Action', 'Action completed successfully.');
                  }
                }}
              >
                <Text style={s.actionBtnText}>{item.actionLabel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.dismissBtn}
                onPress={async () => {
                  markRead(item.id);
                  try { await api.post(`/notifications/${item.id}/read`); } catch(e) {}
                }}
              >
                <Text style={s.dismissBtnText}>Dismiss</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Notifications</Text>
          {unread > 0 && <Text style={s.headerSub}>{unread} unread notification{unread > 1 ? 's' : ''}</Text>}
        </View>
        {unread > 0 && (
          <TouchableOpacity style={s.markAllBtn} onPress={markAllRead}>
            <Ionicons name="checkmark-done" size={16} color={Colors.primary} />
            <Text style={s.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter pills */}
      <View style={s.filterRow}>
        {[
          { key: 'all',       label: `All (${notifications.length})` },
          { key: 'unread',    label: `Unread (${unread})` },
          { key: 'emergency', label: `🚨 Emergency (${emergencyCount})` },
        ].map(f => (
          <TouchableOpacity
            key={f.key}
            style={[s.filterPill, filter === f.key && s.filterPillActive]}
            onPress={() => setFilter(f.key as any)}
          >
            <Text style={[s.filterPillText, filter === f.key && s.filterPillTextActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        renderItem={renderItem}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        ListEmptyComponent={
          <EmptyState
            icon={<Ionicons name="notifications-off" size={32} color={Colors.primary} />}
            title="All Caught Up!"
            message="No notifications here. You'll be notified about blood requests and emergencies."
          />
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
  headerTitle: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text },
  headerSub: { fontSize: FontSize.sm, color: Colors.primary, marginTop: 2 },
  markAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 },
  markAllText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.semibold },
  filterRow: { flexDirection: 'row', paddingHorizontal: Spacing.xl, marginBottom: Spacing.md, gap: 8 },
  filterPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  filterPillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterPillText: { fontSize: FontSize.xs, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  filterPillTextActive: { color: Colors.white, fontWeight: FontWeight.bold },
  listContent: { paddingHorizontal: Spacing.xl, paddingBottom: 100 },
  notifCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.lg, ...Shadow.sm, borderWidth: 1, borderColor: Colors.border, position: 'relative' },
  unread: { backgroundColor: '#FFF8F8', borderColor: Colors.primaryLight, borderLeftWidth: 3, borderLeftColor: Colors.primary },
  emergencyCard: { borderColor: Colors.criticalLight, borderLeftColor: Colors.emergency, backgroundColor: '#FFF5F5' },
  unreadDot: { position: 'absolute', top: 12, right: 12, width: 8, height: 8, borderRadius: 4 },
  notifIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  notifBody: { flex: 1 },
  notifHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 4 },
  notifTitle: { flex: 1, fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text, marginRight: 8 },
  notifTitleBold: { fontWeight: FontWeight.bold },
  emergencyTitle: { color: Colors.dangerMid },
  notifTime: { fontSize: FontSize.xxs, color: Colors.textLight, flexShrink: 0 },
  notifMsg: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: Spacing.md },
  actionBtn: { flex: 1, borderRadius: Radius.full, paddingVertical: 8, alignItems: 'center' },
  actionBtnText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.white },
  dismissBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.border },
  dismissBtnText: { fontSize: FontSize.xs, color: Colors.textSecondary, fontWeight: FontWeight.medium },
});
