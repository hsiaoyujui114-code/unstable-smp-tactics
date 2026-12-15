// 第十一輪資料表（純資料，無邏輯）：劇情模式章節、攻據點器械、船種、季節。
// 邏輯在 src/utils/round11.ts。所有數值皆為本輪新增，已逐項註解；
// 不改既有平衡（全體／部分攻擊、既有裝備、既有戰役數值都不動）。
// scenarioId 只用 data/round7.ts SCENARIOS 真實存在的 id；
// speaker 用 generals.ts 真實角色姓名（顯示用，不另造 id）。

import type { ScenarioId } from './round7';

// ---------------------------------------------------------------- 劇情模式

export interface StoryChoiceEffect {
  gold: number;
  food: number;
  reputation: number; // 名聲 0..100（套用時 clamp，見 applyStoryChoice）
  morale: number; // 全軍士氣 0..100（套用時 clamp）
}

export interface StoryChoice {
  id: string;
  label: string;
  desc: string;
  effect: StoryChoiceEffect;
}

export interface StoryChapter {
  id: string;
  title: string;
  scenarioId: ScenarioId; // 對應的勢力戰役（新舊皆有）
  intro: string;
  lines: { speaker: string; text: string }[]; // 角色對話，依序播放
  choices: StoryChoice[]; // 至少 2 個，選完套用 effect 進戰役
}

/**
 * 劇情章節（新增數值：每章選擇的 gold／food／reputation／morale 增減）。
 * 量級對照：開局鑽石 1000／食物 1200、戰役 economyBonus 200~600 鑽石，
 * 所以單次選擇落在 ±400 鑽石、±600 食物、±10 名聲／士氣，不會一選定勝負。
 * 七章依年代排：帝國軍→帝國重臣→靜滯珍珠渡口→海盜渡口→大海港口一帶→熔岩渡口→核心據點決戰。
 */
