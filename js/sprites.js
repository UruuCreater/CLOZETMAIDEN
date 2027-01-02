// 32x40 高頭身ドット絵データ（素体・防具5部位・武器・敵・アイテム）＆オフスクリーン合成キャッシュ

export const CHAR_W = 32;
export const CHAR_H = 40;
export const SPRITE_W = 128;
export const SPRITE_H = 160;
export const WEAPON_SPRITE_SIZE = 64;
export const WALK_FRAME_COUNT = 8;
export const WALK_ANIM_FPS = 10.5;
const BLANK_ROW = ".".repeat(CHAR_W);

function makeArmorMap(offsetY, rows) {
  const out = Array(CHAR_H).fill(BLANK_ROW);
  for (let i = 0; i < rows.length; i++) {
    out[offsetY + i] = rows[i];
  }
  return out;
}

// ==================== 素体（32x40 高頭身・可愛い女の子・ツインテール） ====================
const BASE_GIRL_PALETTE = {
  o: "#57263f", // 髪アウトライン（濃いローズブラウン）
  h: "#ff94b8", // 髪ベース（パステルピンク）
  H: "#ffd6e7", // 髪ハイライト（天使の輪）
  d: "#d95f8b", // 髪シャドウ
  r: "#ff477e", // ツインテ髪ゴム
  k: "#6b3e45", // 肌・体アウトライン
  s: "#ffe5da", // 肌ベース
  S: "#f2bfb2", // 肌シャドウ
  c: "#ff9bb8", // ほっぺチーク
  m: "#e889a2", // 口（優しい微笑み）
  e: "#2b193d", // 瞳・濃
  E: "#b54ea3", // 瞳・明（うるうるグラデ）
  w: "#ffffff", // 瞳ハイライト・レース光沢
  u: "#ff9ec4", // インナーベース（パステルピンク）
  U: "#db5a8c", // インナー影・アンダーライン
  p: "#ff2e73", // インナー中央リボン
  i: "#5e223d", // インナーアウトライン
};

// 全40行 × 32文字（中心 x=15.5、約2.7等身・装備なし時は下着インナー素体）
const BASE_GIRL_MAP = [
  "................................", // 00 頭上アクセ領域
  "................................", // 01
  "................................", // 02
  "................................", // 03
  "................................", // 04
  "...........oooooooooo...........", // 05 頭頂部
  ".........oohhhhhhhhhhoo.........", // 06
  "........ohhhHHHHHHHHhhho........", // 07 天使の輪ハイライト
  ".......oohhhdhhhhhhdhhhoo.......", // 08
  "......rohhddhhhhhhhhddhhor......", // 09 ツインテ結び目＋前髪上
  ".....oohdhhhhhhdhhdhhhhdhoo.....", // 10 ふんわり前髪
  "....oohdhhhshshhsshhshhhdhoo....", // 11 目の上までふんわりギザ前髪
  "....ohdhhhsswesssswesshhhdho....", // 12 パッチリ瞳上（白ハイライト＋濃瞳）
  "....ohdhhhssEessssEesshhhdho....", // 13 パッチリ瞳下（うるうるグラデ）
  "....ohdhhhsccssssssccshhhdho....", // 14 目の下にふわチーク
  ".....ohdhhkksssmmssskkhhdho.....", // 15 丸い頬＆ちょこんと微笑み口
  ".....ooodhhkkSSSSSSkkhhdooo.....", // 16 あご影・ツインテ下部
  ".....ooo.oohkkSSSSkkhoo.ooo.....", // 17 首・ツインテ毛先
  "......oo.kssussssssussk.oo......", // 18 肩・鎖骨＋インナー肩紐
  "........kssiuwussuwuissk........", // 19 腕＋インナーブラ上縁＆谷間
  ".......ksssiuuuppuuuisssk.......", // 20 腕＋インナーブラ本体＆リボン
  ".......kss.iUUUUUUUUi.ssk.......", // 21 腕＋アンダーバスト（抜け1px）
  ".......kss..kSssssSk..ssk.......", // 22 前腕＋くびれお腹肌
  ".......kSsk.kssSsssk.kSsk.......", // 23 手首＋おへそ＆ウエスト
  "........kk..kssssssk..kk........", // 24 指先＋下腹肌
  "...........kssssssssk...........", // 25 腰の肌
  "..........iUwuuppuuwUi..........", // 26 インナーパンツ腰ゴム＋白レース＋リボン
  "..........iuuuuuuuuuui..........", // 27 インナーパンツ本体（ヒップ幅10px）
  "..........ksUuuuuuuUsk..........", // 28 太もも付け根V字カット
  "..........ksssk..ksssk..........", // 29 ふっくら太もも（内3px）
  "..........ksssk..ksssk..........", // 30 太もも下
  "...........kSsk..kSsk...........", // 31 膝
  "...........kssk..kssk...........", // 32 ふくらはぎ
  "...........kssk..kssk...........", // 33 すね
  "...........kssk..kssk...........", // 34 すね下
  "...........kSsk..kSsk...........", // 35 足首
  "...........kssk..kssk...........", // 36 足甲
  "..........ksskk..kkssk..........", // 37 足先
  "..........kkkk....kkkk..........", // 38 足裏枠
  "................................", // 39 余白
];

// 髪色・瞳カラーバリエーション（拠点キャラメイク用）
export const HAIR_THEMES = [
  { id: "sakura", name: "さくらピンク", o: "#57263f", h: "#ff94b8", H: "#ffd6e7", d: "#d95f8b", r: "#ff477e", e: "#2b193d", E: "#b54ea3" },
  { id: "lavender", name: "ラベンダー", o: "#382157", h: "#c49bff", H: "#eadcff", d: "#8f5fe0", r: "#f472b6", e: "#221445", E: "#7c3aed" },
  { id: "aqua", name: "アクアブルー", o: "#1b3b5a", h: "#7dd3fc", H: "#e0f2fe", d: "#38bdf8", r: "#fb7185", e: "#162447", E: "#0284c7" },
  { id: "blonde", name: "ハニーブロンド", o: "#5c3b14", h: "#fde047", H: "#fef9c3", d: "#eab308", r: "#f43f5e", e: "#1e3a5f", E: "#38bdf8" },
  { id: "midnight", name: "ミッドナイト", o: "#141021", h: "#41375c", H: "#8677ad", d: "#27203b", r: "#ff4d7e", e: "#3b1024", E: "#f43f5e" },
  { id: "mint", name: "ミントクリーム", o: "#1d4a3b", h: "#6ee7b7", H: "#d1fae5", d: "#34d399", r: "#fbbf24", e: "#1e3a5f", E: "#2dd4bf" },
];

function getBaseGirlPalette(hairThemeId = "sakura") {
  const theme = HAIR_THEMES.find((t) => t.id === hairThemeId) || HAIR_THEMES[0];
  return {
    ...BASE_GIRL_PALETTE,
    o: theme.o,
    h: theme.h,
    H: theme.H,
    d: theme.d,
    r: theme.r,
    e: theme.e,
    E: theme.E,
  };
}
// Z-index順: base -> feet -> waist -> body -> arms -> head

