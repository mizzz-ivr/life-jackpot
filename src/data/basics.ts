import type { Stats } from "@/game/types";

export interface Talent {
  id: string;
  name: string;
  desc: string;
  mods: Partial<Stats>;
  luckMod: number;
  special: string;
}
const T: [string, string, string, Partial<Stats>, number, string][] = [
  [
    "doryoku",
    "努力家",
    "コツコツ積み上げる力",
    { action: 12, stamina: 8 },
    0,
    "勉強・仕事の成長+",
  ],
  [
    "tensai",
    "天才",
    "ひらめきが人より速い",
    { intelligence: 18 },
    0,
    "知力系イベント成功率+",
  ],
  [
    "kyoun",
    "強運",
    "なぜかいつも良い方に転ぶ",
    { luck: 18 },
    0.02,
    "スロット補正+",
  ],
  [
    "shobai",
    "商売上手",
    "売る才能がある",
    { charm: 10, network: 8 },
    0,
    "経営系の収入+",
  ],
  [
    "comyu",
    "コミュ力抜群",
    "誰とでもすぐ仲良くなる",
    { charm: 14, network: 12 },
    0,
    "恋愛・人脈イベント+",
  ],
  [
    "sports",
    "スポーツ万能",
    "運動神経が抜群",
    { stamina: 18, action: 6 },
    0,
    "スポーツ職の条件緩和",
  ],
  [
    "artist",
    "芸術家肌",
    "感性が鋭い",
    { charm: 10, intelligence: 6 },
    0,
    "エンタメ系の収入+",
  ],
  [
    "toshi",
    "投資の才能",
    "数字の流れが読める",
    { intelligence: 10, luck: 6 },
    0,
    "投資リターン+",
  ],
  [
    "charisma",
    "カリスマ",
    "人が自然と集まる",
    { charm: 16, fame: 8 },
    0,
    "知名度が上がりやすい",
  ],
  [
    "kenkyu",
    "研究者気質",
    "疑問を放置できない",
    { intelligence: 14 },
    0,
    "研究職の成長+",
  ],
  [
    "engineer-mind",
    "エンジニア気質",
    "仕組みを作るのが好き",
    { intelligence: 12, action: 6 },
    0,
    "技術職の成長+",
  ],
  [
    "mote",
    "モテ体質",
    "放っておいても好かれる",
    { charm: 15 },
    0,
    "恋愛イベント発生率+",
  ],
  [
    "fukutsu",
    "不屈の精神",
    "倒れても立ち上がる",
    { stamina: 10, action: 10 },
    0,
    "どん底からの復活率+",
  ],
  [
    "taiki",
    "大器晩成",
    "後半に強い",
    { intelligence: 5 },
    0,
    "40歳以降の成長+",
  ],
  [
    "soshuku",
    "早熟",
    "若いうちから頭角を現す",
    { intelligence: 8, action: 8 },
    0,
    "若年期の成長+",
  ],
  [
    "rohisha",
    "浪費家",
    "お金が手元に残らない",
    { charm: 6 },
    0,
    "支出+だが幸福度が上がりやすい",
  ],
  [
    "shinpai",
    "心配性",
    "慎重で失敗が少ない",
    { intelligence: 6 },
    0,
    "トラブル被害軽減",
  ],
  [
    "kanpeki",
    "完璧主義",
    "妥協しない",
    { intelligence: 8, action: 6 },
    0,
    "仕事の評価+・ストレス+",
  ],
  [
    "keieisha",
    "生まれながらの経営者",
    "組織を動かす才能",
    { network: 10, action: 10 },
    0,
    "起業成功率+",
  ],
  [
    "kami",
    "神に愛された者",
    "説明のつかない幸運",
    { luck: 25 },
    0.03,
    "JACKPOT確率微増",
  ],
  [
    "kenko",
    "健康優良児",
    "とにかく体が丈夫",
    { health: 15, stamina: 10 },
    0,
    "健康が下がりにくい",
  ],
  [
    "yujo",
    "人情家",
    "困った人を放っておけない",
    { network: 12, charm: 6 },
    0,
    "家族・友人関係+",
  ],
];
export const TALENTS: Talent[] = T.map((t) => ({
  id: t[0],
  name: t[1],
  desc: t[2],
  mods: t[3],
  luckMod: t[4],
  special: t[5],
}));
export const TALENT_MAP = new Map(TALENTS.map((t) => [t.id, t]));

