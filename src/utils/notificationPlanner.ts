import { addDays, formatDisplayDate, getDaySchedule, parseDateKey } from '../data/aizumiCalendar';
import { TRASH_CATEGORIES } from '../theme/colors';
import { AppSettings, TrashCategoryId } from '../types/trash';

export interface PlannedNotification {
  id: string;
  fireAt: Date;
  targetDateKey: string;
  kind: 'night' | 'morning';
  title: string;
  body: string;
  categories: TrashCategoryId[];
  includesBulkyOpen: boolean;
}

// iOS のローカル通知上限（64件）を超えないよう安全に56件までスケジュール
export const MAX_SCHEDULED_NOTIFICATIONS = 56;
export const LOOKAHEAD_DAYS = 45;

export function buildNotificationContent(
  kind: 'night' | 'morning',
  targetDateKey: string,
  filteredCategories: TrashCategoryId[],
  paperLabel: string | undefined,
  includesBulkyOpen: boolean,
  isDropOffClosed: boolean
): { title: string; body: string } {
  const dateObj = parseDateKey(targetDateKey);
  const dateText = formatDisplayDate(dateObj);
  const dayLabel = kind === 'night' ? '明日' : '今日';

  const parts: string[] = [];
  if (filteredCategories.length > 0) {
    const names = filteredCategories.map((c) => {
      if (c === 'paper' && paperLabel) {
        return `古紙類(${paperLabel})`;
      }
      return TRASH_CATEGORIES[c].name;
    });
    parts.push(names.join('・'));
  }

  let title = '';
  if (filteredCategories.length > 0 && includesBulkyOpen) {
    title = `【${dayLabel} ${dateText}】ごみ収集＋粗大ごみ休日受入`;
  } else if (filteredCategories.length > 0) {
    title = `【${dayLabel} ${dateText}】${parts.join('・')}`;
  } else {
    title = `【${dayLabel} ${dateText}】粗大ごみ休日受入日`;
  }

  const lines: string[] = [];
  if (filteredCategories.length > 0) {
    lines.push(
      kind === 'night'
        ? `明日は「${parts.join('・')}」の日です。朝8時30分までに出しましょう。`
        : `今日は「${parts.join('・')}」の日です。朝8時30分までに出してください。`
    );
    if (filteredCategories.includes('pet')) {
      lines.push('※ペットボトルは拠点の回収箱へ（集積所不可）。');
    }
  }
  if (includesBulkyOpen) {
    lines.push('西クリーンステーション 粗大ごみ休日受入（9:00〜12:00・粗大ごみ以外持込不可）。');
  }
  if (isDropOffClosed) {
    lines.push('※西クリーンステーションは持込み不可日です。');
  }

  return {
    title,
    body: lines.join('\n'),
  };
}

export function planUpcomingNotifications(
  settings: AppSettings,
  now: Date = new Date(),
  maxCount: number = MAX_SCHEDULED_NOTIFICATIONS
): PlannedNotification[] {
  if (!settings.nightReminderEnabled && !settings.morningReminderEnabled) {
    return [];
  }

  const planned: PlannedNotification[] = [];

  for (let offset = 0; offset <= LOOKAHEAD_DAYS; offset++) {
    const targetDate = addDays(now, offset);
    const sched = getDaySchedule(targetDate);
    if (!sched.isRegistered) {
      continue;
    }
    const filteredCategories = sched.categories.filter((c) => settings.enabledCategories[c]);
    const includesBulkyOpen = settings.bulkyReminderEnabled && sched.isBulkyHolidayOpen;

    if (filteredCategories.length === 0 && !includesBulkyOpen) {
      continue;
    }

    if (settings.nightReminderEnabled) {
      const prevDate = addDays(targetDate, -1);
      const fireAt = new Date(
        prevDate.getFullYear(),
        prevDate.getMonth(),
        prevDate.getDate(),
        settings.nightReminderTime.hour,
        settings.nightReminderTime.minute,
        0,
        0
      );
      if (fireAt.getTime() > now.getTime() + 10_000) {
        const content = buildNotificationContent(
          'night',
          sched.dateKey,
          filteredCategories,
          sched.paperLabel,
          includesBulkyOpen,
          sched.isDropOffClosed
        );
        planned.push({
          id: `night-${sched.dateKey}`,
          fireAt,
          targetDateKey: sched.dateKey,
          kind: 'night',
          title: content.title,
          body: content.body,
          categories: filteredCategories,
          includesBulkyOpen,
        });
      }
    }

    if (settings.morningReminderEnabled) {
      const fireAt = new Date(
        targetDate.getFullYear(),
        targetDate.getMonth(),
        targetDate.getDate(),
        settings.morningReminderTime.hour,
        settings.morningReminderTime.minute,
        0,
        0
      );
      if (fireAt.getTime() > now.getTime() + 10_000) {
        const content = buildNotificationContent(
          'morning',
          sched.dateKey,
          filteredCategories,
          sched.paperLabel,
          includesBulkyOpen,
          sched.isDropOffClosed
        );
        planned.push({
          id: `morning-${sched.dateKey}`,
          fireAt,
          targetDateKey: sched.dateKey,
          kind: 'morning',
          title: content.title,
          body: content.body,
          categories: filteredCategories,
          includesBulkyOpen,
        });
      }
    }
  }

  planned.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
  return planned.slice(0, maxCount);
}
