import { Platform } from 'react-native';
import {
  getLatestFiscalYear,
  getLatestFiscalYearLabel,
  OFFICIAL_LIST_URL,
  setAdditionalDatasets,
} from '../data/aizumiCalendar';
import {
  CalendarDataset,
  CalendarUpdateMeta,
  CalendarUpdateStatus,
  DiscoveredOfficialCalendar,
} from '../types/trash';
import {
  parseCalendarDatasetPayload,
  parseOfficialDetailPdfUrl,
  parseOfficialListHtml,
} from '../utils/calendarParser';
import { sendImmediateAppNotification } from './notifications';
import { saveCalendarUpdateMeta, saveExtraDatasets } from './storage';

export interface CalendarUpdateCheckResult {
  status: CalendarUpdateStatus;
  title: string;
  message: string;
  extraDatasets: CalendarDataset[];
  meta: CalendarUpdateMeta;
  discoveredOfficial?: DiscoveredOfficialCalendar;
}

const REQUEST_TIMEOUT_MS = 10_000;

async function fetchTextWithTimeout(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function mergeDatasets(
  existing: CalendarDataset[],
  incoming: CalendarDataset[]
): { merged: CalendarDataset[]; addedOrUpdated: CalendarDataset[] } {
  const map = new Map<number, CalendarDataset>();
  for (const ds of existing) {
    map.set(ds.fiscalYear, ds);
  }
  const addedOrUpdated: CalendarDataset[] = [];
  for (const ds of incoming) {
    const prev = map.get(ds.fiscalYear);
    const isNewer =
      !prev ||
      prev.endDate !== ds.endDate ||
      (ds.updatedAt && ds.updatedAt !== prev.updatedAt);
    if (isNewer) {
      addedOrUpdated.push(ds);
    }
    map.set(ds.fiscalYear, ds);
  }
  return {
    merged: Array.from(map.values()).sort((a, b) => a.startDate.localeCompare(b.startDate)),
    addedOrUpdated,
  };
}

/**
 * 構造化JSONURL（設定されている場合）および藍住町公式カレンダー一覧ページを確認し、
 * 新しいカレンダーがあればデータ更新または公開検知を通知する。
 */
export async function checkForCalendarUpdates(
  existingExtra: CalendarDataset[],
  currentMeta: CalendarUpdateMeta
): Promise<CalendarUpdateCheckResult> {
  const checkedAt = new Date().toISOString();
  const currentMaxYear = getLatestFiscalYear();
  let updatedExtra = existingExtra;
  let customFeedError: string | undefined;

  // 1) 配信用JSON URLが設定されていれば優先的に確認して自動データ更新
  const customUrl = currentMeta.customFeedUrl?.trim();
  if (customUrl) {
    try {
      const jsonText = await fetchTextWithTimeout(customUrl);
      const parsed = JSON.parse(jsonText);
      const candidates = parseCalendarDatasetPayload(parsed);
      const newer = candidates.filter((ds) => ds.fiscalYear > currentMaxYear);

      if (newer.length > 0 || candidates.some((ds) => ds.fiscalYear === currentMaxYear)) {
        const { merged, addedOrUpdated } = mergeDatasets(existingExtra, candidates);
        if (addedOrUpdated.length > 0) {
          updatedExtra = merged;
          setAdditionalDatasets(updatedExtra);
          await saveExtraDatasets(updatedExtra);

          const labels = addedOrUpdated.map((d) => d.label).join('・');
          const title = 'カレンダーを更新しました';
          const message = `新しいカレンダー（${labels}）を取り込み、通知予定を更新しました。`;
          const meta: CalendarUpdateMeta = {
            ...currentMeta,
            lastCheckedAt: checkedAt,
            lastResultStatus: 'updated',
            lastResultMessage: message,
            discoveredOfficial: undefined,
          };
          await saveCalendarUpdateMeta(meta);
          await sendImmediateAppNotification(title, message);
          return { status: 'updated', title, message, extraDatasets: updatedExtra, meta };
        }
      }
    } catch (err) {
      customFeedError =
        err instanceof Error ? `配信URL確認エラー: ${err.message}` : '配信URLの取得に失敗しました';
    }
  }

  // 2) 藍住町公式「ごみカレンダー」一覧ページを検索して新年度の公開有無を確認
  try {
    const html = await fetchTextWithTimeout(OFFICIAL_LIST_URL);
    const latestOnSite = parseOfficialListHtml(html, OFFICIAL_LIST_URL);

    if (latestOnSite && latestOnSite.fiscalYear > currentMaxYear) {
      let pdfUrl: string | undefined;
      try {
        const detailHtml = await fetchTextWithTimeout(latestOnSite.pageUrl);
        pdfUrl = parseOfficialDetailPdfUrl(detailHtml, latestOnSite.pageUrl);
      } catch {
        // 詳細ページ取得失敗時は一覧リンクのみ保持
      }

      const discovered: DiscoveredOfficialCalendar = {
        ...latestOnSite,
        pdfUrl,
      };
      const title = '新しいカレンダーが見つかりました';
      const message =
        `藍住町公式サイトに「${discovered.title}」が公開されています。` +
        '公式PDFを確認するか、配信URL / JSON読み込みでデータを反映できます。';
      const meta: CalendarUpdateMeta = {
        ...currentMeta,
        lastCheckedAt: checkedAt,
        lastResultStatus: 'found_pdf',
        lastResultMessage: message,
        discoveredOfficial: discovered,
      };
      await saveCalendarUpdateMeta(meta);
      await sendImmediateAppNotification(title, message);
      return {
        status: 'found_pdf',
        title,
        message,
        extraDatasets: updatedExtra,
        meta,
        discoveredOfficial: discovered,
      };
    }

    const title = '新しいカレンダーは確認できませんでした';
    const currentLabel = getLatestFiscalYearLabel();
    const message = customFeedError
      ? `新しいカレンダーは確認できませんでした。（${customFeedError}）`
      : `新しいカレンダーは確認できませんでした。現在アプリには「${currentLabel}」のデータが入っています。`;
    const meta: CalendarUpdateMeta = {
      ...currentMeta,
      lastCheckedAt: checkedAt,
      lastResultStatus: 'up_to_date',
      lastResultMessage: message,
      discoveredOfficial: undefined,
    };
    await saveCalendarUpdateMeta(meta);
    await sendImmediateAppNotification(title, message);
    return { status: 'up_to_date', title, message, extraDatasets: updatedExtra, meta };
  } catch (err) {
    const isWeb = Platform.OS === 'web';
    const detail = isWeb
      ? 'Webプレビューではブラウザの制限（CORS）により公式サイトへ直接アクセスできない場合があります。Expo Go / 実機アプリでお試しください。'
      : err instanceof Error && err.name === 'AbortError'
      ? '接続がタイムアウトしました。電波状況をご確認のうえ再度お試しください。'
      : '藍住町公式サイトに接続できませんでした。通信環境をご確認のうえ再度お試しください。';

    const title = 'カレンダーを確認できませんでした';
    const message = customFeedError ? `${detail}\n（${customFeedError}）` : detail;
    const meta: CalendarUpdateMeta = {
      ...currentMeta,
      lastCheckedAt: checkedAt,
      lastResultStatus: 'error',
      lastResultMessage: message,
    };
    await saveCalendarUpdateMeta(meta);
    return { status: 'error', title, message, extraDatasets: updatedExtra, meta };
  }
}

/**
 * ユーザーが貼り付けたJSON文字列から新年度カレンダーを検証・保存・反映する。
 */
export async function importCalendarDatasetJson(
  jsonText: string,
  existingExtra: CalendarDataset[],
  currentMeta: CalendarUpdateMeta
): Promise<CalendarUpdateCheckResult> {
  try {
    const parsed = JSON.parse(jsonText);
    const candidates = parseCalendarDatasetPayload(parsed);
    if (candidates.length === 0) {
      const title = '読み込みエラー';
      const message = 'カレンダーJSONの形式が正しくありません（fiscalYear, label, startDate, endDate が必要です）。';
      return {
        status: 'error',
        title,
        message,
        extraDatasets: existingExtra,
        meta: currentMeta,
      };
    }

    const { merged } = mergeDatasets(existingExtra, candidates);
    setAdditionalDatasets(merged);
    await saveExtraDatasets(merged);

    const labels = candidates.map((c) => c.label).join('・');
    const title = 'カレンダーを更新しました';
    const message = `「${labels}」のデータを登録し、通知予定を再同期しました。`;
    const meta: CalendarUpdateMeta = {
      ...currentMeta,
      lastCheckedAt: new Date().toISOString(),
      lastResultStatus: 'updated',
      lastResultMessage: message,
      discoveredOfficial: undefined,
    };
    await saveCalendarUpdateMeta(meta);
    await sendImmediateAppNotification(title, message);
    return { status: 'updated', title, message, extraDatasets: merged, meta };
  } catch {
    return {
      status: 'error',
      title: 'JSON解析エラー',
      message: '入力されたテキストをJSONとして読み取れませんでした。内容を確認してください。',
      extraDatasets: existingExtra,
      meta: currentMeta,
    };
  }
}
