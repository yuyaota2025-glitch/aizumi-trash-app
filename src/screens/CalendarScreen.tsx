import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CalendarUpdateCard } from '../components/CalendarUpdateCard';
import { CategoryDetailCard } from '../components/CategoryBadge';
import {
  formatDateKey,
  formatDisplayDate,
  getDaySchedule,
  getMonthKey,
  getMonthSchedules,
  getMonthlyChangeNotice,
  getRegisteredDateRange,
  isMonthRegistered,
  parseDateKey,
} from '../data/aizumiCalendar';
import { APP_COLORS, TRASH_CATEGORIES, TRASH_CATEGORY_ORDER } from '../theme/colors';
import { CalendarUpdateMeta, DaySchedule, TrashCategoryId } from '../types/trash';

interface CalendarScreenProps {
  today: Date;
  datasetVersion: number;
  selectedDateKey: string;
  displayedYear: number;
  displayedMonth: number;
  updateMeta: CalendarUpdateMeta;
  isCheckingUpdate: boolean;
  onCheckUpdates: () => void;
  onChangeMonth: (year: number, month: number) => void;
  onSelectDate: (dateKey: string) => void;
  onJumpToday: () => void;
}

const WEEKDAY_LABELS = ['日', '月', '火', '水', '木', '金', '土'];

function getDotColor(catId: TrashCategoryId): string {
  return TRASH_CATEGORIES[catId].color;
}

