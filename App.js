import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const COLORS = {
  background: '#F6F8F5',
  ink: '#18352D',
  muted: '#71817A',
  green: '#287A5A',
  paleGreen: '#E8F3EC',
  orange: '#D98943',
  paleOrange: '#FFF1E3',
  white: '#FFFFFF',
  line: '#E7ECE8',
};

const INITIAL_CHILDREN = [
  { id: '1', name: 'Nadia Putri', age: '2 tahun 4 bulan', status: 'Sehat', initials: 'NP', color: '#E8F3EC' },
  { id: '2', name: 'Rafi Ramadhan', age: '1 tahun 8 bulan', status: 'Perlu ditimbang', initials: 'RR', color: '#FFF1E3' },
  { id: '3', name: 'Aisyah Zahra', age: '3 tahun 1 bulan', status: 'Sehat', initials: 'AZ', color: '#F1ECF8' },
  { id: '4', name: 'Bima Saputra', age: '8 bulan', status: 'Sehat', initials: 'BS', color: '#EAF1F8' },
];

const SCHEDULE = [
  { day: '18', month: 'DES', title: 'Posyandu Balita', time: '08.00 - 11.00', place: 'Balai Desa Pedawang', icon: '👶' },
  { day: '20', month: 'DES', title: 'Pemeriksaan Ibu Hamil', time: '09.00 - 12.00', place: 'Pos Kesehatan Desa', icon: '🤰' },
  { day: '23', month: 'DES', title: 'Kelas Gizi Keluarga', time: '08.30 - 10.00', place: 'Balai Desa Pedawang', icon: '🥗' },
];

function SectionTitle({ title, action, onPress }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? <Pressable onPress={onPress}><Text style={styles.link}>{action}</Text></Pressable> : null}
    </View>
  );
}

function PrimaryButton({ title, onPress, compact = false }) {
  return (
    <Pressable onPress={onPress} style={[styles.primaryButton, compact && styles.compactButton]}>
      <Text style={styles.primaryButtonText}>{title}</Text>
    </Pressable>
  );
}

