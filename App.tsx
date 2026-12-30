import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  formatDateKey,
  parseDateKey,
  setAdditionalDatasets,
} from './src/data/aizumiCalendar';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { GuideScreen, GuideTab } from './src/screens/GuideScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import {
  checkForCalendarUpdates,
  importCalendarDatasetJson,
} from './src/services/calendarUpdater';
import {
  PermissionState,
  syncScheduledNotifications,
} from './src/services/notifications';
import {
  DEFAULT_SETTINGS,
  loadCalendarUpdateMeta,
  loadExtraDatasets,
  loadSettings,
  saveCalendarUpdateMeta,
  saveSettings,
} from './src/services/storage';
import { APP_COLORS } from './src/theme/colors';
import { AppSettings, CalendarDataset, CalendarUpdateMeta } from './src/types/trash';

type TabKey = 'home' | 'calendar' | 'guide' | 'settings';

const TAB_ITEMS: Array<{ key: TabKey; label: string; icon: string; activeIcon: string }> = [
  { key: 'home', label: 'ホーム', icon: 'home-outline', activeIcon: 'home' },
  { key: 'calendar', label: 'カレンダー', icon: 'calendar-outline', activeIcon: 'calendar' },
  { key: 'guide', label: '分別・拠点', icon: 'book-outline', activeIcon: 'book' },
  { key: 'settings', label: '通知設定', icon: 'notifications-outline', activeIcon: 'notifications' },
];

const TAB_TITLES: Record<TabKey, string> = {
  home: '藍住ごみ通知',
  calendar: '収集カレンダー',
  guide: '分別・回収拠点',
  settings: '通知設定',
};

function notifyDialog(title: string, message: string) {
  if (Platform.OS === 'web') {
    // Web では画面内の結果カードにも表示されるためアラートでブロックしすぎない
    return;
  }
  Alert.alert(title, message, [{ text: 'OK' }]);
}

