import { CalendarDataset, DiscoveredOfficialCalendar } from '../types/trash';

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 全角数字を半角数字に変換する */
export function toHalfWidthDigits(text: string): string {
  return text.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
}

function resolveUrl(href: string, baseUrl: string): string {
  if (/^https?:\/\//i.test(href)) return href;
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    if (href.startsWith('/')) {
      const originMatch = baseUrl.match(/^(https?:\/\/[^/]+)/i);
      if (originMatch) return `${originMatch[1]}${href}`;
    }
    const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl.replace(/[^/]*$/, '')}`;
    return `${cleanBase}${href}`;
  }
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * 藍住町公式「ごみカレンダー」一覧ページのHTMLから、
 * 南地区の最新年度カレンダー記事を検出する。
 */
export function parseOfficialListHtml(
  html: string,
  baseUrl: string = 'https://www.town.aizumi.lg.jp/category/zokusei/waste-disposal/'
): DiscoveredOfficialCalendar | null {
  const candidates: DiscoveredOfficialCalendar[] = [];
  const anchorRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;

  while ((match = anchorRe.exec(html)) !== null) {
    const rawHref = match[1];
    const title = stripTags(match[2]);
    const normalized = toHalfWidthDigits(title);

    if (!normalized.includes('南地区') || !normalized.includes('カレンダー')) {
      continue;
    }

    const reiwaMatch = normalized.match(/令和\s*(\d+)\s*年度/);
    if (!reiwaMatch) continue;

    const reiwaYear = Number(reiwaMatch[1]);
    if (!Number.isFinite(reiwaYear) || reiwaYear < 1 || reiwaYear > 99) continue;

    // 令和1年 = 2019年
    const fiscalYear = 2018 + reiwaYear;
    const pageUrl = resolveUrl(rawHref, baseUrl);

    // 同じ行付近にある公開日を拾う
    const surrounding = html.slice(match.index, Math.min(html.length, match.index + 280));
    const dateMatch = surrounding.match(/class=["']publish_date["'][^>]*>([^<]+)</i);
    const publishedDate = dateMatch ? stripTags(dateMatch[1]) : undefined;

    candidates.push({
      fiscalYear,
      reiwaYear,
      title,
      pageUrl,
      publishedDate,
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.fiscalYear - a.fiscalYear);
  return candidates[0];
}

/**
 * 藍住町公式の各年度詳細ページHTMLから、PDFの絶対URLを抽出する。
 */
export function parseOfficialDetailPdfUrl(html: string, pageUrl: string): string | undefined {
  const pdfRe = /<a\b[^>]*href=["']([^"']*\.pdf(?:\?[^"']*)?)["'][^>]*>/i;
  const match = html.match(pdfRe);
  if (!match) return undefined;
  return resolveUrl(match[1], pageUrl);
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === 'string');
}

function filterValidDateKeys(arr: string[]): string[] {
  return arr.filter((d) => DATE_KEY_RE.test(d));
}

function isRecordOfStrings(val: unknown): val is Record<string, string> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  return Object.values(val).every((v) => typeof v === 'string');
}

/**
 * 外部JSONから読み込んだ CalendarDataset を検証・正規化する。
 */
export function validateCalendarDataset(raw: unknown): CalendarDataset | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (
    typeof obj.fiscalYear !== 'number' ||
    !Number.isInteger(obj.fiscalYear) ||
    obj.fiscalYear < 2020 ||
    obj.fiscalYear > 2100
  ) {
    return null;
  }
  if (typeof obj.label !== 'string' || !obj.label.trim()) return null;
  if (typeof obj.startDate !== 'string' || !DATE_KEY_RE.test(obj.startDate)) return null;
  if (typeof obj.endDate !== 'string' || !DATE_KEY_RE.test(obj.endDate)) return null;
  if (obj.startDate > obj.endDate) return null;

  const petDates = isStringArray(obj.petDates) ? filterValidDateKeys(obj.petDates) : [];
  const plasticDates = isStringArray(obj.plasticDates) ? filterValidDateKeys(obj.plasticDates) : [];
  const bottleAndGlassDates = isStringArray(obj.bottleAndGlassDates)
    ? filterValidDateKeys(obj.bottleAndGlassDates)
    : [];
  const metalDates = isStringArray(obj.metalDates) ? filterValidDateKeys(obj.metalDates) : [];
  const canDates = isStringArray(obj.canDates) ? filterValidDateKeys(obj.canDates) : [];
  const burnableSkipDates = isStringArray(obj.burnableSkipDates)
    ? filterValidDateKeys(obj.burnableSkipDates)
    : [];
  const bulkyHolidayOpenDates = isStringArray(obj.bulkyHolidayOpenDates)
    ? filterValidDateKeys(obj.bulkyHolidayOpenDates)
    : [];
  const dropOffClosedDates = isStringArray(obj.dropOffClosedDates)
    ? filterValidDateKeys(obj.dropOffClosedDates)
    : [];

  return {
    id:
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `aizumi-minami-${obj.fiscalYear}`,
    fiscalYear: obj.fiscalYear,
    label: obj.label.trim(),
    areaName: typeof obj.areaName === 'string' ? obj.areaName : undefined,
    startDate: obj.startDate,
    endDate: obj.endDate,
    sourceUrl: typeof obj.sourceUrl === 'string' ? obj.sourceUrl : undefined,
    pdfUrl: typeof obj.pdfUrl === 'string' ? obj.pdfUrl : undefined,
    updatedAt:
      typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    petDates,
    plasticDates,
    bottleAndGlassDates,
    metalDates,
    canDates,
    burnableSkipDates,
    bulkyHolidayOpenDates,
    dropOffClosedDates,
    exceptionNotes: isRecordOfStrings(obj.exceptionNotes) ? obj.exceptionNotes : undefined,
    monthlyChangeNotices: isRecordOfStrings(obj.monthlyChangeNotices)
      ? obj.monthlyChangeNotices
      : undefined,
    holidayNames: isRecordOfStrings(obj.holidayNames) ? obj.holidayNames : undefined,
  };
}

/**
 * 単体の CalendarDataset JSON または { datasets: [...] } 形式の JSON をパースする。
 */
export function parseCalendarDatasetPayload(payload: unknown): CalendarDataset[] {
  if (!payload) return [];
  if (Array.isArray(payload)) {
    return payload
      .map((item) => validateCalendarDataset(item))
      .filter((item): item is CalendarDataset => item !== null);
  }
  if (typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.datasets)) {
      return obj.datasets
        .map((item) => validateCalendarDataset(item))
        .filter((item): item is CalendarDataset => item !== null);
    }
    const single = validateCalendarDataset(obj);
    return single ? [single] : [];
  }
  return [];
}
