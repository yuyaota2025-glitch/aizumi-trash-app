import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { AppSettings } from '../types/trash';
import { PlannedNotification, planUpcomingNotifications } from '../utils/notificationPlanner';

const ANDROID_CHANNEL_ID = 'aizumi-trash-reminders';

// アプリが前面にあるときも通知バナー・音を表示する
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export interface SyncNotificationsResult {
  permission: PermissionState;
  scheduledCount: number;
  planned: PlannedNotification[];
  error?: string;
}

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'ごみ収集リマインダー',
    description: '藍住町南地区のごみ収集日・粗大ごみ休日受入日の通知',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#1E3A5F',
    sound: 'default',
  });
}

export async function getNotificationPermissionState(): Promise<PermissionState> {
  if (Platform.OS === 'web') return 'unsupported';
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return 'granted';
    if (status === 'denied') return 'denied';
    return 'undetermined';
  } catch {
    return 'unsupported';
  }
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (Platform.OS === 'web') return 'unsupported';
  try {
    await ensureAndroidChannel();
    const { status } = await Notifications.requestPermissionsAsync();
    if (status === 'granted') return 'granted';
    if (status === 'denied') return 'denied';
    return 'undetermined';
  } catch {
    return 'unsupported';
  }
}

export async function syncScheduledNotifications(
  settings: AppSettings,
  requestIfNeeded: boolean = false
): Promise<SyncNotificationsResult> {
  const planned = planUpcomingNotifications(settings, new Date());

  if (Platform.OS === 'web') {
    return {
      permission: 'unsupported',
      scheduledCount: 0,
      planned,
    };
  }

  try {
    let permission = await getNotificationPermissionState();
    if (permission !== 'granted' && requestIfNeeded) {
      permission = await requestNotificationPermission();
    }
    if (permission !== 'granted') {
      return {
        permission,
        scheduledCount: 0,
        planned,
      };
    }

    await ensureAndroidChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();

    let count = 0;
    for (const item of planned) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: item.title,
          body: item.body,
          sound: 'default',
          data: {
            targetDateKey: item.targetDateKey,
            kind: item.kind,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.fireAt,
          channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
        },
      });
      count += 1;
    }

    return {
      permission: 'granted',
      scheduledCount: count,
      planned,
    };
  } catch (err) {
    return {
      permission: 'unsupported',
      scheduledCount: 0,
      planned,
      error: err instanceof Error ? err.message : '通知のスケジュール登録に失敗しました',
    };
  }
}

export async function sendTestNotification(): Promise<{ ok: boolean; message: string }> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      message: 'Webプレビューでは端末通知を送信できません。Expo Goまたは実機アプリでお試しください。',
    };
  }

  try {
    let permission = await getNotificationPermissionState();
    if (permission !== 'granted') {
      permission = await requestNotificationPermission();
    }
    if (permission !== 'granted') {
      return {
        ok: false,
        message: '通知権限が許可されていません。端末の設定から通知をオンにしてください。',
      };
    }

    await ensureAndroidChannel();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '【テスト通知】藍住町南地区 ごみ通知',
        body: 'リマインダーは正常に動作しています。朝8時30分までに出しましょう！',
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
        channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
      },
    });
    return {
      ok: true,
      message: '約2秒後にテスト通知をお届けします。',
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'テスト通知の送信に失敗しました。',
    };
  }
}

/**
 * カレンダー更新確認の結果などを、権限が許可されている場合に端末通知で知らせる。
 */
export async function sendImmediateAppNotification(
  title: string,
  body: string
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const permission = await getNotificationPermissionState();
    if (permission !== 'granted') return false;
    await ensureAndroidChannel();
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}