export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'story_huangjin',
    title: '第一章・帝國入侵',
    scenarioId: 'huangjin',
    intro: 'PrinceZam 帝國大軍壓境，聯軍尚未集結，必須先穩住防線。',
    lines: [
      { speaker: '帝國演說者', text: '帝國的旗幟將插遍全服，誰也擋不住！' },
      { speaker: 'Ashswagg', text: '帝國軍人多勢眾，但隊伍鬆散。先穩住靜滯核心城，再分兵擊破。' },
      { speaker: 'ParrotX2', text: '居民被戰火逼得沒飯吃。打仗之外，也要給他們一條活路。' },
    ],
    choices: [
      {
        id: 'recruit_militia',
        label: '花鑽石招募志願者',
        desc: '拿出鑽石招募志願者，兵源充足、士氣大振，但鑽石見底。',
        effect: { gold: -300, food: 0, reputation: 5, morale: 10 },
      },
      {
        id: 'relieve_refugees',
        label: '開倉賑濟居民',
        desc: '發食物賑濟居民，仁義之名傳開，食物倉庫卻空了一截。',
        effect: { gold: 0, food: -400, reputation: 10, morale: 5 },
      },
      {
        id: 'seize_grain',
        label: '強徵食物',
        desc: '向地方強徵食物充軍，食物是夠了，人心卻涼了。',
        effect: { gold: 100, food: 500, reputation: -10, morale: -5 },
      },
    ],
  },
  {
    id: 'story_dongzhuo',
    title: '第二章・核心爭奪',
    scenarioId: 'dongzhuo',
    intro: '各勢力爭奪靜滯核心，聯軍各懷心思，誰先打 Chunk Ban 防線？',
    lines: [
      { speaker: 'PrinceZam', text: '諸位，靜滯核心不能落入敵手！今日結盟，共同奪回核心！' },
      { speaker: 'Ashswagg', text: '聯軍若只觀望，敵人遲早各個擊破。不如先鋒直取 Chunk Ban 防線。' },
      { speaker: '地獄老將統帥', text: '地獄軍願為先鋒！只是補給，還請不要斷我的後路。' },
    ],
    choices: [
      {
        id: 'fund_vanguard',
        label: '資助先鋒補給',
        desc: '撥食物給先鋒部隊，聯軍士氣大振。',
        effect: { gold: -100, food: -300, reputation: 5, morale: 10 },
      },
      {
        id: 'host_allies',
        label: '設宴結交各勢力',
        desc: '花鑽石宴請各勢力領袖，名聲與人脈都漲，鑽石縮水。',
        effect: { gold: -400, food: -200, reputation: 10, morale: 0 },
      },
      {
        id: 'hoard_supplies',
        label: '囤積食物自保',
        desc: '別人打仗你囤食物，家底厚了，名聲臭了。',
        effect: { gold: 200, food: 400, reputation: -10, morale: -5 },
      },
    ],
  },
  {
    id: 'story_guandu',
    title: '第三章・補給夜襲',
    scenarioId: 'guandu',
    intro: '靜滯珍珠渡口相持，帝國兵多食物足。帝國情報官深夜來投，帶來補給倉庫的秘密。',
    lines: [
      { speaker: '帝國情報官', text: '帝國的食物全屯在補給倉庫，守衛鬆懈無備！' },
      { speaker: 'Ashswagg', text: '好！今夜我親自帶兵去燒補給倉庫。渡口大營，就交給你們守。' },
      { speaker: '鑽石階謀士', text: '首領，此去凶險。留一支隊伍接應，燒完補給立刻撤，不要戀戰。' },
    ],
    choices: [
      {
        id: 'raid_wuchao',
        label: '鞘翅夜襲補給倉',
        desc: '燒掉帝國軍食物，全軍士氣爆棚，但出征耗食物不少。',
        effect: { gold: 0, food: -200, reputation: 5, morale: 10 },
      },
      {
        id: 'reward_defectors',
        label: '重賞來投者',
        desc: '厚賞來投者並昭告全服，更多人願意來投，名聲大漲。',
        effect: { gold: -300, food: 0, reputation: 10, morale: 5 },
      },
      {
        id: 'fortify_camp',
        label: '加固渡口大營',
        desc: '花鑽石修圍牆與箭塔，守得穩，但士氣平平。',
        effect: { gold: -200, food: -100, reputation: 0, morale: 5 },
      },
    ],
  },
  {
    id: 'story_chibi',
    title: '第四章・順風火攻',
    scenarioId: 'chibi',
    intro: '海盜渡口水面，Mafia 船隊連成一片。萬事俱備，只欠順風。',
    lines: [
      { speaker: '地獄大謀士', text: 'Mafia 船隻連成一片，火攻必成。只是這個季節，風向不對……' },
      { speaker: 'Wifies', text: '放心，三日之內必有順風。TNT 船準備好了嗎？' },
      { speaker: '地獄老將', text: '我願詐降獻上 TNT 船！這一把火，燒他個片甲不留！' },
    ],
    choices: [
      {
        id: 'prepare_fireships',
        label: '趕造 TNT 船',
        desc: '花大量鑽石趕造 TNT 船與引火物，火攻準備萬全。',
        effect: { gold: -300, food: 0, reputation: 0, morale: 10 },
      },
      {
        id: 'feast_allies',
        label: '犒賞聯軍',
        desc: '大宴聯軍成員，眾人同心，名聲士氣雙漲。',
        effect: { gold: -200, food: -300, reputation: 5, morale: 10 },
      },
      {
        id: 'stockpile_arrows',
        label: '囤積箭矢食物',
        desc: '向居民收購箭矢與食物，家底變厚，民怨微起。',
        effect: { gold: -100, food: 400, reputation: -5, morale: 0 },
      },
    ],
  },
  {
    id: 'story_jingzhou',
    title: '第五章・潛入港口',
    scenarioId: 'jingzhou',
    intro: 'Wemmbu 北上作戰，後方空虛。地獄潛入指揮帶隊潛入，大海港口一夜易主。',
    lines: [
      { speaker: 'Wemmbu', text: 'LAW 總部旦夕可下，大海港口有瞭望塔守望，地獄軍不敢來犯！' },
      { speaker: '地獄潛入指揮', text: '瞭望塔的守衛，我早已買通了。' },
      { speaker: '地獄火攻策劃者', text: '拿下大海港口只是第一步，Wemmbu 回師，才是真正的考驗。' },
    ],
    choices: [
      {
        id: 'bribe_beacons',
        label: '買通瞭望塔守衛',
        desc: '花大量鑽石買通沿岸瞭望塔，奇襲成功率大增。',
        effect: { gold: -400, food: 0, reputation: -5, morale: 10 },
      },
      {
        id: 'relieve_jingzhou',
        label: '安撫港口居民',
        desc: '進入據點後秋毫無犯、發食物安民，人心歸附。',
        effect: { gold: 0, food: -300, reputation: 10, morale: 5 },
      },
      {
        id: 'loot_jiangling',
        label: '搜刮港口寶庫',
        desc: '搬空寶庫充鑽石，鑽石是到手了，名聲也毀了。',
        effect: { gold: 400, food: 200, reputation: -10, morale: -5 },
      },
    ],
  },
  {
    id: 'story_yiling',
    title: '第六章・營地縱火',
    scenarioId: 'yiling',
    intro: 'ParrotX2 東征地獄王國，營地連成一片。地獄火攻策劃者堅守不出，只等乾燥季節。',
    lines: [
      { speaker: 'ParrotX2', text: '全軍東進，奪回大海港口一帶！' },
      { speaker: '地獄火攻策劃者', text: '主世界軍營地依山傍林，乾燥季節一到，一把火就夠了。各位，耐心等。' },
      { speaker: 'LettuceK', text: '營地太長、補給線太遠，還是分兵守住後路為上。' },
    ],
    choices: [
      {
        id: 'split_camps',
        label: '分營守後路',
        desc: '拆散營地、留兵守補給線，進攻慢了，但不怕火攻。',
        effect: { gold: -100, food: -200, reputation: 0, morale: 5 },
      },
      {
        id: 'rush_advance',
        label: '全軍急進',
        desc: '趁士氣正旺全軍壓上，士氣爆棚，食物消耗驚人。',
        effect: { gold: 0, food: -500, reputation: 0, morale: 10 },
      },
      {
        id: 'recruit_jingzhou',
        label: '招攬港口舊部',
        desc: '散財招攬港口舊部與終界士兵，名聲士氣雙漲。',
        effect: { gold: -300, food: 0, reputation: 5, morale: 5 },
      },
    ],
  },
  {
    id: 'story_beifa',
    title: '第七章・最後的決戰',
    scenarioId: 'beifa',
    intro: 'Leo 屢次出征，主世界聯軍漸疲。Mafia 大軍分兵壓境，這是最後的機會。',
    lines: [
      { speaker: 'Leo', text: '哪怕只剩一兵一卒，也要打進靜滯核心城！' },
      { speaker: '鑽石階潛入指揮', text: '主世界軍主力被 Leo 帶在前線，Newtopia 空虛。山道小路，就是我的路。' },
      { speaker: '主世界老兵', text: '食物只夠三個月了。這一仗，必須速決。' },
    ],
    choices: [
      {
        id: 'all_in_northern',
        label: '傾盡資源決戰',
        desc: '把寶庫搬空支援前線，士氣衝天，家底見底。',
        effect: { gold: -400, food: -400, reputation: 5, morale: 10 },
      },
      {
        id: 'guard_jiange',
        label: '分兵守雪地哨站',
        desc: '留重兵守雪地哨站與山道小路，後方穩固，前線士氣稍降。',
        effect: { gold: -200, food: -200, reputation: 0, morale: -5 },
      },
      {
        id: 'tuntian_grain',
        label: '屯田積食物再戰',
        desc: '先屯田一年積食物，食物倉庫滿了，成員卻等得心焦。',
        effect: { gold: 100, food: 600, reputation: 0, morale: -10 },
      },
    ],
  },
];

