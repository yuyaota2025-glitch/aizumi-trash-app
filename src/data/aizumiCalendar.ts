import { CalendarDataset, DaySchedule, PaperSubtype, TrashCategoryId } from '../types/trash';

/**
 * 徳島県板野郡藍住町 南地区 令和8年度（2026年4月1日〜2027年3月31日）
 * 出典：藍住町公式「令和8年度 ごみ収集カレンダー（南地区）」PDF
 * https://www.town.aizumi.lg.jp/docs/2026031000022/
 */
export const OFFICIAL_FISCAL_YEAR_LABEL = '令和8年度（2026年4月〜2027年3月）';
export const OFFICIAL_AREA_NAME = '徳島県板野郡藍住町 南地区';
export const OFFICIAL_LIST_URL = 'https://www.town.aizumi.lg.jp/category/zokusei/waste-disposal/';
export const OFFICIAL_CALENDAR_URL = 'https://www.town.aizumi.lg.jp/docs/2026031000022/';
export const OFFICIAL_PDF_URL = 'https://www.town.aizumi.lg.jp/docs/2026031000022/file_contents/2026.pdf';
export const OFFICIAL_START_KEY = '2026-04-01';
export const OFFICIAL_END_KEY = '2027-03-31';
export const BUILTIN_FISCAL_YEAR = 2026; // 令和8年度

export const COLLECTION_DEADLINE_TIME = '朝8時30分';

export const CONTACT_INFO = {
  westCleanName: '西クリーンステーション',
  westCleanPhone: '088-692-7411',
  envDivisionName: '藍住町 生活環境課',
  envDivisionPhone: '088-637-3116',
  weekdayHours: '9:00〜16:00（祝日除く・平日）',
  holidayHours: '9:00〜12:00（粗大ごみ休日受入日）',
};

