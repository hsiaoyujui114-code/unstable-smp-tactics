import { EquipmentDefinition, RandomEventState, WeatherType } from '../types/game';

export const EQUIPMENT_LIST: EquipmentDefinition[] = [
  // 移動裝備
  {
    id: 'chitu',
    name: '鞘翅',
    slot: 'horse',
    costGold: 800,
    statBonus: { wu: 3 },
    moveBonus: 2,
    effectDesc: '移速 +2、撤退必成',
  },
  {
    id: 'dilu',
    name: '末影珍珠',
    slot: 'horse',
    costGold: 700,
    statBonus: { mei: 4 },
    moveBonus: 1,
    effectDesc: '每場 1 次致命傷保留 1 兵突圍',
  },
  {
    id: 'jueying',
    name: '隱形藥水',
    slot: 'horse',
    costGold: 650,
    statBonus: { tong: 3 },
    moveBonus: 1,
    effectDesc: '遠程受傷害 -25%',
  },
  {
    id: 'zhuahuang',
    name: '鑽石階級裝飾',
    slot: 'horse',
    costGold: 750,
    statBonus: { mei: 10 },
    moveBonus: 1,
    effectDesc: '號召 +10、周圍友軍士氣 +10',
  },

  // 傳說裝備
  {
    id: 'fangtian',
    name: '重錘',
    slot: 'weapon',
    costGold: 950,
    statBonus: { wu: 12 },
    effectDesc: 'PvP +12、普攻橫掃 2 格',
  },
  {
    id: 'qinglong',
    name: '獄髓劍',
    slot: 'weapon',
    costGold: 900,
    statBonus: { wu: 10 },
    effectDesc: 'PvP +10、單挑首擊必暴',
  },
  {
    id: 'zhangba',
    name: '三叉戟',
    slot: 'weapon',
    costGold: 880,
    statBonus: { wu: 10 },
    effectDesc: 'PvP +10、無視目標 25% 盾牌防禦',
  },
  {
    id: 'qinggang',
    name: '鑽石劍',
    slot: 'weapon',
    costGold: 850,
    statBonus: { tong: 8, wu: 4 },
    effectDesc: '破甲 25%、指揮 +8',
  },
  {
    id: 'baiyushan',
    name: '紅石機關書',
    slot: 'weapon',
    costGold: 850,
    statBonus: { zhi: 10 },
    effectDesc: '計謀 +10、計謀耗體 -20%',
  },

  // 手冊
  {
    id: 'sunzi',
    name: '紅石工程手冊',
    slot: 'book',
    costGold: 1000,
    statBonus: { tong: 10 },
    effectDesc: '指揮 +10、陣型效果 ×1.5',
  },
  {
    id: 'mengde',
    name: '計謀筆記',
    slot: 'book',
    costGold: 850,
    statBonus: { zhi: 8 },
    effectDesc: '計謀 +8、識破機率 +15%',
  },
  {
    id: 'dunjia',
    name: '界伏盒',
    slot: 'book',
    costGold: 950,
    statBonus: { zhi: 6 },
    effectDesc: '無視天氣放火／水／霧',
  },
  // ===== 第十一輪新增傳說裝備／移動裝備／手冊（數值皆為本輪新增，不動既有裝備）=====
  // statBonus 走 combat.ts getEffectiveStats 真實生效（weapon／horse／book 三欄），
  // moveBonus 走 combat.ts 移動力計算；effectDesc 與實際數值一致，不寫假效果。
  {
    id: 'cixiong',
    name: '雙持鑽石劍',
    slot: 'weapon',
    costGold: 860,
    statBonus: { wu: 6, mei: 6 },
    effectDesc: 'PvP +6、號召 +6（雙持鑽石劍，攻守兼備）',
  },
  {
    id: 'qixing',
    name: '獄髓斧',
    slot: 'weapon',
    costGold: 900,
    statBonus: { wu: 8, zhi: 4 },
    effectDesc: 'PvP +8、計謀 +4（獄髓打造的利斧）',
  },
  {
    id: 'wuzhui',
    name: '快船',
    slot: 'horse',
    costGold: 820,
    statBonus: { wu: 5 },
    moveBonus: 2,
    effectDesc: 'PvP +5、移速 +2（順流快船，疾如風）',
  },
  {
    id: 'zhaoye',
    name: '冰船',
    slot: 'horse',
    costGold: 840,
    statBonus: { tong: 5, mei: 5 },
    moveBonus: 2,
    effectDesc: '指揮 +5、號召 +5、移速 +2（冰上快船，夜行如晝）',
  },
  {
    id: 'liutao',
    name: '建築藍圖集',
    slot: 'book',
    costGold: 980,
    statBonus: { tong: 8, zhi: 6 },
    effectDesc: '指揮 +8、計謀 +6（據點建築藍圖全集）',
  },
  {
    id: 'weiliao',
    name: '戰術地圖冊',
    slot: 'book',
    costGold: 940,
    statBonus: { tong: 6, zhi: 8 },
    effectDesc: '指揮 +6、計謀 +8（全地圖戰術標記冊）',
  },

  // 寶物（專用 treasure 欄，不佔手冊欄）
  {
    id: 'yuxi',
    name: '末影龍蛋',
    slot: 'treasure',
    costGold: 1500,
    statBonus: { mei: 15 },
    effectDesc: '號召 +15、每回合行動 +1、全圖討伐焦點',
  },
];