export const ARMOR_MAPS = {
  // ---------- 足 (feet: y=30..38) ----------
  feet: {
    boots: makeArmorMap(32, [
      "..........kbbbk..kbbbk..........", // 32 折り返し
      "..........k111k..k111k..........", // 33 ブーツ筒
      "...........k12k..k21k...........", // 34
      "...........k12k..k21k...........", // 35
      "...........k22k..k22k...........", // 36 足甲
      "..........k122k..k221k..........", // 37 つま先
      "..........kkkkk..kkkkk..........", // 38 靴底
    ]),
    kneesocks: makeArmorMap(30, [
      "..........kbbbk..kbbbk..........", // 30 ニーソ口ライン（太ももフィット）
      "...........k11k..k11k...........", // 31 ニーソックス
      "...........k11k..k11k...........", // 32
      "...........k11k..k11k...........", // 33
      "...........k11k..k11k...........", // 34
      "...........k11k..k11k...........", // 35
      "...........k22k..k22k...........", // 36 ローファー甲
      "..........k2bbk..kbb2k..........", // 37 ローファー先
      "..........kkkkk..kkkkk..........", // 38 靴底
    ]),
    sneakers: makeArmorMap(34, [
      "...........kwwk..kwwk...........", // 34 白ソックス
      "...........kwwk..kwwk...........", // 35
      "...........k1bk..kb1k...........", // 36 スニーカー甲
      "..........k11wk..kw11k..........", // 37 差し色ライン
      "..........kwwwk..kwwwk..........", // 38 白厚底ソール
    ]),
    greaves: makeArmorMap(30, [
      "..........kbbbk..kbbbk..........", // 30 金膝当て
      "..........k1w1k..k1w1k..........", // 31 銀装甲・光沢
      "...........k1wk..kw1k...........", // 32 すね当て
      "...........k12k..k21k...........", // 33
      "...........k12k..k21k...........", // 34
      "...........kbbk..kbbk...........", // 35 足首ガード
      "..........k1w2k..k2w1k..........", // 36 装甲靴甲
      "..........k222k..k222k..........", // 37
      "..........kkkkk..kkkkk..........", // 38
    ]),
    heels: makeArmorMap(33, [
      "...........kwwk..kwwk...........", // 33 白アンクルソックス
      "...........kbbk..kbbk...........", // 34 足首リボンストラップ
      "...........k11k..k11k...........", // 35
      "...........k1bk..kb1k...........", // 36 ヒール甲
      "..........k211k..k112k..........", // 37 ヒール先
      "..........kk.kk..kk.kk..........", // 38 ヒールシルエット
    ]),
  },

  // ---------- 腰 (waist: y=24..33) ----------
  waist: {
    skirt_pleated: makeArmorMap(25, [
      "..........kbbbbbbbbbbk..........", // 25 ウエスト帯
      ".........k112111111211k.........", // 26 プリーツ縦ひだ
      "........k11211211211211k........", // 27
      ".......k1121121111211211k.......", // 28
      ".......k1121121111211211k.......", // 29
      "......k22b22b222222b22b22k......", // 30 裾アクセントライン
      ".......kkkkkkkkkkkkkkkkkk.......", // 31 裾枠
    ]),
    skirt_frill: makeArmorMap(25, [
      "..........kbbbbbbbbbbk..........", // 25 ウエストリボン帯
      ".........k11111bb11111k.........", // 26 中央リボン
      "........k11112111121111k........", // 27 ふんわりAライン
      ".......k1112111111112111k.......", // 28
      "......kww1ww1wwwwww1ww1wwk......", // 29 上段白フリル
      "......k112112111111211211k......", // 30 本体裾
      ".....kw1ww1ww1wwww1ww1ww1wk.....", // 31 下段白レースフリル
      "......kkkkkkkkkkkkkkkkkkkk......", // 32
    ]),
    belt_pouch: makeArmorMap(24, [
      "..........kbbbbbbbbbbk..........", // 24 革ベルト上
      ".........kbb111gg111bbk.........", // 25 金バックル＋ベルト
      "........kg2k11111111k2gk........", // 26 左右立体ポーチ＋短パン
      "........k22k11222211k22k........", // 27 ポーチ本体＋短パン
      "........kkkk122kk221kkkk........", // 28 短パン裾
      "...........kkkk..kkkk...........", // 29
    ]),
    skirt_knight: makeArmorMap(25, [
      "..........kggggggggggk..........", // 25 金装飾ベルト
      "........kk1111g11g1111kk........", // 26 金属腰当て（タセット）
      ".......k1w122k1111k221w1k.......", // 27 光沢＋中央スリット布
      ".......k11222k1221k22211k.......", // 28
      "......k112222k1221k222211k......", // 29
      "......k22ggg2k2222k2ggg22k......", // 30 金縁アーマー裾
      ".......kkkkkk.kkkk.kkkkkk.......", // 31
    ]),
    ribbon_sash: makeArmorMap(25, [
      ".........kbb111gg111bbk.........", // 25 宝石付き腰サッシュ
      "........kb111bbbbbb111bk........", // 26 大きな腰リボン
      ".......k11w1111bb1111w11k.......", // 27 リボン垂れ＋ふんわりスカート
      "......k111112111111211111k......", // 28
      ".....k11211121111112111211k.....", // 29
      ".....k21121121111112112112k.....", // 30 ボリューミーロング裾
      "....kw2gg2ww2gggggg2ww2gg2wk....", // 31 金縁＆白レース
      ".....kwwwwwwwwwwwwwwwwwwwwk.....", // 32 レース裾
      "......kkkkkkkkkkkkkkkkkkkk......", // 33
    ]),
  },

  // ---------- 胴 (body: y=17..25) ----------
  body: {
    tunic: makeArmorMap(17, [
      "..........kkwwwwwwwwkk..........", // 17 白丸襟
      ".........k111w1bb1w111k.........", // 18 胸元リボン
      "........k111111bb111111k........", // 19 肩〜バスト
      "........k11111111111111k........", // 20 胴本体
      ".........k111211112111k.........", // 21 陰影
      ".........k111211112111k.........", // 22
      "..........k1121111211k..........", // 23 ウエスト絞り
      "..........kbbbbbbbbbbk..........", // 24 ベルト
      ".........k111121121111k.........", // 25 チュニック裾
    ]),
    maid: makeArmorMap(17, [
      "..........kkwwwwwwwwkk..........", // 17 白レース襟
      ".........k111wwbbww111k.........", // 18 胸リボン＋エプロン肩紐
      "........k111w11bb11w111k........", // 19 黒身頃＋白フリル肩
      "........k111wwwwwwww111k........", // 20 白エプロン胸当て
      ".........k11wwwwwwww11k.........", // 21
      ".........k11wwwwwwww11k.........", // 22
      "..........k2wwwwwwww2k..........", // 23 ウエスト絞り
      "..........k1wwwbbwww1k..........", // 24 ウエストリボン
      ".........k2wwwwwwwwww2k.........", // 25 エプロン裾繋ぎ
    ]),
    robe: makeArmorMap(17, [
      ".........kkggggggggggkk.........", // 17 金縁襟
      "........k1111ggbbgg1111k........", // 18 星ブローチ＋ケープ肩
      ".......k111111gbbg111111k.......", // 19 広がりケープ
      ".......k1111111gg1111111k.......", // 20
      "........k211111gg111112k........", // 21 ケープ裾
      ".........kgg111gg111ggk.........", // 22 金縁トリム
      "..........k1121gg1211k..........", // 23 ローブ身頃
      "..........k2211gg1122k..........", // 24
      ".........k2222gggg2222k.........", // 25
    ]),
    armor: makeArmorMap(17, [
      "........kk111wggggw111kk........", // 17 肩当て＋金首元
      ".......k1w11111bb11111w1k.......", // 18 銀肩当て＋中央宝石
      ".......k11111w1bb1w11111k.......", // 19 胸当て光沢
      "........k111111gg111111k........", // 20 プレートメイル
      ".........k11211gg11211k.........", // 21 陰影
      ".........k221111111122k.........", // 22
      "..........k2111gg1112k..........", // 23 ウエストアーマー
      "..........kggggggggggk..........", // 24 金腰帯
      ".........k2222gggg2222k.........", // 25 装甲下端
    ]),
    jacket: makeArmorMap(17, [
      ".........kk1wwwwwwww1kk.........", // 17 襟＋中シャツ
      "........k1111wwbbww1111k........", // 18 スカーフ＋ジャケット肩
      ".......k11111w1bb1w11111k.......", // 19 前開きジャケット
      ".......k11111wgwwgw11111k.......", // 20 金ボタン＋白インナー
      "........k1111wwwwww1111k........", // 21
      ".........k112wgwwgw211k.........", // 22 ボタン2段目
      "..........k112wwww211k..........", // 23 ウエスト
      "..........k222gggg222k..........", // 24 ベルト
      ".........k2221wwww1222k.........", // 25 ジャケット裾
    ]),
    dress: makeArmorMap(17, [
      ".........kkwwwwwwwwwwkk.........", // 17 レース胸元
      ".......kkww1111bb1111wwkk.......", // 18 パフスリーブ肩＋宝石
      ".......kw11111gbbg11111wk.......", // 19 ドレス胸元
      "........kww1111gg1111wwk........", // 20
      ".........k1111g11g1111k.........", // 21 コルセット編み上げ
      ".........k11211gg11211k.........", // 22
      "..........k112g11g211k..........", // 23 キュッとしたウエスト
      "..........kwwwwwwwwwwk..........", // 24 レースウエスト帯
      ".........kw1111gg1111wk.........", // 25 ドレス裾繋ぎ
    ]),
  },

  // ---------- 腕 (arms: y=19..24) ----------
  arms: {
    gloves: makeArmorMap(20, [
      ".......kbbb..........bbbk.......", // 20 折り返しベルト
      ".......k11k..........k11k.......", // 21 革グローブ
      ".......k12k..........k21k.......", // 22
      ".......k22k..........k22k.......", // 23 手袋先
      "........kk............kk........", // 24
    ]),
    frill_cuffs: makeArmorMap(19, [
      "........k11..........11k........", // 19 パフ袖上
      ".......kw11..........11wk.......", // 20 袖＋フリル
      ".......kww1..........1wwk.......", // 21 白レースフリル
      ".......k1ww..........ww1k.......", // 22 リボンカフス
      ".......kwwk..........kwwk.......", // 23 手首レース
      "........kk............kk........", // 24
    ]),
    gauntlets: makeArmorMap(19, [
      ".......kggk..........kggk.......", // 19 肘当て金縁
      ".......k1wk..........kw1k.......", // 20 銀篭手・光沢
      ".......k12k..........k21k.......", // 21
      ".......k2gk..........kg2k.......", // 22 手首金装飾
      ".......k12k..........k21k.......", // 23 装甲グローブ
      "........kk............kk........", // 24
    ]),
  },

  // ---------- 頭 (head: y=0..7) ----------
  head: {
    ribbon: makeArmorMap(1, [
      "........kkkk........kkkk........", // 01 大きなリボン輪上
      ".......k1111k..kk..k1111k.......", // 02
      "......k11w111kkbbkk111w11k......", // 03 ハイライト＋中央結び目
      "......k111122kbbbbk221111k......", // 04
      ".......k2222kk2bb2kk2222k.......", // 05
      "........kkkk..k11k..kkkk........", // 06 垂れリボン
      "..............k22k..............", // 07
    ]),
    cat_ears: makeArmorMap(1, [
      "........kk............kk........", // 01 耳先
      ".......k11k..........k11k.......", // 02
      "......k1111k........k1111k......", // 03
      "......k11bbk..kkkk..kbb11k......", // 04 ピンク内耳＋カチューシャ
      "......k11bbk11111111kbb11k......", // 05
      ".......kkkkk11111111kkkkk.......", // 06 カチューシャ帯
      "...........kkkkkkkkkk...........", // 07
    ]),
    witch_hat: makeArmorMap(0, [
      ".............kkkkk..............", // 00 とんがり先端
      "...........kk11122k.............", // 01 曲がった帽子先
      "..........k1111122k.............", // 02
      ".........k111111222k............", // 03
      "........k111gggggg22k...........", // 04 金帯
      "....kkkk111ggbbbbgg22kkkk.......", // 05 バックル＋広いツバ
      "..kk2222222222222222222222kk....", // 06 ツバ
      "...kkkkkkkkkkkkkkkkkkkkkkkk.....", // 07
    ]),
    tiara: makeArmorMap(1, [
      "...............kk...............", // 01 中央頂点
      "...........kk.kggk.kk...........", // 02 装飾
      ".........kk1gk1bb1kg1kk.........", // 03 宝石＋輝き
      "........k1gg1gbbbbg1gg1k........", // 04
      "........kggggggggggggggk........", // 05 金のティアラ台座
      ".........kkkkkkkkkkkkkk.........", // 06
    ]),
    maid_band: makeArmorMap(2, [
      "..........kkkkkkkkkkkk..........", // 02 レース上端
      "........kkwwwwwwwwwwwwkk........", // 03 フリルたっぷり
      ".......kw1ww1ww11ww1ww1wk.......", // 04 レース模様
      "......kw1111111111111111wk......", // 05 カチューシャ本体
      ".......kk11111111111111kk.......", // 06
      ".........kkkkkkkkkkkkkk.........", // 07
    ]),
    knight_helm: makeArmorMap(0, [
      ".....kk..................kk.....", // 00 白い羽飾り
      "....kwwk....kkkkkkkk....kwwk....", // 01
      "...kw1wwk.kk111gg111kk.kww1wk...", // 02 羽＋兜本体
      "....kw11kk1111gbbg1111kk11wk....", // 03 中央宝石
      ".....kk1111122gbbg2211111kk.....", // 04 銀サークレット
      ".......k122222gggg222221k.......", // 05 金縁
      "........kkkkkkkkkkkkkkkk........", // 06
    ]),
    flower_crown: makeArmorMap(2, [
      ".........kkk..kkkk..kkk.........", // 02 小花上端
      ".......kk1b1kggggggk1b1kk.......", // 03 ピンク花＋緑の葉
      "......kgg111g22bb22g111ggk......", // 04 黄色花＋中央花
      "......kgggggg222222ggggggk......", // 05 葉の輪
      ".......kkggggggggggggggkk.......", // 06
      ".........kkkkkkkkkkkkkk.........", // 07
    ]),
  },
};

// 武器ドット絵（16x16、柄が左下寄り・先端が右上向き）
export const WEAPON_MAPS = {
  dagger: [
    "................",
    "................",
    "................",
    "...........kk...",
    "..........kw1k..",
    ".........kw12k..",
    "........kw12k...",
    ".......kw12k....",
    "......k122k.....",
    "....kkggggk.....",
    ".....kbgk.......",
    "....kbbk........",
    "...kbbk.........",
    "...kkk..........",
    "................",
    "................",
  ],
  sword: [
    ".............kk.",
    "............kw1k",
    "...........kw12k",
    "..........kw12k.",
    ".........kw12k..",
    "........kw12k...",
    ".......kw12k....",
    "......kw12k.....",
    "....kk122k......",
    "....kggggk......",
    ".....kgbgkk.....",
    "....kbbk.kk.....",
    "...kbbk.........",
    "..kggk..........",
    "..kkk...........",
    "................",
  ],
  greatsword: [
    "............kkk.",
    "...........kww1k",
    "..........kww12k",
    ".........kww122k",
    "........kww122k.",
    ".......kww122k..",
    "......kww122k...",
    ".....kww122k....",
    "...kk11222k.....",
    "..kggggggk......",
    "...kggbgkk......",
    "...kbbk.kk......",
    "..kbbk..........",
    ".kggk...........",
    ".kkk............",
    "................",
  ],
  spear: [
    ".............kk.",
    "............kw1k",
    "...........kw12k",
    "..........k122k.",
    ".........kggggk.",
    "........kbbggk..",
    ".......kbbk.k...",
    "......kbbk......",
    ".....kbbk.......",
    "....kbbk........",
    "...kbbk.........",
    "..kbbk..........",
    ".kbbk...........",
    "kggk............",
    "kkk.............",
    "................",
  ],
  staff: [
    "..........kkkk..",
    ".........kggggk.",
    "........kgw11bgk",
    "........kg111bgk",
    "........kg1bbb2k",
    ".........kggggk.",
    "........kbbggk..",
    ".......kbbk.....",
    "......kbbk......",
    ".....kbbk.......",
    "....kbbk........",
    "...kbbk.........",
    "..kbbk..........",
    ".kggk...........",
    ".kkk............",
    "................",
  ],
};