export function CalendarScreen({
  today,
  datasetVersion,
  selectedDateKey,
  displayedYear,
  displayedMonth,
  updateMeta,
  isCheckingUpdate,
  onCheckUpdates,
  onChangeMonth,
  onSelectDate,
  onJumpToday,
}: CalendarScreenProps) {
  const todayKey = formatDateKey(today);
  const monthSchedules = useMemo(
    () => getMonthSchedules(displayedYear, displayedMonth),
    [displayedYear, displayedMonth, datasetVersion]
  );
  const monthKey = getMonthKey(displayedYear, displayedMonth);
  const changeNotice = useMemo(
    () => getMonthlyChangeNotice(monthKey),
    [monthKey, datasetVersion]
  );
  const registeredMonth = useMemo(
    () => isMonthRegistered(displayedYear, displayedMonth),
    [displayedYear, displayedMonth, datasetVersion]
  );
  const rangeInfo = useMemo(() => getRegisteredDateRange(), [datasetVersion]);

  const selectedSchedule = useMemo(
    () => getDaySchedule(selectedDateKey),
    [selectedDateKey, datasetVersion]
  );

  const calendarCells = useMemo(() => {
    const firstDow = new Date(displayedYear, displayedMonth - 1, 1).getDay();
    const cells: Array<DaySchedule | null> = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (const sched of monthSchedules) cells.push(sched);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [displayedYear, displayedMonth, monthSchedules]);

  const goPrevMonth = () => {
    if (displayedMonth === 1) onChangeMonth(displayedYear - 1, 12);
    else onChangeMonth(displayedYear, displayedMonth - 1);
  };

  const goNextMonth = () => {
    if (displayedMonth === 12) onChangeMonth(displayedYear + 1, 1);
    else onChangeMonth(displayedYear, displayedMonth + 1);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 月ヘッダー */}
      <View style={styles.calendarCard}>
        <View style={styles.monthHeader}>
          <TouchableOpacity style={styles.navBtn} onPress={goPrevMonth}>
            <Ionicons name="chevron-back" size={20} color={APP_COLORS.primary} />
          </TouchableOpacity>

          <View style={styles.monthTitleWrap}>
            <Text style={styles.monthTitle}>
              {displayedYear}年 {displayedMonth}月
            </Text>
            <Text style={[styles.monthSub, !registeredMonth && { color: APP_COLORS.warning, fontWeight: '700' }]}>
              {registeredMonth ? '登録済みカレンダー' : 'カレンダー未登録'}
            </Text>
          </View>

          <View style={styles.rightControls}>
            <TouchableOpacity style={styles.todayBtn} onPress={onJumpToday}>
              <Text style={styles.todayBtnText}>今日</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navBtn} onPress={goNextMonth}>
              <Ionicons name="chevron-forward" size={20} color={APP_COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {changeNotice && (
          <View style={styles.monthNoticeBox}>
            <Ionicons name="warning" size={16} color={APP_COLORS.warning} />
            <Text style={styles.monthNoticeText}>{changeNotice}</Text>
          </View>
        )}

        {!registeredMonth && (
          <View style={{ marginBottom: 10 }}>
            <CalendarUpdateCard
              title={`${displayedYear}年${displayedMonth}月のカレンダーはありません`}
              description={`現在の登録期間：${rangeInfo.startKey} 〜 ${rangeInfo.endKey}。\n新しいカレンダーを検索してデータ更新できます。`}
              meta={updateMeta}
              isChecking={isCheckingUpdate}
              onPressUpdate={onCheckUpdates}
              variant="warning"
            />
          </View>
        )}

        {/* 曜日ヘッダー */}
        <View style={styles.weekdayRow}>
          {WEEKDAY_LABELS.map((label, idx) => (
            <View key={label} style={styles.weekdayCell}>
              <Text
                style={[
                  styles.weekdayText,
                  idx === 0 && { color: APP_COLORS.sunday },
                  idx === 6 && { color: APP_COLORS.saturday },
                ]}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>

        {/* 日付グリッド */}
        <View style={styles.grid}>
          {calendarCells.map((sched, index) => {
            if (!sched) {
              return <View key={`empty-${index}`} style={styles.dayCell} />;
            }

            const isToday = sched.dateKey === todayKey;
            const isSelected = sched.dateKey === selectedDateKey;
            const isHolidayOrSun = sched.dayOfWeek === 0 || Boolean(sched.holidayName);
            const displayDots = sched.categories.filter((c) => c !== 'paper');

            return (
              <TouchableOpacity
                key={sched.dateKey}
                style={[
                  styles.dayCell,
                  !sched.isRegistered && styles.dayCellUnregistered,
                  isToday && styles.dayCellToday,
                  isSelected && styles.dayCellSelected,
                ]}
                activeOpacity={0.7}
                onPress={() => onSelectDate(sched.dateKey)}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    !sched.isRegistered && { color: APP_COLORS.textMuted },
                    sched.isRegistered && isHolidayOrSun && { color: APP_COLORS.sunday },
                    sched.isRegistered &&
                      sched.dayOfWeek === 6 &&
                      !sched.holidayName && { color: APP_COLORS.saturday },
                    isSelected && { color: '#FFFFFF', fontWeight: '800' },
                  ]}
                >
                  {sched.day}
                </Text>

                {/* 種別カラードット */}
                <View style={styles.dotRow}>
                  {displayDots.map((catId) => (
                    <View
                      key={catId}
                      style={[
                        styles.catDot,
                        catId === 'bottle'
                          ? {
                              backgroundColor: '#FFFFFF',
                              borderWidth: 1.2,
                              borderColor: isSelected ? '#FFFFFF' : getDotColor(catId),
                            }
                          : { backgroundColor: isSelected ? '#FFFFFF' : getDotColor(catId) },
                      ]}
                    />
                  ))}
                </View>

                {/* 粗大受入・持込不可のミニラベル */}
                <View style={styles.flagRow}>
                  {sched.isBulkyHolidayOpen && (
                    <View
                      style={[
                        styles.flagChip,
                        { backgroundColor: isSelected ? '#FCD34D' : APP_COLORS.warningBg },
                      ]}
                    >
                      <Text style={styles.flagChipTextBulky}>粗</Text>
                    </View>
                  )}
                  {sched.isDropOffClosed && (
                    <View
                      style={[
                        styles.flagChip,
                        { backgroundColor: isSelected ? '#FCA5A5' : APP_COLORS.dangerBg },
                      ]}
                    >
                      <Text style={styles.flagChipTextClosed}>不可</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 選択日の詳細パネル */}
      <View style={styles.detailPanel}>
        <View style={styles.detailHeaderRow}>
          <Text style={styles.detailDateText}>
            {formatDisplayDate(parseDateKey(selectedSchedule.dateKey))}
          </Text>
          {selectedSchedule.holidayName && (
            <View style={styles.holidayPill}>
              <Text style={styles.holidayPillText}>{selectedSchedule.holidayName}</Text>
            </View>
          )}
        </View>

        {!selectedSchedule.isRegistered ? (
          <View style={styles.unregisteredDetailBox}>
            <Text style={styles.unregisteredDetailText}>
              この日のカレンダーデータはまだ登録されていません。
            </Text>
            <TouchableOpacity
              style={[styles.inlineUpdateBtn, isCheckingUpdate && { opacity: 0.7 }]}
              disabled={isCheckingUpdate}
              onPress={onCheckUpdates}
            >
              <Ionicons name="refresh" size={15} color="#FFFFFF" />
              <Text style={styles.inlineUpdateBtnText}>
                {isCheckingUpdate ? '検索中...' : 'カレンダーを更新'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {selectedSchedule.exceptionNote && (
              <View style={styles.exceptionBox}>
                <Ionicons name="alert-circle" size={16} color={APP_COLORS.warning} />
                <Text style={styles.exceptionText}>{selectedSchedule.exceptionNote}</Text>
              </View>
            )}

            {selectedSchedule.isBulkyHolidayOpen && (
              <View style={styles.exceptionBox}>
                <Ionicons name="construct" size={16} color={APP_COLORS.warning} />
                <Text style={styles.exceptionText}>
                  粗大ごみ休日受入日（{selectedSchedule.bulkyHolidayHours}）※粗大ごみ以外は持込みできません。
                </Text>
              </View>
            )}

            {selectedSchedule.isDropOffClosed && (
              <View style={styles.closedBox}>
                <Ionicons name="ban" size={16} color={APP_COLORS.danger} />
                <Text style={styles.closedText}>
                  西クリーンステーションへの持込み不可日です（通常の集積所収集はカレンダーどおり）。
                </Text>
              </View>
            )}

            {selectedSchedule.categories.length > 0 ? (
              <View style={{ gap: 8 }}>
                {selectedSchedule.categories.map((catId) => (
                  <CategoryDetailCard
                    key={catId}
                    categoryId={catId}
                    paperLabel={selectedSchedule.paperLabel}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.noCollectionBox}>
                <Text style={styles.noCollectionText}>この日のごみ収集はありません。</Text>
              </View>
            )}
          </>
        )}
      </View>

      {/* カレンダー凡例 */}
      <View style={styles.legendCard}>
        <Text style={styles.legendTitle}>指定ごみ袋・マーク凡例</Text>
        <View style={styles.legendGrid}>
          {TRASH_CATEGORY_ORDER.filter((c) => c !== 'paper').map((catId) => {
            const meta = TRASH_CATEGORIES[catId];
            return (
              <View key={catId} style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    catId === 'bottle'
                      ? { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: meta.color }
                      : { backgroundColor: meta.color },
                  ]}
                />
                <Text style={styles.legendText}>{meta.name}</Text>
              </View>
            );
          })}
          <View style={styles.legendItem}>
            <View style={[styles.flagChip, { backgroundColor: APP_COLORS.warningBg }]}>
              <Text style={styles.flagChipTextBulky}>粗</Text>
            </View>
            <Text style={styles.legendText}>粗大ごみ休日受入（9〜12時）</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.flagChip, { backgroundColor: APP_COLORS.dangerBg }]}>
              <Text style={styles.flagChipTextClosed}>不可</Text>
            </View>
            <Text style={styles.legendText}>クリーンステーション持込不可</Text>
          </View>
        </View>
        <Text style={styles.legendFootnote}>
          ※燃やせるごみの日（月・木）は古紙類も同時収集です。
        </Text>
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
    paddingBottom: 28,
    gap: 14,
  },
  calendarCard: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: APP_COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitleWrap: {
    alignItems: 'center',
    flex: 1,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  monthSub: {
    fontSize: 11,
    color: APP_COLORS.textSecondary,
    marginTop: 1,
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todayBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: APP_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  todayBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: APP_COLORS.primary,
  },
  monthNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: APP_COLORS.warningBg,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F3D27A',
  },
  monthNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3A06',
    lineHeight: 17,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: '700',
    color: APP_COLORS.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    minHeight: 54,
    alignItems: 'center',
    paddingTop: 5,
    paddingBottom: 4,
    borderRadius: 10,
    gap: 3,
  },
  dayCellUnregistered: {
    opacity: 0.65,
  },
  dayCellToday: {
    backgroundColor: APP_COLORS.primarySoft,
  },
  dayCellSelected: {
    backgroundColor: APP_COLORS.primary,
    opacity: 1,
  },
  dayNumber: {
    fontSize: 13.5,
    fontWeight: '700',
    color: APP_COLORS.text,
  },
  dotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 2.5,
    paddingHorizontal: 2,
    minHeight: 8,
  },
  catDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
  },
  flagRow: {
    flexDirection: 'row',
    gap: 2,
    minHeight: 13,
  },
  flagChip: {
    paddingHorizontal: 3.5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  flagChipTextBulky: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#92400E',
  },
  flagChipTextClosed: {
    fontSize: 8,
    fontWeight: '800',
    color: APP_COLORS.danger,
  },
  detailPanel: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    gap: 10,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailDateText: {
    fontSize: 17,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  holidayPill: {
    backgroundColor: APP_COLORS.dangerBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  holidayPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: APP_COLORS.danger,
  },
  unregisteredDetailBox: {
    backgroundColor: APP_COLORS.warningBg,
    borderRadius: 12,
    padding: 14,
    gap: 10,
    alignItems: 'flex-start',
  },
  unregisteredDetailText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3A06',
    lineHeight: 19,
  },
  inlineUpdateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: APP_COLORS.warning,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  inlineUpdateBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  exceptionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: APP_COLORS.warningBg,
    borderRadius: 10,
    padding: 10,
  },
  exceptionText: {
    flex: 1,
    fontSize: 12,
    color: '#7C3A06',
    lineHeight: 17,
    fontWeight: '600',
  },
  closedBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: APP_COLORS.dangerBg,
    borderRadius: 10,
    padding: 10,
  },
  closedText: {
    flex: 1,
    fontSize: 12,
    color: APP_COLORS.danger,
    lineHeight: 17,
    fontWeight: '600',
  },
  noCollectionBox: {
    backgroundColor: APP_COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  noCollectionText: {
    fontSize: 13.5,
    color: APP_COLORS.textSecondary,
  },
  legendCard: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    gap: 8,
  },
  legendTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: '44%',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11.5,
    color: APP_COLORS.textSecondary,
  },
  legendFootnote: {
    fontSize: 11,
    color: APP_COLORS.textMuted,
    marginTop: 2,
  },
});