const BUILTIN_DATASET: CalendarDataset = {
  id: 'aizumi-minami-r8-2026',
  fiscalYear: 2026,
  label: OFFICIAL_FISCAL_YEAR_LABEL,
  areaName: OFFICIAL_AREA_NAME,
  startDate: OFFICIAL_START_KEY,
  endDate: OFFICIAL_END_KEY,
  sourceUrl: OFFICIAL_CALENDAR_URL,
  pdfUrl: OFFICIAL_PDF_URL,
  petDates: [
    '2026-04-08', '2026-04-22',
    '2026-05-06', '2026-05-20',
    '2026-06-03', '2026-06-17',
    '2026-07-01', '2026-07-15', '2026-07-29',
    '2026-08-12', '2026-08-26',
    '2026-09-09', '2026-09-23',
    '2026-10-07', '2026-10-21',
    '2026-11-04', '2026-11-18',
    '2026-12-02', '2026-12-16',
    '2027-01-06', '2027-01-20',
    '2027-02-03', '2027-02-17',
    '2027-03-03', '2027-03-17', '2027-03-31',
  ],
  plasticDates: [
    '2026-04-01', '2026-04-08', '2026-04-15', '2026-04-29',
    '2026-05-06', '2026-05-13', '2026-05-20',
    '2026-06-03', '2026-06-10', '2026-06-17',
    '2026-07-01', '2026-07-08', '2026-07-15', '2026-07-29',
    '2026-08-05', '2026-08-12', '2026-08-19',
    '2026-09-02', '2026-09-09', '2026-09-23', '2026-09-30', // 9月変更反映
    '2026-10-07', '2026-10-14', '2026-10-21',
    '2026-11-04', '2026-11-11', '2026-11-18',
    '2026-12-02', '2026-12-09', '2026-12-23', // 12月変更反映
    '2027-01-06', '2027-01-13', '2027-01-20',
    '2027-02-03', '2027-02-10', '2027-02-17',
    '2027-03-03', '2027-03-10', '2027-03-17', '2027-03-31',
  ],
  bottleAndGlassDates: [
    '2026-04-15',
    '2026-05-20',
    '2026-06-17',
    '2026-07-15',
    '2026-08-19',
    '2026-09-09', // 9月変更：第3→第2水曜
    '2026-10-21',
    '2026-11-18',
    '2026-12-09', // 12月変更：第3→第2水曜
    '2027-01-20',
    '2027-02-17',
    '2027-03-17',
  ],
  metalDates: [
    '2026-04-03',
    '2026-05-01',
    '2026-06-05',
    '2026-07-03',
    '2026-08-07',
    '2026-09-04',
    '2026-10-02',
    '2026-11-06',
    '2026-12-04',
    '2027-01-15', // 1月変更：第1→第3金曜
    '2027-02-05',
    '2027-03-05',
  ],
  canDates: [
    '2026-04-17',
    '2026-05-15',
    '2026-06-19',
    '2026-07-17',
    '2026-08-21',
    '2026-09-18',
    '2026-10-16',
    '2026-11-20',
    '2026-12-18',
    '2027-01-22', // 1月変更：第3→第4金曜
    '2027-02-19',
    '2027-03-19',
  ],
  // 燃やせるごみ＋古紙類の収集休み（月・木曜日のうち公式PDFで白背景の日）
  burnableSkipDates: [
    '2026-12-31', // 年末休み
    '2027-02-11', // 建国記念の日（PDF上白背景・収集なし）
  ],
  // 粗大ごみ休日受入日（9:00〜12:00・粗大ごみ以外は持込不可）
  bulkyHolidayOpenDates: [
    '2026-04-18',
    '2026-05-04', '2026-05-16',
    '2026-06-20',
    '2026-07-18', '2026-07-20',
    '2026-08-11', '2026-08-15',
    '2026-09-19', '2026-09-21',
    '2026-10-12', '2026-10-17',
    '2026-11-03', '2026-11-21', '2026-11-23',
    '2026-12-19', '2026-12-29',
    '2027-01-11', '2027-01-16',
    '2027-02-20', '2027-02-23',
    '2027-03-20', '2027-03-22',
  ],
  // 西クリーンステーションへの持込み不可日（通常の集積所収集はカレンダーどおり実施）
  dropOffClosedDates: [
    '2026-04-29',
    '2026-05-05',
    '2026-05-06',
    '2026-09-22',
    '2026-09-23',
  ],
  exceptionNotes: {
    '2026-09-09': '【収集日変更】9月はビン・ガラス類・陶器類が第2水曜日に変更されています。',
    '2026-09-16': '【収集日変更】9月はビン・ガラス類・陶器類が9月9日に前倒しされています。',
    '2026-09-23': '【収集日変更】9月はプラスチック・ビニール類などが第4水曜日に変更されています（西クリーンステーション持込不可）。',
    '2026-12-09': '【収集日変更】12月はビン・ガラス類・陶器類が第2水曜日に変更されています。',
    '2026-12-16': '【収集日変更】12月はビン・ガラス類・陶器類が12月9日、プラが12月23日に変更されています。',
    '2026-12-23': '【収集日変更】12月はプラスチック・ビニール類などが第4水曜日に変更されています。',
    '2026-12-28': '年内最後の燃やせるごみ収集日です。',
    '2026-12-29': '年末の粗大ごみ休日受入日（9:00〜12:00）です。粗大ごみ以外は持込みできません。',
    '2026-12-30': '年末のためペットボトルの収集はお休みです。',
    '2026-12-31': '年末のため燃やせるごみ・古紙類の収集はお休みです。',
    '2027-01-01': '年始のため金属の収集は1月15日（金）に変更されています。',
    '2027-01-04': '年明け最初の燃やせるごみ・古紙類収集日です。',
    '2027-01-15': '【収集日変更】1月は金属の収集日が第3金曜日（15日）に変更されています。',
    '2027-01-22': '【収集日変更】1月は缶の収集日が第4金曜日（22日）に変更されています。',
    '2027-02-11': '建国記念の日のため燃やせるごみ・古紙類の収集はお休みです。',
  },
  monthlyChangeNotices: {
    '2026-09': '「廃プラスチック類」「ビン」「ガラス類・陶器類」の収集日を変更しています。',
    '2026-12': '「廃プラスチック類」「ビン」「ガラス類・陶器類」の収集日を変更しています。',
    '2027-01': '「金属」「缶」の収集日を変更しています（金属：15日、缶：22日）。',
  },
  holidayNames: {
    '2026-04-29': '昭和の日',
    '2026-05-03': '憲法記念日',
    '2026-05-04': 'みどりの日',
    '2026-05-05': 'こどもの日',
    '2026-05-06': '振替休日',
    '2026-07-20': '海の日',
    '2026-08-11': '山の日',
    '2026-09-21': '敬老の日',
    '2026-09-22': '国民の休日',
    '2026-09-23': '秋分の日',
    '2026-10-12': 'スポーツの日',
    '2026-11-03': '文化の日',
    '2026-11-23': '勤労感謝の日',
    '2027-01-01': '元日',
    '2027-01-11': '成人の日',
    '2027-02-11': '建国記念の日',
    '2027-02-23': '天皇誕生日',
    '2027-03-21': '春分の日',
    '2027-03-22': '振替休日',
  },
};