// ---------------------------------------------------------------- 攻據點器械

export interface SiegeEngineDef {
  id: string;
  name: string;
  costGold: number; // 新增：建造一台的鑽石（對照裝備 650~1500、建築 200~400）
  gateMult: number; // 新增：對據點大門傷害倍率（siegeEngineDamage 用）
  wallMult: number; // 新增：對據點圍牆傷害倍率
  range: number; // 新增：射程（格）；TNT 大炮最遠、攻據點槌貼身
  desc: string;
}

export const SIEGE_ENGINES: SiegeEngineDef[] = [
  {
    id: 'catapult',
    name: 'TNT 大炮',
    costGold: 600,
    gateMult: 0.8, // 砸據點圍牆厲害，砸據點大門稍弱
    wallMult: 1.6,
    range: 3,
    desc: '遠距離拋石砸牆，據點圍牆傷害 ×1.6、據點大門 ×0.8，射程 3 格。',
  },
  {
    id: 'siege_tower',
    name: '高台箭塔',
    costGold: 500,
    gateMult: 0.6,
    wallMult: 1.2, // 高台壓制牆頭守軍，兼打據點圍牆
    range: 2,
    desc: '高聳箭塔壓制牆頭，據點圍牆傷害 ×1.2、據點大門 ×0.6，射程 2 格。',
  },
  {
    id: 'battering_ram',
    name: '攻據點槌',
    costGold: 400,
    gateMult: 1.8, // 專撞據點大門
    wallMult: 0.5,
    range: 1,
    desc: '貼身撞擊據點大門，據點大門傷害 ×1.8、據點圍牆 ×0.5，射程 1 格。',
  },
];

