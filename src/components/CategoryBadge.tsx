import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TRASH_CATEGORIES } from '../theme/colors';
import { TrashCategoryId } from '../types/trash';

interface CategoryChipProps {
  categoryId: TrashCategoryId;
  compact?: boolean;
  paperLabel?: string;
}

export function CategoryChip({ categoryId, compact = false, paperLabel }: CategoryChipProps) {
  const meta = TRASH_CATEGORIES[categoryId];
  const label = compact ? meta.shortName : meta.name;

  return (
    <View
      style={[
        styles.chip,
        compact ? styles.chipCompact : styles.chipNormal,
        {
          backgroundColor: meta.softBg,
          borderColor: meta.borderColor,
        },
      ]}
    >
      <View
        style={[
          styles.dot,
          categoryId === 'bottle'
            ? { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: meta.color }
            : { backgroundColor: meta.color },
        ]}
      />
      <Text
        style={[
          compact ? styles.chipTextCompact : styles.chipTextNormal,
          { color: categoryId === 'can' ? '#7D5A00' : meta.color },
        ]}
        numberOfLines={1}
      >
        {label}
        {!compact && categoryId === 'paper' && paperLabel ? `（${paperLabel}）` : ''}
      </Text>
    </View>
  );
}

interface CategoryDetailCardProps {
  categoryId: TrashCategoryId;
  paperLabel?: string;
}

export function CategoryDetailCard({ categoryId, paperLabel }: CategoryDetailCardProps) {
  const meta = TRASH_CATEGORIES[categoryId];
  const iconColor = categoryId === 'can' ? '#9C7200' : meta.color;

  return (
    <View
      style={[
        styles.detailCard,
        {
          backgroundColor: meta.softBg,
          borderColor: meta.borderColor,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          categoryId === 'bottle'
            ? { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: meta.color }
            : { backgroundColor: '#FFFFFF' },
        ]}
      >
        <Ionicons
          name={meta.iconName as keyof typeof Ionicons.glyphMap}
          size={20}
          color={iconColor}
        />
      </View>
      <View style={styles.detailTextWrap}>
        <View style={styles.detailTitleRow}>
          <Text style={styles.detailTitle}>{meta.name}</Text>
          {meta.isDropOffOnly && (
            <View style={styles.dropOffBadge}>
              <Text style={styles.dropOffBadgeText}>拠点回収</Text>
            </View>
          )}
        </View>
        <Text style={styles.bagText}>
          袋：{meta.bagLabel}
          {meta.bagNote ? `（${meta.bagNote}）` : ''}
        </Text>
        {categoryId === 'paper' && paperLabel ? (
          <Text style={[styles.hintText, { color: meta.color, fontWeight: '600' }]}>
            対象：{paperLabel}
          </Text>
        ) : (
          <Text style={styles.hintText}>{meta.reminderHint}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  chipCompact: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    gap: 4,
  },
  chipNormal: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipTextCompact: {
    fontSize: 11,
    fontWeight: '700',
  },
  chipTextNormal: {
    fontSize: 13,
    fontWeight: '700',
  },
  detailCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTextWrap: {
    flex: 1,
    gap: 3,
  },
  detailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  detailTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#162231',
  },
  dropOffBadge: {
    backgroundColor: '#218F55',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dropOffBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  bagText: {
    fontSize: 12.5,
    color: '#344559',
    fontWeight: '600',
  },
  hintText: {
    fontSize: 12,
    color: '#5A6B80',
    lineHeight: 17,
  },
});