function HomeScreen({ onNavigate, children }) {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.welcomeRow}>
        <View>
          <Text style={styles.eyebrow}>POSBUNDA DESA PEDAWANG</Text>
          <Text style={styles.greeting}>Sugeng enjing,</Text>
          <Text style={styles.greetingName}>Ibu Kader 👋</Text>
        </View>
        <View style={styles.avatar}><Text style={styles.avatarText}>PD</Text></View>
      </View>

      <View style={styles.heroCard}>
        <View style={styles.heroCopy}>
          <Text style={styles.heroLabel}>LAYANAN KESEHATAN DESA</Text>
          <Text style={styles.heroTitle}>Sehat bersama,{'\n'}tumbuh bahagia.</Text>
          <Text style={styles.heroCaption}>Pantau kegiatan dan kesehatan warga Pedawang.</Text>
        </View>
        <Text style={styles.heroEmoji}>🌱</Text>
      </View>

      <SectionTitle title="Ringkasan warga" action="Lihat data" onPress={() => onNavigate('Data')} />
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: COLORS.paleGreen }]}><Text>👶</Text></View>
          <Text style={styles.statValue}>{children.length}</Text>
          <Text style={styles.statLabel}>Data balita</Text>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: COLORS.paleOrange }]}><Text>🤰</Text></View>
          <Text style={styles.statValue}>8</Text>
          <Text style={styles.statLabel}>Ibu hamil</Text>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#F1ECF8' }]}><Text>🩺</Text></View>
          <Text style={styles.statValue}>12</Text>
          <Text style={styles.statLabel}>Lansia</Text>
        </View>
      </View>

      <View style={styles.nextVisit}>
        <View style={styles.nextVisitIcon}><Text style={styles.nextVisitEmoji}>📅</Text></View>
        <View style={styles.nextVisitCopy}>
          <Text style={styles.nextVisitLabel}>KEGIATAN BERIKUTNYA</Text>
          <Text style={styles.nextVisitTitle}>Posyandu Balita</Text>
          <Text style={styles.nextVisitMeta}>18 Desember · 08.00 WIB</Text>
        </View>
        <Pressable onPress={() => onNavigate('Jadwal')} accessibilityRole="button" accessibilityLabel="Lihat jadwal">
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </View>

      <SectionTitle title="Akses cepat" />
      <View style={styles.quickActions}>
        <Pressable style={styles.quickAction} onPress={() => onNavigate('Data')}>
          <Text style={styles.quickEmoji}>📝</Text><Text style={styles.quickTitle}>Data warga</Text><Text style={styles.quickSubtitle}>Lihat catatan</Text>
        </Pressable>
        <Pressable style={styles.quickAction} onPress={() => onNavigate('Jadwal')}>
          <Text style={styles.quickEmoji}>🗓️</Text><Text style={styles.quickTitle}>Jadwal</Text><Text style={styles.quickSubtitle}>Agenda layanan</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function ChildrenScreen({ children, onAdd }) {
  const [query, setQuery] = useState('');
  const filteredChildren = useMemo(
    () => children.filter((child) => child.name.toLowerCase().includes(query.trim().toLowerCase())),
    [children, query],
  );

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>Data balita</Text>
      <Text style={styles.pageSubtitle}>Catatan tumbuh kembang warga Desa Pedawang.</Text>
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari nama balita"
          placeholderTextColor="#9AA69F"
          style={styles.searchInput}
          accessibilityLabel="Cari nama balita"
        />
      </View>
      <View style={styles.listSummary}>
        <Text style={styles.sectionTitle}>Daftar balita</Text>
        <Text style={styles.countText}>{filteredChildren.length} warga</Text>
      </View>
      {filteredChildren.length ? filteredChildren.map((child) => (
        <View key={child.id} style={styles.childCard}>
          <View style={[styles.childAvatar, { backgroundColor: child.color }]}><Text style={styles.childInitials}>{child.initials}</Text></View>
          <View style={styles.childDetails}>
            <Text style={styles.childName}>{child.name}</Text>
            <Text style={styles.childAge}>{child.age}</Text>
            <Text style={[styles.statusText, child.status !== 'Sehat' && styles.statusAttention]}>{child.status}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </View>
      )) : (
        <View style={styles.emptyState}><Text style={styles.emptyEmoji}>🔎</Text><Text style={styles.emptyTitle}>Data tidak ditemukan</Text><Text style={styles.emptyCaption}>Coba gunakan kata kunci lain.</Text></View>
      )}
      <PrimaryButton title="+  Tambah data balita" onPress={onAdd} />
      <Text style={styles.disclaimer}>Data contoh untuk pratinjau aplikasi. Belum tersimpan ke server.</Text>
    </ScrollView>
  );
}

function ScheduleScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>Jadwal kegiatan</Text>
      <Text style={styles.pageSubtitle}>Agenda layanan kesehatan bulan Desember.</Text>
      <View style={styles.monthPill}><Text style={styles.monthPillText}>DESEMBER 2026</Text></View>
      {SCHEDULE.map((item) => (
        <View key={item.title} style={styles.scheduleCard}>
          <View style={styles.dateTile}><Text style={styles.dateDay}>{item.day}</Text><Text style={styles.dateMonth}>{item.month}</Text></View>
          <View style={styles.scheduleCopy}>
            <Text style={styles.scheduleTitle}>{item.icon}  {item.title}</Text>
            <Text style={styles.scheduleMeta}>◷  {item.time}</Text>
            <Text style={styles.scheduleMeta}>⌖  {item.place}</Text>
          </View>
        </View>
      ))}
      <View style={styles.infoCard}>
        <Text style={styles.infoIcon}>💡</Text>
        <View style={styles.infoCopy}><Text style={styles.infoTitle}>Jangan lupa hadir</Text><Text style={styles.infoText}>Bawa buku KIA atau catatan kesehatan saat berkunjung ke Posyandu.</Text></View>
      </View>
    </ScrollView>
  );
}

function ProfileScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>Profil</Text>
      <Text style={styles.pageSubtitle}>Informasi PosBunda Desa Pedawang.</Text>
      <View style={styles.profileCard}>
        <View style={styles.profileMark}><Text style={styles.profileMarkText}>PD</Text></View>
        <Text style={styles.profileName}>PosBunda Pedawang</Text>
        <Text style={styles.profileCaption}>Melayani dengan sepenuh hati</Text>
      </View>
      <View style={styles.infoRow}><Text style={styles.infoRowIcon}>📍</Text><View><Text style={styles.infoRowLabel}>Alamat layanan</Text><Text style={styles.infoRowValue}>Desa Pedawang, Kabupaten Kudus</Text></View></View>
      <View style={styles.infoRow}><Text style={styles.infoRowIcon}>🕘</Text><View><Text style={styles.infoRowLabel}>Jam layanan</Text><Text style={styles.infoRowValue}>Senin - Jumat, 08.00 - 12.00 WIB</Text></View></View>
      <View style={styles.infoRow}><Text style={styles.infoRowIcon}>☎️</Text><View><Text style={styles.infoRowLabel}>Kontak kader</Text><Text style={styles.infoRowValue}>Hubungi kader desa untuk informasi</Text></View></View>
      <Text style={styles.disclaimer}>Versi pratinjau · Data dan informasi dapat disesuaikan oleh pengelola.</Text>
    </ScrollView>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState('Beranda');
  const [children, setChildren] = useState(INITIAL_CHILDREN);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');

  const addChild = () => {
    if (!name.trim() || !age.trim()) {
      Alert.alert('Data belum lengkap', 'Isi nama dan usia balita terlebih dahulu.');
      return;
    }
    const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
    setChildren((current) => [...current, {
      id: `${Date.now()}`,
      name: name.trim(),
      age: age.trim(),
      status: 'Perlu diperiksa',
      initials,
      color: COLORS.paleGreen,
    }]);
    setName('');
    setAge('');
    setModalVisible(false);
  };

  const navigate = (tab) => setActiveTab(tab);
  const renderScreen = () => {
    if (activeTab === 'Data') return <ChildrenScreen children={children} onAdd={() => setModalVisible(true)} />;
    if (activeTab === 'Jadwal') return <ScheduleScreen />;
    if (activeTab === 'Profil') return <ProfileScreen />;
    return <HomeScreen onNavigate={navigate} children={children} />;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      {renderScreen()}
      <View style={styles.tabBar}>
        {[
          { label: 'Beranda', icon: '⌂' },
          { label: 'Data', icon: '▤' },
          { label: 'Jadwal', icon: '▦' },
          { label: 'Profil', icon: '○' },
        ].map((tab) => {
          const selected = activeTab === tab.label;
          return (
            <Pressable key={tab.label} onPress={() => navigate(tab.label)} style={styles.tab} accessibilityRole="button" accessibilityState={{ selected }}>
              <Text style={[styles.tabIcon, selected && styles.tabSelected]}>{tab.icon}</Text>
              <Text style={[styles.tabLabel, selected && styles.tabSelected]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeading}>
              <View><Text style={styles.modalTitle}>Tambah data balita</Text><Text style={styles.modalSubtitle}>Data ini hanya tersimpan di perangkat saat ini.</Text></View>
              <Pressable onPress={() => setModalVisible(false)} accessibilityLabel="Tutup"><Text style={styles.closeButton}>×</Text></Pressable>
            </View>
            <Text style={styles.inputLabel}>Nama balita</Text>
            <TextInput value={name} onChangeText={setName} placeholder="Contoh: Siti Aminah" placeholderTextColor="#9AA69F" style={styles.formInput} />
            <Text style={styles.inputLabel}>Usia</Text>
            <TextInput value={age} onChangeText={setAge} placeholder="Contoh: 2 tahun 3 bulan" placeholderTextColor="#9AA69F" style={styles.formInput} />
            <PrimaryButton title="Simpan data" onPress={addChild} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 28 },
  welcomeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  eyebrow: { color: COLORS.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.15, marginBottom: 8 },
  greeting: { color: COLORS.ink, fontSize: 16, fontWeight: '500' },
  greetingName: { color: COLORS.ink, fontSize: 23, fontWeight: '800', marginTop: 1 },
  avatar: { width: 48, height: 48, borderRadius: 16, backgroundColor: COLORS.paleGreen, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: COLORS.green, fontWeight: '800', fontSize: 16 },
  heroCard: { minHeight: 160, borderRadius: 22, backgroundColor: COLORS.green, padding: 20, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', marginBottom: 25 },
  heroCopy: { flex: 1, zIndex: 1 },
  heroLabel: { color: '#CDE5D5', fontSize: 9, letterSpacing: 1, fontWeight: '800', marginBottom: 9 },
  heroTitle: { color: COLORS.white, fontSize: 23, lineHeight: 29, fontWeight: '800' },
  heroCaption: { color: '#D8E9DE', fontSize: 11, lineHeight: 16, marginTop: 8, maxWidth: 225 },
  heroEmoji: { fontSize: 58, marginLeft: -5 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { color: COLORS.ink, fontWeight: '800', fontSize: 16 },
  link: { color: COLORS.green, fontWeight: '700', fontSize: 12 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  statCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 12, minHeight: 112, borderWidth: 1, borderColor: '#EEF1EE' },
  statIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 9 },
  statValue: { color: COLORS.ink, fontWeight: '800', fontSize: 19 },
  statLabel: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  nextVisit: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 17, padding: 14, marginBottom: 24, borderWidth: 1, borderColor: '#EEF1EE' },
  nextVisitIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: COLORS.paleOrange, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  nextVisitEmoji: { fontSize: 20 },
  nextVisitCopy: { flex: 1 },
  nextVisitLabel: { color: COLORS.orange, fontWeight: '800', fontSize: 9, letterSpacing: 0.6 },
  nextVisitTitle: { color: COLORS.ink, fontWeight: '800', fontSize: 14, marginTop: 4 },
  nextVisitMeta: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  chevron: { color: '#92A098', fontSize: 28, paddingHorizontal: 4 },
  quickActions: { flexDirection: 'row', gap: 11 },
  quickAction: { flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#EEF1EE' },
  quickEmoji: { fontSize: 22, marginBottom: 8 },
  quickTitle: { color: COLORS.ink, fontWeight: '800', fontSize: 13 },
  quickSubtitle: { color: COLORS.muted, fontSize: 10, marginTop: 4 },
  tabBar: { flexDirection: 'row', backgroundColor: COLORS.white, borderTopColor: COLORS.line, borderTopWidth: 1, paddingTop: 10, paddingBottom: 5 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 46 },
  tabIcon: { color: '#93A099', fontSize: 21, lineHeight: 23 },
  tabLabel: { color: '#93A099', fontSize: 10, marginTop: 2, fontWeight: '600' },
  tabSelected: { color: COLORS.green, fontWeight: '800' },
  pageTitle: { color: COLORS.ink, fontWeight: '800', fontSize: 27, marginTop: 7 },
  pageSubtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 5, marginBottom: 21 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, borderRadius: 13, paddingHorizontal: 12, marginBottom: 22, height: 48 },
  searchIcon: { fontSize: 23, color: COLORS.muted, marginRight: 8 },
  searchInput: { flex: 1, color: COLORS.ink, fontSize: 13, paddingVertical: 8 },
  listSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  countText: { color: COLORS.muted, fontSize: 12 },
  childCard: { flexDirection: 'row', alignItems: 'center', padding: 13, backgroundColor: COLORS.white, borderRadius: 15, marginBottom: 9, borderWidth: 1, borderColor: '#EEF1EE' },
  childAvatar: { width: 45, height: 45, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  childInitials: { color: COLORS.green, fontWeight: '800', fontSize: 13 },
  childDetails: { flex: 1 },
  childName: { color: COLORS.ink, fontWeight: '800', fontSize: 13 },
  childAge: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  statusText: { color: COLORS.green, fontSize: 10, marginTop: 5, fontWeight: '700' },
  statusAttention: { color: COLORS.orange },
  primaryButton: { backgroundColor: COLORS.green, borderRadius: 13, alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: 13 },
  compactButton: { minHeight: 42, paddingHorizontal: 15 },
  primaryButtonText: { color: COLORS.white, fontWeight: '800', fontSize: 13 },
  disclaimer: { color: '#87938C', fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 15, paddingHorizontal: 12 },
  emptyState: { alignItems: 'center', paddingVertical: 34 },
  emptyEmoji: { fontSize: 30, marginBottom: 8 },
  emptyTitle: { color: COLORS.ink, fontWeight: '800', fontSize: 14 },
  emptyCaption: { color: COLORS.muted, fontSize: 12, marginTop: 5 },
  monthPill: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: COLORS.paleGreen, marginBottom: 14 },
  monthPillText: { color: COLORS.green, fontWeight: '800', fontSize: 10, letterSpacing: 0.8 },
  scheduleCard: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: COLORS.white, borderRadius: 16, borderWidth: 1, borderColor: '#EEF1EE', marginBottom: 11 },
  dateTile: { backgroundColor: COLORS.paleGreen, width: 52, height: 58, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  dateDay: { color: COLORS.green, fontWeight: '800', fontSize: 20 },
  dateMonth: { color: COLORS.green, fontWeight: '800', fontSize: 9, letterSpacing: 0.7 },
  scheduleCopy: { flex: 1 },
  scheduleTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '800', marginBottom: 7 },
  scheduleMeta: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  infoCard: { flexDirection: 'row', padding: 15, backgroundColor: COLORS.paleOrange, borderRadius: 15, marginTop: 8 },
  infoIcon: { fontSize: 21, marginRight: 11 },
  infoCopy: { flex: 1 },
  infoTitle: { color: COLORS.ink, fontWeight: '800', fontSize: 12, marginBottom: 4 },
  infoText: { color: '#66766E', fontSize: 11, lineHeight: 16 },
  profileCard: { backgroundColor: COLORS.green, alignItems: 'center', borderRadius: 20, padding: 23, marginBottom: 17 },
  profileMark: { width: 62, height: 62, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  profileMarkText: { color: COLORS.green, fontWeight: '800', fontSize: 20 },
  profileName: { color: COLORS.white, fontSize: 18, fontWeight: '800' },
  profileCaption: { color: '#D8E9DE', fontSize: 12, marginTop: 5 },
  infoRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 14, borderWidth: 1, borderColor: '#EEF1EE', padding: 14, marginBottom: 9 },
  infoRowIcon: { fontSize: 20, width: 37 },
  infoRowLabel: { color: COLORS.muted, fontSize: 10, marginBottom: 4 },
  infoRowValue: { color: COLORS.ink, fontSize: 12, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(17, 35, 29, 0.42)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 30 },
  modalHandle: { width: 38, height: 4, borderRadius: 4, backgroundColor: '#CDD5CF', alignSelf: 'center', marginBottom: 19 },
  modalHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 },
  modalTitle: { color: COLORS.ink, fontSize: 19, fontWeight: '800' },
  modalSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 5 },
  closeButton: { color: COLORS.muted, fontSize: 28, lineHeight: 28, paddingHorizontal: 5 },
  inputLabel: { color: COLORS.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 },
  formInput: { height: 47, borderRadius: 12, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white, paddingHorizontal: 13, color: COLORS.ink, fontSize: 13, marginBottom: 16 },
});