// ==================== 敵＆アイテムドット絵 ====================
const ENEMY_SPRITES = {
  slime: {
    frames: [
      [
        "................",
        "................",
        "................",
        ".....kkkkkk.....",
        "...kk111111kk...",
        "..k11ww111111k..",
        ".k11w111111111k.",
        ".k111111111112k.",
        "k111k11111k1122k",
        "k111k11111k1122k",
        "k11c1111111c122k",
        "k12211111111222k",
        ".k222222222222k.",
        "..kkkkkkkkkkkk..",
        "................",
        "................",
      ],
      [
        "................",
        "................",
        "................",
        "................",
        "....kkkkkkkk....",
        "..kk11111111kk..",
        ".k11ww11111111k.",
        "k11w11111111112k",
        "k111k11111k1122k",
        "k111k11111k1122k",
        "k11c1111111c122k",
        "k22222222222222k",
        ".kkkkkkkkkkkkkk.",
        "................",
        "................",
        "................",
      ],
    ],
    palettes: {
      blue: { k: "#1e3a5f", "1": "#5bc0f8", "2": "#3185d6", w: "#ffffff", c: "#ff9ebb" },
      green: { k: "#1f4d36", "1": "#6ee79a", "2": "#34b36a", w: "#ffffff", c: "#ff9ebb" },
      pink: { k: "#5e2342", "1": "#ff8ec7", "2": "#df5397", w: "#ffffff", c: "#ffe082" },
    },
  },
  bat: {
    frames: [
      [
        "................",
        "k..............k",
        "k1k....kk....k1k",
        "k11k..k11k..k11k",
        ".k11kk1111kk11k.",
        ".k121111111121k.",
        "..k221r11r122k..",
        "...kk11ww11kk...",
        ".....k1221k.....",
        "......kkkk......",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
      ],
      [
        "................",
        "................",
        "......k..k......",
        ".....k1kk1k.....",
        "....k111111k....",
        "..kk11r11r11kk..",
        ".k11211ww11211k.",
        "k1122k1221k2211k",
        "k1k...kkkk...k1k",
        ".k............k.",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
      ],
    ],
    palettes: {
      purple: { k: "#261436", "1": "#7e4ba6", "2": "#4f2a6e", r: "#ff4d6d", w: "#ffffff" },
      crimson: { k: "#36121f", "1": "#b83b5e", "2": "#781d38", r: "#ffd166", w: "#ffffff" },
    },
  },
  king_slime: {
    frames: [
      [
        "....k..kk..k....",
        "....kggggggk....",
        "....kgbggbgk....",
        "....kggggggk....",
        "...kkkkkkkkkk...",
        "..k11ww111111k..",
        ".k11w111111112k.",
        "k11111111111122k",
        "k111k11111k1122k",
        "k111k11111k1122k",
        "k11c111m111c122k",
        "k12211111111222k",
        "k22222222222222k",
        ".k222222222222k.",
        "..kkkkkkkkkkkk..",
        "................",
      ],
      [
        "................",
        "....k..kk..k....",
        "....kggggggk....",
        "....kgbggbgk....",
        "...kkkkkkkkkk...",
        ".kk11ww111111kk.",
        "k11w11111111112k",
        "k11111111111122k",
        "k111k11111k1122k",
        "k111k11111k1122k",
        "k11c111m111c122k",
        "k22222222222222k",
        "k22222222222222k",
        ".kkkkkkkkkkkkkk.",
        "................",
        "................",
      ],
    ],
    palettes: {
      royal: {
        k: "#241942",
        "1": "#60a5fa",
        "2": "#2563eb",
        w: "#ffffff",
        c: "#ff8fb3",
        m: "#1e1b4b",
        g: "#ffd166",
        b: "#f43f5e",
      },
    },
  },
  goblin: {
    frames: [
      [
        "................",
        ".....kkkkkk.....",
        "k...k111111k...k",
        "kk.k11111111k.kk",
        ".kk11r1111r11kk.",
        "..k1111221111k..",
        "...k11wkkw11k...",
        "....kkkkkkkk....",
        "...kbbbbbbbbk...",
        "..k1kbbggbbk1k..",
        "..k1kbbbbbbk1k..",
        "...kk222222kk...",
        "....k11kk11k....",
        "....kbbkkbbk....",
        ".....kk..kk.....",
        "................",
      ],
      [
        "................",
        "................",
        ".....kkkkkk.....",
        "k...k111111k...k",
        "kk.k11111111k.kk",
        ".kk11r1111r11kk.",
        "..k1111221111k..",
        "...k11wkkw11k...",
        "....kkkkkkkk....",
        "...kbbbbbbbbk...",
        "..k1kbbggbbk1k..",
        "..k1kbbbbbbk1k..",
        "...k11k22k11k...",
        "...kbbk..kbbk...",
        "....kk....kk....",
        "................",
      ],
    ],
    palettes: {
      forest: { k: "#1f2e18", "1": "#7ac74f", "2": "#4c8f2b", r: "#fbbf24", w: "#ffffff", b: "#7c4a2d", g: "#d97736" },
      dark: { k: "#261a2e", "1": "#6b9e6e", "2": "#3f6944", r: "#f43f5e", w: "#ffffff", b: "#4c3559", g: "#c084fc" },
    },
  },
  wolf: {
    frames: [
      [
        "................",
        "................",
        "..kk..kk........",
        ".k11kk11k.......",
        ".k111111kk......",
        "k11r111111kkkk..",
        "k2211111111111kk",
        ".kkw11111111221k",
        "...k221111122kk.",
        "....k11222211k..",
        "...k11k....k11k.",
        "..k11k......k11k",
        "..k2k........k2k",
        "..kk..........kk",
        "................",
        "................",
      ],
      [
        "................",
        "................",
        "................",
        "..kk..kk........",
        ".k11kk11k.......",
        ".k111111kk......",
        "k11r111111kkkk..",
        "k2211111111111kk",
        ".kkw11111111221k",
        "...k221111122kk.",
        "....k11222211k..",
        ".....k11kk11k...",
        "....k11k..k11k..",
        "....k2k....k2k..",
        "....kk......kk..",
        "................",
      ],
    ],
    palettes: {
      ash: { k: "#1e2430", "1": "#94a3b8", "2": "#475569", r: "#fbbf24", w: "#f8fafc" },
      crimson: { k: "#2b121c", "1": "#9f3a52", "2": "#5e1c2c", r: "#fde047", w: "#ffe4e6" },
    },
  },
  treant: {
    frames: [
      [
        "...kkkkkkkkkk...",
        "..kggggggggggk..",
        ".kgg11gggg11ggk.",
        "kgg1gg1gg1gg1ggk",
        "kggggggggggggggk",
        ".kkbbbbbbbbbbkk.",
        "..kb2b1111b2bk..",
        ".kbb2r1bb1r2bbk.",
        "kbb2bb1bb1bb2bbk",
        "kbbkbb1kk1bbkbbk",
        ".kk.kb2bb2bk.kk.",
        "....kb2bb2bk....",
        "...kbb2bb2bbk...",
        "..kbb2k..k2bbk..",
        "..kkkk....kkkk..",
        "................",
      ],
      [
        "................",
        "...kkkkkkkkkk...",
        "..kggggggggggk..",
        ".kgg11gggg11ggk.",
        "kgg1gg1gg1gg1ggk",
        "kggggggggggggggk",
        ".kkbbbbbbbbbbkk.",
        "..kb2b1111b2bk..",
        "kbbb2r1bb1r2bbbk",
        "kb2kbb1kk1bbk2bk",
        ".kk.kb2bb2bk.kk.",
        "...kbb2bb2bbk...",
        "..kbb2k..k2bbk..",
        ".kbbb2k..k2bbbk.",
        ".kkkkk....kkkkk.",
        "................",
      ],
    ],
    palettes: {
      ancient: {
        k: "#1f1814",
        g: "#3f7d40",
        "1": "#7ec850",
        b: "#78492a",
        "2": "#4d2b16",
        r: "#fde047",
      },
    },
  },
  skeleton: {
    frames: [
      [
        "................",
        ".....kkkkkk.....",
        "....kwwwwwwk....",
        "...kw11ww11wk...",
        "...kwk1ww1kwk...",
        "...kwwkwwkwwk...",
        "....kkwkkwkk....",
        ".....kkkkkk.....",
        "...kkw1ww1wkk...",
        "..kwk.kwwk.kwk..",
        "..kwk.k11k.kwk..",
        "...k..kwwk..k...",
        ".....kwkkwk.....",
        "....kwk..kwk....",
        "....kk....kk....",
        "................",
      ],
      [
        "................",
        "................",
        ".....kkkkkk.....",
        "....kwwwwwwk....",
        "...kw11ww11wk...",
        "...kwk1ww1kwk...",
        "...kwwkwwkwwk...",
        "....kkwkkwkk....",
        "....kkkkkkkk....",
        "..kk.kw11wk.kk..",
        "..kwk.kwwk.kwk..",
        "...k..k11k..k...",
        ".....kwkkwk.....",
        ".....kwkkwk.....",
        ".....kk..kk.....",
        "................",
      ],
    ],
    palettes: {
      bone: { k: "#1f1b2e", w: "#f1f5f9", "1": "#cbd5e1" },
      azure: { k: "#172554", w: "#e0f2fe", "1": "#7dd3fc" },
    },
  },
  golem: {
    frames: [
      [
        "................",
        "....kkkkkkkk....",
        "...k11111111k...",
        "..k11cc11cc11k..",
        "..k1111221111k..",
        ".kk2222222222kk.",
        "k11k11cccc11k11k",
        "k12k11cwwc11k21k",
        "k12k12cccc21k21k",
        "k22k22222222k22k",
        ".kk.k122221k.kk.",
        "....k12kk21k....",
        "...k12k..k21k...",
        "...k22k..k22k...",
        "...kkk....kkk...",
        "................",
      ],
      [
        "................",
        "................",
        "....kkkkkkkk....",
        "...k11111111k...",
        "..k11cc11cc11k..",
        "..k1111221111k..",
        ".kk2222222222kk.",
        "k11k11cccc11k11k",
        "k12k11cwwc11k21k",
        "k22k12cccc21k22k",
        ".kk.k222222k.kk.",
        "...k12k..k21k...",
        "...k12k..k21k...",
        "..k222k..k222k..",
        "..kkkk....kkkk..",
        "................",
      ],
    ],
    palettes: {
      crystal: { k: "#1e1b33", "1": "#64748b", "2": "#334155", c: "#38bdf8", w: "#e0f2fe" },
      amethyst: { k: "#261436", "1": "#6b5b7b", "2": "#3e314d", c: "#c084fc", w: "#f3e8ff" },
    },
  },
  crystal_dragon: {
    frames: [
      [
        "k..............k",
        "k1k...kkkk...k1k",
        "k1wk.k1ww1k.kw1k",
        "k121kk1111kk121k",
        ".k1221r11r1221k.",
        ".k22211ww11222k.",
        "..k22k1221k22k..",
        "...kk11gg11kk...",
        "....k1wggw1k....",
        "....k12gg21k....",
        "...k12211221k...",
        "..k12k.kk.k21k..",
        "..k2k..k2k.k2k..",
        "..kk....k2k.kk..",
        ".........kk.....",
        "................",
      ],
      [
        "................",
        "......kkkk......",
        ".....k1ww1k.....",
        "..kkk111111kkk..",
        ".k1w11r11r11w1k.",
        "k122111ww111221k",
        "k222kk1221kk222k",
        "k2k..k1gg1k..k2k",
        ".k...k1gg1k...k.",
        "....k1wggw1k....",
        "...k12211221k...",
        "..k12k.kk.k21k..",
        "..k2k.k2k..k2k..",
        "..kk..k2k...kk..",
        ".......kk.......",
        "................",
      ],
    ],
    palettes: {
      prism: {
        k: "#171738",
        "1": "#38bdf8",
        "2": "#2563eb",
        w: "#e0f2fe",
        r: "#f43f5e",
        g: "#c084fc",
      },
    },
  },
};

const CHEST_MAP = [
  "................",
  "................",
  "...kkkkkkkkkk...",
  "..k1111gg1111k..",
  ".k11111gg11111k.",
  ".kggggggggggggk.",
  ".k2222kggk2222k.",
  ".k2222kggk2222k.",
  ".k22222kk22222k.",
  ".k222222222222k.",
  "..kkkkkkkkkkkk..",
  "................",
];

const CHEST_PALETTE = {
  k: "#3b1d14",
  "1": "#d97736",
  "2": "#a14e1f",
  g: "#ffd166",
};

// ==================== オフスクリーン描画ユーティリティ ====================

function createCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function drawPixelMap(ctx, map, palette, offsetX = 0, offsetY = 0) {
  for (let y = 0; y < map.length; y++) {
    const row = map[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + offsetX, y + offsetY, 1, 1);
    }
  }
}

function drawPixelMapClipped(ctx, map, palette, offsetX, offsetY, clipX0, clipY0, clipX1, clipY1) {
  for (let y = Math.max(0, clipY0); y < Math.min(map.length, clipY1); y++) {
    const row = map[y];
    for (let x = Math.max(0, clipX0); x < Math.min(row.length, clipX1); x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + offsetX, y + offsetY, 1, 1);
    }
  }
}

// ==================== 高精細 128x160 PNG スプライト管理・色変換 ====================

const PNG_SPRITE_BASE_PATH = "./assets/sprites/";