export const BULKY_HOLIDAY_OPEN_DATES = new Set<string>(BUILTIN_DATASET.bulkyHolidayOpenDates);
export const DROP_OFF_CLOSED_DATES = new Set<string>(BUILTIN_DATASET.dropOffClosedDates);
export const MONTHLY_CHANGE_NOTICES: Record<string, string> = {
  ...(BUILTIN_DATASET.monthlyChangeNotices ?? {}),
};

interface CompiledDataset {
  raw: CalendarDataset;
  petSet: Set<string>;
  plasticSet: Set<string>;
  bottleAndGlassSet: Set<string>;
  metalSet: Set<string>;
  canSet: Set<string>;
  burnableSkipSet: Set<string>;
  bulkyHolidayOpenSet: Set<string>;
  dropOffClosedSet: Set<string>;
}

function compileDataset(raw: CalendarDataset): CompiledDataset {
  return {
    raw,
    petSet: new Set(raw.petDates),
    plasticSet: new Set(raw.plasticDates),
    bottleAndGlassSet: new Set(raw.bottleAndGlassDates),
    metalSet: new Set(raw.metalDates),
    canSet: new Set(raw.canDates),
    burnableSkipSet: new Set(raw.burnableSkipDates),
    bulkyHolidayOpenSet: new Set(raw.bulkyHolidayOpenDates),
    dropOffClosedSet: new Set(raw.dropOffClosedDates),
  };
}

let compiledDatasets: CompiledDataset[] = [compileDataset(BUILTIN_DATASET)];

/**
 * 外部取得・インポートされた新年度データセットを反映する。
 * 同一 fiscalYear のデータがある場合は更新後のデータで上書きする。
 */
export function setAdditionalDatasets(extra: CalendarDataset[]): void {
  const byFiscalYear = new Map<number, CalendarDataset>();
  byFiscalYear.set(BUILTIN_DATASET.fiscalYear, BUILTIN_DATASET);
  for (const ds of extra) {
    byFiscalYear.set(ds.fiscalYear, ds);
  }
  const merged = Array.from(byFiscalYear.values()).sort((a, b) => a.startDate.localeCompare(b.startDate));
  compiledDatasets = merged.map(compileDataset);
}

export function getRegisteredDatasets(): CalendarDataset[] {
  return compiledDatasets.map((c) => c.raw);
}

export function getLatestFiscalYear(): number {
  return compiledDatasets.reduce((max, c) => Math.max(max, c.raw.fiscalYear), BUILTIN_FISCAL_YEAR);
}