// ---------------------------------------------------------------- 水戰船種

export interface ShipTypeDef {
  id: string;
  name: string;
  atkMult: number; // 新增：水戰攻擊倍率（navalWindModifier 基礎值）
  defMult: number; // 新增：水戰防禦倍率
  moveBonus: number; // 新增：移動格數加減（連環船隊笨重 -1）
  desc: string;
}

export const SHIP_TYPES: ShipTypeDef[] = [
  {
    id: 'mengchong',
    name: '快船',
    atkMult: 1.1,
    defMult: 1.0,
    moveBonus: 1,
    desc: '蒙牛皮的快速突擊船，攻 ×1.1、移動 +1，適合搶渡口。',
  },
  {
    id: 'louchuan',
    name: '大型船',
    atkMult: 1.2,
    defMult: 1.3,
    moveBonus: 0,
    desc: '三層高樓大船，攻 ×1.2、防 ×1.3，水上堡壘。',
  },
  {
    id: 'huochuan',
    name: 'TNT 船',
    atkMult: 1.5,
    defMult: 0.7,
    moveBonus: 1,
    desc: '滿載引火物的自殺船，攻 ×1.5 但防 ×0.7、移動 +1，一撞就燒。',
  },
  {
    id: 'lianhuan',
    name: '連環船隊',
    atkMult: 0.9,
    defMult: 1.4,
    moveBonus: -1,
    desc: '鐵索連環的大船陣，防 ×1.4 但攻 ×0.9、移動 -1，最怕TNT 船。',
  },
];

// ---------------------------------------------------------------- 季節

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export const SEASON_NAMES: Record<Season, string> = {
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬',
};

/**
 * 季節基礎效果（新增數值，seasonEffects 再疊天氣）：
 * - 冬：食物消耗 ×1.5（與 WEATHER_INFO 寒冬「食物消耗 ×1.5」一致）、火計 ×0.8、行軍體耗 ×1.4
 * - 夏：火計 ×1.2（乾燥易燃）、隱形藥水伏擊 ×0.95（草木雖茂但日長難藏）、體耗 ×1.05
 * - 秋：農場豐收食物消耗 ×0.8、火計 ×1.1（秋高氣爽）
 * - 春：食物消耗 ×0.9、隱形藥水伏擊 ×1.1（春雨泥濘易伏）、體耗 ×0.95
 */
export const SEASON_BASE_EFFECTS: Record<
  Season,
  { foodMult: number; fireMult: number; ambushMult: number; moveStaminaMult: number; desc: string }
> = {
  spring: {
    foodMult: 0.9,
    fireMult: 1.0,
    ambushMult: 1.1,
    moveStaminaMult: 0.95,
    desc: '春耕播種，食物消耗略降；春雨泥濘，隱形藥水伏擊更易得手。',
  },
  summer: {
    foodMult: 1.0,
    fireMult: 1.2,
    ambushMult: 0.95,
    moveStaminaMult: 1.05,
    desc: '盛夏乾燥，火計威力大增；天熱行軍更耗體力。',
  },
  autumn: {
    foodMult: 0.8,
    fireMult: 1.1,
    ambushMult: 1.05,
    moveStaminaMult: 1.0,
    desc: '秋收豐年，食物消耗大降；秋高氣爽，火計略強。',
  },
  winter: {
    foodMult: 1.5,
    fireMult: 0.8,
    ambushMult: 1.0,
    moveStaminaMult: 1.4,
    desc: '寒冬食物消耗 ×1.5、行軍體耗 ×1.4，火計也燒不旺。',
  },
};
