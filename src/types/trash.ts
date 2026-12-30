export type TrashCategoryId =
  | 'burnable'
  | 'paper'
  | 'pet'
  | 'plastic'
  | 'bottle'
  | 'glass'
  | 'can'
  | 'metal';

export type PaperSubtype = 'mon' | 'thu';

export interface TrashCategoryMeta {
  id: TrashCategoryId;
  name: string;
  shortName: string;
  bagLabel: string;
  bagNote?: string;
  scheduleSummary: string;
  color: string;
  softBg: string;
  borderColor: string;
  textOnColor: string;
  iconName: string;
  isDropOffOnly?: boolean;
  reminderHint: string;
}

export interface DaySchedule {
  dateKey: string; // YYYY-MM-DD
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  dayOfWeek: number; // 0=Sun .. 6=Sat
  categories: TrashCategoryId[];
  paperSubtype?: PaperSubtype;
  paperLabel?: string;
  isBulkyHolidayOpen: boolean;
  bulkyHolidayHours?: string;
  isDropOffClosed: boolean;
  holidayName?: string;
  exceptionNote?: string;
  isOutOfOfficialRange: boolean;
  isRegistered: boolean;
}

export interface CalendarDataset {
  id: string;
  fiscalYear: number; // 西暦年度開始年（例：2026 = 令和8年度、2027 = 令和9年度）
  label: string; // 例：令和9年度（2027年4月〜2028年3月）
  areaName?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  sourceUrl?: string;
  pdfUrl?: string;
  updatedAt?: string;
  petDates: string[];
  plasticDates: string[];
  bottleAndGlassDates: string[];
  metalDates: string[];
  canDates: string[];
  burnableSkipDates: string[];
  bulkyHolidayOpenDates: string[];
  dropOffClosedDates: string[];
  exceptionNotes?: Record<string, string>;
  monthlyChangeNotices?: Record<string, string>;
  holidayNames?: Record<string, string>;
}

export interface DiscoveredOfficialCalendar {
  fiscalYear: number;
  reiwaYear: number;
  title: string;
  pageUrl: string;
  pdfUrl?: string;
  publishedDate?: string;
}

export type CalendarUpdateStatus = 'updated' | 'found_pdf' | 'up_to_date' | 'error';

export interface CalendarUpdateMeta {
  lastCheckedAt?: string;
  lastResultStatus?: CalendarUpdateStatus;
  lastResultMessage?: string;
  discoveredOfficial?: DiscoveredOfficialCalendar;
  customFeedUrl?: string;
}

export interface NotificationTime {
  hour: number;
  minute: number;
}

export interface AppSettings {
  nightReminderEnabled: boolean;
  nightReminderTime: NotificationTime;
  morningReminderEnabled: boolean;
  morningReminderTime: NotificationTime;
  bulkyReminderEnabled: boolean;
  enabledCategories: Record<TrashCategoryId, boolean>;
}

export interface SortingItem {
  id: string;
  name: string;
  keywords: string[];
  category: TrashCategoryId | 'bulky' | 'recyclable_appliance' | 'pc' | 'non_collectable' | 'cooking_oil';
  categoryLabel: string;
  bagOrMethod: string;
  details: string;
  important?: boolean;
}

export interface PetBottleLocation {
  id: string;
  name: string;
  frequency: 'weekly' | 'biweekly';
  frequencyLabel: string;
  landmarkNote: string;
  caution?: string;
}
