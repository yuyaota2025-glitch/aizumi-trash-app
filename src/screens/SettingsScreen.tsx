import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Linking,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CalendarUpdateCard } from '../components/CalendarUpdateCard';
import {
  formatDisplayDate,
  getOfficialCalendarUrl,
  getRegisteredDateRange,
  OFFICIAL_AREA_NAME,
} from '../data/aizumiCalendar';
import { PermissionState, sendTestNotification } from '../services/notifications';
import { APP_COLORS, TRASH_CATEGORIES, TRASH_CATEGORY_ORDER } from '../theme/colors';
import {
  AppSettings,
  CalendarUpdateMeta,
  NotificationTime,
  TrashCategoryId,
} from '../types/trash';
import { generateCalendarIcs } from '../utils/icsExporter';
import { planUpcomingNotifications } from '../utils/notificationPlanner';

interface SettingsScreenProps {
  datasetVersion: number;
  settings: AppSettings;
  permission: PermissionState;
  scheduledCount: number;
  updateMeta: CalendarUpdateMeta;
  isCheckingUpdate: boolean;
  onUpdateSettings: (next: AppSettings) => void;
  onRequestPermissionAndSync: () => void;
  onCheckUpdates: () => void;
  onSaveCustomFeedUrl: (url: string) => void;
  onImportCalendarJson: (jsonText: string) => Promise<void>;
}

const NIGHT_PRESETS: NotificationTime[] = [
  { hour: 19, minute: 0 },
  { hour: 20, minute: 0 },
  { hour: 21, minute: 0 },
  { hour: 22, minute: 0 },
];

const MORNING_PRESETS: NotificationTime[] = [
  { hour: 6, minute: 0 },
  { hour: 6, minute: 30 },
  { hour: 7, minute: 0 },
  { hour: 7, minute: 30 },
];

function formatTime(t: NotificationTime): string {
  return `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`;
}

function shiftTime(t: NotificationTime, deltaMinutes: number): NotificationTime {
  const total = ((t.hour * 60 + t.minute + deltaMinutes) % 1440 + 1440) % 1440;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}

