import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, CalendarDataset, CalendarUpdateMeta } from '../types/trash';

const SETTINGS_STORAGE_KEY = 'aizumi_minami_trash_settings_v1';
const EXTRA_DATASETS_KEY = 'aizumi_minami_extra_datasets_v1';
const UPDATE_META_KEY = 'aizumi_minami_calendar_update_meta_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  nightReminderEnabled: true,
  nightReminderTime: { hour: 20, minute: 0 },
  morningReminderEnabled: true,
  morningReminderTime: { hour: 7, minute: 0 },
  bulkyReminderEnabled: true,
  enabledCategories: {
    burnable: true,
    paper: true,
    pet: true,
    plastic: true,
    bottle: true,
    glass: true,
    can: true,
    metal: true,
  },
};

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      nightReminderEnabled:
        typeof parsed.nightReminderEnabled === 'boolean'
          ? parsed.nightReminderEnabled
          : DEFAULT_SETTINGS.nightReminderEnabled,
      nightReminderTime: parsed.nightReminderTime ?? DEFAULT_SETTINGS.nightReminderTime,
      morningReminderEnabled:
        typeof parsed.morningReminderEnabled === 'boolean'
          ? parsed.morningReminderEnabled
          : DEFAULT_SETTINGS.morningReminderEnabled,
      morningReminderTime: parsed.morningReminderTime ?? DEFAULT_SETTINGS.morningReminderTime,
      bulkyReminderEnabled:
        typeof parsed.bulkyReminderEnabled === 'boolean'
          ? parsed.bulkyReminderEnabled
          : DEFAULT_SETTINGS.bulkyReminderEnabled,
      enabledCategories: {
        ...DEFAULT_SETTINGS.enabledCategories,
        ...(parsed.enabledCategories ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export async function loadExtraDatasets(): Promise<CalendarDataset[]> {
  try {
    const raw = await AsyncStorage.getItem(EXTRA_DATASETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CalendarDataset[]) : [];
  } catch {
    return [];
  }
}

export async function saveExtraDatasets(datasets: CalendarDataset[]): Promise<void> {
  await AsyncStorage.setItem(EXTRA_DATASETS_KEY, JSON.stringify(datasets));
}

export async function loadCalendarUpdateMeta(): Promise<CalendarUpdateMeta> {
  try {
    const raw = await AsyncStorage.getItem(UPDATE_META_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as CalendarUpdateMeta;
  } catch {
    return {};
  }
}

export async function saveCalendarUpdateMeta(meta: CalendarUpdateMeta): Promise<void> {
  await AsyncStorage.setItem(UPDATE_META_KEY, JSON.stringify(meta));
}
