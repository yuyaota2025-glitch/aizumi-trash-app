import {
  getDaySchedule,
  getRegisteredDatasets,
  OFFICIAL_AREA_NAME,
  pad2,
  parseDateKey,
  addDays,
  formatDateKey,
} from '../data/aizumiCalendar';
import { TRASH_CATEGORIES } from '../theme/colors';
import { AppSettings } from '../types/trash';

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function toIcsDate(dateKey: string): string {
  return dateKey.replace(/-/g, '');
}

function toIcsTimestamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

/**
 * 終日イベント (DTSTART;VALUE=DATE の 00:00) を基準とした RFC 5545 の TRIGGER 文字列を生成する。
 * 例: 前日 20:00 → "-PT4H" / 当日 07:00 → "PT7H" / 当日 06:30 → "PT6H30M"
 */
export function buildRelativeTrigger(
  dayOffsetFromEvent: -1 | 0,
  hour: number,
  minute: number
): string {
  const totalMinutes = dayOffsetFromEvent * 1440 + hour * 60 + minute;
  if (totalMinutes === 0) return 'PT0M';
  const sign = totalMinutes < 0 ? '-' : '';
  const abs = Math.abs(totalMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  let duration = 'P';
  duration += 'T';
  if (h > 0) duration += `${h}H`;
  if (m > 0) duration += `${m}M`;
  return `${sign}${duration}`;
}

export interface IcsExportResult {
  icsContent: string;
  eventCount: number;
  filename: string;
  rangeLabel: string;
}

/**
 * 登録済み全カレンダー日程を、設定された通知時刻（前日夜・当日朝）付きの
 * RFC 5545 準拠 iCalendar (.ics) 文字列として生成する。
 */
export function generateCalendarIcs(
  settings: AppSettings,
  now: Date = new Date()
): IcsExportResult {
  const datasets = getRegisteredDatasets();
  const dtStamp = toIcsTimestamp(now);
  const seenDates = new Set<string>();
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AizumiTrashApp//MinamiDistrict//JA',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText('藍住町南地区 ごみ収集')}`,
    'X-WR-TIMEZONE:Asia/Tokyo',
  ];

  let eventCount = 0;

  for (const ds of datasets) {
    let cursor = parseDateKey(ds.startDate);
    const endDate = parseDateKey(ds.endDate);

    while (cursor.getTime() <= endDate.getTime()) {
      const dateKey = formatDateKey(cursor);
      cursor = addDays(cursor, 1);

      if (seenDates.has(dateKey)) continue;
      seenDates.add(dateKey);

      const sched = getDaySchedule(dateKey);
      if (!sched.isRegistered) continue;

      const filteredCategories = sched.categories.filter(
        (c) => settings.enabledCategories[c]
      );
      const includesBulkyOpen =
        settings.bulkyReminderEnabled && sched.isBulkyHolidayOpen;

      if (filteredCategories.length === 0 && !includesBulkyOpen) continue;

      const nextDateKey = formatDateKey(addDays(parseDateKey(dateKey), 1));
      const summaryParts: string[] = [];
      const descLines: string[] = [`【${OFFICIAL_AREA_NAME}】朝8時30分までに出してください。`];

      if (filteredCategories.length > 0) {
        const names = filteredCategories.map((c) => {
          if (c === 'paper' && sched.paperLabel) {
            return `古紙(${sched.paperLabel})`;
          }
          return TRASH_CATEGORIES[c].shortName;
        });
        summaryParts.push(names.join('・'));

        for (const catId of filteredCategories) {
          const meta = TRASH_CATEGORIES[catId];
          if (catId === 'paper' && sched.paperLabel) {
            descLines.push(`・古紙類：${sched.paperLabel}（${meta.bagLabel}）`);
          } else {
            descLines.push(`・${meta.name}：${meta.bagLabel}`);
          }
        }
        if (filteredCategories.includes('pet')) {
          descLines.push('※ペットボトルは拠点の回収箱へ（集積所不可）。');
        }
      }

      if (includesBulkyOpen) {
        summaryParts.push('粗大ごみ休日受入');
        descLines.push(
          `・粗大ごみ休日受入：${sched.bulkyHolidayHours ?? '9:00〜12:00'}（西クリーンステーション・粗大ごみ以外持込不可）`
        );
      }

      if (sched.isDropOffClosed) {
        descLines.push('※西クリーンステーションは持込み不可日です。');
      }
      if (sched.exceptionNote) {
        descLines.push(sched.exceptionNote);
      }

      const summary = `【ごみ】${summaryParts.join('／')}`;
      const uid = `aizumi-minami-${dateKey}@aizumi-trash-app`;

      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${uid}`);
      lines.push(`DTSTAMP:${dtStamp}`);
      lines.push(`DTSTART;VALUE=DATE:${toIcsDate(dateKey)}`);
      lines.push(`DTEND;VALUE=DATE:${toIcsDate(nextDateKey)}`);
      lines.push(`SUMMARY:${escapeIcsText(summary)}`);
      lines.push(`DESCRIPTION:${escapeIcsText(descLines.join('\n'))}`);
      lines.push('TRANSP:TRANSPARENT');

      if (settings.nightReminderEnabled) {
        const trigger = buildRelativeTrigger(
          -1,
          settings.nightReminderTime.hour,
          settings.nightReminderTime.minute
        );
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${escapeIcsText(`【明日】${summary}`)}`);
        lines.push(`TRIGGER:${trigger}`);
        lines.push('END:VALARM');
      }

      if (settings.morningReminderEnabled) {
        const trigger = buildRelativeTrigger(
          0,
          settings.morningReminderTime.hour,
          settings.morningReminderTime.minute
        );
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${escapeIcsText(`【今日】${summary}`)}`);
        lines.push(`TRIGGER:${trigger}`);
        lines.push('END:VALARM');
      }

      lines.push('END:VEVENT');
      eventCount += 1;
    }
  }

  lines.push('END:VCALENDAR');

  const first = datasets[0];
  const last = datasets[datasets.length - 1];
  const rangeLabel = first && last ? `${first.startDate}〜${last.endDate}` : '';
  const filename = `aizumi-minami-trash-${last?.fiscalYear ?? '2026'}.ics`;

  return {
    icsContent: lines.join('\r\n') + '\r\n',
    eventCount,
    filename,
    rangeLabel,
  };
}
