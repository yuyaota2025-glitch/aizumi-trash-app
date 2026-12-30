import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CalendarUpdateCard } from '../components/CalendarUpdateCard';
import { CategoryChip, CategoryDetailCard } from '../components/CategoryBadge';
import {
  COLLECTION_DEADLINE_TIME,
  formatDateKey,
  formatDisplayDate,
  getDaySchedule,
  getDaysUntil,
  getLatestFiscalYearLabel,
  getNextBulkyHolidayOpen,
  getNextCollectionDay,
  getUpcomingSchedules,
  getUpcomingSpecialNotices,
  OFFICIAL_AREA_NAME,
  parseDateKey,
} from '../data/aizumiCalendar';
import { PermissionState } from '../services/notifications';
import { APP_COLORS } from '../theme/colors';
import { AppSettings, CalendarUpdateMeta } from '../types/trash';

interface HomeScreenProps {
  today: Date;
  datasetVersion: number;
  settings: AppSettings;
  permission: PermissionState;
  scheduledCount: number;
  updateMeta: CalendarUpdateMeta;
  isCheckingUpdate: boolean;
  onCheckUpdates: () => void;
  onSelectDateInCalendar: (dateKey: string) => void;
  onOpenSettings: () => void;
  onOpenPetLocations: () => void;
}