function MainApp() {
  const [today, setToday] = useState<Date>(() => new Date());
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [guideSubTab, setGuideSubTab] = useState<GuideTab>('sorting');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => formatDateKey(new Date()));
  const [displayedYear, setDisplayedYear] = useState<number>(() => new Date().getFullYear());
  const [displayedMonth, setDisplayedMonth] = useState<number>(() => new Date().getMonth() + 1);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [extraDatasets, setExtraDatasets] = useState<CalendarDataset[]>([]);
  const [datasetVersion, setDatasetVersion] = useState(0);
  const [updateMeta, setUpdateMeta] = useState<CalendarUpdateMeta>({});
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);

  const [hydrated, setHydrated] = useState(false);
  const [permission, setPermission] = useState<PermissionState>(
    Platform.OS === 'web' ? 'unsupported' : 'undetermined'
  );
  const [scheduledCount, setScheduledCount] = useState(0);

  // 初回ロード：保存済みカレンダーデータ → 設定 → 通知同期
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [loadedSettings, loadedExtra, loadedMeta] = await Promise.all([
        loadSettings(),
        loadExtraDatasets(),
        loadCalendarUpdateMeta(),
      ]);
      if (!mounted) return;
      setAdditionalDatasets(loadedExtra);
      setExtraDatasets(loadedExtra);
      setUpdateMeta(loadedMeta);
      setDatasetVersion((v) => v + 1);
      setSettings(loadedSettings);
      setHydrated(true);

      const res = await syncScheduledNotifications(loadedSettings, false);
      if (!mounted) return;
      setPermission(res.permission);
      setScheduledCount(res.scheduledCount);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // アプリ復帰時に日付と通知スケジュールを更新
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && hydrated) {
        setToday(new Date());
        syncScheduledNotifications(settings, false).then((res) => {
          setPermission(res.permission);
          setScheduledCount(res.scheduledCount);
        });
      }
    });
    return () => sub.remove();
  }, [hydrated, settings]);

  const handleUpdateSettings = useCallback(async (next: AppSettings) => {
    setSettings(next);
    await saveSettings(next);
    const res = await syncScheduledNotifications(next, false);
    setPermission(res.permission);
    setScheduledCount(res.scheduledCount);
  }, []);

  const handleRequestPermissionAndSync = useCallback(async () => {
    const res = await syncScheduledNotifications(settings, true);
    setPermission(res.permission);
    setScheduledCount(res.scheduledCount);
  }, [settings]);

  const handleCheckCalendarUpdates = useCallback(async () => {
    if (isCheckingUpdate) return;
    setIsCheckingUpdate(true);
    try {
      const result = await checkForCalendarUpdates(extraDatasets, updateMeta);
      setExtraDatasets(result.extraDatasets);
      setUpdateMeta(result.meta);
      if (result.status === 'updated') {
        setDatasetVersion((v) => v + 1);
        const syncRes = await syncScheduledNotifications(settings, false);
        setPermission(syncRes.permission);
        setScheduledCount(syncRes.scheduledCount);
      }
      notifyDialog(result.title, result.message);
    } finally {
      setIsCheckingUpdate(false);
    }
  }, [isCheckingUpdate, extraDatasets, updateMeta, settings]);

  const handleSaveCustomFeedUrl = useCallback(
    async (url: string) => {
      const nextMeta: CalendarUpdateMeta = {
        ...updateMeta,
        customFeedUrl: url || undefined,
      };
      setUpdateMeta(nextMeta);
      await saveCalendarUpdateMeta(nextMeta);
    },
    [updateMeta]
  );

  const handleImportCalendarJson = useCallback(
    async (jsonText: string) => {
      const result = await importCalendarDatasetJson(jsonText, extraDatasets, updateMeta);
      if (result.status === 'updated') {
        setExtraDatasets(result.extraDatasets);
        setUpdateMeta(result.meta);
        setDatasetVersion((v) => v + 1);
        const syncRes = await syncScheduledNotifications(settings, false);
        setPermission(syncRes.permission);
        setScheduledCount(syncRes.scheduledCount);
      }
      notifyDialog(result.title, result.message);
      if (Platform.OS === 'web' && result.status !== 'updated') {
        setUpdateMeta({
          ...updateMeta,
          lastResultStatus: 'error',
          lastResultMessage: result.message,
        });
      }
    },
    [extraDatasets, updateMeta, settings]
  );

  const handleSelectDateInCalendar = useCallback((dateKey: string) => {
    const dateObj = parseDateKey(dateKey);
    setSelectedDateKey(dateKey);
    setDisplayedYear(dateObj.getFullYear());
    setDisplayedMonth(dateObj.getMonth() + 1);
    setActiveTab('calendar');
  }, []);

  const handleJumpToday = useCallback(() => {
    const now = new Date();
    setToday(now);
    setSelectedDateKey(formatDateKey(now));
    setDisplayedYear(now.getFullYear());
    setDisplayedMonth(now.getMonth() + 1);
  }, []);

  const handleOpenPetLocations = useCallback(() => {
    setGuideSubTab('pet');
    setActiveTab('guide');
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <View style={styles.frame}>
        {/* アプリトップバー */}
        <View style={styles.header}>
          <View style={styles.headerTitleGroup}>
            <View style={styles.logoDot}>
              <Ionicons name="leaf" size={16} color="#FFFFFF" />
            </View>
            <Text style={styles.headerTitle}>{TAB_TITLES[activeTab]}</Text>
          </View>
          <View style={styles.districtTag}>
            <Text style={styles.districtTagText}>藍住町 南地区</Text>
          </View>
        </View>

        {/* 画面本体 */}
        <View style={styles.screenWrap}>
          {activeTab === 'home' && (
            <HomeScreen
              today={today}
              datasetVersion={datasetVersion}
              settings={settings}
              permission={permission}
              scheduledCount={scheduledCount}
              updateMeta={updateMeta}
              isCheckingUpdate={isCheckingUpdate}
              onCheckUpdates={handleCheckCalendarUpdates}
              onSelectDateInCalendar={handleSelectDateInCalendar}
              onOpenSettings={() => setActiveTab('settings')}
              onOpenPetLocations={handleOpenPetLocations}
            />
          )}
          {activeTab === 'calendar' && (
            <CalendarScreen
              today={today}
              datasetVersion={datasetVersion}
              selectedDateKey={selectedDateKey}
              displayedYear={displayedYear}
              displayedMonth={displayedMonth}
              updateMeta={updateMeta}
              isCheckingUpdate={isCheckingUpdate}
              onCheckUpdates={handleCheckCalendarUpdates}
              onChangeMonth={(y, m) => {
                setDisplayedYear(y);
                setDisplayedMonth(m);
              }}
              onSelectDate={setSelectedDateKey}
              onJumpToday={handleJumpToday}
            />
          )}
          {activeTab === 'guide' && (
            <GuideScreen
              activeSubTab={guideSubTab}
              onChangeSubTab={setGuideSubTab}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsScreen
              datasetVersion={datasetVersion}
              settings={settings}
              permission={permission}
              scheduledCount={scheduledCount}
              updateMeta={updateMeta}
              isCheckingUpdate={isCheckingUpdate}
              onUpdateSettings={handleUpdateSettings}
              onRequestPermissionAndSync={handleRequestPermissionAndSync}
              onCheckUpdates={handleCheckCalendarUpdates}
              onSaveCustomFeedUrl={handleSaveCustomFeedUrl}
              onImportCalendarJson={handleImportCalendarJson}
            />
          )}
        </View>

        {/* ボトムタブバー */}
        <View style={styles.tabBar}>
          {TAB_ITEMS.map((item) => {
            const active = activeTab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={styles.tabItem}
                activeOpacity={0.75}
                onPress={() => setActiveTab(item.key)}
              >
                <View style={[styles.tabIconWrap, active && styles.tabIconWrapActive]}>
                  <Ionicons
                    name={(active ? item.activeIcon : item.icon) as keyof typeof Ionicons.glyphMap}
                    size={21}
                    color={active ? APP_COLORS.primary : APP_COLORS.textMuted}
                  />
                </View>
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E4EAF2' : APP_COLORS.surface,
  },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 500 : undefined,
    alignSelf: 'center',
    backgroundColor: APP_COLORS.bg,
    ...(Platform.OS === 'web'
      ? {
          shadowColor: '#0F2540',
          shadowOpacity: 0.12,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 8 },
        }
      : {}),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: APP_COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: APP_COLORS.border,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  logoDot: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: APP_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  districtTag: {
    backgroundColor: APP_COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  districtTagText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: APP_COLORS.primary,
  },
  screenWrap: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: APP_COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: APP_COLORS.border,
    paddingTop: 7,
    paddingBottom: 8,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  tabIconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tabIconWrapActive: {
    backgroundColor: APP_COLORS.primarySoft,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: APP_COLORS.textMuted,
  },
  tabLabelActive: {
    color: APP_COLORS.primary,
    fontWeight: '800',
  },
});
