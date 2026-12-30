import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CONTACT_INFO,
  OFFICIAL_CALENDAR_URL,
  OFFICIAL_PDF_URL,
} from '../data/aizumiCalendar';
import { PET_BOTTLE_LOCATIONS, PET_BOTTLE_RULES } from '../data/petBottleLocations';
import { SORTING_ITEMS, SPECIAL_CATEGORY_STYLE } from '../data/sortingGuide';
import { APP_COLORS, TRASH_CATEGORIES } from '../theme/colors';
import { TrashCategoryId } from '../types/trash';

export type GuideTab = 'sorting' | 'pet' | 'info';

interface GuideScreenProps {
  activeSubTab: GuideTab;
  onChangeSubTab: (tab: GuideTab) => void;
}

const QUICK_SEARCH_TAGS = [
  'リチウムイオン',
  'スプレー缶',
  'ペットボトル',
  '牛乳パック',
  'ライター',
  '油',
  '粗大ごみ',
];

function getItemBadgeStyle(category: string): { color: string; bg: string; border: string } {
  if (category in TRASH_CATEGORIES) {
    const meta = TRASH_CATEGORIES[category as TrashCategoryId];
    return {
      color: category === 'can' ? '#8A6400' : meta.color,
      bg: meta.softBg,
      border: meta.borderColor,
    };
  }
  if (category in SPECIAL_CATEGORY_STYLE) {
    return SPECIAL_CATEGORY_STYLE[category as keyof typeof SPECIAL_CATEGORY_STYLE];
  }
  return { color: APP_COLORS.primary, bg: APP_COLORS.primarySoft, border: APP_COLORS.border };
}