export const EQUIPMENT_MAP: Record<string, EquipmentDefinition> = Object.fromEntries(
  EQUIPMENT_LIST.map((e) => [e.id, e])
);

export const WEATHER_INFO: Record<WeatherType, { name: string; desc: string }> = {
  sunny: { name: '晴', desc: '無特殊修正' },
  rain: { name: '雨', desc: '禁火攻、水流沖城傷害 +30%' },
  wind: { name: '大風', desc: '岩漿陷阱擴散 1 格' },
  fog: { name: '大霧', desc: '隱形藥水伏擊傷害 +25%、盾牌擋箭回收必發' },
  winter: { name: '寒冬', desc: '行軍體耗與食物消耗 ×1.5' },
};

export interface BondDefinition {
  id: string;
  name: string;
  generalIds: string[];
  minCount: number;
  desc: string;
}

export const GENERAL_BONDS: BondDefinition[] = [
  {
    id: 'taoyuan',
    name: '主世界三人組',
    generalIds: ['liubei', 'guanyu', 'zhangfei'],
    minCount: 3,
    desc: '士氣不降且連攜傷害 +15%',
  },
  {
    id: 'five_tigers',
    name: '主世界五大戰力',
    generalIds: ['guanyu', 'zhangfei', 'zhaoyun', 'machao', 'huangzhong'],
    minCount: 5,
    desc: 'PvP +8',
  },
  {
    id: 'wolong_fengchu',
    name: '聯軍雙謀士',
    generalIds: ['zhugeliang', 'pangtong'],
    minCount: 2,
    desc: '計謀 +8、計謀耗體 -20%',
  },
  {
    id: 'five_wei',
    name: 'Mafia 五大隊長',
    generalIds: ['zhangliao', 'lejin', 'yujin', 'zhanghe', 'xuhuang'],
    minCount: 5,
    desc: '指揮 +8',
  },
  {
    id: 'wu_dudu',
    name: '地獄四大統帥',
    generalIds: ['zhouyu', 'lusu', 'lumeng', 'luxun'],
    minCount: 4,
    desc: '火攻與水攻傷害 +20%',
  },
];

export const RANDOM_EVENT_TEMPLATES: Omit<RandomEventState, 'remainingTurns'>[] = [
  { id: 'huatuo', name: '商人來訪・治療', desc: '全場所有角色立即恢復體力 +30' },
  { id: 'treasure', name: '傳說裝備寶箱', desc: '地圖中央據點刷新傳說裝備寶箱，佔領即可獲得傳說裝備' },
  { id: 'shop_sale', name: '招募半價', desc: '招募大廳與角色升級費用半價（2 回合／60 秒）' },
  { id: 'locust', name: '農場被燒', desc: '全圖食物產量減半（2 回合／60 秒）' },
  { id: 'bandits', name: '殭屍圍城', desc: '隨機無主或邊境據點出現殭屍襲擾' },
];
