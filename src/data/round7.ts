// 第七輪資料表（純資料，無邏輯）：難度、勢力劇本、據點建築、成就、隨機事件。
// 劇本的 ownerOverrides／garrisonScale／generalCity 只用 maps.ts／generals.ts
// 真實存在的 id（已 grep 核對；測試也會逐一驗證對應地圖 preset 內找得到）。
// 兵力一律以「人」計、顯示以萬算（40000 = 4萬），與前六輪一致。

export type Difficulty = 'easy' | 'normal' | 'hard';

export const DIFFICULTIES: { id: Difficulty; name: string; desc: string }[] = [
  { id: 'easy', name: '簡單', desc: 'AI 兵力較少、不主動打你的據點，適合第一次玩或想慢慢統一。' },
  { id: 'normal', name: '普通', desc: 'AI 與你勢均力敵，會正常進攻與擴張。' },
  { id: 'hard', name: '困難', desc: 'AI 兵力更多、會挑弱據點與斷補給據點下手，還會圍攻與斷你補給線。' },
];

// 第十一輪新增：帝國入侵戰 huangjin／靜滯核心爭奪戰 dongzhuo／大海港口爭奪戰 jingzhou／核心據點決戰 beifa
// （與 src/types/game.ts 的 ScenarioId 同步擴充，兩處必須一致。）
export type ScenarioId =
  | 'guandu'
  | 'chibi'
  | 'yiling'
  | 'wuzhangyuan'
  | 'huangjin'
  | 'dongzhuo'
  | 'jingzhou'
  | 'beifa';