export function GuideScreen({ activeSubTab, onChangeSubTab }: GuideScreenProps) {
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return SORTING_ITEMS;
    return SORTING_ITEMS.filter(
      (item) =>
        item.name.toLowerCase().includes(trimmed) ||
        item.categoryLabel.toLowerCase().includes(trimmed) ||
        item.details.toLowerCase().includes(trimmed) ||
        item.keywords.some((kw) => kw.toLowerCase().includes(trimmed))
    );
  }, [query]);

  const weeklyLocations = useMemo(
    () => PET_BOTTLE_LOCATIONS.filter((loc) => loc.frequency === 'weekly'),
    []
  );
  const biweeklyLocations = useMemo(
    () => PET_BOTTLE_LOCATIONS.filter((loc) => loc.frequency === 'biweekly'),
    []
  );

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.container}>
      {/* セグメント切替 */}
      <View style={styles.segmentBar}>
        {[
          { id: 'sorting' as GuideTab, label: '分別検索', icon: 'search-outline' },
          { id: 'pet' as GuideTab, label: 'ペット拠点', icon: 'water-outline' },
          { id: 'info' as GuideTab, label: '粗大・連絡先', icon: 'call-outline' },
        ].map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => onChangeSubTab(tab.id)}
            >
              <Ionicons
                name={tab.icon as keyof typeof Ionicons.glyphMap}
                size={15}
                color={active ? '#FFFFFF' : APP_COLORS.textSecondary}
              />
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {activeSubTab === 'sorting' && (
          <>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={APP_COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                placeholder="品名で検索（例：スプレー缶、靴、電池）"
                placeholderTextColor={APP_COLORS.textMuted}
                clearButtonMode="while-editing"
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={18} color={APP_COLORS.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickTagRow}
            >
              {QUICK_SEARCH_TAGS.map((tag) => (
                <TouchableOpacity
                  key={tag}
                  style={[
                    styles.quickTag,
                    query === tag && styles.quickTagActive,
                  ]}
                  onPress={() => setQuery(query === tag ? '' : tag)}
                >
                  <Text
                    style={[
                      styles.quickTagText,
                      query === tag && styles.quickTagTextActive,
                    ]}
                  >
                    {tag}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {filteredItems.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="help-circle-outline" size={28} color={APP_COLORS.textMuted} />
                <Text style={styles.emptyTitle}>該当する品目が見つかりません</Text>
                <Text style={styles.emptySub}>
                  別の言葉で検索するか、西クリーンステーション（{CONTACT_INFO.westCleanPhone}）へお問い合わせください。
                </Text>
              </View>
            ) : (
              filteredItems.map((item) => {
                const styleInfo = getItemBadgeStyle(item.category);
                return (
                  <View key={item.id} style={styles.itemCard}>
                    <View style={styles.itemHeader}>
                      <View
                        style={[
                          styles.itemBadge,
                          {
                            backgroundColor: styleInfo.bg,
                            borderColor: styleInfo.border,
                          },
                        ]}
                      >
                        <Text style={[styles.itemBadgeText, { color: styleInfo.color }]}>
                          {item.categoryLabel}
                        </Text>
                      </View>
                      {item.important && (
                        <View style={styles.importantPill}>
                          <Text style={styles.importantPillText}>要注意</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemBag}>出し方：{item.bagOrMethod}</Text>
                    <Text style={styles.itemDetails}>{item.details}</Text>
                  </View>
                );
              })
            )}
          </>
        )}

        {activeSubTab === 'pet' && (
          <>
            <View style={styles.infoCard}>
              <View style={styles.cardTitleRow}>
                <Ionicons name="water" size={18} color="#218F55" />
                <Text style={styles.cardTitle}>ペットボトルの出し方ルール</Text>
              </View>
              <Text style={styles.petSubNotice}>
                回収箱を設置するのは回収当日のみです。朝8時30分までに出してください。
              </Text>
              <View style={{ gap: 6, marginTop: 6 }}>
                {PET_BOTTLE_RULES.map((rule, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <Text style={styles.bulletDot}>・</Text>
                    <Text style={styles.bulletText}>{rule}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.freqHeaderWeekly}>
                <Text style={styles.freqHeaderText}>回収日：毎週水曜日（{weeklyLocations.length}か所）</Text>
              </View>
              {weeklyLocations.map((loc, idx) => (
                <View
                  key={loc.id}
                  style={[
                    styles.locationRow,
                    idx < weeklyLocations.length - 1 && styles.locationBorder,
                  ]}
                >
                  <Ionicons name="pin" size={16} color="#218F55" style={{ marginTop: 2 }} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.locationName}>{loc.name}</Text>
                    <Text style={styles.locationLandmark}>{loc.landmarkNote}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.infoCard}>
              <View style={styles.freqHeaderBiweekly}>
                <Text style={styles.freqHeaderText}>回収日：隔週の水曜日（{biweeklyLocations.length}か所）</Text>
              </View>
              {biweeklyLocations.map((loc, idx) => (
                <View
                  key={loc.id}
                  style={[
                    styles.locationRow,
                    idx < biweeklyLocations.length - 1 && styles.locationBorder,
                  ]}
                >
                  <Ionicons name="pin-outline" size={16} color={APP_COLORS.primaryLight} style={{ marginTop: 2 }} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.locationName}>{loc.name}</Text>
                    <Text style={styles.locationLandmark}>{loc.landmarkNote}</Text>
                    {loc.caution && (
                      <View style={styles.cautionBox}>
                        <Ionicons name="warning-outline" size={13} color={APP_COLORS.warning} />
                        <Text style={styles.cautionText}>{loc.caution}</Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {activeSubTab === 'info' && (
          <>
            <View style={styles.infoCard}>
              <View style={styles.cardTitleRow}>
                <Ionicons name="construct" size={18} color={APP_COLORS.warning} />
                <Text style={styles.cardTitle}>粗大ごみの持込み</Text>
              </View>
              <Text style={styles.bodyText}>
                粗大ごみ（電気製品・家具類・寝具類等）は有料です。ごみ集積所には出せませんので、西クリーンステーション（2階階段下受付）へ直接お持ち込みください。
              </Text>
              <View style={styles.detailBox}>
                <Text style={styles.detailLine}>・平日：{CONTACT_INFO.weekdayHours}</Text>
                <Text style={styles.detailLine}>・休日受入日：{CONTACT_INFO.holidayHours}</Text>
                <Text style={styles.detailLine}>・本人確認書類（免許証・マイナンバーカード等）必須</Text>
                <Text style={styles.detailLine}>・休日受入日は粗大ごみ以外は持込みできません</Text>
                <Text style={styles.detailLine}>・リチウムイオン電池等：粗大ごみ（1品100円）</Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.cardTitleRow}>
                <Ionicons name="leaf" size={18} color={APP_COLORS.accent} />
                <Text style={styles.cardTitle}>廃食用油の回収</Text>
              </View>
              <Text style={styles.bodyText}>
                藍住町商工会が「7か所の老人憩の家」「商工会」「藍住ひまわり保育園」に回収箱を設置しています。ペットボトルに油を入れて回収箱へ入れてください。
              </Text>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.cardTitleRow}>
                <Ionicons name="call" size={18} color={APP_COLORS.primary} />
                <Text style={styles.cardTitle}>お問い合わせ先</Text>
              </View>

              <TouchableOpacity
                style={styles.contactBtn}
                onPress={() => openUrl(`tel:${CONTACT_INFO.westCleanPhone}`)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.contactName}>{CONTACT_INFO.westCleanName}</Text>
                  <Text style={styles.contactPhone}>{CONTACT_INFO.westCleanPhone}</Text>
                </View>
                <Ionicons name="call-outline" size={20} color={APP_COLORS.primary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.contactBtn}
                onPress={() => openUrl(`tel:${CONTACT_INFO.envDivisionPhone}`)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.contactName}>{CONTACT_INFO.envDivisionName}</Text>
                  <Text style={styles.contactPhone}>{CONTACT_INFO.envDivisionPhone}</Text>
                </View>
                <Ionicons name="call-outline" size={20} color={APP_COLORS.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.cardTitleRow}>
                <Ionicons name="document-text" size={18} color={APP_COLORS.primaryLight} />
                <Text style={styles.cardTitle}>公式ページ・PDF</Text>
              </View>
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => openUrl(OFFICIAL_CALENDAR_URL)}
              >
                <Text style={styles.linkBtnText}>藍住町公式ページ（南地区）を開く</Text>
                <Ionicons name="open-outline" size={16} color={APP_COLORS.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => openUrl(OFFICIAL_PDF_URL)}
              >
                <Text style={styles.linkBtnText}>令和8年度 カレンダーPDFを開く</Text>
                <Ionicons name="open-outline" size={16} color={APP_COLORS.primary} />
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: APP_COLORS.bg,
  },
  segmentBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    backgroundColor: APP_COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    gap: 5,
  },
  segmentBtnActive: {
    backgroundColor: APP_COLORS.primary,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: APP_COLORS.textSecondary,
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
    gap: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: APP_COLORS.text,
    paddingVertical: 0,
  },
  quickTagRow: {
    gap: 6,
    paddingVertical: 2,
  },
  quickTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: APP_COLORS.surface,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  quickTagActive: {
    backgroundColor: APP_COLORS.primary,
    borderColor: APP_COLORS.primary,
  },
  quickTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: APP_COLORS.textSecondary,
  },
  quickTagTextActive: {
    color: '#FFFFFF',
  },
  itemCard: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    gap: 5,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  itemBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  itemBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  importantPill: {
    backgroundColor: APP_COLORS.dangerBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  importantPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: APP_COLORS.danger,
  },
  itemName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: APP_COLORS.text,
    marginTop: 2,
  },
  itemBag: {
    fontSize: 12.5,
    fontWeight: '700',
    color: APP_COLORS.primaryLight,
  },
  itemDetails: {
    fontSize: 12.5,
    color: APP_COLORS.textSecondary,
    lineHeight: 18,
  },
  emptyBox: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: APP_COLORS.text,
  },
  emptySub: {
    fontSize: 12,
    color: APP_COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  infoCard: {
    backgroundColor: APP_COLORS.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    gap: 8,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: APP_COLORS.text,
  },
  petSubNotice: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E6E44',
    backgroundColor: '#E6F5EC',
    padding: 9,
    borderRadius: 9,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 3,
  },
  bulletDot: {
    fontSize: 12.5,
    color: APP_COLORS.textSecondary,
    lineHeight: 18,
  },
  bulletText: {
    flex: 1,
    fontSize: 12.5,
    color: APP_COLORS.textSecondary,
    lineHeight: 18,
  },
  freqHeaderWeekly: {
    backgroundColor: '#218F55',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },
  freqHeaderBiweekly: {
    backgroundColor: APP_COLORS.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },
  freqHeaderText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 9,
  },
  locationBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: APP_COLORS.border,
  },
  locationName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: APP_COLORS.text,
  },
  locationLandmark: {
    fontSize: 12,
    color: APP_COLORS.textSecondary,
    lineHeight: 17,
  },
  cautionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    backgroundColor: APP_COLORS.warningBg,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    marginTop: 2,
  },
  cautionText: {
    flex: 1,
    fontSize: 11,
    color: '#7C3A06',
    lineHeight: 15,
  },
  bodyText: {
    fontSize: 12.5,
    color: APP_COLORS.textSecondary,
    lineHeight: 19,
  },
  detailBox: {
    backgroundColor: APP_COLORS.surfaceMuted,
    borderRadius: 10,
    padding: 11,
    gap: 4,
  },
  detailLine: {
    fontSize: 12,
    color: APP_COLORS.text,
    lineHeight: 17,
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_COLORS.primarySoft,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  contactName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: APP_COLORS.text,
  },
  contactPhone: {
    fontSize: 16,
    fontWeight: '800',
    color: APP_COLORS.primary,
    marginTop: 1,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: APP_COLORS.surfaceMuted,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
  },
  linkBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: APP_COLORS.primary,
  },
});
