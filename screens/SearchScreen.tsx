import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, FontSize, FontWeight, Spacing, Radius, Shadow, bloodGroups } from '../lib/theme';
import { Card, BloodGroupPill, VerifiedBadge, RatingStars, StatusBadge, EmptyState } from '../components/UIComponents';
import api from '../services/api';
import { useApp } from '../lib/context';
import { User } from '../lib/data';

type Tab = 'donors' | 'requests';

export default function SearchScreen() {
  const { donors, requests, loading, fetchDonors, fetchRequests } = useApp();
  const [tab, setTab] = useState<Tab>('donors');
  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');

  React.useEffect(() => {
    if (tab === 'donors') {
      fetchDonors({ bloodGroup: selectedGroup === 'All' ? '' : selectedGroup });
    } else {
      fetchRequests();
    }
  }, [selectedGroup, tab]);

  const filteredDonors = useMemo(() => donors.filter(d => {
    const mQ = !query || d.name.toLowerCase().includes(query.toLowerCase()) || (d.location && d.location.toLowerCase().includes(query.toLowerCase()));
    return mQ;
  }), [donors, query]);

  const filteredRequests = useMemo(() => requests.filter(r => {
    const mQ = !query || r.patientName.toLowerCase().includes(query.toLowerCase()) || r.hospital.toLowerCase().includes(query.toLowerCase());
    const mG = !selectedGroup || selectedGroup === 'All' || r.bloodGroup === selectedGroup;
    return mQ && mG;
  }), [requests, query, selectedGroup]);

  const renderDonor = ({ item }: { item: any }) => (
    <Card style={s.card}>
      <View style={s.donorTop}>
        <View style={s.donorAvatar}><Text style={s.donorAvatarText}>{item.name[0]}</Text></View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <View style={s.nameRow}>
            <Text style={s.donorName}>{item.name}</Text>
            {item.verified && <VerifiedBadge size={16} />}
          </View>
          <View style={s.metaRow}>
            <BloodGroupPill group={item.bloodGroup} size="xs" selected />
            <Text style={s.metaText}><Ionicons name="navigate" size={11} color={Colors.textSecondary} /> {item.distance || 'Unknown'}</Text>
            <Text style={s.metaText}>🩸 {item.totalDonations || 0} donations</Text>
          </View>
          <RatingStars rating={item.rating || 4.5} size={11} />
        </View>
        <View style={[s.availPill, { backgroundColor: item.isAvailable ? Colors.availableBg : Colors.grey100 }]}>
          <View style={[s.availDot, { backgroundColor: item.isAvailable ? Colors.successMid : Colors.grey400 }]} />
          <Text style={[s.availText, { color: item.isAvailable ? Colors.successMid : Colors.grey500 }]}>
            {item.isAvailable ? 'Available' : 'Unavailable'}
          </Text>
        </View>
      </View>

      {/* Donor meta */}
      <View style={s.donorMeta}>
        <View style={s.metaItem}><Ionicons name="location-outline" size={12} color={Colors.textSecondary} /><Text style={s.metaItemText}>{item.location || 'Unknown'}</Text></View>
        <View style={s.metaItem}><Ionicons name="calendar-outline" size={12} color={Colors.textSecondary} /><Text style={s.metaItemText}>Last: {item.lastDonation ? new Date(item.lastDonation).toLocaleDateString() : 'N/A'}</Text></View>
      </View>

      {/* Badges */}
      {item.badges && item.badges.length > 0 && (
        <View style={s.badgesRow}>
          {item.badges.map((b: string, i: number) => (
            <View key={i} style={s.badge}><Text style={s.badgeText}>{b}</Text></View>
          ))}
        </View>
      )}

      {/* Cooldown */}
      {item.cooldownDays && item.cooldownDays > 0 ? (
        <View style={s.cooldownBar}>
          <Ionicons name="time-outline" size={13} color={Colors.warningMid} />
          <Text style={s.cooldownText}>Cooldown: {item.cooldownDays} days remaining</Text>
        </View>
      ) : null}

      <View style={s.cardFooter}>
        {item.isAvailable ? (
          <TouchableOpacity style={s.contactBtn}
            onPress={() => Alert.alert(`Contact ${item.name}`, `📞 ${item.phone}`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Call Now' }])}>
            <Ionicons name="call" size={14} color={Colors.white} />
            <Text style={s.contactBtnText}>Contact Donor</Text>
          </TouchableOpacity>
        ) : (
          <View style={s.unavailableBtn}><Text style={s.unavailableText}>Not Available Right Now</Text></View>
        )}
      </View>
    </Card>
  );

  const renderRequest = ({ item }: { item: any }) => (
    <Card style={[s.card, (item.urgency === 'Critical' || item.isEmergency) ? s.criticalCard : {}] as any}>
      {(item.urgency === 'Critical' || item.isEmergency) && (
        <View style={s.criticalTag}><Text style={s.criticalTagText}>🚨 CRITICAL</Text></View>
      )}
      <View style={s.reqRow}>
        <BloodGroupPill group={item.bloodGroup} size="sm" selected />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.reqName}>{item.patientName}</Text>
          <Text style={s.reqHosp}>{item.hospital}</Text>
          <View style={s.metaRow}>
            <Text style={s.metaText}><Ionicons name="location-outline" size={11} color={Colors.textSecondary} /> {item.location}</Text>
            {item.distance && item.distance !== 'Unknown' && <Text style={s.metaText}><Ionicons name="navigate" size={11} color={Colors.textSecondary} /> {item.distance}</Text>}
          </View>
          <Text style={s.reqTime}>{new Date(item.createdAt).toLocaleDateString()}</Text>
        </View>
        <View style={{ gap: 4, alignItems: 'flex-end' }}>
          <StatusBadge status={item.urgency} size="sm" />
          <StatusBadge status={item.status} size="sm" />
          <Text style={s.reqQty}>{item.quantity} unit{item.quantity > 1 ? 's' : ''}</Text>
        </View>
      </View>
      {item.status === 'Pending' && (
        <TouchableOpacity style={s.helpBtn}
          onPress={() => Alert.alert('Respond', `Help with ${item.bloodGroup} blood request?`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'I Can Help', onPress: async () => {
                try {
                  await api.patch(`/requests/${item._id || item.id}/status`, { status: 'Accepted' });
                  Alert.alert('Thank You! ❤️', 'Your offer to help has been recorded. The requester will be notified.');
                } catch (e) {
                  Alert.alert('Error', 'Could not submit your response. Please try again.');
                }
              }
            },
          ])}
        >
          <Ionicons name="heart" size={14} color={Colors.white} />
          <Text style={s.helpBtnText}>I Can Help</Text>
        </TouchableOpacity>
      )}
    </Card>
  );

  const data = tab === 'donors' ? filteredDonors : filteredRequests;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.headerWrap}>
        <Text style={s.headerTitle}>Search</Text>
        <Text style={s.headerSub}>Find donors and blood requests</Text>
      </View>

      {/* Search bar */}
      <View style={s.searchWrap}>
        <View style={s.searchBar}>
          <Ionicons name="search" size={18} color={Colors.textSecondary} />
          <TextInput style={s.searchInput} placeholder={`Search ${tab}...`} placeholderTextColor={Colors.textLight} value={query} onChangeText={setQuery} />
          {query ? <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={18} color={Colors.textSecondary} /></TouchableOpacity> : null}
        </View>
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        {(['donors', 'requests'] as Tab[]).map(t => (
          <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabActive]} onPress={() => { setTab(t); setQuery(''); setSelectedGroup(''); }}>
            <Ionicons name={t === 'donors' ? 'people' : 'document-text'} size={16} color={tab === t ? Colors.primary : Colors.textSecondary} />
            <Text style={[s.tabText, tab === t && s.tabTextActive]}>
              {t === 'donors' ? 'Donors' : 'Requests'}
            </Text>
            <View style={[s.tabCount, tab === t && s.tabCountActive]}>
              <Text style={[s.tabCountText, tab === t && s.tabCountTextActive]}>{t === 'donors' ? filteredDonors.length : filteredRequests.length}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Blood group filters */}
      <View style={s.filtersWrap}>
        <FlatList
          data={['All', ...bloodGroups]}
          horizontal showsHorizontalScrollIndicator={false}
          keyExtractor={i => i}
          contentContainerStyle={{ paddingHorizontal: Spacing.xl, gap: 8 }}
          renderItem={({ item }) => {
            const active = item === 'All' ? !selectedGroup : selectedGroup === item;
            return (
              <TouchableOpacity
                style={[s.filterChip, active && s.filterChipActive]}
                onPress={() => setSelectedGroup(item === 'All' ? '' : item)}
              >
                <Text style={[s.filterText, active && s.filterTextActive]}>{item}</Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Results info */}
      <View style={s.resultsRow}>
        <Text style={s.resultsText}>{data.length} result{data.length !== 1 ? 's' : ''} found</Text>
        {selectedGroup && <TouchableOpacity onPress={() => setSelectedGroup('')}><Text style={s.clearFilter}>Clear filter</Text></TouchableOpacity>}
      </View>

      <FlatList
        data={data as any[]}
        keyExtractor={(item: any) => item._id}
        renderItem={tab === 'donors' ? renderDonor as any : renderRequest as any}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon={<Ionicons name="search" size={32} color={Colors.primary} />}
            title="No Results Found"
            message={`No ${tab} match your search. Try different keywords or filters.`}
            action="Clear Search"
            onAction={() => { setQuery(''); setSelectedGroup(''); }}
          />
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  headerWrap: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
  headerTitle: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.text },
  headerSub: { fontSize: FontSize.sm, color: Colors.textSecondary },
  searchWrap: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.white, borderRadius: Radius.xl, paddingHorizontal: Spacing.lg, height: 50, borderWidth: 1.5, borderColor: Colors.border, ...Shadow.sm },
  searchInput: { flex: 1, fontSize: FontSize.md, color: Colors.text },
  tabs: { flexDirection: 'row', marginHorizontal: Spacing.xl, backgroundColor: Colors.grey100, borderRadius: Radius.lg, padding: 4, marginBottom: Spacing.sm },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: Radius.md },
  tabActive: { backgroundColor: Colors.white, ...Shadow.sm },
  tabText: { fontSize: FontSize.sm, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  tabTextActive: { color: Colors.primary, fontWeight: FontWeight.bold },
  tabCount: { backgroundColor: Colors.grey300, borderRadius: Radius.full, paddingHorizontal: 7, paddingVertical: 1 },
  tabCountActive: { backgroundColor: Colors.primaryBg },
  tabCountText: { fontSize: FontSize.xxs, color: Colors.textSecondary, fontWeight: FontWeight.bold },
  tabCountTextActive: { color: Colors.primary },
  filtersWrap: { marginBottom: Spacing.sm },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: FontSize.sm, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  filterTextActive: { color: Colors.white, fontWeight: FontWeight.bold },
  resultsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xl, marginBottom: Spacing.sm },
  resultsText: { fontSize: FontSize.sm, color: Colors.textSecondary },
  clearFilter: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.semibold },
  listContent: { paddingHorizontal: Spacing.xl, paddingBottom: 100 },
  card: { marginBottom: Spacing.sm },
  // Donor
  donorTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: Spacing.sm },
  donorAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.primaryLight },
  donorAvatarText: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.primary },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  donorName: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' },
  metaText: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  availPill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  availDot: { width: 7, height: 7, borderRadius: 4 },
  availText: { fontSize: FontSize.xxs, fontWeight: FontWeight.bold },
  donorMeta: { flexDirection: 'row', gap: 16, marginBottom: Spacing.sm },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaItemText: { fontSize: FontSize.xxs, color: Colors.textSecondary },
  badgesRow: { flexDirection: 'row', gap: 6, marginBottom: Spacing.sm, flexWrap: 'wrap' },
  badge: { backgroundColor: Colors.primaryBg, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: FontSize.xxs, color: Colors.primary, fontWeight: FontWeight.semibold },
  cooldownBar: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.limitedBg, borderRadius: Radius.md, padding: Spacing.sm, marginBottom: Spacing.sm },
  cooldownText: { fontSize: FontSize.xxs, color: Colors.warningMid, fontWeight: FontWeight.semibold },
  cardFooter: { paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  contactBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.full, paddingVertical: 10, ...Shadow.red },
  contactBtnText: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.white },
  unavailableBtn: { backgroundColor: Colors.grey100, borderRadius: Radius.full, paddingVertical: 10, alignItems: 'center' },
  unavailableText: { fontSize: FontSize.sm, color: Colors.textSecondary },
  // Request
  criticalCard: { borderLeftWidth: 4, borderLeftColor: Colors.dangerMid },
  criticalTag: { backgroundColor: Colors.criticalBg, borderRadius: Radius.full, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, marginBottom: 8 },
  criticalTagText: { fontSize: FontSize.xxs, fontWeight: FontWeight.black, color: Colors.dangerMid, letterSpacing: 0.5 },
  reqRow: { flexDirection: 'row', alignItems: 'flex-start' },
  reqName: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: 2 },
  reqHosp: { fontSize: FontSize.xs, color: Colors.textSecondary, marginBottom: 4 },
  reqTime: { fontSize: FontSize.xxs, color: Colors.textLight, marginTop: 2 },
  reqQty: { fontSize: FontSize.xxs, color: Colors.textSecondary, fontWeight: FontWeight.semibold },
  helpBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.full, paddingVertical: 10, marginTop: Spacing.md, ...Shadow.red },
  helpBtnText: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.white },
});