export interface ScenarioDef {
  id: ScenarioId;
  name: string;
  year: string;
  desc: string;
  objective: string;
  mapPreset: 'standard_3k' | 'river_naval' | 'mountain_pass' | 'full_13_provinces';
  suggestedFaction: string;
  ownerOverrides: Record<string, string>; // cityId -> factionId
  garrisonScale: Record<string, number>; // cityId -> 守軍倍率
  generalCity: Record<string, string>; // generalId -> cityId
  economyBonus: { gold: number; food: number }; // 開局給玩家勢力的加成
  turnLimit: number;
  targetCityIds: string[]; // 劇本勝利目標城（全部攻下＝劇本勝利）
}

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'guandu',
    name: 'Mafia City 潛入戰',
    year: '第一季・勢力大戰',
    desc: 'PrinceZam 帝國大軍南下，Ashswagg 以少敵多，退守靜滯珍珠渡口與之相持。燒補給倉庫、斷帝國軍補給線，就能以弱勝強。',
    objective: '奪下靜滯珍珠渡口與隱形藥水工廠，擊退 PrinceZam 帝國大軍。',
    mapPreset: 'standard_3k',
    suggestedFaction: 'wei',
    ownerOverrides: {
      xuchang: 'wei',
      hulao: 'wei',
      runan: 'wei',
      ye: 'qun',
      guandu: 'qun',
    },
    garrisonScale: { guandu: 1.5, ye: 1.3, xuchang: 0.8 },
    generalCity: {
      caocao: 'xuchang',
      guojia: 'xuchang',
      xiahoudun: 'hulao',
      zhangliao: 'runan',
      yuanshao: 'ye',
      tianfeng: 'ye',
      jushou: 'ye',
      yanliang: 'guandu',
      wenchou: 'guandu',
      xuyou: 'guandu',
    },
    economyBonus: { gold: 300, food: 600 },
    turnLimit: 30,
    targetCityIds: ['guandu', 'ye'],
  },
  {
    id: 'chibi',
    name: '地獄軍團渡海戰',
    year: '第一季・地獄入侵',
    desc: 'Invisible Mafia 大軍南下，地獄王國與主世界聯軍在海盜渡口迎戰。順風放 TNT 船，水戰決勝負。',
    objective: '守住海盜渡口，並攻下 LAW 總部、大海港口，擊退 Mafia 軍。',
    mapPreset: 'river_naval',
    suggestedFaction: 'wu',
    ownerOverrides: {
      xuchang: 'wei',
      hefei: 'wei',
      xiangyang: 'wei',
      jiangling: 'wei',
      chibi: 'wu',
      chaisang: 'wu',
      jianye: 'wu',
      yiling: 'shu',
      chengdu: 'shu',
      hanzhong: 'shu',
    },
    garrisonScale: { xiangyang: 1.4, jiangling: 1.2, chibi: 1.1 },
    generalCity: {
      zhouyu: 'chibi',
      huanggai: 'chibi',
      ganning: 'chibi',
      sunquan: 'chaisang',
      lusu: 'chaisang',
      zhugeliang: 'yiling', // 第八輪：Wifies與ParrotX2同駐熔岩渡口，不再孤身在地獄王國的馬戲團小鎮
      liubei: 'yiling',
      zhaoyun: 'yiling',
      caocao: 'xiangyang',
      chengyu: 'xiangyang',
      caoren: 'jiangling',
    },
    economyBonus: { gold: 400, food: 800 },
    turnLimit: 30,
    targetCityIds: ['chibi', 'xiangyang', 'jiangling'],
  },
  {
    id: 'yiling',
    name: '主世界反攻戰',
    year: '第二季・主世界反攻',
    desc: 'ParrotX2 率主世界大軍東征地獄王國；地獄火攻策劃者堅守熔岩渡口，待主世界軍疲憊再用岩漿陷阱反擊。',
    objective: '攻下熔岩渡口與大海港口，奪回港口門戶。',
    mapPreset: 'river_naval',
    suggestedFaction: 'shu',
    ownerOverrides: {
      chengdu: 'shu',
      hanzhong: 'shu',
      yiling: 'wu',
      jiangling: 'wu',
      chibi: 'wu',
      chaisang: 'wu',
      jianye: 'wu',
      hefei: 'wei',
      xiangyang: 'wei',
      xuchang: 'wei',
    },
    garrisonScale: { yiling: 1.4, jiangling: 1.2, chengdu: 0.9 },
    generalCity: {
      liubei: 'chengdu',
      zhaoyun: 'chengdu',
      huangzhong: 'hanzhong',
      weiyan: 'hanzhong',
      luxun: 'yiling',
      zhuhuan: 'yiling',
      lumeng: 'jiangling',
      ganning: 'jiangling',
      sunquan: 'jianye',
    },
    economyBonus: { gold: 500, food: 1000 },
    turnLimit: 30,
    targetCityIds: ['yiling', 'jiangling'],
  },
  {
    id: 'wuzhangyuan',
    name: 'Proton 監獄越獄戰',
    year: '第二季・監獄越獄',
    desc: '主世界聯軍進攻 Proton 監獄，與 Invisible Mafia 相持。補給線與耐心，決定誰先撐不住。',
    objective: '攻下雙山城牆與 Proton 監獄，救出被關押的夥伴。',
    mapPreset: 'mountain_pass',
    suggestedFaction: 'shu',
    ownerOverrides: {
      chengdu: 'shu',
      jiange: 'shu',
      hanzhong: 'shu',
      yangping: 'shu',
      changan: 'wei',
      tongguan: 'wei',
      hangu: 'wei',
      luoyang: 'wei',
      xuchang: 'wei',
    },
    garrisonScale: { changan: 1.5, tongguan: 1.3, hanzhong: 1.0 },
    generalCity: {
      zhugeliang: 'hanzhong',
      weiyan: 'hanzhong',
      jiangwei: 'yangping',
      wangping: 'jiange',
      simayi: 'changan',
      haozhao: 'changan',
      caozhang: 'tongguan',
      xuhuang: 'hangu',
    },
    economyBonus: { gold: 400, food: 1200 },
    turnLimit: 40,
    targetCityIds: ['tongguan', 'changan'],
  },
  // ===== 第十一輪新增四場勢力戰役（數值皆為本輪新增，不動既有四場）=====
  // 據點／角色 id 均已 grep 核對 maps.ts 對應 preset 與 generals.ts；
  // 目標城在開局都不屬於建議勢力，applyScenario 不會把目標濾掉。
  {
    id: 'huangjin',
    name: '帝國入侵戰',
    year: '第一季・帝國入侵',
    desc: 'PrinceZam 帝國大軍入侵，帝國領地與海盜據點一帶烽煙四起。各勢力合力抵抗，遲了，靜滯核心城就危險了。',
    objective: '攻下隱形藥水工廠與海盜據點，擊破帝國軍主力。',
    mapPreset: 'full_13_provinces',
    suggestedFaction: 'wei', // 以 Invisible Mafia 代表抵抗帝國入侵的一方
    ownerOverrides: {
      luoyang: 'wei',
      xuchang: 'wei',
      hulao: 'wei',
      ye: 'qun', // 帝國演說者帝國軍主力
      beihai: 'qun',
      xiapi: 'qun',
      wancheng: 'shu', // ParrotX2聯軍
      jianye: 'wu', // 地獄老將統帥討賊軍後方
    },
    // 新增守軍倍率：隱形藥水工廠帝國軍人海 1.6、海盜據點 1.2、靜滯核心城聯軍未集結 0.9
    garrisonScale: { ye: 1.6, beihai: 1.2, luoyang: 0.9 },
    generalCity: {
      caocao: 'xuchang',
      xiahoudun: 'hulao',
      liubei: 'wancheng',
      guanyu: 'wancheng',
      zhangfei: 'wancheng',
      sunjian: 'jianye',
      zhangjiao: 'ye',
      jiling: 'xiapi',
      gaoshun: 'beihai',
    },
    economyBonus: { gold: 200, food: 400 }, // 新增：亂世初起，聯軍鑽石與食物最緊
    turnLimit: 25, // 新增：四場新戰役中最短，速戰速決
    targetCityIds: ['ye', 'beihai'],
  },
  {
    id: 'dongzhuo',
    name: '靜滯核心爭奪戰',
    year: '第一季・核心爭奪',
    desc: '帝國重臣佔據靜滯核心城，各勢力結盟爭奪核心。Mapicc 鎮守 Chunk Ban 防線，聯軍必須正面鑿穿這兩道牆。',
    objective: '攻下 Chunk Ban 防線與靜滯核心城，奪回靜滯核心。',
    mapPreset: 'standard_3k',
    suggestedFaction: 'wei', // Ashswagg聯軍
    ownerOverrides: {
      xuchang: 'wei',
      ye: 'qun', // PrinceZam盟主駐鄴（PrinceZam 帝國勢力，非玩家直屬）
      runan: 'wu', // 地獄老將統帥先鋒
      wancheng: 'shu', // ParrotX2聯軍
      hulao: 'qun', // 帝國先鋒騎士／Mapicc守關（帝國重臣軍同屬PrinceZam 帝國）
      luoyang: 'qun', // 帝國重臣據靜滯核心城
      changan: 'qun', // 帝國重臣退路
    },
    // 新增守軍倍率：Chunk Ban 防線 1.5、靜滯核心城 1.4、Proton 監獄 1.2
    garrisonScale: { hulao: 1.5, luoyang: 1.4, changan: 1.2 },
    generalCity: {
      caocao: 'xuchang',
      xiahoudun: 'xuchang',
      yuanshao: 'ye',
      sunjian: 'runan',
      liubei: 'wancheng',
      guanyu: 'wancheng',
      zhangfei: 'wancheng',
      huaxiong: 'hulao',
      lvbu: 'hulao',
      dongzhuo: 'luoyang',
      jiaxu: 'changan',
    },
    economyBonus: { gold: 350, food: 700 }, // 新增：聯軍募資，介於帝國軍與大海港口一帶之間
    turnLimit: 30,
    targetCityIds: ['hulao', 'luoyang'],
  },
  {
    id: 'jingzhou',
    name: '大海港口爭奪戰',
    year: '第二季・港口爭奪',
    desc: 'Wemmbu 北上 LAW 總部，地獄潛入指揮奇襲大海港口，Mafia 防線指揮死守 LAW 總部。三方在港口一帶絞成一團，誰先拿下大海港口與 LAW 總部，誰就握住門戶。',
    objective: '攻下大海港口與 LAW 總部，奪回港口門戶。',
    mapPreset: 'river_naval',
    suggestedFaction: 'shu',
    ownerOverrides: {
      chengdu: 'shu',
      hanzhong: 'shu',
      yiling: 'shu',
      jiangling: 'wu', // 地獄潛入指揮奇襲得手
      chibi: 'wu',
      chaisang: 'wu',
      jianye: 'wu',
      xiangyang: 'wei', // 鑽石階防線指揮守LAW 總部
      xuchang: 'wei',
      hefei: 'wei',
    },
    // 新增守軍倍率：大海港口 1.3、LAW 總部 1.4、熔岩渡口主世界軍前線未集結 0.9
    garrisonScale: { jiangling: 1.3, xiangyang: 1.4, yiling: 0.9 },
    generalCity: {
      guanyu: 'yiling',
      guanping: 'yiling',
      liubei: 'chengdu',
      zhaoyun: 'chengdu',
      lumeng: 'jiangling',
      ganning: 'jiangling',
      luxun: 'chaisang',
      caoren: 'xiangyang',
      manchong: 'hefei',
      xuhuang: 'xuchang',
    },
    economyBonus: { gold: 450, food: 900 }, // 新增
    turnLimit: 35, // 新增：三方拉鋸，比靜滯珍珠渡口／海盜渡口多 5 回合
    targetCityIds: ['jiangling', 'xiangyang'],
  },
  {
    id: 'beifa',
    name: '核心據點決戰',
    year: '第三季・最終決戰',
    desc: 'Leo 屢次出征、聯軍漸疲，Mafia 大軍卻已分兵壓境。這是主世界聯軍最後的機會：打穿雙山城牆、Proton 監獄，一路進取靜滯核心城。',
    objective: '攻下雙山城牆、Proton 監獄與靜滯核心城，控制靜滯核心。',
    mapPreset: 'mountain_pass',
    suggestedFaction: 'shu',
    ownerOverrides: {
      chengdu: 'shu',
      jiange: 'shu',
      hanzhong: 'shu',
      yangping: 'shu',
      changan: 'wei', // 鑽石階潛入指揮坐鎮關中
      tongguan: 'wei', // 鑽石階情報策劃者大軍
      hangu: 'wei',
      luoyang: 'wei',
      xuchang: 'wei',
      hulao: 'wei',
      xiangyang: 'neutral',
      hefei: 'wu',
      chaisang: 'wu',
      jianye: 'wu',
    },
    // 新增守軍倍率：Proton 監獄 1.6、雙山城牆 1.4、主世界大本營主世界軍集結 1.1
    garrisonScale: { changan: 1.6, tongguan: 1.4, hanzhong: 1.1 },
    generalCity: {
      jiangwei: 'hanzhong',
      liaohua: 'jiange',
      wangping: 'yangping',
      dengai: 'changan',
      zhonghui: 'tongguan',
      haozhao: 'hangu',
      simayi: 'luoyang',
      caozhang: 'xuchang',
    },
    economyBonus: { gold: 600, food: 1500 }, // 新增：傾盡資源決戰，鑽石與食物給得最多
    turnLimit: 50, // 新增：目標三城、路最長，回合上限最高
    targetCityIds: ['tongguan', 'changan', 'luoyang'],
  },
];

