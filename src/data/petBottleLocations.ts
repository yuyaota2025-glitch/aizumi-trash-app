import { PetBottleLocation } from '../types/trash';

/**
 * 令和8年度 南地区 ペットボトル回収箱設置場所（公式PDF裏面より）
 * 回収箱を設置するのは回収当日のみ。朝8時30分までに出してください。
 */
export const PET_BOTTLE_LOCATIONS: PetBottleLocation[] = [
  // 回収日：毎週水曜日（3か所）
  {
    id: 'town-hall',
    name: '役場庁舎',
    frequency: 'weekly',
    frequencyLabel: '毎週水曜日',
    landmarkNote: '藍住町合同庁舎 南西角付近',
  },
  {
    id: 'central-nursery',
    name: '中央保育所',
    frequency: 'weekly',
    frequencyLabel: '毎週水曜日',
    landmarkNote: '藍住中央保育所・正法寺川公園側（北側入口付近）',
  },
  {
    id: 'library',
    name: '図書館',
    frequency: 'weekly',
    frequencyLabel: '毎週水曜日',
    landmarkNote: '藍住町立図書館 南西側付近',
  },

  // 回収日：隔週の水曜日（11か所）
  {
    id: 'minami-es',
    name: '南小学校',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '藍住南小学校プール東側付近',
    caution: '東側道路はスクールゾーンのため 7:40〜8:10 の間は車の乗入ができません。',
  },
  {
    id: 'nishi-es',
    name: '西小学校',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '藍住西小学校 プール・更衣室と体育館の間付近',
    caution: '学校周辺は登校時間と重なります。交通事故にご注意ください。',
  },
  {
    id: 'minami-kg',
    name: '南幼稚園',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '藍住南幼稚園 北側入口付近',
    caution: '幼稚園周辺は登園時間と重なります。交通事故にご注意ください。',
  },
  {
    id: 'nishi-kg',
    name: '西幼稚園',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '藍住西幼稚園 グラウンド西側付近',
    caution: '西側道路はスクールゾーンのため 7:00〜8:30 の間は車の乗入ができません。',
  },
  {
    id: 'aizumi-nursery',
    name: 'あいずみ保育園',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '園舎西側・駐車場南側付近',
  },
  {
    id: 'tomiyoshi-cc',
    name: '富吉児童館',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '富吉老人憩の家 北側駐車場付近',
  },
  {
    id: 'higashinakatomi-cc',
    name: '東中富児童館',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '東中富児童館（老人憩の家）南東入口付近',
  },
  {
    id: 'tokumei-cc',
    name: '徳命児童館',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '徳命児童館マーヤのおうち 南東側道路沿い',
  },
  {
    id: 'okuno-cc',
    name: '奥野児童館',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '奥野児童館・奥野老人憩の家 北側駐車場付近',
  },
  {
    id: 'ai-no-yakata',
    name: '藍の館',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '藍の館 第一駐車場南端付近',
  },
  {
    id: 'ranjuen',
    name: '特別養護老人ホーム（藍寿苑）',
    frequency: 'biweekly',
    frequencyLabel: '隔週の水曜日',
    landmarkNote: '藍寿苑 南西側付近',
  },
];

export const PET_BOTTLE_RULES: string[] = [
  '地域のごみ集積所には出せません（拠点の回収箱へ出してください）。',
  'ペットボトルのリサイクルマーク（PET）がついているものだけを出してください。',
  '「キャップ」「取外しのできる取っ手」「ラベル」は必ず取り外してください。',
  'ペットボトルの中は水洗いしてください。',
  'キャップは併設のキャップ回収箱に入れ、持ち込んだ袋などは持ち帰ってください。',
  '食用油・ソース・シャンプー・洗剤・化粧品などが入っていたものはリサイクルできません。',
];