// 部位別 PNG レイヤー定義（baseColor は元のPNGの代表色：別カラーバリエーション装備時に色相変換する）
const PNG_LAYER_MANIFEST = {
  base: { file: "base_girl.png" },
  face: {
    idle: { file: "face_idle.png" },
    attack: { file: "face_attack.png" },
    hurt: { file: "face_hurt.png" },
  },
  head: {
    ribbon: { file: "head_ribbon.png", baseHex: "#ff4d7e" },
    cat_ears: { file: "head_cat_ears.png", baseHex: "#443652", keepLowSat: true },
    witch_hat: { file: "head_witch_hat.png", baseHex: "#6d28d9", targetHueRange: [240, 305] },
    maid_band: { file: "head_maid_band.png", baseHex: "#3b3047", keepLowSat: true },
    knight_helm: { file: "head_knight_helm.png", baseHex: "#cbd5e1", keepLowSat: true },
    tiara: { file: "head_tiara.png", baseHex: "#fbbf24" },
    flower_crown: { file: "head_flower_crown.png", baseHex: "#ff8fab", targetHueRange: [315, 12] },
    swim_hairpin: { file: "head_swim_hairpin.png", baseHex: "#ff5686", targetHueRange: [315, 12] },
    sailor_hairpin: { file: "head_sailor_hairpin.png", baseHex: "#1e3a5f", targetHueRange: [190, 255] },
    white_bikini_hairpin: { file: "head_white_bikini_hairpin.png", baseHex: "#ffffff" },
    bath_head_towel: { file: "head_bath_head_towel.png", baseHex: "#ffffff" },
    cami_headband: { file: "head_cami_headband.png", baseHex: "#ffe8f0", targetHueRange: [305, 10] },
    casual_beret: { file: "head_casual_beret.png", baseHex: "#f2d2a4", targetHueRange: [20, 55] },
    goth_headdress: { file: "head_goth_headdress.png", baseHex: "#2e283e", keepLowSat: true },
    magical_ribbon: { file: "head_magical_ribbon.png", baseHex: "#ff5ca8", targetHueRange: [305, 10] },
    cafe_bunny_ears: { file: "head_cafe_bunny_ears.png", baseHex: "#ff85b3", targetHueRange: [310, 12] },
    angel_halo: { file: "head_angel_halo.png", baseHex: "#fde047", targetHueRange: [30, 68] },
    nurse_cap: { file: "head_nurse_cap.png", baseHex: "#ff7aa2", targetHueRange: [310, 15] },
    cyber_visor: { file: "head_cyber_visor.png", baseHex: "#22d3ee", targetHueRange: [165, 225] },
    kunoichi_headband: { file: "head_kunoichi_headband.png", baseHex: "#dc2626", targetHueRange: [335, 20] },
    devil_horns: { file: "head_devil_horns.png", baseHex: "#dc2626", targetHueRange: [335, 18] },
    military_cap: { file: "head_military_cap.png", baseHex: "#4d6142", targetHueRange: [65, 150] },
    pirate_hat: { file: "head_pirate_hat.png", baseHex: "#b91c1c", targetHueRange: [340, 15] },
    miko_ribbon: { file: "head_miko_ribbon.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    china_buns: { file: "head_china_buns.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    cheer_ribbon: { file: "head_cheer_ribbon.png", baseHex: "#ef4444", targetHueRange: [338, 18] },
    idol_crown: { file: "head_idol_crown.png", baseHex: "#ff5ca8", targetHueRange: [305, 12] },
    jiangshi_hat: { file: "head_jiangshi_hat.png", baseHex: "#252c48", keepLowSat: true },
    police_cap: { file: "head_police_cap.png", baseHex: "#1d4ed8", targetHueRange: [195, 255] },
  },
  body: {
    tunic: { file: "body_tunic.png", baseHex: "#34d399", targetHueRange: [115, 195] },
    maid: { file: "body_maid.png", baseHex: "#3a2e4a", keepLowSat: true },
    robe: { file: "body_robe.png", baseHex: "#7c3aed", targetHueRange: [240, 305] },
    armor: { file: "body_armor.png", baseHex: "#cbd5e1", keepLowSat: true },
    dress: { file: "body_dress.png", baseHex: "#f9a8d4", targetHueRange: [305, 360] },
    jacket: { file: "body_jacket.png", baseHex: "#22c55e", targetHueRange: [95, 175] },
    swim_top: { file: "body_swim_top.png", baseHex: "#38bdf8", targetHueRange: [175, 235] },
    sailor_top: { file: "body_sailor_top.png", baseHex: "#1e3a5f", targetHueRange: [190, 255] },
    white_bikini_top: { file: "body_white_bikini_top.png", baseHex: "#ffffff" },
    bath_towel_top: { file: "body_bath_towel_top.png", baseHex: "#ffffff" },
    camisole_top: { file: "body_camisole_top.png", baseHex: "#ffe8f0" },
    casual_top: { file: "body_casual_top.png", baseHex: "#93c5fd" },
    goth_top: { file: "body_goth_top.png", baseHex: "#2e283e" },
    magical_top: { file: "body_magical_top.png", baseHex: "#ff5ca8", targetHueRange: [305, 10] },
    cafe_blouse: { file: "body_cafe_blouse.png", baseHex: "#ff85b3", targetHueRange: [310, 12] },
    angel_tunic: { file: "body_angel_tunic.png", baseHex: "#fde047", targetHueRange: [30, 68] },
    nurse_top: { file: "body_nurse_top.png", baseHex: "#ff7aa2", targetHueRange: [310, 15] },
    cyber_jacket: { file: "body_cyber_jacket.png", baseHex: "#22d3ee", targetHueRange: [165, 225] },
    kunoichi_top: { file: "body_kunoichi_top.png", baseHex: "#dc2626", targetHueRange: [335, 20] },
    devil_corset: { file: "body_devil_corset.png", baseHex: "#dc2626", targetHueRange: [335, 18] },
    military_jacket: { file: "body_military_jacket.png", baseHex: "#4d6142", targetHueRange: [65, 150] },
    pirate_top: { file: "body_pirate_top.png", baseHex: "#b91c1c", targetHueRange: [340, 15] },
    miko_top: { file: "body_miko_top.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    china_top: { file: "body_china_top.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    cheer_top: { file: "body_cheer_top.png", baseHex: "#ef4444", targetHueRange: [338, 18] },
    idol_top: { file: "body_idol_top.png", baseHex: "#ff5ca8", targetHueRange: [305, 12] },
    jiangshi_coat: { file: "body_jiangshi_coat.png", baseHex: "#0ea5e9", targetHueRange: [175, 245] },
    police_shirt: { file: "body_police_shirt.png", baseHex: "#1d4ed8", targetHueRange: [195, 255] },
  },
  arms: {
    gloves: { file: "arms_gloves.png", baseHex: "#b45309", targetHueRange: [10, 52] },
    frill_cuffs: { file: "arms_frill_cuffs.png", baseHex: "#f472b6", targetHueRange: [310, 360] },
    gauntlets: { file: "arms_gauntlets.png", baseHex: "#cbd5e1", keepLowSat: true },
    wrist_misanga: { file: "arms_wrist_misanga.png", baseHex: "#fb6280", targetHueRange: [315, 15] },
    bracelet: { file: "arms_bracelet.png", baseHex: "#f9a8d4", targetHueRange: [300, 10] },
    white_shell_bracelet: { file: "arms_white_shell_bracelet.png", baseHex: "#ffffff" },
    bath_wristband: { file: "arms_bath_wristband.png", baseHex: "#ffffff" },
    cami_scrunchie: { file: "arms_cami_scrunchie.png", baseHex: "#ffe8f0" },
    casual_watch: { file: "arms_casual_watch.png", baseHex: "#fbbf24" },
    goth_cuffs: { file: "arms_goth_cuffs.png", baseHex: "#2e283e" },
    magical_cuffs: { file: "arms_magical_cuffs.png", baseHex: "#ff5ca8", targetHueRange: [305, 10] },
    cafe_wrist_frill: { file: "arms_cafe_wrist_frill.png", baseHex: "#ff85b3", targetHueRange: [310, 12] },
    angel_bangle: { file: "arms_angel_bangle.png", baseHex: "#fde047", targetHueRange: [30, 68] },
    nurse_band: { file: "arms_nurse_band.png", baseHex: "#ff7aa2", targetHueRange: [310, 15] },
    cyber_band: { file: "arms_cyber_band.png", baseHex: "#22d3ee", targetHueRange: [165, 225] },
    kunoichi_guards: { file: "arms_kunoichi_guards.png", baseHex: "#dc2626", targetHueRange: [335, 20] },
    devil_bracelets: { file: "arms_devil_bracelets.png", baseHex: "#dc2626", targetHueRange: [335, 18] },
    military_gloves: { file: "arms_military_gloves.png", baseHex: "#4d6142", targetHueRange: [65, 150] },
    pirate_cuffs: { file: "arms_pirate_cuffs.png", baseHex: "#78350f" },
    miko_cuffs: { file: "arms_miko_cuffs.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    china_cuffs: { file: "arms_china_cuffs.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    cheer_bands: { file: "arms_cheer_bands.png", baseHex: "#ef4444", targetHueRange: [338, 18] },
    idol_bands: { file: "arms_idol_bands.png", baseHex: "#ff5ca8", targetHueRange: [305, 12] },
    jiangshi_sleeves: { file: "arms_jiangshi_sleeves.png", baseHex: "#0ea5e9", targetHueRange: [175, 245] },
    police_gloves: { file: "arms_police_gloves.png", baseHex: "#27272a", keepLowSat: true },
  },
  waist: {
    skirt_pleated: { file: "waist_skirt_pleated.png", baseHex: "#f43f5e", targetHueRange: [320, 15] },
    skirt_frill: { file: "waist_skirt_frill.png", baseHex: "#3a2e4a", keepLowSat: true },
    skirt_knight: { file: "waist_skirt_knight.png", baseHex: "#cbd5e1", keepLowSat: true },
    ribbon_sash: { file: "waist_ribbon_sash.png", baseHex: "#f9a8d4", targetHueRange: [305, 360] },
    belt_pouch: { file: "waist_belt_pouch.png", baseHex: "#d97706", targetHueRange: [10, 48] },
    swim_bottom: { file: "waist_swim_bottom.png", baseHex: "#38bdf8", targetHueRange: [175, 235] },
    sailor_skirt: { file: "waist_sailor_skirt.png", baseHex: "#1e3a5f", targetHueRange: [190, 255] },
    white_bikini_bottom: { file: "waist_white_bikini_bottom.png", baseHex: "#ffffff" },
    bath_towel_bottom: { file: "waist_bath_towel_bottom.png", baseHex: "#ffffff" },
    cami_shorts: { file: "waist_cami_shorts.png", baseHex: "#ffe8f0", targetHueRange: [305, 10] },
    casual_denim_skirt: { file: "waist_casual_denim_skirt.png", baseHex: "#4f86d6", targetHueRange: [195, 250] },
    goth_skirt: { file: "waist_goth_skirt.png", baseHex: "#2e283e", keepLowSat: true },
    magical_skirt: { file: "waist_magical_skirt.png", baseHex: "#ff5ca8", targetHueRange: [305, 10] },
    cafe_apron_skirt: { file: "waist_cafe_apron_skirt.png", baseHex: "#ff85b3", targetHueRange: [310, 12] },
    angel_skirt: { file: "waist_angel_skirt.png", baseHex: "#fde047", targetHueRange: [30, 68] },
    nurse_skirt: { file: "waist_nurse_skirt.png", baseHex: "#ff7aa2", targetHueRange: [310, 15] },
    cyber_skirt: { file: "waist_cyber_skirt.png", baseHex: "#22d3ee", targetHueRange: [165, 225] },
    kunoichi_skirt: { file: "waist_kunoichi_skirt.png", baseHex: "#dc2626", targetHueRange: [335, 20] },
    devil_skirt: { file: "waist_devil_skirt.png", baseHex: "#dc2626", targetHueRange: [335, 18] },
    military_skirt: { file: "waist_military_skirt.png", baseHex: "#4d6142", targetHueRange: [65, 150] },
    pirate_skirt: { file: "waist_pirate_skirt.png", baseHex: "#b91c1c", targetHueRange: [340, 15] },
    miko_hakama: { file: "waist_miko_hakama.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    china_skirt: { file: "waist_china_skirt.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    cheer_skirt: { file: "waist_cheer_skirt.png", baseHex: "#ef4444", targetHueRange: [338, 18] },
    idol_skirt: { file: "waist_idol_skirt.png", baseHex: "#ff5ca8", targetHueRange: [305, 12] },
    jiangshi_skirt: { file: "waist_jiangshi_skirt.png", baseHex: "#0ea5e9", targetHueRange: [175, 245] },
    police_skirt: { file: "waist_police_skirt.png", baseHex: "#1d4ed8", targetHueRange: [195, 255] },
  },
  feet: {
    boots: { file: "feet_boots.png", baseHex: "#9a4a24", targetHueRange: [8, 45] },
    kneesocks: { file: "feet_kneesocks.png", baseHex: "#332940", keepLowSat: true },
    greaves: { file: "feet_greaves.png", baseHex: "#cbd5e1", keepLowSat: true },
    heels: { file: "feet_heels.png", baseHex: "#f43f5e", targetHueRange: [325, 15] },
    sneakers: { file: "feet_sneakers.png", baseHex: "#ff7aa2", targetHueRange: [315, 12] },
    ankle_misanga: { file: "feet_ankle_misanga.png", baseHex: "#fb6280", targetHueRange: [315, 15] },
    loose_socks: { file: "feet_loose_socks.png", baseHex: "#6b341a", targetHueRange: [8, 45] },
    white_sandals: { file: "feet_white_sandals.png", baseHex: "#ffffff" },
    bath_slippers: { file: "feet_bath_slippers.png", baseHex: "#ffffff" },
    cami_socks: { file: "feet_cami_socks.png", baseHex: "#ffe8f0", targetHueRange: [305, 10] },
    casual_shoes: { file: "feet_casual_shoes.png", baseHex: "#ef4444", targetHueRange: [335, 20] },
    goth_shoes: { file: "feet_goth_shoes.png", baseHex: "#2e283e" },
    magical_boots: { file: "feet_magical_boots.png", baseHex: "#ff5ca8", targetHueRange: [305, 10] },
    cafe_shoes: { file: "feet_cafe_shoes.png", baseHex: "#f43f5e", targetHueRange: [325, 18] },
    angel_sandals: { file: "feet_angel_sandals.png", baseHex: "#fde047", targetHueRange: [30, 68] },
    nurse_shoes: { file: "feet_nurse_shoes.png", baseHex: "#ff7aa2", targetHueRange: [310, 15] },
    cyber_boots: { file: "feet_cyber_boots.png", baseHex: "#22d3ee", targetHueRange: [165, 225] },
    kunoichi_boots: { file: "feet_kunoichi_boots.png", baseHex: "#dc2626", targetHueRange: [335, 20] },
    devil_boots: { file: "feet_devil_boots.png", baseHex: "#dc2626", targetHueRange: [335, 18] },
    military_boots: { file: "feet_military_boots.png", baseHex: "#5c4028" },
    pirate_boots: { file: "feet_pirate_boots.png", baseHex: "#78350f" },
    miko_boots: { file: "feet_miko_boots.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    china_shoes: { file: "feet_china_shoes.png", baseHex: "#dc2626", targetHueRange: [338, 18] },
    cheer_sneakers: { file: "feet_cheer_sneakers.png", baseHex: "#ef4444", targetHueRange: [338, 18] },
    idol_boots: { file: "feet_idol_boots.png", baseHex: "#ff5ca8", targetHueRange: [305, 12] },
    jiangshi_shoes: { file: "feet_jiangshi_shoes.png", baseHex: "#0ea5e9", targetHueRange: [175, 245] },
    police_boots: { file: "feet_police_boots.png", baseHex: "#27272a", keepLowSat: true },
  },
  weapon: {
    dagger: { file: "weapon_dagger.png", baseHex: "#dbeafe", mode: "blade" },
    sword: { file: "weapon_sword.png", baseHex: "#e2e8f0", mode: "blade" },
    greatsword: { file: "weapon_greatsword.png", baseHex: "#e4e4e7", mode: "blade" },
    spear: { file: "weapon_spear.png", baseHex: "#f1f5f9", mode: "blade" },
    staff: { file: "weapon_staff.png", baseHex: "#f9a8d4", mode: "orb" },
    heart_dagger: { file: "weapon_heart_dagger.png", baseHex: "#f472b6", mode: "tint", targetHueRange: [305, 12] },
    kunai: { file: "weapon_kunai.png", baseHex: "#94a3b8", mode: "blade" },
    angel_rapier: { file: "weapon_angel_rapier.png", baseHex: "#e2e8f0", mode: "blade" },
    sakura_katana: { file: "weapon_sakura_katana.png", baseHex: "#fbcfe8", mode: "tint", targetHueRange: [305, 12] },
    candy_hammer: { file: "weapon_candy_hammer.png", baseHex: "#f9a8d4", mode: "tint", targetHueRange: [305, 12] },
    devil_scythe: { file: "weapon_devil_scythe.png", baseHex: "#dc2626", mode: "tint", targetHueRange: [335, 18] },
    parasol_lance: { file: "weapon_parasol_lance.png", baseHex: "#f9a8d4", mode: "tint", targetHueRange: [305, 12] },
    dragon_guandao: { file: "weapon_dragon_guandao.png", baseHex: "#38bdf8", mode: "tint", targetHueRange: [155, 225] },
    heart_scepter: { file: "weapon_heart_scepter.png", baseHex: "#ec4899", mode: "orb" },
    onusa_wand: { file: "weapon_onusa_wand.png", baseHex: "#dc2626", mode: "tint", targetHueRange: [335, 18] },
  },
  enemy: {
    slime: { file: "enemy_slime.png", baseHex: "#5bc0f8", size: 64, anim: "squish" },
    bat: { file: "enemy_bat.png", baseHex: "#7e4ba6", size: 64, anim: "flap" },
    goblin: { file: "enemy_goblin.png", baseHex: "#7ac74f", size: 64, anim: "hop" },
    wolf: { file: "enemy_wolf.png", baseHex: "#94a3b8", size: 64, anim: "run", keepLowSat: true },
    skeleton: { file: "enemy_skeleton.png", baseHex: "#f1f5f9", size: 64, anim: "hop", keepLowSat: true },
    golem: { file: "enemy_golem.png", baseHex: "#38bdf8", size: 64, anim: "heavy", targetHueRange: [175, 235] },
    king_slime: { file: "enemy_king_slime.png", baseHex: "#60a5fa", size: 96, anim: "squish" },
    treant: { file: "enemy_treant.png", baseHex: "#54a848", size: 96, anim: "heavy" },
    crystal_dragon: { file: "enemy_crystal_dragon.png", baseHex: "#38bdf8", size: 96, anim: "flap" },
    coral_crab: { file: "enemy_coral_crab.png", baseHex: "#f97316", size: 64, anim: "hop" },
    jellyfish: { file: "enemy_jellyfish.png", baseHex: "#38bdf8", size: 64, anim: "flap" },
    kraken_queen: { file: "enemy_kraken_queen.png", baseHex: "#0ea5e9", size: 96, anim: "squish" },
    imp: { file: "enemy_imp.png", baseHex: "#ef4444", size: 64, anim: "flap" },
    lava_knight: { file: "enemy_lava_knight.png", baseHex: "#f97316", size: 64, anim: "heavy" },
    inferno_phoenix: { file: "enemy_inferno_phoenix.png", baseHex: "#f97316", size: 96, anim: "flap" },
    phantom_doll: { file: "enemy_phantom_doll.png", baseHex: "#f472b6", size: 64, anim: "flap" },
    mirror_knight: { file: "enemy_mirror_knight.png", baseHex: "#e2e8f0", size: 64, anim: "run", keepLowSat: true },
    grand_mirror_queen: { file: "enemy_grand_mirror_queen.png", baseHex: "#f472b6", size: 96, anim: "flap" },
  },
  item: {
    chest: { file: "item_chest.png", size: 64 },
    heal: { file: "item_heal.png", size: 64 },
    magnet: { file: "item_magnet.png", size: 64 },
    prop_meadow: { file: "prop_meadow.png", size: 64 },
    prop_forest: { file: "prop_forest.png", size: 64 },
    prop_cave: { file: "prop_cave.png", size: 64 },
    prop_astral: { file: "prop_astral.png", size: 64 },
    prop_beach: { file: "prop_beach.png", size: 64 },
    prop_volcano: { file: "prop_volcano.png", size: 64 },
    prop_closet: { file: "prop_closet.png", size: 64 },
  },
};

// 敵バリエーション色変換定義
const ENEMY_VARIANT_TINTS = {
  "slime:green": { mode: "hue", targetHex: "#5ce08a", hueRange: [175, 235] },
  "slime:pink": { mode: "hue", targetHex: "#ff8ec7", hueRange: [175, 235] },
  "bat:crimson": { mode: "hue", targetHex: "#c93b60", hueRange: [250, 325] },
  "goblin:dark": { mode: "darken_hue", skinHex: "#5d8a5e", clothHex: "#5b3b75" },
  "wolf:crimson": { mode: "tint_low_sat", targetHex: "#a83c58", strength: 0.48 },
  "skeleton:azure": { mode: "tint_low_sat", targetHex: "#7dd3fc", strength: 0.45 },
  "golem:amethyst": { mode: "hue", targetHex: "#c084fc", hueRange: [175, 235] },
  "coral_crab:azure": { mode: "hue", targetHex: "#38bdf8", hueRange: [340, 38] },
  "jellyfish:pink": { mode: "hue", targetHex: "#f472b6", hueRange: [165, 235] },
  "imp:violet": { mode: "hue", targetHex: "#a855f7", hueRange: [340, 38] },
  "lava_knight:obsidian": { mode: "hue", targetHex: "#38bdf8", hueRange: [10, 62] },
  "phantom_doll:midnight": { mode: "hue", targetHex: "#6366f1", hueRange: [300, 20] },
  "mirror_knight:crimson": { mode: "tint_low_sat", targetHex: "#f43f5e", strength: 0.45 },
  // ボス連戦用色違いバリエーション
  "king_slime:emerald": { mode: "hue", targetHex: "#34d399", hueRange: [180, 245] },
  "treant:autumn": { mode: "hue", targetHex: "#f97316", hueRange: [65, 165] },
  "crystal_dragon:amethyst": { mode: "hue", targetHex: "#c084fc", hueRange: [175, 245] },
  "crystal_dragon:emerald": { mode: "hue", targetHex: "#34d399", hueRange: [175, 245] },
  "crystal_dragon:azure": { mode: "hue", targetHex: "#22d3ee", hueRange: [175, 315] },
  "crystal_dragon:crimson": { mode: "hue", targetHex: "#fb7185", hueRange: [175, 245] },
  "kraken_queen:coral": { mode: "hue", targetHex: "#fb7185", hueRange: [175, 255] },
  "kraken_queen:abyss": { mode: "hue", targetHex: "#8b5cf6", hueRange: [175, 255] },
  "inferno_phoenix:azure": { mode: "hue", targetHex: "#38bdf8", hueRange: [340, 58] },
  "inferno_phoenix:gold": { mode: "hue", targetHex: "#facc15", hueRange: [340, 35] },
  "inferno_phoenix:violet": { mode: "hue", targetHex: "#a855f7", hueRange: [340, 58] },
  "grand_mirror_queen:sapphire": { mode: "hue", targetHex: "#38bdf8", hueRange: [265, 355] },
  "grand_mirror_queen:emerald": { mode: "hue", targetHex: "#34d399", hueRange: [265, 355] },
  "grand_mirror_queen:eclipse": { mode: "hue", targetHex: "#6366f1", hueRange: [265, 355] },
};

// 髪色テーマごとのHSV変換パラメータ（元画像は sakura ピンク H≈340°）
const HAIR_HSV_PROFILES = {
  sakura: null, // 元画像をそのまま使用
  lavender: { hairHue: 266, hairSatMult: 0.92, hairValMult: 0.97, eyeHue: 268 },
  aqua: { hairHue: 202, hairSatMult: 0.95, hairValMult: 1.0, eyeHue: 204 },
  blonde: { hairHue: 47, hairSatMult: 1.05, hairValMult: 1.06, eyeHue: 205 },
  midnight: { hairHue: 256, hairSatMult: 0.72, hairValMult: 0.44, eyeHue: 348 },
  mint: { hairHue: 158, hairSatMult: 0.85, hairValMult: 0.99, eyeHue: 174 },
};

const pngAssets = {
  loaded: false,
  loading: false,
  version: 0,
  images: new Map(), // key: "base" or "slot:spriteId" -> HTMLImageElement
  listeners: new Set(),
};

const recoloredBaseCache = new Map(); // hairThemeId -> HTMLCanvasElement (128x160)
const recoloredLayerCache = new Map(); // "slot:spriteId:hex" -> HTMLCanvasElement (128x160)

function notifySpriteListeners() {
  for (const cb of pngAssets.listeners) {
    try {
      cb();
    } catch (err) {
      console.error(err);
    }
  }
}

export function onSpritesAssetsReady(cb, priorityKeys = null) {
  if (pngAssets.loaded) {
    cb();
    return () => {};
  }
  pngAssets.listeners.add(cb);
  ensurePngAssetsLoading(priorityKeys);
  return () => pngAssets.listeners.delete(cb);
}

function loadSpriteEntry(key, src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      pngAssets.images.set(key, img);
      resolve({ key, ok: true });
    };
    img.onerror = () => {
      resolve({ key, ok: false });
    };
    img.src = src;
  });
}

function ensurePngAssetsLoading(priorityKeys = null) {
  if (pngAssets.loading || pngAssets.loaded || typeof Image === "undefined") return;
  pngAssets.loading = true;

  const pSet = priorityKeys ? new Set(priorityKeys) : new Set();
  const phase1 = [["base", PNG_SPRITE_BASE_PATH + PNG_LAYER_MANIFEST.base.file]];
  const phase2Enemies = [];
  const phase2Others = [];

  for (const slot of ["face", "head", "body", "arms", "waist", "feet", "weapon", "enemy", "item"]) {
    for (const [spriteId, def] of Object.entries(PNG_LAYER_MANIFEST[slot] || {})) {
      const key = `${slot}:${spriteId}`;
      const pair = [key, PNG_SPRITE_BASE_PATH + def.file];
      if (slot === "face" || slot === "item" || pSet.has(key)) {
        phase1.push(pair);
      } else if (slot === "enemy") {
        phase2Enemies.push(pair);
      } else {
        phase2Others.push(pair);
      }
    }
  }

  const phase2Queue = [...phase2Enemies, ...phase2Others];
  const finishAll = () => {
    pngAssets.loaded = true;
    pngAssets.loading = false;
    pngAssets.version += 1;
    itemIconCache.clear();
    enemyCache.clear();
    chestCanvasCache = null;
    notifySpriteListeners();
  };

  // フェーズ1: 素体・表情・アイテム・現在装備＆所持中装備を最優先ロード
  Promise.all(phase1.map(([k, src]) => loadSpriteEntry(k, src))).then(() => {
    pngAssets.version += 1;
    itemIconCache.clear();
    chestCanvasCache = null;
    notifySpriteListeners();

    if (phase2Queue.length === 0) {
      finishAll();
      return;
    }

    // フェーズ2: 敵→未所持衣装の順で同時最大8並列バックグラウンド読み込み
    const MAX_CONCURRENT = 8;
    let cursor = 0;
    let enemyRemaining = phase2Enemies.length;
    const workerCount = Math.min(MAX_CONCURRENT, phase2Queue.length);

    const runWorker = async () => {
      while (cursor < phase2Queue.length) {
        const [k, src] = phase2Queue[cursor++];
        await loadSpriteEntry(k, src);
        if (k.startsWith("enemy:")) {
          enemyRemaining -= 1;
          if (enemyRemaining === 0) {
            pngAssets.version += 1;
            enemyCache.clear();
            notifySpriteListeners();
          }
        }
      }
    };

    Promise.all(Array.from({ length: workerCount }, () => runWorker())).then(finishAll);
  });
}

function hexToRgb(hex) {
  const clean = (hex || "").replace("#", "");
  if (clean.length !== 6) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function hsvToRgb(h, s, v) {
  const hn = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = v - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return [
    Math.max(0, Math.min(255, Math.round((r1 + m) * 255))),
    Math.max(0, Math.min(255, Math.round((g1 + m) * 255))),
    Math.max(0, Math.min(255, Math.round((b1 + m) * 255))),
  ];
}

function hueInRange(h, minH, maxH) {
  if (minH <= maxH) return h >= minH && h <= maxH;
  return h >= minH || h <= maxH;
}

// 素体PNGの髪・瞳のみを6色テーマへHSV変換してキャッシュ（ピンク系インナー・肌・頬・口は保持）
function getRecoloredBaseCanvas(hairThemeId = "sakura") {
  const baseImg = pngAssets.images.get("base");
  if (!baseImg) return null;
  if (recoloredBaseCache.has(hairThemeId)) return recoloredBaseCache.get(hairThemeId);

  const canvas = createCanvas(SPRITE_W, SPRITE_H);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(baseImg, 0, 0, SPRITE_W, SPRITE_H);

  const profile = HAIR_HSV_PROFILES[hairThemeId];
  if (!profile) {
    recoloredBaseCache.set(hairThemeId, canvas);
    return canvas;
  }

  const imgData = ctx.getImageData(0, 0, SPRITE_W, SPRITE_H);
  const d = imgData.data;

  for (let y = 0; y < 80; y++) {
    for (let x = 0; x < SPRITE_W; x++) {
      // y>=67 の中央部（首・鎖骨・インナー上部）は変換対象外（左右ツインテ毛先のみ許可）
      if (y >= 67 && x >= 46 && x <= 84) continue;

      const idx = (y * SPRITE_W + x) * 4;
      if (d[idx + 3] === 0) continue;

      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      const [h, s, v] = rgbToHsv(r, g, b);

      // 頬・口エリア（顔中央下寄り）の肌・チーク・口は除外
      const inMouthOrCheek = y >= 52 && y <= 65 && x >= 53 && x <= 82;
      if (inMouthOrCheek) continue;

      // 瞳エリア（実測座標：左目 x=53..64 / 右目 x=74..83, y=42..52）
      const inEyeBox = y >= 42 && y <= 52 && ((x >= 53 && x <= 64) || (x >= 74 && x <= 83));
      if (inEyeBox) {
        if (y >= 46 && s > 0.2 && v > 0.16 && v < 0.85 && hueInRange(h, 290, 10)) {
          const [nr, ng, nb] = hsvToRgb(profile.eyeHue, Math.min(1, s * 1.05), v);
          d[idx] = nr;
          d[idx + 1] = ng;
          d[idx + 2] = nb;
          continue;
        }
        if (y >= 45) continue;
      }

      // 肌色（暖色オレンジ〜ピーチ H=7..45°, 高明度）は除外
      if (h >= 7 && h <= 45 && v > 0.56) continue;

      // さくらピンクの髪＆髪ハイライト＆濃いローズ系アウトラインを変換
      const isPinkHair = hueInRange(h, 295, 10) && s > 0.12;
      const isDarkHairOutline = y < 64 && v < 0.5 && hueInRange(h, 290, 20) && s > 0.15;
      if (isPinkHair || isDarkHairOutline) {
        const hueDelta = ((h - 342 + 540) % 360) - 180;
        const targetH = profile.hairHue + hueDelta * 0.45;
        let targetS = Math.min(1, s * profile.hairSatMult);
        let targetV = Math.min(1, v * profile.hairValMult);
        if (isDarkHairOutline && hairThemeId === "midnight") {
          targetV = Math.max(0.08, v * 0.55);
        } else if (isDarkHairOutline) {
          targetV = Math.min(0.45, v * 0.96);
          targetS = Math.min(0.75, Math.max(0.32, s));
        }
        const [nr, ng, nb] = hsvToRgb(targetH, targetS, targetV);
        d[idx] = nr;
        d[idx + 1] = ng;
        d[idx + 2] = nb;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  recoloredBaseCache.set(hairThemeId, canvas);
  return canvas;
}

// 装備PNGレイヤーを装備のパレットカラー（palette["1"]）に合わせて色変換キャッシュ
function getArmorPngCanvas(slot, item) {
  if (!item || !item.spriteId) return null;
  const def = PNG_LAYER_MANIFEST[slot]?.[item.spriteId];
  if (!def) return null;
  const img = pngAssets.images.get(`${slot}:${item.spriteId}`);
  if (!img) return null;

  const targetHex = (item.palette?.["1"] || def.baseHex || "").toLowerCase();
  const baseHex = (def.baseHex || "").toLowerCase();
  if (!targetHex || targetHex === baseHex) return img;

  const cacheKey = `${slot}:${item.spriteId}:${targetHex}`;
  if (recoloredLayerCache.has(cacheKey)) return recoloredLayerCache.get(cacheKey);

  const baseRgb = hexToRgb(baseHex);
  const targetRgb = hexToRgb(targetHex);
  if (!baseRgb || !targetRgb) return img;

  const [baseH, baseS, baseV] = rgbToHsv(baseRgb.r, baseRgb.g, baseRgb.b);
  const [targetH, targetS, targetV] = rgbToHsv(targetRgb.r, targetRgb.g, targetRgb.b);

  const canvas = createCanvas(SPRITE_W, SPRITE_H);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, SPRITE_W, SPRITE_H);

  const imgData = ctx.getImageData(0, 0, SPRITE_W, SPRITE_H);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const [h, s, v] = rgbToHsv(r, g, b);

    // 白レース・白襟・極端な暗色アウトラインは保護
    if (v < 0.16) continue;
    if (!def.keepLowSat && s < 0.16 && v > 0.78) continue;

    let match = false;
    if (def.targetHueRange) {
      match = s > 0.18 && hueInRange(h, def.targetHueRange[0], def.targetHueRange[1]);
    } else if (def.keepLowSat) {
      // 低彩度（銀・黒・ダークパープル系）装備の色変え：ピンク内耳・赤宝石・白フリル以外を対象
      const isWhiteFrill = s < 0.12 && v > 0.88;
      const isAccentColor = s > 0.42 && (hueInRange(h, 315, 18) || hueInRange(h, 38, 60) || hueInRange(h, 190, 225));
      match = !isWhiteFrill && !isAccentColor;
    } else {
      const dh = Math.abs(((h - baseH + 540) % 360) - 180);
      match = s > 0.18 && dh < 48;
    }

    if (match) {
      const hueDiff = ((h - baseH + 540) % 360) - 180;
      const newH = targetS < 0.08 ? h : targetH + hueDiff * 0.35;
      const satRatio = baseS > 0.12 ? targetS / baseS : 1;
      const newS =
        targetS < 0.08
          ? Math.min(0.08, s * 0.35)
          : def.keepLowSat
            ? Math.min(0.95, Math.max(targetS * 0.65, s * 0.9 + targetS * 0.35))
            : Math.min(1, s * Math.max(0.45, Math.min(1.6, satRatio)));
      const valRatio = baseV > 0.15 ? Math.max(0.55, Math.min(1.45, targetV / baseV)) : 1;
      const newV = Math.min(1, v * (0.45 + 0.55 * valRatio));
      const [nr, ng, nb] = hsvToRgb(newH, newS, newV);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  recoloredLayerCache.set(cacheKey, canvas);
  return canvas;
}

// 武器PNG（64x64）を装備のパレットカラー（刀身・宝玉）に合わせて色変換キャッシュ
function getWeaponPngCanvas(item) {
  if (!item || !item.spriteId) return null;
  const def = PNG_LAYER_MANIFEST.weapon?.[item.spriteId];
  if (!def) return null;
  const img = pngAssets.images.get(`weapon:${item.spriteId}`);
  if (!img) return null;

  const targetHex = (item.palette?.["1"] || def.baseHex || "").toLowerCase();
  const baseHex = (def.baseHex || "").toLowerCase();
  if (!targetHex || targetHex === baseHex) return img;

  const cacheKey = `weapon:${item.spriteId}:${targetHex}`;
  if (recoloredLayerCache.has(cacheKey)) return recoloredLayerCache.get(cacheKey);

  const targetRgb = hexToRgb(targetHex);
  if (!targetRgb) return img;
  const [targetH, targetS, targetV] = rgbToHsv(targetRgb.r, targetRgb.g, targetRgb.b);

  const canvas = createCanvas(WEAPON_SPRITE_SIZE, WEAPON_SPRITE_SIZE);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, WEAPON_SPRITE_SIZE, WEAPON_SPRITE_SIZE);

  const imgData = ctx.getImageData(0, 0, WEAPON_SPRITE_SIZE, WEAPON_SPRITE_SIZE);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const [h, s, v] = rgbToHsv(d[i], d[i + 1], d[i + 2]);
    if (v < 0.22) continue;

    if (def.mode === "orb") {
      // 魔法杖：ピンク宝玉（H=300..12°）を新色へ変換（金星・紫柄は維持）
      if (s > 0.22 && hueInRange(h, 300, 12)) {
        const [nr, ng, nb] = hsvToRgb(targetH, Math.min(1, s * Math.max(0.65, targetS + 0.15)), Math.min(1, v * (0.65 + 0.35 * targetV)));
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      }
    } else if (def.mode === "tint" && def.targetHueRange) {
      // テーマカラー武器：指定色相レンジのみ新色へ変換（金装飾・白レース・木柄は保護）
      if (s > 0.18 && hueInRange(h, def.targetHueRange[0], def.targetHueRange[1])) {
        const [nr, ng, nb] = hsvToRgb(targetH, Math.min(1, s * Math.max(0.55, targetS + 0.1)), Math.min(1, v * (0.62 + 0.38 * targetV)));
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      }
    } else {
      // 剣・短剣・大剣・槍：金属刀身（低彩度銀〜淡青）のみ新色へティント（金の鍔・赤/茶の柄やリボンは保護）
      const isWarmAccent = s > 0.28 && (hueInRange(h, 310, 62));
      const isCoolBlade = !isWarmAccent && (s < 0.55 || hueInRange(h, 180, 255));
      if (isCoolBlade && v > 0.36) {
        const tintS = v > 0.94 ? Math.min(0.22, targetS * 0.35) : Math.min(0.92, Math.max(targetS * 0.72, s * 0.5 + targetS * 0.45));
        const tintV = Math.min(1, v * (0.58 + 0.42 * Math.max(0.65, targetV)));
        const [nr, ng, nb] = hsvToRgb(targetH, tintS, tintV);
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  recoloredLayerCache.set(cacheKey, canvas);
  return canvas;
}

// 32x40 レガシー防具マップを 128x160 素体プロポーションに合わせてフォールバック描画
function drawLegacyArmorScaled(ctx, slot, map, palette, dx = 0, dy = 0, clipY0 = 0, clipY1 = CHAR_H) {
  let sx = 4;
  let sy = 4;
  let ox = 0;
  let oy = 0;
  if (slot === "head") {
    sx = 3.8;
    sy = 3.6;
    ox = 3;
    oy = -2;
  } else if (slot === "body") {
    sx = 3.5;
    sy = 3.5;
    ox = 8;
    oy = 11;
  } else if (slot === "waist") {
    sx = 3.6;
    sy = 3.6;
    ox = 6;
    oy = 6;
  } else if (slot === "feet") {
    sx = 3.8;
    sy = 4.0;
    ox = 3;
    oy = 5;
  }
  const pw = Math.ceil(sx);
  const ph = Math.ceil(sy);
  for (let y = Math.max(0, clipY0); y < Math.min(map.length, clipY1); y++) {
    const row = map[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(ox + x * sx + dx), Math.round(oy + y * sy + dy), pw, ph);
    }
  }
}

// 128x160 素体キャンバスに表情差分PNG（face_attack.png / face_hurt.png）を合成（防具・髪色テーマとは独立して適用可能）
function applyExpressionOverlay(sourceCanvas, expression) {
  if (!expression || expression === "normal") return sourceCanvas;
  const faceImg = pngAssets.images.get(`face:${expression}`);
  if (!faceImg) return sourceCanvas;

  const canvas = createCanvas(SPRITE_W, SPRITE_H);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sourceCanvas, 0, 0, SPRITE_W, SPRITE_H);
  ctx.drawImage(faceImg, 0, 0, SPRITE_W, SPRITE_H);
  return canvas;
}

// 装備変更時にのみ呼ばれる：高精細PNG素体＋防具5部位を合成し、全アニメーションフレームを 128x160 オフスクリーンキャッシュ
export class CharacterSpriteCache {
  constructor() {
    this.frames = {
      idle0: createCanvas(SPRITE_W, SPRITE_H),
      idle1: createCanvas(SPRITE_W, SPRITE_H),
      walk0: createCanvas(SPRITE_W, SPRITE_H),
      walk1: createCanvas(SPRITE_W, SPRITE_H),
      walk2: createCanvas(SPRITE_W, SPRITE_H),
      walk3: createCanvas(SPRITE_W, SPRITE_H),
      walk4: createCanvas(SPRITE_W, SPRITE_H),
      walk5: createCanvas(SPRITE_W, SPRITE_H),
      walk6: createCanvas(SPRITE_W, SPRITE_H),
      walk7: createCanvas(SPRITE_W, SPRITE_H),
      attack0: createCanvas(SPRITE_W, SPRITE_H),
      attack1: createCanvas(SPRITE_W, SPRITE_H),
      hurt0: createCanvas(SPRITE_W, SPRITE_H),
    };
    this.weaponCanvas = createCanvas(WEAPON_SPRITE_SIZE, WEAPON_SPRITE_SIZE);
    this.cacheKey = "";
    this.lastEquipped = null;
    this.lastHairTheme = "sakura";
    this.usingPng = false;

    ensurePngAssetsLoading();
  }

  // 装備一式＋髪色テーマからキャッシュを再構築
  rebuild(equippedItems, hairThemeId = "sakura", force = false) {
    this.lastEquipped = equippedItems;
    this.lastHairTheme = hairThemeId;

    const basePng = getRecoloredBaseCanvas(hairThemeId);
    const pngFlag = basePng ? `png_v${pngAssets.version}` : "legacy";
    const key =
      pngFlag +
      "::" +
      hairThemeId +
      "::" +
      ["head", "body", "arms", "waist", "feet", "weapon"]
        .map((s) => {
          const it = equippedItems[s];
          return it ? `${it.spriteId}:${JSON.stringify(it.palette || {})}` : "none";
        })
        .join("|");
    if (!force && key === this.cacheKey) return;
    this.cacheKey = key;
    this.usingPng = Boolean(basePng);

    if (basePng) {
      this._rebuildPng(basePng, equippedItems);
    } else {
      this._rebuildLegacy(equippedItems, hairThemeId);
    }

    // 武器レイヤー（64x64 高精細PNG優先、未ロード時は16x16マップを拡大フォールバック）
    const wctx = this.weaponCanvas.getContext("2d");
    wctx.clearRect(0, 0, WEAPON_SPRITE_SIZE, WEAPON_SPRITE_SIZE);
    wctx.imageSmoothingEnabled = false;
    const weapon = equippedItems.weapon;
    const weaponPng = getWeaponPngCanvas(weapon);
    if (weaponPng) {
      wctx.drawImage(weaponPng, 0, 0, WEAPON_SPRITE_SIZE, WEAPON_SPRITE_SIZE);
    } else if (weapon && weapon.spriteId && WEAPON_MAPS[weapon.spriteId]) {
      const tmpW = createCanvas(16, 16);
      drawPixelMap(tmpW.getContext("2d"), WEAPON_MAPS[weapon.spriteId], weapon.palette);
      wctx.drawImage(tmpW, 0, 0, WEAPON_SPRITE_SIZE, WEAPON_SPRITE_SIZE);
    }
  }

  _rebuildPng(baseCanvas, equippedItems) {
    const getLayer = (slot) => {
      const item = equippedItems[slot];
      if (!item || !item.spriteId) return null;
      const png = getArmorPngCanvas(slot, item);
      if (png) return { type: "png", img: png };
      const map = ARMOR_MAPS[slot]?.[item.spriteId];
      return map ? { type: "legacy", slot, map, pal: item.palette } : null;
    };

    const layerFeet = getLayer("feet");
    const layerBody = getLayer("body");
    const layerWaist = getLayer("waist");
    const layerArms = getLayer("arms");
    const layerHead = getLayer("head");

    // 128x160 上での関節座標（左右脚は実際の隙間 x=68 で分割、股関節 y=114、左右肘で前腕スイング）
    const LEG_SPLIT_Y = 114;
    const LEG_MID_X = 68;
    const LEFT_HIP = { x: 58, y: 114 };
    const RIGHT_HIP = { x: 75, y: 114 };
    const LEFT_ELBOW = { x: 49, y: 88 };
    const RIGHT_ELBOW = { x: 81, y: 91 };
    const WAIST_PIVOT = { x: 64, y: 108 };

    const drawLayerFull = (ctx, layer) => {
      if (!layer) return;
      if (layer.type === "png") {
        ctx.drawImage(layer.img, 0, 0, SPRITE_W, SPRITE_H);
      } else {
        drawLegacyArmorScaled(ctx, layer.slot, layer.map, layer.pal, 0, 0);
      }
    };

    const drawLayerSlice = (ctx, layer, sx, sy, sw, sh, dx, dy) => {
      if (!layer) return;
      if (layer.type === "png") {
        ctx.drawImage(layer.img, sx, sy, sw, sh, dx, dy, sw, sh);
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(dx, dy, sw, sh);
        ctx.clip();
        drawLegacyArmorScaled(ctx, layer.slot, layer.map, layer.pal, dx - sx, dy - sy);
        ctx.restore();
      }
    };

    // 左右前腕のクリップパス（肘でわずかに重なる領域で綺麗にスイング）
    const clipLeftArm = (ctx) => {
      ctx.beginPath();
      ctx.moveTo(0, 86);
      ctx.lineTo(54, 86);
      ctx.lineTo(44, 116);
      ctx.lineTo(0, 116);
      ctx.closePath();
      ctx.clip();
    };
    const clipRightArm = (ctx) => {
      ctx.beginPath();
      ctx.moveTo(78, 89);
      ctx.lineTo(SPRITE_W, 89);
      ctx.lineTo(SPRITE_W, 116);
      ctx.lineTo(86, 116);
      ctx.closePath();
      ctx.clip();
    };
    // 上半身本体（両前腕を除外した中央の頭・胴・腰）
    const clipTorsoAndHead = (ctx) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(SPRITE_W, 0);
      ctx.lineTo(SPRITE_W, 91);
      ctx.lineTo(79, 91);
      ctx.lineTo(86, 117);
      ctx.lineTo(44, 117);
      ctx.lineTo(53, 88);
      ctx.lineTo(0, 88);
      ctx.closePath();
      ctx.clip();
    };

    // 片脚（素体＋足防具）を股関節ピボットで自然に振り出し・蹴り出し描画
    const drawLeg = (ctx, isRight, angle, dx, dy) => {
      const sx = isRight ? LEG_MID_X : 0;
      const sw = isRight ? SPRITE_W - LEG_MID_X : LEG_MID_X;
      const hip = isRight ? RIGHT_HIP : LEFT_HIP;
      const footTopY = LEG_SPLIT_Y - 6;

      ctx.save();
      ctx.translate(hip.x + dx, hip.y + dy);
      ctx.rotate(angle);
      ctx.translate(-hip.x, -hip.y);
      ctx.drawImage(baseCanvas, sx, LEG_SPLIT_Y - 2, sw, SPRITE_H - (LEG_SPLIT_Y - 2), sx, LEG_SPLIT_Y - 2, sw, SPRITE_H - (LEG_SPLIT_Y - 2));
      if (layerFeet) {
        drawLayerSlice(ctx, layerFeet, sx, footTopY, sw, SPRITE_H - footTopY, sx, footTopY);
      }
      ctx.restore();
    };

    const idleBaseCanvas = applyExpressionOverlay(baseCanvas, "idle");
    const attackBaseCanvas = applyExpressionOverlay(baseCanvas, "attack");
    const hurtBaseCanvas = applyExpressionOverlay(baseCanvas, "hurt");

    const renderPose = (targetCanvas, opts = {}) => {
      const {
        faceCanvas = idleBaseCanvas,
        bodyDx = 0,
        bodyDy = 0,
        bodyTilt = 0,
        leftLegAngle = 0,
        rightLegAngle = 0,
        leftLegDx = 0,
        rightLegDx = 0,
        leftLegDy = 0,
        rightLegDy = 0,
        leftArmAngle = 0,
        rightArmAngle = 0,
        rightLegInFront = true,
      } = opts;

      const ctx = targetCanvas.getContext("2d");
      ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);
      ctx.imageSmoothingEnabled = false;

      // 1. 両脚（後ろへ引いている脚を奥、前に踏み出している脚を手前に描画して立体感を出す）
      if (rightLegInFront) {
        drawLeg(ctx, false, leftLegAngle, bodyDx + leftLegDx, leftLegDy);
        drawLeg(ctx, true, rightLegAngle, bodyDx + rightLegDx, rightLegDy);
      } else {
        drawLeg(ctx, true, rightLegAngle, bodyDx + rightLegDx, rightLegDy);
        drawLeg(ctx, false, leftLegAngle, bodyDx + leftLegDx, leftLegDy);
      }

      // 2. 上半身グループ（前傾＋上下バウンスを腰ピボット基準で適用）
      ctx.save();
      ctx.translate(WAIST_PIVOT.x + bodyDx, WAIST_PIVOT.y + bodyDy);
      ctx.rotate(bodyTilt);
      ctx.translate(-WAIST_PIVOT.x, -WAIST_PIVOT.y);

      // 2a. 奥側（左）の前腕＆腕防具を肘ピボットでカウンタースイング
      ctx.save();
      ctx.translate(LEFT_ELBOW.x, LEFT_ELBOW.y);
      ctx.rotate(leftArmAngle);
      ctx.translate(-LEFT_ELBOW.x, -LEFT_ELBOW.y);
      clipLeftArm(ctx);
      ctx.drawImage(baseCanvas, 0, 0, SPRITE_W, SPRITE_H);
      if (layerArms) drawLayerFull(ctx, layerArms);
      ctx.restore();

      // 2b. 素体の頭・胴・腰（両前腕以外の本体）
      ctx.save();
      clipTorsoAndHead(ctx);
      ctx.drawImage(faceCanvas, 0, 0, SPRITE_W, SPRITE_H);
      ctx.restore();

      // 2c. 胴防具・腰防具・頭防具（胴→腰の順でベルト・リボンが繋ぎ目を綺麗にカバー）
      if (layerBody) drawLayerFull(ctx, layerBody);
      if (layerWaist) drawLayerFull(ctx, layerWaist);
      if (layerHead) drawLayerFull(ctx, layerHead);

      // 2d. 手前側（右・武器側）の前腕＆腕防具を肘ピボットでカウンタースイング
      ctx.save();
      ctx.translate(RIGHT_ELBOW.x, RIGHT_ELBOW.y);
      ctx.rotate(rightArmAngle);
      ctx.translate(-RIGHT_ELBOW.x, -RIGHT_ELBOW.y);
      clipRightArm(ctx);
      ctx.drawImage(baseCanvas, 0, 0, SPRITE_W, SPRITE_H);
      if (layerArms) drawLayerFull(ctx, layerArms);
      ctx.restore();

      ctx.restore();
    };

    // 待機2フレーム（自然な呼吸バウンス）
    renderPose(this.frames.idle0, {});
    renderPose(this.frames.idle1, { bodyDy: 2 });

    // 歩行8フレームサイクル（3/4視点で左右の歩幅が均等に抜ける本格的なストライド歩行）
    for (let i = 0; i < WALK_FRAME_COUNT; i++) {
      const phase = (i / WALK_FRAME_COUNT) * Math.PI * 2;
      const stride = Math.cos(phase); // +1: 右脚前＆左脚後ろ / -1: 左脚前＆右脚後ろ
      const swingVel = Math.sin(phase); // >0: 左脚が前へ振り出し中 / <0: 右脚が前へ振り出し中

      // 3/4視点の左右股関節オフセット(17px)を補正し、左脚前(walk4)でも足が交差後に綺麗に前へ抜けるよう設計
      const rightLegAngle = stride >= 0 ? -stride * 0.19 : -stride * 0.34;
      const leftLegAngle = stride >= 0 ? stride * 0.19 : stride * 0.34;
      const rightLegDx = stride >= 0 ? stride * 0.8 : stride * 5.2;
      const leftLegDx = stride >= 0 ? -stride * 0.8 : -stride * 5.2;

      // 接地推進中の足は地面に着き(dy≈0)、前へ振り戻す遊脚のみ自然に持ち上げる
      const leftLegDy = Math.max(0, swingVel) * -4.2;
      const rightLegDy = Math.max(0, -swingVel) * -4.2;

      // 物理的に正しい上下バウンス：開脚接地時に沈み(+1.8)、片足通過時に浮く(-1.8)
      const bodyDy = Math.round((Math.cos(phase * 2) * 1.8) * 10) / 10;
      // 進行方向へ軽く前傾
      const bodyTilt = 0.04 + Math.cos(phase * 2) * 0.012;

      // 腕は脚と逆位相で自然に振る（肘ズレしない自然な振り幅）
      const leftArmAngle = -stride * 0.16;
      const rightArmAngle = stride * 0.15;

      renderPose(this.frames[`walk${i}`], {
        bodyDy,
        bodyTilt,
        leftLegAngle,
        rightLegAngle,
        leftLegDx,
        rightLegDx,
        leftLegDy,
        rightLegDy,
        leftArmAngle,
        rightArmAngle,
        rightLegInFront: stride >= 0,
      });
    }

    // 攻撃2フレーム（振りかぶり構え → 踏み込み振り抜き）＋気合表情
    renderPose(this.frames.attack0, {
      faceCanvas: attackBaseCanvas,
      bodyDx: -3,
      bodyDy: 2,
      bodyTilt: -0.05,
      rightLegAngle: -0.14,
      rightLegDy: -2,
      leftLegAngle: 0.12,
      rightArmAngle: -0.32,
      leftArmAngle: 0.16,
    });
    renderPose(this.frames.attack1, {
      faceCanvas: attackBaseCanvas,
      bodyDx: 4,
      bodyDy: 1,
      bodyTilt: 0.08,
      rightLegAngle: -0.24,
      leftLegAngle: 0.22,
      leftLegDy: -2,
      rightArmAngle: 0.26,
      leftArmAngle: -0.18,
    });

    // 被弾1フレーム（のけぞり＋ > < ダメージ表情）
    renderPose(this.frames.hurt0, {
      faceCanvas: hurtBaseCanvas,
      bodyDx: -4,
      bodyDy: 1,
      bodyTilt: -0.09,
      rightLegAngle: 0.14,
      leftLegAngle: -0.1,
      rightArmAngle: -0.24,
      leftArmAngle: 0.22,
    });
  }

  _rebuildLegacy(equippedItems, hairThemeId) {
    const girlPal = getBaseGirlPalette(hairThemeId);
    const getArmor = (slot) => {
      const item = equippedItems[slot];
      if (!item || !item.spriteId) return null;
      const map = ARMOR_MAPS[slot]?.[item.spriteId];
      return map ? { map, pal: item.palette } : null;
    };

    const armorFeet = getArmor("feet");
    const armorWaist = getArmor("waist");
    const armorBody = getArmor("body");
    const armorArms = getArmor("arms");
    const armorHead = getArmor("head");

    const walkHairMap = [...BASE_GIRL_MAP];
    walkHairMap[16] = "....ooodhhhkkSSSSSSkkhhddooo....";
    walkHairMap[17] = "....ooo..oohkkSSSSkkhoo..ooo....";
    walkHairMap[18] = ".....oo..kssussssssussk..oo.....";

    const attackHairMap = [...BASE_GIRL_MAP];
    attackHairMap[16] = "...ooodhhhhkkSSSSSSkkhhdoo......";
    attackHairMap[17] = "..ooo..ooohkkSSSSkkhoo.oo.......";
    attackHairMap[18] = "...oo....kssussssssussk.........";

    const tmp = createCanvas(CHAR_W, CHAR_H);
    const tctx = tmp.getContext("2d");

    const renderPose = (targetCanvas, opts = {}) => {
      const {
        baseMap = BASE_GIRL_MAP,
        bodyDx = 0,
        bodyDy = 0,
        leftLegDy = 0,
        rightLegDy = 0,
        leftArmDx = 0,
        leftArmDy = 0,
        rightArmDx = 0,
        rightArmDy = 0,
      } = opts;

      tctx.clearRect(0, 0, CHAR_W, CHAR_H);
      drawPixelMapClipped(tctx, baseMap, girlPal, bodyDx, leftLegDy, 0, 29, 16, CHAR_H);
      drawPixelMapClipped(tctx, baseMap, girlPal, bodyDx, rightLegDy, 16, 29, CHAR_W, CHAR_H);
      if (armorFeet) {
        drawPixelMapClipped(tctx, armorFeet.map, armorFeet.pal, bodyDx, leftLegDy, 0, 29, 16, CHAR_H);
        drawPixelMapClipped(tctx, armorFeet.map, armorFeet.pal, bodyDx, rightLegDy, 16, 29, CHAR_W, CHAR_H);
      }
      drawPixelMapClipped(tctx, baseMap, girlPal, bodyDx, bodyDy, 0, 0, CHAR_W, 19);
      drawPixelMapClipped(tctx, baseMap, girlPal, bodyDx, bodyDy, 11, 19, 21, 25);
      drawPixelMapClipped(tctx, baseMap, girlPal, bodyDx, bodyDy, 0, 25, CHAR_W, 29);
      if (armorBody) drawPixelMap(tctx, armorBody.map, armorBody.pal, bodyDx, bodyDy);
      if (armorWaist) drawPixelMap(tctx, armorWaist.map, armorWaist.pal, bodyDx, bodyDy);
      drawPixelMapClipped(tctx, baseMap, girlPal, bodyDx + leftArmDx, bodyDy + leftArmDy, 0, 19, 11, 25);
      drawPixelMapClipped(tctx, baseMap, girlPal, bodyDx + rightArmDx, bodyDy + rightArmDy, 21, 19, CHAR_W, 25);
      if (armorArms) {
        drawPixelMapClipped(tctx, armorArms.map, armorArms.pal, bodyDx + leftArmDx, bodyDy + leftArmDy, 0, 18, 16, 26);
        drawPixelMapClipped(tctx, armorArms.map, armorArms.pal, bodyDx + rightArmDx, bodyDy + rightArmDy, 16, 18, CHAR_W, 26);
      }
      if (armorHead) drawPixelMap(tctx, armorHead.map, armorHead.pal, bodyDx, bodyDy);

      const ctx = targetCanvas.getContext("2d");
      ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, SPRITE_W, SPRITE_H);
    };

    renderPose(this.frames.idle0, {});
    renderPose(this.frames.idle1, { bodyDy: 1 });
    renderPose(this.frames.walk0, { baseMap: walkHairMap, leftLegDy: -2, rightLegDy: 0, leftArmDy: 1, rightArmDy: -1 });
    renderPose(this.frames.walk1, { bodyDy: 1 });
    renderPose(this.frames.walk2, { baseMap: walkHairMap, leftLegDy: 0, rightLegDy: -2, leftArmDy: -1, rightArmDy: 1 });
    renderPose(this.frames.walk3, { bodyDy: 1 });
    for (let i = 4; i < WALK_FRAME_COUNT; i++) {
      const ctx = this.frames[`walk${i}`].getContext("2d");
      ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);
      ctx.drawImage(this.frames[`walk${i % 4}`], 0, 0);
    }
    renderPose(this.frames.attack0, { bodyDx: -1, bodyDy: 1, rightLegDy: -1, leftArmDx: -1, rightArmDx: -1, rightArmDy: -2 });
    renderPose(this.frames.attack1, { baseMap: attackHairMap, bodyDx: 1, leftLegDy: -1, leftArmDx: -1, leftArmDy: 1, rightArmDx: 2, rightArmDy: 1 });
    renderPose(this.frames.hurt0, { bodyDx: -2, bodyDy: 1, leftArmDx: -1, leftArmDy: -1, rightArmDx: 1, rightArmDy: -1 });
  }

  getFrame(state, animTime) {
    if (state === "hurt") return this.frames.hurt0;
    if (state === "attack0") return this.frames.attack0;
    if (state === "attack1") return this.frames.attack1;
    if (state === "walk") {
      const idx = Math.floor(animTime * WALK_ANIM_FPS) % WALK_FRAME_COUNT;
      return this.frames[`walk${idx}`];
    }
    return Math.floor(animTime * 2.4) % 2 === 0 ? this.frames.idle0 : this.frames.idle1;
  }
}

// 敵＆宝箱のオフスクリーンキャッシュ
const enemyCache = new Map();
let chestCanvasCache = null;

export function isEnemyPngReady(kind = "slime") {
  return pngAssets.images.has(`enemy:${kind}`);
}

function getRecoloredEnemyBase(kind, variant) {
  const def = PNG_LAYER_MANIFEST.enemy?.[kind];
  if (!def) return null;
  const img = pngAssets.images.get(`enemy:${kind}`);
  if (!img) return null;
  const size = def.size || 64;

  const tintKey = `${kind}:${variant}`;
  const tint = ENEMY_VARIANT_TINTS[tintKey];
  if (!tint) return img;

  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;

  if (tint.mode === "hue") {
    const tr = hexToRgb(tint.targetHex);
    const [tH, tS, tV] = rgbToHsv(tr.r, tr.g, tr.b);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const [h, s, v] = rgbToHsv(d[i], d[i + 1], d[i + 2]);
      if (v < 0.2 || s < 0.16) continue;
      if (hueInRange(h, tint.hueRange[0], tint.hueRange[1])) {
        const [nr, ng, nb] = hsvToRgb(tH, Math.min(1, s * Math.max(0.7, tS)), Math.min(1, v * (0.72 + 0.28 * tV)));
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      }
    }
  } else if (tint.mode === "darken_hue") {
    const skinRgb = hexToRgb(tint.skinHex);
    const clothRgb = hexToRgb(tint.clothHex);
    const [sH] = rgbToHsv(skinRgb.r, skinRgb.g, skinRgb.b);
    const [cH] = rgbToHsv(clothRgb.r, clothRgb.g, clothRgb.b);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const [h, s, v] = rgbToHsv(d[i], d[i + 1], d[i + 2]);
      if (v < 0.18 || s < 0.15) continue;
      if (hueInRange(h, 68, 155)) {
        const [nr, ng, nb] = hsvToRgb(sH, Math.min(1, s * 0.72), v * 0.78);
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      } else if (hueInRange(h, 12, 48) && v < 0.75) {
        const [nr, ng, nb] = hsvToRgb(cH, Math.min(1, s * 0.82), v * 0.82);
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      }
    }
  } else if (tint.mode === "tint_low_sat") {
    const tr = hexToRgb(tint.targetHex);
    const k = tint.strength || 0.45;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const [h, s, v] = rgbToHsv(d[i], d[i + 1], d[i + 2]);
      // 暗い輪郭線や目の鮮やかな黄色/赤は保護
      if (v < 0.24 || (s > 0.55 && hueInRange(h, 30, 62))) continue;
      d[i] = Math.max(0, Math.min(255, Math.round(d[i] * (1 - k) + (tr.r * v) * k)));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(d[i + 1] * (1 - k) + (tr.g * v) * k)));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(d[i + 2] * (1 - k) + (tr.b * v) * k)));
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function getOrCreateFlashCanvas(baseCanvas, flashKey) {
  if (enemyCache.has(flashKey)) return enemyCache.get(flashKey);
  const w = baseCanvas.width;
  const h = baseCanvas.height;
  const fc = createCanvas(w, h);
  const fctx = fc.getContext("2d");
  fctx.drawImage(baseCanvas, 0, 0, w, h);
  fctx.globalCompositeOperation = "source-atop";
  fctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  fctx.fillRect(0, 0, w, h);
  fctx.globalCompositeOperation = "source-over";
  enemyCache.set(flashKey, fc);
  return fc;
}