export type BuildingId = 'barracks' | 'farm' | 'market' | 'arrowTower' | 'wall';

export const BUILDINGS: { id: BuildingId; name: string; desc: string; maxLevel: number }[] = [
  { id: 'barracks', name: '兵營', desc: '每級招募時多得 5000 兵（0.5萬），駐軍士氣 +1。', maxLevel: 3 },
  { id: 'farm', name: '農田', desc: '每級每回合多產 80 食物。', maxLevel: 3 },
  { id: 'market', name: '市場', desc: '每級每回合多收 80 鑽石。', maxLevel: 3 },
  { id: 'arrowTower', name: '箭塔', desc: '每級守據點箭雨傷害 +800，駐軍士氣 +2。', maxLevel: 3 },
  { id: 'wall', name: '據點圍牆', desc: '每級據點圍牆耐久 +10000、據點大門耐久 +5000，駐軍士氣 +1。', maxLevel: 3 },
];

export const ACHIEVEMENTS: { id: string; name: string; desc: string; target: number }[] = [
  { id: 'generals_10', name: '人才濟濟', desc: '收集 10 位角色', target: 10 },
  { id: 'generals_30', name: '群英薈萃', desc: '收集 30 位角色', target: 30 },
  { id: 'cities_10', name: '割據一方', desc: '同時擁有 10 座據點', target: 10 },
  { id: 'unify', name: '統一全服', desc: '佔領全部據點，統一全服', target: 1 },
  { id: 'duels_5', name: '單挑好手', desc: '累計單挑獲勝 5 次', target: 5 },
  { id: 'duel_streak_3', name: '單挑三連勝', desc: '單挑連勝 3 次', target: 3 },
  { id: 'sieges_10', name: '攻據點略地', desc: '累計攻據點獲勝 10 次', target: 10 },
  { id: 'kills_300k', name: '威震全服', desc: '累計殲敵 30萬（300000）', target: 300000 },
  { id: 'encirclement_win', name: '埋伏專家', desc: '以多面圍攻獲勝 1 次', target: 1 },
  { id: 'surrender_1', name: '不戰而勝', desc: '勸降成功 1 次', target: 1 },
];

export const ROUND7_EVENTS: { id: string; name: string; desc: string; weight: number }[] = [
  { id: 'yellow_turban', name: '帝國軍起義', desc: '帝國軍餘黨在一座據點附近作亂，人心動搖。', weight: 2 },
  { id: 'locust', name: '農場被燒', desc: '蝗蟲過境，田裡的食物被吃掉一大半。', weight: 2 },
  { id: 'harvest', name: '農場豐收', desc: '今年風調雨順，食物倉庫滿滿，居民開心。', weight: 3 },
  { id: 'general_joins', name: '知名角色來投', desc: '一位在野知名角色聽聞你的名聲，前來投效，眾成員氣大振。', weight: 2 },
  { id: 'lord_sick', name: '首領受傷', desc: '首領偶感風寒，朝政稍有延誤，人心略降。', weight: 1 },
  { id: 'merchant', name: '商人來訪', desc: '西域商旅帶來珍奇貨物，市場熱鬧，鑽石進帳。', weight: 3 },
];
