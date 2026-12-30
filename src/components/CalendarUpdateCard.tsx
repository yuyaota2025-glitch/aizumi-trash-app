import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { APP_COLORS } from '../theme/colors';
import { CalendarUpdateMeta } from '../types/trash';

interface CalendarUpdateCardProps {
  title?: string;
  description?: string;
  buttonLabel?: string;
  meta: CalendarUpdateMeta;
  isChecking: boolean;
  onPressUpdate: () => void;
  variant?: 'warning' | 'neutral';
  compact?: boolean;
}

export function formatCheckedAt(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CalendarUpdateCard({
  title = 'カレンダー未登録の期間です',
  description = '新しい年度のカレンダーはまだ登録されていません。下のボタンで最新カレンダーを検索できます。',
  buttonLabel = 'カレンダーを更新',
  meta,
  isChecking,
  onPressUpdate,
  variant = 'warning',
  compact = false,
}: CalendarUpdateCardProps) {
  const isWarning = variant === 'warning';
  const lastChecked = formatCheckedAt(meta.lastCheckedAt);
  const discovered = meta.discoveredOfficial;

  const statusColor =
    meta.lastResultStatus === 'updated'
      ? APP_COLORS.accent
      : meta.lastResultStatus === 'found_pdf'
      ? APP_COLORS.warning
      : meta.lastResultStatus === 'error'
      ? APP_COLORS.danger
      : APP_COLORS.textSecondary;

  return (
    <View
      style={[
        styles.card,
        compact && styles.cardCompact,
        isWarning ? styles.cardWarning : styles.cardNeutral,
      ]}
    >
      <View style={styles.headerRow}>
        <Ionicons
          name={isWarning ? 'calendar-clear-outline' : 'refresh-circle-outline'}
          size={20}
          color={isWarning ? APP_COLORS.warning : APP_COLORS.primary}
        />
        <Text style={[styles.title, isWarning && { color: '#7C3A06' }]}>{title}</Text>
      </View>

      {description ? (
        <Text style={[styles.description, isWarning && { color: '#7C3A06' }]}>
          {description}
        </Text>
      ) : null}

      <TouchableOpacity
        style={[
          styles.button,
          isWarning ? styles.buttonWarning : styles.buttonPrimary,
          isChecking && styles.buttonDisabled,
        ]}
        activeOpacity={0.8}
        disabled={isChecking}
        onPress={onPressUpdate}
      >
        {isChecking ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Ionicons name="refresh" size={16} color="#FFFFFF" />
        )}
        <Text style={styles.buttonText}>
          {isChecking ? '新しいカレンダーを検索中...' : buttonLabel}
        </Text>
      </TouchableOpacity>

      {meta.lastResultMessage ? (
        <View style={styles.resultBox}>
          <Text style={[styles.resultText, { color: statusColor }]}>
            {meta.lastResultMessage}
          </Text>
          {lastChecked && (
            <Text style={styles.checkedAtText}>最終確認：{lastChecked}</Text>
          )}
        </View>
      ) : null}

      {discovered && (
        <View style={styles.discoveredBox}>
          <Text style={styles.discoveredTitle}>
            公開中：{discovered.title}
            {discovered.publishedDate ? `（${discovered.publishedDate}）` : ''}
          </Text>
          <View style={styles.linkRow}>
            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => Linking.openURL(discovered.pageUrl).catch(() => {})}
            >
              <Text style={styles.linkBtnText}>公式ページを開く</Text>
              <Ionicons name="open-outline" size={13} color={APP_COLORS.primary} />
            </TouchableOpacity>
            {discovered.pdfUrl ? (
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => Linking.openURL(discovered.pdfUrl!).catch(() => {})}
              >
                <Text style={styles.linkBtnText}>PDFを開く</Text>
                <Ionicons name="document-text-outline" size={13} color={APP_COLORS.primary} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 9,
  },
  cardCompact: {
    padding: 12,
    gap: 7,
  },
  cardWarning: {
    backgroundColor: APP_COLORS.warningBg,
    borderColor: APP_COLORS.warningBorder,
  },
  cardNeutral: {
    backgroundColor: APP_COLORS.surface,
    borderColor: APP_COLORS.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  description: {
    fontSize: 12.5,
    color: APP_COLORS.textSecondary,
    lineHeight: 18,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    paddingVertical: 11,
    paddingHorizontal: 14,
    gap: 7,
  },
  buttonWarning: {
    backgroundColor: APP_COLORS.warning,
  },
  buttonPrimary: {
    backgroundColor: APP_COLORS.primary,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  resultBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 3,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  resultText: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  checkedAtText: {
    fontSize: 10.5,
    color: APP_COLORS.textMuted,
  },
  discoveredBox: {
    backgroundColor: APP_COLORS.primarySoft,
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  discoveredTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: APP_COLORS.primary,
  },
  linkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  linkBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: APP_COLORS.primary,
  },
});