export function getEnemySprite(kind, variant, frameIndex, flash = false) {
  const f = frameIndex % 2;
  const pngReady = pngAssets.images.has(`enemy:${kind}`);
  const key = `${pngReady ? "png" : "map"}:${kind}:${variant}:${f}`;
  if (enemyCache.has(key)) {
    const cached = enemyCache.get(key);
    return flash ? getOrCreateFlashCanvas(cached, `${key}:flash`) : cached;
  }

  if (pngReady) {
    const def = PNG_LAYER_MANIFEST.enemy[kind];
    const size = def.size || 64;
    const baseSrc = getRecoloredEnemyBase(kind, variant);
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = true;

    if (f === 0) {
      ctx.drawImage(baseSrc, 0, 0, size, size);
    } else {
      ctx.save();
      const anim = def.anim || "hop";
      if (anim === "squish") {
        // ぷるん潰れ
        ctx.translate(size / 2, size - 3);
        ctx.scale(1.06, 0.93);
        ctx.drawImage(baseSrc, -size / 2, -(size - 3), size, size);
      } else if (anim === "flap") {
        // 羽ばたき浮遊
        ctx.translate(size / 2, size / 2 - (size >= 96 ? 3 : 2));
        ctx.scale(1.03, 0.94);
        ctx.drawImage(baseSrc, -size / 2, -size / 2, size, size);
      } else if (anim === "run") {
        // 駆け足前傾
        ctx.translate(size / 2, size / 2 - 1);
        ctx.rotate(0.05);
        ctx.scale(1.04, 0.97);
        ctx.drawImage(baseSrc, -size / 2, -size / 2, size, size);
      } else if (anim === "heavy") {
        // どっしり沈み込み
        ctx.translate(size / 2, size - 2);
        ctx.scale(1.03, 0.97);
        ctx.drawImage(baseSrc, -size / 2, -(size - 4), size, size);
      } else {
        // 軽快ホップ
        ctx.translate(size / 2, size / 2 - 2);
        ctx.rotate(-0.04);
        ctx.drawImage(baseSrc, -size / 2, -size / 2, size, size);
      }
      ctx.restore();
    }

    enemyCache.set(key, canvas);
    return flash ? getOrCreateFlashCanvas(canvas, `${key}:flash`) : canvas;
  }

  const def = ENEMY_SPRITES[kind];
  if (!def) return null;
  const map = def.frames[f % def.frames.length];
  const pal = def.palettes[variant] || Object.values(def.palettes)[0];
  const canvas = createCanvas(16, 16);
  const ctx = canvas.getContext("2d");
  drawPixelMap(ctx, map, pal);
  enemyCache.set(key, canvas);
  return flash ? getOrCreateFlashCanvas(canvas, `${key}:flash`) : canvas;
}