export function getRegisteredDateRange(): { startKey: string; endKey: string; labels: string[] } {
  const startKey = compiledDatasets[0].raw.startDate;
  const endKey = compiledDatasets[compiledDatasets.length - 1].raw.endDate;
  return {
    startKey,
    endKey,
    labels: compiledDatasets.map((c) => c.raw.label),
  };
}

export function getMonthlyChangeNotice(monthKey: string): string | undefined {
  for (let i = compiledDatasets.length - 1; i >= 0; i--) {
    const note = compiledDatasets[i].raw.monthlyChangeNotices?.[monthKey];
    if (note) return note;
  }
  return undefined;
}

function findDatasetForDate(dateKey: string): CompiledDataset | undefined {
  for (let i = compiledDatasets.length - 1; i >= 0; i--) {
    const c = compiledDatasets[i];
    if (dateKey >= c.raw.startDate && dateKey <= c.raw.endDate) {
      return c;
    }
  }
  return undefined;
}

export function isDateRegistered(dateKey: string): boolean {
  return Boolean(findDatasetForDate(dateKey));
}

export function isMonthRegistered(year: number, month: number): boolean {
  const firstKey = `${year}-${pad2(month)}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const lastKey = `${year}-${pad2(month)}-${pad2(lastDay)}`;
  return compiledDatasets.some(
    (c) => c.raw.startDate <= lastKey && c.raw.endDate >= firstKey
  );
}

export function getOfficialCalendarUrl(): string {
  const latest = compiledDatasets[compiledDatasets.length - 1];
  return latest?.raw.sourceUrl ?? OFFICIAL_CALENDAR_URL;
}

export function getOfficialPdfUrl(): string {
  const latest = compiledDatasets[compiledDatasets.length - 1];
  return latest?.raw.pdfUrl ?? OFFICIAL_PDF_URL;
}

export function getLatestFiscalYearLabel(): string {
  const latest = compiledDatasets[compiledDatasets.length - 1];
  return latest?.raw.label ?? OFFICIAL_FISCAL_YEAR_LABEL;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 0, 0, 0, 0);
}

export function getJapaneseWeekday(dow: number): string {
  return ['日', '月', '火', '水', '木', '金', '土'][dow] ?? '';
}

export function formatDisplayDate(date: Date): string {
  return `${date.getMonth() + 1}月${date.getDate()}日（${getJapaneseWeekday(date.getDay())}）`;
}

export function getMonthKey(year: number, month: number): string {
  return `${year}-${pad2(month)}`;
}

export function isOfficialDateRange(dateKey: string): boolean {
  return isDateRegistered(dateKey);
}

function getPaperInfo(dayOfWeek: number): { subtype: PaperSubtype; label: string } | undefined {
  if (dayOfWeek === 1) {
    return { subtype: 'mon', label: 'ダンボール・新聞（チラシ）' };
  }
  if (dayOfWeek === 4) {
    return { subtype: 'thu', label: '雑誌・ダンボール・紙パック' };
  }
  return undefined;
}

export function getDaySchedule(dateOrKey: Date | string): DaySchedule {
  const date =
    typeof dateOrKey === 'string'
      ? parseDateKey(dateOrKey)
      : new Date(dateOrKey.getFullYear(), dateOrKey.getMonth(), dateOrKey.getDate(), 0, 0, 0, 0);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dow = date.getDay();
  const dateKey = formatDateKey(date);
  const ds = findDatasetForDate(dateKey);

  // 未登録期間（2027年4月以降など）は暫定予測を出さず明確に未登録扱いとする
  if (!ds) {
    return {
      dateKey,
      year,
      month,
      day,
      dayOfWeek: dow,
      categories: [],
      isBulkyHolidayOpen: false,
      isDropOffClosed: false,
      isOutOfOfficialRange: true,
      isRegistered: false,
    };
  }

  const categories: TrashCategoryId[] = [];
  if ((dow === 1 || dow === 4) && !ds.burnableSkipSet.has(dateKey)) {
    categories.push('burnable', 'paper');
  }
  if (ds.petSet.has(dateKey)) categories.push('pet');
  if (ds.plasticSet.has(dateKey)) categories.push('plastic');
  if (ds.bottleAndGlassSet.has(dateKey)) {
    categories.push('bottle', 'glass');
  }
  if (ds.metalSet.has(dateKey)) categories.push('metal');
  if (ds.canSet.has(dateKey)) categories.push('can');

  const paperInfo = categories.includes('paper') ? getPaperInfo(dow) : undefined;
  const isBulkyHolidayOpen = ds.bulkyHolidayOpenSet.has(dateKey);
  const isDropOffClosed = ds.dropOffClosedSet.has(dateKey);

  return {
    dateKey,
    year,
    month,
    day,
    dayOfWeek: dow,
    categories,
    paperSubtype: paperInfo?.subtype,
    paperLabel: paperInfo?.label,
    isBulkyHolidayOpen,
    bulkyHolidayHours: isBulkyHolidayOpen ? '9:00〜12:00' : undefined,
    isDropOffClosed,
    holidayName: ds.raw.holidayNames?.[dateKey],
    exceptionNote: ds.raw.exceptionNotes?.[dateKey],
    isOutOfOfficialRange: false,
    isRegistered: true,
  };
}

export function getMonthSchedules(year: number, month: number): DaySchedule[] {
  const daysInMonth = new Date(year, month, 0).getDate();
  const result: DaySchedule[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    result.push(getDaySchedule(new Date(year, month - 1, d, 0, 0, 0, 0)));
  }
  return result;
}

export function getUpcomingSchedules(fromDate: Date, countDays: number): DaySchedule[] {
  const items: DaySchedule[] = [];
  for (let i = 0; i < countDays; i++) {
    items.push(getDaySchedule(addDays(fromDate, i)));
  }
  return items;
}

export function getNextCollectionDay(
  fromDate: Date,
  includeToday: boolean = true,
  filterCategories?: TrashCategoryId[]
): DaySchedule | null {
  const startOffset = includeToday ? 0 : 1;
  for (let i = startOffset; i < 60; i++) {
    const sched = getDaySchedule(addDays(fromDate, i));
    if (!sched.isRegistered) continue;
    const matches = filterCategories
      ? sched.categories.some((c) => filterCategories.includes(c))
      : sched.categories.length > 0;
    if (matches) return sched;
  }
  return null;
}

export function getDaysUntil(fromDate: Date, targetDateKey: string): number {
  const start = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 0, 0, 0, 0);
  const target = parseDateKey(targetDateKey);
  return Math.round((target.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
}

export function getNextBulkyHolidayOpen(fromDate: Date): DaySchedule | null {
  for (let i = 0; i < 90; i++) {
    const sched = getDaySchedule(addDays(fromDate, i));
    if (sched.isBulkyHolidayOpen) return sched;
  }
  return null;
}

export function getUpcomingSpecialNotices(fromDate: Date, withinDays: number = 35): DaySchedule[] {
  const list: DaySchedule[] = [];
  for (let i = 0; i <= withinDays; i++) {
    const sched = getDaySchedule(addDays(fromDate, i));
    if (sched.isRegistered && (sched.exceptionNote || sched.isDropOffClosed)) {
      list.push(sched);
    }
  }
  return list;
}

export const OFFICIAL_MONTHS: Array<{ year: number; month: number }> = [
  { year: 2026, month: 4 },
  { year: 2026, month: 5 },
  { year: 2026, month: 6 },
  { year: 2026, month: 7 },
  { year: 2026, month: 8 },
  { year: 2026, month: 9 },
  { year: 2026, month: 10 },
  { year: 2026, month: 11 },
  { year: 2026, month: 12 },
  { year: 2027, month: 1 },
  { year: 2027, month: 2 },
  { year: 2027, month: 3 },
];