export function SettingsScreen({
  datasetVersion,
  settings,
  permission,
  scheduledCount,
  updateMeta,
  isCheckingUpdate,
  onUpdateSettings,
  onRequestPermissionAndSync,
  onCheckUpdates,
  onSaveCustomFeedUrl,
  onImportCalendarJson,
}: SettingsScreenProps) {
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [icsMessage, setIcsMessage] = useState<string | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(Platform.OS === 'web');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [feedUrlInput, setFeedUrlInput] = useState(updateMeta.customFeedUrl ?? '');
  const [jsonInput, setJsonInput] = useState('');
  const [urlSavedMessage, setUrlSavedMessage] = useState<string | null>(null);

  const previewList = useMemo(
    () => planUpcomingNotifications(settings, new Date(), 5),
    [settings, datasetVersion]
  );

  const rangeInfo = useMemo(() => getRegisteredDateRange(), [datasetVersion]);

  const toggleCategory = (catId: TrashCategoryId) => {
    onUpdateSettings({
      ...settings,
      enabledCategories: {
        ...settings.enabledCategories,
        [catId]: !settings.enabledCategories[catId],
      },
    });
  };

  const handleTestNotification = async () => {
    const result = await sendTestNotification();
    setFeedbackMessage(result.message);
  };

  const handleExportIcs = async () => {
    const result = generateCalendarIcs(settings, new Date());
    if (result.eventCount === 0) {
      setIcsMessage('登録対象のごみ収集予定がありません（種別設定またはカレンダー期間をご確認ください）。');
      return;
    }

    if (Platform.OS === 'web') {
      try {
        const g = globalThis as unknown as {
          Blob: typeof Blob;
          URL: typeof URL;
          document?: {
            createElement: (tag: string) => {
              href: string;
              download: string;
              style: { display: string };
              click: () => void;
            };
            body: {
              appendChild: (node: unknown) => void;
              removeChild: (node: unknown) => void;
            };
          };
        };
        const blob = new g.Blob([result.icsContent], {
          type: 'text/calendar;charset=utf-8',
        });
        const url = g.URL.createObjectURL(blob);
        if (g.document) {
          const link = g.document.createElement('a');
          link.href = url;
          link.download = result.filename;
          link.style.display = 'none';
          g.document.body.appendChild(link);
          link.click();
          g.document.body.removeChild(link);
          setTimeout(() => g.URL.revokeObjectURL(url), 1500);
        }
        setIcsMessage(
          `${result.eventCount}日分の予定（${result.rangeLabel}）を「${result.filename}」として書き出しました。開いてカレンダーに追加すると、前日夜・当日朝の通知が鳴ります。`
        );
      } catch {
        setIcsMessage('ファイルの書き出しに失敗しました。別のブラウザ（Safari / Chrome）でお試しください。');
      }
      return;
    }

    try {
      await Share.share({
        title: result.filename,
        message: result.icsContent,
      });
      setIcsMessage(`${result.eventCount}日分のカレンダーデータ（.ics）を共有しました。`);
    } catch {
      setIcsMessage('共有をキャンセルしました。');
    }
  };

  const handleSaveFeedUrl = () => {
    onSaveCustomFeedUrl(feedUrlInput.trim());
    setUrlSavedMessage('配信JSON URLを保存しました');
    setTimeout(() => setUrlSavedMessage(null), 2500);
  };

  const handleImportJson = async () => {
    if (!jsonInput.trim()) return;
    await onImportCalendarJson(jsonInput.trim());
    setJsonInput('');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* カレンダー更新カード */}
      <CalendarUpdateCard
        title="カレンダーデータの更新"
        description={`登録済み：${rangeInfo.labels.join(' / ')}\n（${rangeInfo.startKey} 〜 ${rangeInfo.endKey}）`}
        meta={updateMeta}
        isChecking={isCheckingUpdate}
        onPressUpdate={onCheckUpdates}
        variant="neutral"
      />

      {/* 詳細設定（任意）：配信JSON URL・JSON直接取込 */}
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.accordionHeader}
          activeOpacity={0.75}
          onPress={() => setShowAdvanced((v) => !v)}
        >
          <Text style={styles.accordionTitle}>新年度データ取込の詳細設定（任意）</Text>
          <Ionicons
            name={showAdvanced ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={APP_COLORS.textSecondary}
          />
        </TouchableOpacity>
        {showAdvanced && (
          <View style={styles.advancedBody}>
            <Text style={styles.advancedHelp}>
              藍住町公式ページは画像PDFのため、更新ボタンは新年度の公開検出と公式PDF案内を行います。構造化JSONを配信または貼り付けると、アプリ再ビルドなしで収集日程を自動更新できます。
            </Text>

            <Text style={styles.inputLabel}>配信JSON URL（GitHub Pages等）</Text>
            <View style={styles.urlInputRow}>
              <TextInput
                style={styles.textInput}
                value={feedUrlInput}
                onChangeText={setFeedUrlInput}
                placeholder="https://example.com/aizumi-calendar.json"
                placeholderTextColor={APP_COLORS.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity style={styles.smallSaveBtn} onPress={handleSaveFeedUrl}>
                <Text style={styles.smallSaveBtnText}>保存</Text>
              </TouchableOpacity>
            </View>
            {urlSavedMessage && <Text style={styles.feedbackText}>{urlSavedMessage}</Text>}

            <Text style={[styles.inputLabel, { marginTop: 8 }]}>
              カレンダーJSONを貼り付けて取り込む
            </Text>
            <TextInput
              style={[styles.textInput, styles.multilineInput]}
              value={jsonInput}
              onChangeText={setJsonInput}
              placeholder='{"fiscalYear": 2027, "label": "令和9年度（2027年4月〜2028年3月）", ...}'
              placeholderTextColor={APP_COLORS.textMuted}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[styles.importBtn, !jsonInput.trim() && { opacity: 0.5 }]}
              disabled={!jsonInput.trim()}
              onPress={handleImportJson}
            >
              <Text style={styles.importBtnText}>JSONを読み込んで更新</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 無料・確実に通知する：スマホ標準カレンダー(.ics)登録 */}
      <View style={styles.icsCard}>
        <View style={styles.icsHeaderRow}>
          <View style={styles.icsIconWrap}>
            <Ionicons name="calendar" size={20} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.icsTitle}>標準カレンダーに通知付きで登録</Text>
            <Text style={styles.icsBadgeText}>iPhone / Android とも無料・常時動作</Text>
          </View>
        </View>
        <Text style={styles.icsBody}>
          下で設定した「前日夜・当日朝の通知時刻」と「対象のごみ種別」を反映したカレンダーファイル（.ics）を書き出します。iPhone標準カレンダーやGoogleカレンダーに取り込むと、アプリを閉じていてもオフラインで確実に通知が鳴ります。
        </Text>
        <TouchableOpacity
          style={styles.icsBtn}
          activeOpacity={0.8}
          onPress={handleExportIcs}
        >
          <Ionicons name="download-outline" size={18} color="#FFFFFF" />
          <Text style={styles.icsBtnText}>カレンダーに登録（.ics書き出し）</Text>
        </TouchableOpacity>
        {icsMessage && <Text style={styles.icsFeedback}>{icsMessage}</Text>}
      </View>

      {/* ホーム画面に追加する方法（iPhone / Android） */}
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.accordionHeader}
          activeOpacity={0.75}
          onPress={() => setShowInstallGuide((v) => !v)}
        >
          <Text style={styles.accordionTitle}>iPhone・Android でアプリのように使う方法</Text>
          <Ionicons
            name={showInstallGuide ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={APP_COLORS.textSecondary}
          />
        </TouchableOpacity>
        {showInstallGuide && (
          <View style={styles.installGuideBody}>
            <View style={styles.guideBlock}>
              <Text style={styles.guideOsTitle}>iPhone（Safari）</Text>
              <Text style={styles.guideStep}>1. Safari でこのアプリを開く</Text>
              <Text style={styles.guideStep}>2. 画面下の「共有（□に↑）」をタップ</Text>
              <Text style={styles.guideStep}>3. 「ホーム画面に追加」をタップして完了</Text>
              <Text style={styles.guideStep}>4. 通知は上の「.ics書き出し」でカレンダーに追加</Text>
            </View>
            <View style={styles.guideBlock}>
              <Text style={styles.guideOsTitle}>Android（Chrome）</Text>
              <Text style={styles.guideStep}>1. Chrome でこのアプリを開く</Text>
              <Text style={styles.guideStep}>2. 右上のメニュー「⋮」→「ホーム画面に追加」</Text>
              <Text style={styles.guideStep}>3. 「インストール」または「追加」で完了</Text>
              <Text style={styles.guideStep}>4. 通知は上の「.ics書き出し」をGoogleカレンダーへ追加</Text>
            </View>
          </View>
        )}
      </View>

      {/* 権限・同期ステータス */}
      <View style={styles.statusCard}>
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusIconWrap,
              {
                backgroundColor:
                  permission === 'granted' ? APP_COLORS.accentSoft : APP_COLORS.warningBg,
              },
            ]}
          >
            <Ionicons
              name={permission === 'granted' ? 'notifications' : 'notifications-outline'}
              size={20}
              color={permission === 'granted' ? APP_COLORS.accent : APP_COLORS.warning}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.statusTitle}>
              {Platform.OS === 'web'
                ? 'Webアプリ（PWA）で表示中'
                : permission === 'granted'
                ? `通知有効（${scheduledCount}件予約済み）`
                : permission === 'denied'
                ? '通知がオフになっています'
                : '通知権限が未設定です'}
            </Text>
            <Text style={styles.statusSub}>
              {Platform.OS === 'web'
                ? 'iPhone・Androidとも上の「.ics書き出し」で確実に通知を受け取れます。'
                : permission === 'granted'
                ? '登録済みの直近45日分（最大56件）を端末に自動予約しています。'
                : '下のボタンを押して通知を許可してください。'}
            </Text>
          </View>
        </View>

        {Platform.OS !== 'web' && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={onRequestPermissionAndSync}
            >
              <Ionicons name="refresh" size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {permission === 'granted' ? '予定を再同期' : '通知を許可する'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={handleTestNotification}
            >
              <Text style={styles.secondaryBtnText}>テスト通知</Text>
            </TouchableOpacity>
          </View>
        )}

        {feedbackMessage && (
          <Text style={styles.feedbackText}>{feedbackMessage}</Text>
        )}
      </View>

      {/* 前日夜の通知 */}
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>前日夜の通知</Text>
            <Text style={styles.cardSub}>翌日のごみを夜のうちに確認</Text>
          </View>
          <Switch
            value={settings.nightReminderEnabled}
            onValueChange={(v) => onUpdateSettings({ ...settings, nightReminderEnabled: v })}
            trackColor={{ false: '#CBD5E1', true: APP_COLORS.primaryLight }}
            thumbColor="#FFFFFF"
          />
        </View>

        {settings.nightReminderEnabled && (
          <View style={styles.timeControlWrap}>
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() =>
                  onUpdateSettings({
                    ...settings,
                    nightReminderTime: shiftTime(settings.nightReminderTime, -15),
                  })
                }
              >
                <Text style={styles.stepBtnText}>−15分</Text>
              </TouchableOpacity>
              <Text style={styles.timeDisplay}>{formatTime(settings.nightReminderTime)}</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() =>
                  onUpdateSettings({
                    ...settings,
                    nightReminderTime: shiftTime(settings.nightReminderTime, 15),
                  })
                }
              >
                <Text style={styles.stepBtnText}>＋15分</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.presetRow}>
              {NIGHT_PRESETS.map((preset) => {
                const active =
                  preset.hour === settings.nightReminderTime.hour &&
                  preset.minute === settings.nightReminderTime.minute;
                return (
                  <TouchableOpacity
                    key={formatTime(preset)}
                    style={[styles.presetChip, active && styles.presetChipActive]}
                    onPress={() =>
                      onUpdateSettings({ ...settings, nightReminderTime: preset })
                    }
                  >
                    <Text style={[styles.presetText, active && styles.presetTextActive]}>
                      {formatTime(preset)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </View>

      {/* 当日朝の通知 */}
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>当日朝の通知</Text>
            <Text style={styles.cardSub}>朝8時30分までに出し忘れ防止</Text>
          </View>
          <Switch
            value={settings.morningReminderEnabled}
            onValueChange={(v) => onUpdateSettings({ ...settings, morningReminderEnabled: v })}
            trackColor={{ false: '#CBD5E1', true: APP_COLORS.primaryLight }}
            thumbColor="#FFFFFF"
          />
        </View>

        {settings.morningReminderEnabled && (
          <View style={styles.timeControlWrap}>
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() =>
                  onUpdateSettings({
                    ...settings,
                    morningReminderTime: shiftTime(settings.morningReminderTime, -15),
                  })
                }
              >
                <Text style={styles.stepBtnText}>−15分</Text>
              </TouchableOpacity>
              <Text style={styles.timeDisplay}>{formatTime(settings.morningReminderTime)}</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() =>
                  onUpdateSettings({
                    ...settings,
                    morningReminderTime: shiftTime(settings.morningReminderTime, 15),
                  })
                }
              >
                <Text style={styles.stepBtnText}>＋15分</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.presetRow}>
              {MORNING_PRESETS.map((preset) => {
                const active =
                  preset.hour === settings.morningReminderTime.hour &&
                  preset.minute === settings.morningReminderTime.minute;
                return (
                  <TouchableOpacity
                    key={formatTime(preset)}
                    style={[styles.presetChip, active && styles.presetChipActive]}
                    onPress={() =>
                      onUpdateSettings({ ...settings, morningReminderTime: preset })
                    }
                  >
                    <Text style={[styles.presetText, active && styles.presetTextActive]}>
                      {formatTime(preset)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </View>

      {/* 粗大ごみ休日受入通知 */}
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>粗大ごみ休日受入日の通知</Text>
            <Text style={styles.cardSub}>第3土曜日などの受入日（9〜12時）も通知</Text>
          </View>
          <Switch
            value={settings.bulkyReminderEnabled}
            onValueChange={(v) => onUpdateSettings({ ...settings, bulkyReminderEnabled: v })}
            trackColor={{ false: '#CBD5E1', true: APP_COLORS.warning }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* 通知対象のごみ種別 */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>通知するごみの種類</Text>
        <Text style={[styles.cardSub, { marginBottom: 6 }]}>
          オフにした種類は通知から除外されます
        </Text>
        {TRASH_CATEGORY_ORDER.map((catId, idx) => {
          const meta = TRASH_CATEGORIES[catId];
          const enabled = settings.enabledCategories[catId];
          return (
            <View
              key={catId}
              style={[
                styles.catRow,
                idx < TRASH_CATEGORY_ORDER.length - 1 && styles.catRowBorder,
              ]}
            >
              <View style={styles.catLeft}>
                <View
                  style={[
                    styles.catDot,
                    catId === 'bottle'
                      ? { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: meta.color }
                      : { backgroundColor: meta.color },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.catName}>{meta.name}</Text>
                  <Text style={styles.catBag}>{meta.bagLabel}</Text>
                </View>
              </View>
              <Switch
                value={enabled}
                onValueChange={() => toggleCategory(catId)}
                trackColor={{ false: '#CBD5E1', true: meta.color }}
                thumbColor="#FFFFFF"
              />
            </View>
          );
        })}
      </View>

      {/* 今後の通知プレビュー */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>次の通知プレビュー（直近5件）</Text>
        {previewList.length === 0 ? (
          <Text style={styles.emptyPreview}>
            通知がオフになっているか、登録済みの対象予定がありません。
          </Text>
        ) : (
          previewList.map((item, idx) => (
            <View
              key={item.id}
              style={[
                styles.previewRow,
                idx < previewList.length - 1 && styles.catRowBorder,
              ]}
            >
              <Text style={styles.previewWhen}>
                {formatDisplayDate(item.fireAt)}{' '}
                {String(item.fireAt.getHours()).padStart(2, '0')}:
                {String(item.fireAt.getMinutes()).padStart(2, '0')}
                {'  '}
                {item.kind === 'night' ? '前日夜' : '当日朝'}
              </Text>
              <Text style={styles.previewTitle}>{item.title}</Text>
            </View>
          ))
        )}
      </View>

      {/* データ出典 */}
      <View style={styles.footerCard}>
        <Text style={styles.footerTitle}>{OFFICIAL_AREA_NAME}</Text>
        <Text style={styles.footerText}>収録データ：{rangeInfo.labels.join(' / ')}</Text>
        <Text style={styles.footerText}>
          ※本アプリは藍住町公式PDFをもとに作成した非公式リマインダーアプリです。台風・大雪や年度替わり時は公式情報をご確認ください。
        </Text>
        <TouchableOpacity
          style={styles.sourceLinkBtn}
          onPress={() => Linking.openURL(getOfficialCalendarUrl()).catch(() => {})}
        >
          <Text style={styles.sourceLinkText}>藍住町公式サイトを開く</Text>
          <Ionicons name="open-outline" size={14} color={APP_COLORS.primary} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  icsCard: {
    backgroundColor: APP_COLORS.accentSoft,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1.5,
    borderColor: '#8FD1C5',
    gap: 9,
  },
  icsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  icsIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: APP_COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0A554A',
  },
  icsBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: APP_COLORS.accent,
    marginTop: 1,
  },
  icsBody: {
    fontSize: 12.5,
    color: '#1F4B45',
    lineHeight: 18,
  },
  icsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_COLORS.accent,
    borderRadius: 11,
    paddingVertical: 12,
    gap: 7,
  },
  icsBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  icsFeedback: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0A554A',
    backgroundColor: '#FFFFFF',
    borderRadius: 9,
    padding: 9,
    lineHeight: 17,
  },
  installGuideBody: {
    marginTop: 6,
    gap: 10,
  },
  guideBlock: {
    backgroundColor: APP_COLORS.surfaceMuted,
    borderRadius: 11,
    padding: 11,
    gap: 3,
  },
  guideOsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: APP_COLORS.primary,
    marginBottom: 2,
  },
  guideStep: {
    fontSize: 12,
    color: APP_COLORS.text,
    lineHeight: 18,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accordionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: APP_COLORS.textSecondary,
  },
  advancedBody: {
    marginTop: 6,
    gap: 8,
  },
  advancedHelp: {
    fontSize: 11.5,
    color: APP_COLORS.textSecondary,
    lineHeight: 17,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: APP_COLORS.text,
  },
  urlInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: APP_COLORS.surfaceMuted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 12.5,
    color: APP_COLORS.text,
  },
  multilineInput: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  smallSaveBtn: {
    backgroundColor: APP_COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  importBtn: {
    backgroundColor: APP_COLORS.accent,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  importBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  statusCard: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    gap: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  statusSub: {
    fontSize: 12,
    color: APP_COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_COLORS.primary,
    borderRadius: 11,
    paddingVertical: 11,
    gap: 6,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_COLORS.primarySoft,
    borderRadius: 11,
  },
  secondaryBtnText: {
    color: APP_COLORS.primary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  feedbackText: {
    fontSize: 12,
    color: APP_COLORS.accent,
    fontWeight: '600',
  },
  card: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    gap: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  cardSub: {
    fontSize: 12,
    color: APP_COLORS.textSecondary,
    marginTop: 2,
  },
  timeControlWrap: {
    marginTop: 6,
    gap: 10,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 8,
  },
  stepBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  stepBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: APP_COLORS.primary,
  },
  timeDisplay: {
    fontSize: 24,
    fontWeight: '800',
    color: APP_COLORS.primary,
    letterSpacing: 1,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: APP_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  presetChipActive: {
    backgroundColor: APP_COLORS.primary,
    borderColor: APP_COLORS.primary,
  },
  presetText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: APP_COLORS.textSecondary,
  },
  presetTextActive: {
    color: '#FFFFFF',
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 10,
  },
  catRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: APP_COLORS.border,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  catDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  catName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: APP_COLORS.text,
  },
  catBag: {
    fontSize: 11,
    color: APP_COLORS.textMuted,
  },
  previewRow: {
    paddingVertical: 9,
    gap: 2,
  },
  previewWhen: {
    fontSize: 11.5,
    fontWeight: '700',
    color: APP_COLORS.primaryLight,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: APP_COLORS.text,
  },
  emptyPreview: {
    fontSize: 12.5,
    color: APP_COLORS.textMuted,
    paddingVertical: 8,
  },
  footerCard: {
    backgroundColor: APP_COLORS.primarySoft,
    borderRadius: 15,
    padding: 14,
    gap: 5,
  },
  footerTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: APP_COLORS.primary,
  },
  footerText: {
    fontSize: 11.5,
    color: APP_COLORS.textSecondary,
    lineHeight: 17,
  },
  sourceLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  sourceLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: APP_COLORS.primary,
  },
});