function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function HomeScreen({
  today,
  datasetVersion,
  settings,
  permission,
  scheduledCount,
  updateMeta,
  isCheckingUpdate,
  onCheckUpdates,
  onSelectDateInCalendar,
  onOpenSettings,
  onOpenPetLocations,
}: HomeScreenProps) {
  const todaySchedule = useMemo(() => getDaySchedule(today), [today, datasetVersion]);
  const tomorrowSchedule = useMemo(
    () => getDaySchedule(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)),
    [today, datasetVersion]
  );
  const nextCollection = useMemo(
    () => getNextCollectionDay(today, false),
    [today, datasetVersion]
  );
  const weekSchedules = useMemo(
    () => getUpcomingSchedules(today, 7),
    [today, datasetVersion]
  );
  const nextBulky = useMemo(
    () => getNextBulkyHolidayOpen(today),
    [today, datasetVersion]
  );
  const specialNotices = useMemo(
    () => getUpcomingSpecialNotices(today, 30),
    [today, datasetVersion]
  );
  const latestLabel = useMemo(() => getLatestFiscalYearLabel(), [datasetVersion]);
  const todayKey = formatDateKey(today);
  const hasUnregisteredUpcoming = weekSchedules.some((s) => !s.isRegistered);

  const reminderSummary = useMemo(() => {
    const parts: string[] = [];
    if (settings.nightReminderEnabled) {
      parts.push(`前日 ${formatTime(settings.nightReminderTime.hour, settings.nightReminderTime.minute)}`);
    }
    if (settings.morningReminderEnabled) {
      parts.push(`当日 ${formatTime(settings.morningReminderTime.hour, settings.morningReminderTime.minute)}`);
    }
    return parts.length > 0 ? parts.join(' / ') : 'オフ';
  }, [settings]);

  const nextDaysAway = nextCollection ? getDaysUntil(today, nextCollection.dateKey) : null;
  const nextBadgeText =
    nextDaysAway === 1 ? '明日' : nextDaysAway !== null ? `あと${nextDaysAway}日` : '';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* ヘッダーヒーロー */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.areaPill}>
            <Ionicons name="location" size={13} color={APP_COLORS.primary} />
            <Text style={styles.areaPillText}>{OFFICIAL_AREA_NAME}</Text>
          </View>
          <Text style={styles.deadlineBadge}>{COLLECTION_DEADLINE_TIME}まで</Text>
        </View>
        <Text style={styles.heroDate}>{formatDisplayDate(today)}</Text>
        <Text style={styles.heroSub}>
          {todaySchedule.holidayName ? `${todaySchedule.holidayName} ・ ` : ''}
          {latestLabel}
        </Text>
      </View>

      {/* 未登録期間に入っている場合は更新ボタンを表示 */}
      {(!todaySchedule.isRegistered || hasUnregisteredUpcoming) && (
        <CalendarUpdateCard
          title={
            !todaySchedule.isRegistered
              ? 'この日のカレンダーは未登録です'
              : 'もうすぐカレンダー未登録の期間になります'
          }
          description="2027年4月以降など未登録の期間は収集予定を表示・通知しません。ボタンを押して新しいカレンダーを検索できます。"
          meta={updateMeta}
          isChecking={isCheckingUpdate}
          onPressUpdate={onCheckUpdates}
          variant="warning"
        />
      )}

      {/* 通知ステータスバー */}
      <TouchableOpacity
        style={styles.reminderBar}
        activeOpacity={0.8}
        onPress={onOpenSettings}
      >
        <View style={styles.reminderLeft}>
          <View
            style={[
              styles.reminderIconWrap,
              {
                backgroundColor:
                  permission === 'granted' && reminderSummary !== 'オフ'
                    ? APP_COLORS.accentSoft
                    : APP_COLORS.primarySoft,
              },
            ]}
          >
            <Ionicons
              name={
                reminderSummary === 'オフ' ? 'notifications-off-outline' : 'notifications-outline'
              }
              size={18}
              color={
                permission === 'granted' && reminderSummary !== 'オフ'
                  ? APP_COLORS.accent
                  : APP_COLORS.primary
              }
            />
          </View>
          <View style={styles.reminderTextWrap}>
            <Text style={styles.reminderTitle}>通知：{reminderSummary}</Text>
            <Text style={styles.reminderSub}>
              {Platform.OS === 'web'
                ? 'タップして標準カレンダー(.ics)登録・時刻設定'
                : permission === 'granted'
                ? `${scheduledCount}件のリマインダーを予約中`
                : 'タップして通知設定・権限を確認'}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={APP_COLORS.textMuted} />
      </TouchableOpacity>

      {/* 今日の収集 */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>今日の収集</Text>
          <TouchableOpacity onPress={() => onSelectDateInCalendar(todayKey)}>
            <Text style={styles.linkText}>カレンダーで見る</Text>
          </TouchableOpacity>
        </View>

        {!todaySchedule.isRegistered ? (
          <View style={styles.emptyTodayBox}>
            <Ionicons name="calendar-clear-outline" size={26} color={APP_COLORS.warning} />
            <View style={{ flex: 1 }}>
              <Text style={styles.emptyTodayTitle}>カレンダー未登録です</Text>
              <Text style={styles.emptyTodaySub}>
                上の「カレンダーを更新」ボタンから新しいカレンダーを確認してください。
              </Text>
            </View>
          </View>
        ) : todaySchedule.categories.length > 0 ? (
          <View style={styles.cardStack}>
            {todaySchedule.categories.map((catId) => (
              <CategoryDetailCard
                key={catId}
                categoryId={catId}
                paperLabel={todaySchedule.paperLabel}
              />
            ))}
            {todaySchedule.categories.includes('pet') && (
              <TouchableOpacity
                style={styles.inlineActionRow}
                onPress={onOpenPetLocations}
              >
                <Ionicons name="map-outline" size={16} color={APP_COLORS.accent} />
                <Text style={styles.inlineActionText}>ペットボトル回収箱の設置場所を確認</Text>
                <Ionicons name="chevron-forward" size={15} color={APP_COLORS.accent} />
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.emptyTodayBox}>
            <Ionicons name="checkmark-circle-outline" size={26} color={APP_COLORS.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.emptyTodayTitle}>本日のごみ収集はありません</Text>
              <Text style={styles.emptyTodaySub}>
                {todaySchedule.exceptionNote ?? '次の収集日に向けて分別・準備をしておきましょう。'}
              </Text>
            </View>
          </View>
        )}

        {todaySchedule.isBulkyHolidayOpen && (
          <View style={styles.bulkyInlineBanner}>
            <Ionicons name="construct-outline" size={17} color={APP_COLORS.warning} />
            <Text style={styles.bulkyInlineText}>
              今日は西クリーンステーションの粗大ごみ休日受入日（{todaySchedule.bulkyHolidayHours}）です。粗大ごみ以外は持込不可。
            </Text>
          </View>
        )}
        {todaySchedule.isDropOffClosed && (
          <View style={styles.closedInlineBanner}>
            <Ionicons name="ban-outline" size={17} color={APP_COLORS.danger} />
            <Text style={styles.closedInlineText}>
              本日は西クリーンステーションへの直接持込みができません。
            </Text>
          </View>
        )}
      </View>

      {/* 次回の収集 */}
      {nextCollection && (
        <TouchableOpacity
          style={styles.nextCard}
          activeOpacity={0.85}
          onPress={() => onSelectDateInCalendar(nextCollection.dateKey)}
        >
          <View style={styles.nextHeader}>
            <View style={styles.nextLabelRow}>
              <View style={styles.nextCountdownBadge}>
                <Text style={styles.nextCountdownText}>{nextBadgeText}</Text>
              </View>
              <Text style={styles.nextDateText}>
                {formatDisplayDate(parseDateKey(nextCollection.dateKey))}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={APP_COLORS.textMuted} />
          </View>
          <View style={styles.chipWrap}>
            {nextCollection.categories.map((catId) => (
              <CategoryChip
                key={catId}
                categoryId={catId}
                paperLabel={nextCollection.paperLabel}
              />
            ))}
          </View>
          {nextCollection.dateKey === tomorrowSchedule.dateKey &&
            tomorrowSchedule.exceptionNote && (
              <Text style={styles.nextExceptionText}>{tomorrowSchedule.exceptionNote}</Text>
            )}
        </TouchableOpacity>
      )}

      {/* 今後7日間の予定 */}
      <View style={styles.sectionCard}>
        <Text style={[styles.sectionTitle, { marginBottom: 10 }]}>今後7日間のスケジュール</Text>
        {weekSchedules.map((sched, index) => {
          const isToday = index === 0;
          const dateObj = parseDateKey(sched.dateKey);
          const weekdayColor =
            sched.dayOfWeek === 0
              ? APP_COLORS.sunday
              : sched.dayOfWeek === 6
              ? APP_COLORS.saturday
              : APP_COLORS.text;

          return (
            <TouchableOpacity
              key={sched.dateKey}
              style={[
                styles.weekRow,
                index < weekSchedules.length - 1 && styles.weekRowBorder,
                isToday && styles.weekRowToday,
              ]}
              activeOpacity={0.75}
              onPress={() => onSelectDateInCalendar(sched.dateKey)}
            >
              <View style={styles.weekDateCol}>
                <Text style={[styles.weekDateText, { color: weekdayColor }]}>
                  {dateObj.getMonth() + 1}/{dateObj.getDate()}（
                  {['日', '月', '火', '水', '木', '金', '土'][sched.dayOfWeek]}）
                </Text>
                {isToday ? (
                  <Text style={styles.weekTodayTag}>今日</Text>
                ) : index === 1 ? (
                  <Text style={styles.weekTomorrowTag}>明日</Text>
                ) : sched.holidayName ? (
                  <Text style={styles.weekHolidayTag} numberOfLines={1}>
                    {sched.holidayName}
                  </Text>
                ) : null}
              </View>
              <View style={styles.weekChipsCol}>
                {!sched.isRegistered ? (
                  <Text style={styles.weekUnregisteredText}>カレンダー未登録</Text>
                ) : sched.categories.length > 0 ? (
                  sched.categories.map((catId) => (
                    <CategoryChip key={catId} categoryId={catId} compact />
                  ))
                ) : (
                  <Text style={styles.weekNoneText}>収集なし</Text>
                )}
                {sched.isBulkyHolidayOpen && (
                  <View style={styles.miniBulkyTag}>
                    <Text style={styles.miniBulkyTagText}>粗大受入</Text>
                  </View>
                )}
                {sched.isDropOffClosed && (
                  <View style={styles.miniClosedTag}>
                    <Text style={styles.miniClosedTagText}>持込不可</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 次回の粗大ごみ休日受入日 */}
      {nextBulky && (
        <TouchableOpacity
          style={styles.bulkyCard}
          activeOpacity={0.85}
          onPress={() => onSelectDateInCalendar(nextBulky.dateKey)}
        >
          <View style={styles.bulkyCardHeader}>
            <View style={styles.bulkyIconWrap}>
              <Ionicons name="construct" size={18} color={APP_COLORS.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bulkyCardTitle}>次回の粗大ごみ休日受入日</Text>
              <Text style={styles.bulkyCardDate}>
                {formatDisplayDate(parseDateKey(nextBulky.dateKey))}　{nextBulky.bulkyHolidayHours}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={APP_COLORS.warning} />
          </View>
          <Text style={styles.bulkyCardNote}>
            西クリーンステーション（本人確認書類が必要・粗大ごみ以外は持込不可）
          </Text>
        </TouchableOpacity>
      )}

      {/* 直近の変更・年末年始お知らせ */}
      {specialNotices.length > 0 && (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>変更・休み・注意事項</Text>
            <Ionicons name="information-circle-outline" size={18} color={APP_COLORS.warning} />
          </View>
          <View style={{ gap: 8 }}>
            {specialNotices.slice(0, 5).map((item) => (
              <TouchableOpacity
                key={item.dateKey}
                style={styles.noticeRow}
                onPress={() => onSelectDateInCalendar(item.dateKey)}
              >
                <Text style={styles.noticeDate}>
                  {formatDisplayDate(parseDateKey(item.dateKey))}
                </Text>
                <Text style={styles.noticeBody}>
                  {item.exceptionNote ?? '西クリーンステーションへの持込みができません。'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* 登録期間内のときも下部にカレンダー更新ボタンを表示 */}
      {todaySchedule.isRegistered && !hasUnregisteredUpcoming && (
        <CalendarUpdateCard
          title="最新カレンダーの確認"
          description="新しい年度のカレンダーが藍住町公式サイトに公開されたか確認できます。"
          meta={updateMeta}
          isChecking={isCheckingUpdate}
          onPressUpdate={onCheckUpdates}
          variant="neutral"
          compact
        />
      )}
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
    paddingBottom: 28,
    gap: 14,
  },
  heroCard: {
    backgroundColor: APP_COLORS.primary,
    borderRadius: 20,
    padding: 18,
    gap: 6,
    shadowColor: '#0F2540',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  areaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 4,
  },
  areaPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: APP_COLORS.primary,
  },
  deadlineBadge: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFE08A',
  },
  heroDate: {
    fontSize: 27,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
    letterSpacing: 0.3,
  },
  heroSub: {
    fontSize: 12,
    color: '#C7D6E8',
  },
  reminderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  reminderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  reminderIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderTextWrap: {
    flex: 1,
    gap: 2,
  },
  reminderTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: APP_COLORS.text,
  },
  reminderSub: {
    fontSize: 11.5,
    color: APP_COLORS.textSecondary,
  },
  sectionCard: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: APP_COLORS.primaryLight,
  },
  cardStack: {
    gap: 10,
  },
  inlineActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  inlineActionText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: APP_COLORS.accent,
  },
  emptyTodayBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: APP_COLORS.surfaceMuted,
    borderRadius: 14,
    padding: 14,
  },
  emptyTodayTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: APP_COLORS.text,
    marginBottom: 2,
  },
  emptyTodaySub: {
    fontSize: 12,
    color: APP_COLORS.textSecondary,
    lineHeight: 17,
  },
  bulkyInlineBanner: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: APP_COLORS.warningBg,
  },
  bulkyInlineText: {
    flex: 1,
    fontSize: 12,
    color: '#7C3A06',
    lineHeight: 17,
  },
  closedInlineBanner: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: APP_COLORS.dangerBg,
  },
  closedInlineText: {
    flex: 1,
    fontSize: 12,
    color: APP_COLORS.danger,
    lineHeight: 17,
  },
  nextCard: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: APP_COLORS.primaryLight,
    gap: 10,
  },
  nextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nextLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nextCountdownBadge: {
    backgroundColor: APP_COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  nextCountdownText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  nextDateText: {
    fontSize: 16,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nextExceptionText: {
    fontSize: 12,
    color: APP_COLORS.warning,
    fontWeight: '600',
    lineHeight: 17,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 10,
    gap: 8,
  },
  weekRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: APP_COLORS.border,
  },
  weekRowToday: {
    backgroundColor: APP_COLORS.primarySoft,
  },
  weekDateCol: {
    width: 98,
    gap: 2,
  },
  weekDateText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  weekTodayTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: APP_COLORS.primary,
  },
  weekTomorrowTag: {
    fontSize: 10.5,
    fontWeight: '700',
    color: APP_COLORS.accent,
  },
  weekHolidayTag: {
    fontSize: 10,
    color: APP_COLORS.sunday,
    fontWeight: '600',
  },
  weekChipsCol: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    alignItems: 'center',
  },
  weekNoneText: {
    fontSize: 12,
    color: APP_COLORS.textMuted,
  },
  weekUnregisteredText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: APP_COLORS.warning,
  },
  miniBulkyTag: {
    backgroundColor: APP_COLORS.warningBg,
    borderColor: APP_COLORS.warningBorder,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  miniBulkyTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: APP_COLORS.warning,
  },
  miniClosedTag: {
    backgroundColor: APP_COLORS.dangerBg,
    borderColor: APP_COLORS.dangerBorder,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  miniClosedTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: APP_COLORS.danger,
  },
  bulkyCard: {
    backgroundColor: APP_COLORS.warningBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F3D27A',
    gap: 6,
  },
  bulkyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bulkyIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulkyCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: APP_COLORS.warning,
  },
  bulkyCardDate: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#5B2B04',
  },
  bulkyCardNote: {
    fontSize: 11.5,
    color: '#7C3A06',
    lineHeight: 16,
  },
  noticeRow: {
    backgroundColor: APP_COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 10,
    gap: 2,
  },
  noticeDate: {
    fontSize: 12,
    fontWeight: '800',
    color: APP_COLORS.primary,
  },
  noticeBody: {
    fontSize: 12,
    color: APP_COLORS.textSecondary,
    lineHeight: 17,
  },
});