export function getChestSprite() {
  if (!chestCanvasCache) {
    const chestImg = pngAssets.images.get("item:chest");
    if (chestImg) {
      chestCanvasCache = chestImg;
    } else {
      chestCanvasCache = createCanvas(16, 12);
      drawPixelMap(chestCanvasCache.getContext("2d"), CHEST_MAP, CHEST_PALETTE);
    }
  }
  return chestCanvasCache;
}

export function getPickupSprite(type) {
  return pngAssets.images.get(`item:${type}`) || null;
}

export function getPropSprite(theme = "meadow") {
  return pngAssets.images.get(`item:prop_${theme || "meadow"}`) || null;
}

// 装備カード用ドット絵アイコン（PNGレイヤー優先・バウンディングボックス中央配置キャッシュ）
const itemIconCache = new Map();

export function getItemIconDataUrl(item) {
  if (!item || !item.spriteId) return "";

  const pal = item.palette || {};
  const isWeapon = item.slot === "weapon";
  const pngSrc = isWeapon ? getWeaponPngCanvas(item) : getArmorPngCanvas(item.slot, item);
  const key = `${pngSrc ? "png" : "map"}:${item.slot}:${item.spriteId}:${JSON.stringify(pal)}`;
  if (itemIconCache.has(key)) return itemIconCache.get(key);

  if (pngSrc) {
    const srcW = isWeapon ? WEAPON_SPRITE_SIZE : SPRITE_W;
    const srcH = isWeapon ? WEAPON_SPRITE_SIZE : SPRITE_H;
    const tmp = createCanvas(srcW, srcH);
    const tctx = tmp.getContext("2d");
    tctx.drawImage(pngSrc, 0, 0, srcW, srcH);
    const data = tctx.getImageData(0, 0, srcW, srcH).data;
    let minX = srcW;
    let maxX = -1;
    let minY = srcH;
    let maxY = -1;
    for (let y = 0; y < srcH; y++) {
      for (let x = 0; x < srcW; x++) {
        if (data[(y * srcW + x) * 4 + 3] > 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= minX && maxY >= minY) {
      const size = 44;
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const scale = Math.min((size - 6) / bw, (size - 6) / bh);
      const dw = Math.max(1, Math.round(bw * scale));
      const dh = Math.max(1, Math.round(bh * scale));
      const ox = Math.floor((size - dw) / 2);
      const oy = Math.floor((size - dh) / 2);
      const canvas = createCanvas(size, size);
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = scale < 1;
      ctx.drawImage(tmp, minX, minY, bw, bh, ox, oy, dw, dh);
      const url = canvas.toDataURL();
      itemIconCache.set(key, url);
      return url;
    }
  }

  const map =
    item.slot === "weapon"
      ? WEAPON_MAPS[item.spriteId]
      : ARMOR_MAPS[item.slot]?.[item.spriteId];
  if (!map) return "";

  let minX = Infinity;
  let maxX = -1;
  let minY = Infinity;
  let maxY = -1;
  for (let y = 0; y < map.length; y++) {
    const row = map[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === " " || !pal[ch]) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < minX || maxY < minY) return "";

  const size = 40;
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const scale = Math.max(1, Math.min(4, Math.floor((size - 6) / Math.max(bw, bh))));
  const ox = Math.floor((size - bw * scale) / 2);
  const oy = Math.floor((size - bh * scale) / 2);

  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  for (let y = minY; y <= maxY; y++) {
    const row = map[y];
    for (let x = minX; x <= maxX; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const color = pal[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + (x - minX) * scale, oy + (y - minY) * scale, scale, scale);
    }
  }

  const url = canvas.toDataURL();
  itemIconCache.set(key, url);
  return url;
}