export interface FamilyEnv {
  id: string;
  name: string;
  desc: string;
  startCash: number;
  mods: Partial<Stats>;
  difficulty: number;
}
const F: [string, string, string, number, Partial<Stats>, number][] = [
  ["normal", "一般家庭", "ごく普通の家庭", 100, {}, 1.0],
  ["rich", "裕福な家庭", "経済的に余裕がある家庭", 300, { network: 5 }, 0.9],
  [
    "poor",
    "貧しい家庭",
    "お金には苦労したが絆は強い",
    30,
    { action: 8, stamina: 5 },
    1.3,
  ],
  [
    "business",
    "経営者一家",
    "実家が会社を経営している",
    200,
    { network: 8, intelligence: 4 },
    0.95,
  ],
  ["doctor-fam", "医者一家", "親が医師の家庭", 250, { intelligence: 10 }, 0.95],
  [
    "politician-fam",
    "政治家一家",
    "地盤と看板を受け継ぐ",
    220,
    { network: 12, charm: 6 },
    0.95,
  ],
  [
    "showbiz-fam",
    "芸能一家",
    "テレビの中の人が親戚にいる",
    180,
    { charm: 12, fame: 10 },
    1.0,
  ],
  [
    "sports-fam",
    "スポーツ一家",
    "休日は常にグラウンド",
    120,
    { stamina: 14 },
    1.05,
  ],
  [
    "study-fam",
    "教育熱心な家庭",
    "勉強への投資を惜しまない",
    150,
    { intelligence: 12 },
    1.0,
  ],
  [
    "zaibatsu",
    "大富豪一家",
    "桁違いの資産家",
    1000,
    { network: 10, luck: 5 },
    0.8,
  ],
];
export const FAMILIES: FamilyEnv[] = F.map((f) => ({
  id: f[0],
  name: f[1],
  desc: f[2],
  startCash: f[3] * 10000,
  mods: f[4],
  difficulty: f[5],
}));
export const FAMILY_MAP = new Map(FAMILIES.map((f) => [f.id, f]));

export interface PropertyDef {
  id: string;
  name: string;
  price: number;
  rent: number;
  upkeep: number;
  happiness: number;
  desc: string;
}
const P: [string, string, number, number, number, number, string][] = [
  ["jikka", "実家暮らし", 0, 0, 1, 0, "家賃ゼロ。自由は少なめ"],
  ["one-room", "ワンルーム賃貸", 0, 72, 2, 1, "一人暮らしの第一歩"],
  ["family-rent", "ファミリー向け賃貸", 0, 132, 4, 3, "家族で暮らせる広さ"],
  ["used-mansion", "中古マンション", 2500, 0, 12, 5, "手が届くマイホーム"],
  ["new-mansion", "新築マンション", 4800, 0, 18, 8, "ピカピカの新生活"],
  ["house", "一戸建て", 4200, 0, 20, 9, "庭付きの夢の家"],
  ["luxury-mansion", "高級マンション", 9000, 0, 40, 13, "コンシェルジュ付き"],
  ["tower", "タワーマンション", 15000, 0, 70, 16, "夜景が自慢の上層階"],
  ["goutei", "豪邸", 40000, 0, 200, 22, "プール付きの大豪邸"],
  ["villa", "海外別荘", 60000, 0, 300, 25, "リゾート地の別荘"],
  ["island", "プライベートアイランド", 300000, 0, 2000, 35, "島そのものを所有"],
  ["castle", "城", 1000000, 0, 8000, 45, "もはや王族の暮らし"],
];
export const PROPERTIES: PropertyDef[] = P.map((p) => ({
  id: p[0],
  name: p[1],
  price: p[2] * 10000,
  rent: p[3] * 10000,
  upkeep: p[4] * 10000,
  happiness: p[5],
  desc: p[6],
}));
export const PROPERTY_MAP = new Map(PROPERTIES.map((p) => [p.id, p]));

export const PARTNER_NAMES = [
  "あかり",
  "ゆうた",
  "さくら",
  "れん",
  "みお",
  "そら",
  "はると",
  "つむぎ",
  "かいと",
  "りん",
  "だいち",
  "ほのか",
  "しゅん",
  "なな",
  "こうき",
  "あおい",
];
export const PARTNER_JOBS = [
  "会社員",
  "看護師",
  "教師",
  "デザイナー",
  "公務員",
  "エンジニア",
  "保育士",
  "薬剤師",
  "料理人",
  "美容師",
];
export const PETS = ["猫", "犬", "文鳥", "ハムスター", "熱帯魚"];
