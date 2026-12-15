export type FactionId = 'wei' | 'shu' | 'wu' | 'qun' | 'nanman' | 'neutral';

export type GameMode = 'quick' | 'battle_royale';
// 第七輪
export type Difficulty = 'easy' | 'normal' | 'hard';
// 第十一輪新增：帝國入侵戰 huangjin／靜滯核心爭奪戰 dongzhuo／大海港口爭奪戰 jingzhou／核心據點決戰 beifa
export type ScenarioId =
  | 'guandu'
  | 'chibi'
  | 'yiling'
  | 'wuzhangyuan'
  | 'huangjin'
  | 'dongzhuo'
  | 'jingzhou'
  | 'beifa';
export type BuildingId = 'barracks' | 'farm' | 'market' | 'arrowTower' | 'wall';
export type CityBuildings = Partial<Record<BuildingId, number>>;

export type CityTier = 'small' | 'medium' | 'capital' | 'famous'; // famous: 名城（高於 capital，如靜滯核心城／Proton 監獄）
export type NodeType = 'city' | 'pass' | 'ferry';

export type TerrainType = 'plain' | 'forest' | 'mountain' | 'water' | 'wall' | 'fire'; // fire：TNT/火攻燒出的火焰格，站上面每回合扣血

export type UnitCategory = 'infantry' | 'cavalry' | 'archer' | 'navy' | 'siege' | 'supply';
export type UnitTier = 1 | 2 | 3;

export type FormationId =
  | 'yulin'    // 盾牆
  | 'fengshi'  // 鞘翅突襲
  | 'heyi'     // 隱形包夾
  | 'fangyuan' // 黑曜石方陣
  | 'changshe' // 珍珠傳送
  | 'yanxing'  // 弓箭高台
  | 'zhuixing' // 重錘錐形
  | 'bagua';   // Chunk Ban 迷陣

export type WeatherType = 'sunny' | 'rain' | 'wind' | 'fog' | 'winter';

export type AiPolicy = 'hold' | 'aggressive' | 'lure' | 'retreat_30';

export type StratagemTriggerCondition =
  | 'enemy_in_forest'
  | 'enemy_troops_2x'
  | 'enemy_high_wu_near'
  | 'enemy_in_water'
  | 'ally_low_hp'
  | 'enemy_clustered';

export interface StratagemTrigger {
  condition: StratagemTriggerCondition;
  stratagemId: string;
}

export interface DefensePreset {
  generalIds: string[]; // up to 3
  maxTroops: number;
  gridPositions: { generalId: string; x: number; y: number }[];
  aiPolicy: AiPolicy;
  stratagemTriggers: StratagemTrigger[]; // up to 3
  allowDuel: boolean;
}

export interface GeneralStats {
  wu: number;    // PvP
  tong: number;  // 指揮
  zhi: number;   // 計謀
  zheng: number; // 建設
  mei: number;   // 號召
}

export interface GeneralTasks {
  siegesWon: number;      // 累計攻據點（任務門檻見 UPGRADE_TASK_THRESHOLDS.siege）
  duelsWon: number;       // 單挑勝（任務門檻見 UPGRADE_TASK_THRESHOLDS.duelWin）
  stratagemsHit: number;  // 計謀命中（任務門檻見 UPGRADE_TASK_THRESHOLDS.stratagemHit）
  troopsKilled: number;   // 累計殲敵（任務門檻見 UPGRADE_TASK_THRESHOLDS.kills）
  completedTasks: string[];
}

export interface General {
  id: string;
  name: string;
  title?: string; // 稱號（如Ashswagg「Invisible Mafia 首領」）
  faction: Exclude<FactionId, 'neutral'>;
  primaryStat: keyof GeneralStats;
  level: number;        // 1..30
  exp: number;
  rank: 0 | 1 | 2 | 3;  // 0:無 1:鐵階隊長(Lv10) 2:金階統帥(Lv20) 3:鑽石階統帥/首席謀士(Lv30)
  stats: GeneralStats;
  stamina: number;
  maxStamina: number;
  restTurns: number;    // 體力歸零強制休養回合數
  restUntilMs?: number; // 大亂鬥體力歸零強制休養時間戳
  loyalty: number;      // 0..100
  equippedStratagems: string[];
  equipment: { weapon?: string; horse?: string; book?: string; treasure?: string };
  owned: boolean;
  isStarter?: boolean;
  priceTier?: 'common' | 'elite' | 'legend'; // 招募大廳定價 300/600/1200
  tasks: GeneralTasks;
  capturedBy?: FactionId | null;
  customDeed?: string; // 第七輪自創角色事蹟
  customColor?: string; // 第七輪自創角色頭像配色
  cityId?: string | null; // 駐守據點（第五輪：角色同一時間只能在一個地方）
  // 第五輪：調度中（行軍前往另一城）。行軍中不能出征、不能被選去別處打仗。
  transfer?: {
    fromCityId: string;
    toCityId: string;
    path: string[]; // 經過的據點 id（含起點、終點）
    arriveTurn?: number | null; // 快速遊戲：抵達回合
    arriveAtMs?: number | null; // 大亂鬥：抵達時間戳
    unitId?: string; // 隨行調動的兵種
    troops?: number; // 隨行調動的兵力（出發城已扣，抵達才加進目的城）
  } | null;
}

// 第五輪：角色調度單（存檔用，與 General.transfer 同型）
export interface GeneralTransfer {
  generalId: string;
  fromCityId: string;
  toCityId: string;
  path: string[];
  arriveTurn?: number | null;
  arriveAtMs?: number | null;
  unitId?: string;
  troops?: number;
}

export interface UnitDefinition {
  id: string;
  name: string;
  tier: UnitTier;
  category: UnitCategory;
  factionRestriction?: Exclude<FactionId, 'neutral'> | 'nanman';
  costGold: number;     // 每 1,000 兵的造價（第五輪一次招 1萬＝造價 ×10）
  upkeepFood: number;   // 每 1,000 兵每期的食物消耗（第五輪：維護按萬算，公式見 App）
  atk: number;
  def: number;
  move: number;
  rangeMin: number;
  rangeMax: number;
  traitDesc: string;
  isFireWeak?: boolean;     // 藤甲/象兵
  physicalResist?: number;  // 0.5 for 藤甲/象兵
  siegeMult?: number;       // 2.0 for siege, 1.5 for 盾牆部隊
  isRattanOrElephant?: boolean;
  isCavArcher?: boolean;    // 帝國首都義從
  isWudang?: boolean;       // 叢林弓箭隊
  isDoubleShot?: boolean;   // 連弩手
  isSupply?: boolean;       // 界伏盒補給隊
  isSplashCross?: boolean;  // TNT 轟炸機
  isTrample?: boolean;      // 終界文明象兵
  antiCavBonus?: number;    // 鑽石甲守衛 +0.2, 重錘戰士 +0.3
  ignoreDefRatio?: number;  // 弩手 0.2
  noAttack?: boolean;       // true: 補給單位，不可攻擊（界伏盒補給隊）
  critBonus?: number;       // 暴擊率加成（叢林弓箭隊 0.2）
  fireTakenMult?: number;   // 受到火攻傷害倍率（界伏殼守衛 2.0）
  meleeResist?: number;     // 近戰減傷比例（弓箭手 0.3、地獄守衛隊 0.15）
  moraleDebuffOnHit?: number; // 命中時降敵士氣（隱形刺客 10）
  lootGoldOnHit?: number;   // 命中時掠奪鑽石（海盜船隊 50）
  auraMoraleDebuff?: number; // 周圍敵軍士氣降低（帝國邊境鐵騎 12）
}

export interface StratagemDefinition {
  id: string;
  name: string;
  zhiThreshold: 50 | 70 | 85 | 92;
  staminaCost: 8 | 12 | 18 | 25;
  range: number; // 0 = self/surround, -1 = strategic map only, 99 = global battlefield
  cooldown: number;
  scope: 'battle' | 'strategic' | 'both';
  effectDesc: string;
  signatureGenerals: string[]; // general IDs
  signatureDesc: string;
}

export type EquipmentSlot = 'weapon' | 'horse' | 'book' | 'treasure'; // treasure: 末影龍蛋專用欄

export interface EquipmentDefinition {
  id: string;
  name: string;
  slot: EquipmentSlot;
  costGold: number;
  statBonus: Partial<GeneralStats>;
  moveBonus?: number;
  effectDesc: string;
}

export interface MapNode {
  id: string;
  name: string;
  type: NodeType;
  tier: CityTier;
  x: number; // SVG 0..1000
  y: number; // SVG 0..600
  neighbors: string[];
  owner: FactionId;
  taxGold: number;
  taxFood: number;
  gateHp: number;
  maxGateHp: number;
  wallHp: number;
  maxWallHp: number;
  hasEmperor?: boolean;
  isCapitalTarget?: boolean; // 靜滯核心城/Proton 監獄/中央核心據點
  battlefieldTheme?: 'plain' | 'river' | 'mountain' | 'siege';
  garrisonTroops: Record<string, number>; // unitId -> count (used for AI/neutral or BR defense pool)
  defensePreset: DefensePreset;
  scoutedUntilTurn?: number;
  scoutedUntilMs?: number; // 大亂鬥偵察到期時間戳
  hasTreasureBox?: boolean;
  banditTroops?: number;
  buildings?: CityBuildings; // 第七輪據點建設等級（存檔保存）
}

// 第十輪進攻選擇：每位領隊自己選的兵種與兵力，戰場單位一一對應
export interface MarchAssignment {
  generalId: string;
  unitId: string;
  troops: number;
  formation?: FormationId;
}

export interface MarchOrder {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  owner: FactionId;
  generalIds: string[];
  unitId: string;
  troops: number;
  formation: FormationId;
  startTimeMs: number;
  arriveTimeMs: number;
  isFake?: boolean; // 假攻勢
  supplyCut?: boolean; // 第七輪補給線被劫
  distance?: number; // 第七輪補給線距離（段數）
  bypassPass?: boolean; // 暗度黑曜石關口
  assignments?: MarchAssignment[]; // 第十輪：逐位角色部隊（有值時抵達開戰照此出兵，不平分）
}

export interface BattleUnit {
  id: string;
  side: 'attacker' | 'defender';
  faction: FactionId;
  generalId: string;
  generalName: string;
  stats: GeneralStats;
  stamina: number;
  maxStamina: number;
  morale: number;
  unitId: string;
  troops: number;
  maxTroops: number;
  x: number;
  y: number;
  formation: FormationId;
  moved: boolean;
  movedTiles: number; // 本回合實際移動格數（鐵騎衝鋒加成用）
  acted: boolean;
  // 第六輪：變陣不佔攻擊行動，但每回合只能變一次（本回合已變過陣就不能再變）
  formationChanged: boolean;
  status: {
    confusedTurns: number;
    tauntedById: string | null;
    slowedTurns: number;
    burnTurns: number;
    chainedTurns: number;
    defDebuffTurns: number;
    defDebuffRatio: number;
    hidden: boolean;          // 隱形藥水伏擊
    kuroActive: boolean;      // 詐降陷阱
    caochuanActive: boolean;  // 盾牌擋箭回收
    noRetreatTurns: number;   // 埋伏專家
    noCounterTurns: number;   // 地獄潛入指揮奇襲
    immuneControlUsed: boolean; // Newtopia 守衛隊
    diluUsed: boolean;        // 的盧
    rootedTurns?: number;     // 蜘蛛網陷阱：不能移動（舊存檔可缺）
    woundedTurns?: number;    // PvP 決鬥負傷：PvP/指揮 -10（舊存檔可缺）
  };
  cooldowns: Record<string, number>;
  equippedStratagems: string[];
  equipment: { weapon?: string; horse?: string; book?: string };
  rank: 0 | 1 | 2 | 3;
  isWallGate?: boolean;
}

export interface BattleState {
  id: string;
  mode: GameMode;
  targetNodeId: string;
  targetNodeName: string;
  isSiege: boolean;
  gridSize: 8 | 10;
  terrain: TerrainType[][]; // [y][x]
  elevation: number[][]; // 第五輪：每格高度 0 低地／1 平地／2 高地（[y][x]，與 terrain 對齊）
  sallyUsed: boolean; // 第五輪：本場守軍是否已出據點迎擊過（每場限一次集體出城）
  // 第十輪：全體攻擊（全軍總攻）每方上次施放的戰鬥回合，冷卻 3 回合（舊存檔／舊測試可缺）
  lastAllOutAttackTurn?: Partial<Record<'attacker' | 'defender', number>>;
  // 第十輪：部分攻擊（勾選一部分角色合擊）每方上次施放回合，每回合限 1 次
  lastPartialAttackTurn?: Partial<Record<'attacker' | 'defender', number>>;
  // 第六輪：圍攻——同一座據點同時被幾個不同方向／出發城進攻（1 = 單面，2+ = 圍攻）
  encirclementSides: number;
  encirclementMult: number; // 圍攻傷害倍率（1 + 0.1 × (面數 − 1)，上限 1.3）
  surrenderedGeneralIds: string[]; // 第六輪：勸降成功、當場投降的角色（戰後必定俘虜，不經隨機判定）
  windDirection?: 'east' | 'west' | 'calm'; // 第七輪水戰風向
  siegeEngineId?: string; // 第十一輪攻據點器械（進攻選擇時選，戰鬥中施放一次）
  shipTypeId?: string; // 第十一輪船種（水戰進攻選擇時選）
  siegeEngineUsed?: boolean;
  fireShipUsed?: boolean;
  isNaval?: boolean; // 第七輪水戰（河川主題）
  replaySteps?: unknown[]; // 第七輪完整回放步驟（型別見 utils/round7 ReplayStep）
  turn: number;
  activeSide: 'attacker' | 'defender';
  weather: WeatherType;
  prevWeather?: WeatherType; // 鞘翅順風前天氣，東風結束時還原
  eastWindTurns: number; // 鞘翅順風
  gateHp: number;
  maxGateHp: number;
  wallHp: number;
  maxWallHp: number;
  units: BattleUnit[];
  selectedUnitId: string | null;
  attackerFaction: FactionId;
  defenderFaction: FactionId;
  defenderAiPolicy: AiPolicy;
  defenderAllowDuel: boolean;
  defenderTriggers: StratagemTrigger[];
  isAutoDefender: boolean;
  isAutoAttacker: boolean;
  logs: string[];
  stratagemHitsByGeneral: Record<string, number>; // 計謀命中計數（按施放角色 id），供雙軌升級任務軌計數
  duelWinsByGeneral: Record<string, number>; // 單挑勝計數（按獲勝角色 id），供雙軌升級任務軌計數
  originNodeId?: string; // 出征出發城 id：戰敗時生還者歸隊用（未出征／計謀突襲時為空）
  duel: DuelState | null;
  debate?: DebateState | null; // 談判戰（舊存檔可缺）
  fireTurns?: Record<string, number>; // 火焰格剩餘回合（key="x,y"，舊存檔可缺）
  turnLimit?: number; // 回合上限，超過判守方勝（舊存檔可缺，預設 20）
  finished: boolean;
  winner: 'attacker' | 'defender' | 'draw' | null;
  summary?: {
    attackerLosses: number;
    defenderLosses: number;
    capturedGeneralIds: string[];
    goldLooted: number;
  };
}

export type DuelMove = 'smash' | 'guard' | 'counter' | 'ultimate'; // 重錘猛擊/盾牌格擋/反擊連段/必殺技

export interface DuelState {
  attackerUnitId: string;
  defenderUnitId: string;
  attackerName: string;
  defenderName: string;
  attackerWu: number;
  defenderWu: number;
  attackerHp: number;
  attackerMaxHp: number;
  defenderHp: number;
  defenderMaxHp: number;
  attackerStamina: number;
  defenderStamina: number;
  attackerGeneralId?: string; // 必殺技名稱對照（舊存檔可缺）
  defenderGeneralId?: string;
  attackerSpirit?: number; // 鬥志 0..100，>=50 可放必殺技
  defenderSpirit?: number;
  lastAttackerMove?: DuelMove | null; // 上一回合出招（畫面動畫用）
  lastDefenderMove?: DuelMove | null;
  attackerTrickUsed?: boolean; // 舊欄位相容（新決鬥不用）
  defenderTrickUsed?: boolean;
  attackerHasQinglong?: boolean;
  defenderHasQinglong?: boolean;
  round: number; // 1..5
  logs: string[];
  finished: boolean;
  winner: 'attacker' | 'defender' | 'draw' | null;
}

// 談判戰（舌戰）：5 回合出牌相剋，論點值 100，贏家讓敵軍混亂 2 回合。
export type DebateCard = 'evidence' | 'threat' | 'promise' | 'expose';

export interface DebateState {
  attackerUnitId: string; // 發起方（玩家操作的一方）
  defenderUnitId: string;
  attackerName: string;
  defenderName: string;
  attackerGeneralId: string;
  defenderGeneralId: string;
  attackerZhi: number; // 計謀
  defenderZhi: number;
  attackerMei: number; // 號召
  defenderMei: number;
  attackerPoints: number; // 論點值
  defenderPoints: number;
  attackerHand: Record<DebateCard, number>;
  defenderHand: Record<DebateCard, number>;
  lastAttackerCard: DebateCard | null;
  lastDefenderCard: DebateCard | null;
  round: number; // 1..5
  logs: string[];
  finished: boolean;
  winner: 'attacker' | 'defender' | 'draw' | null;
}

export interface DiplomacyRelation {
  factionA: FactionId;
  factionB: FactionId;
  status: 'war' | 'truce' | 'ally';
  untilTurn: number;
  untilMs?: number; // 大亂鬥停戰／同盟到期時間戳
}

// 俘虜處置：recruit 招降入隊／release 釋放／execute 處決（資料表，UI 與接線由介面組做）
export type PrisonerDisposition = 'recruit' | 'release' | 'execute';

// 持有靜滯核心所在城（靜滯核心城）的加成：鑽石收入 ×1.2、駐軍士氣 +5
export const EMPEROR_HOLDER_BONUS = { taxMult: 1.2, moraleBonus: 5 };

// 外交關係效果：停戰期間 AI 不可進攻對方（blocksAttackTurns）；同盟每回合貿易 +100 鑽石
export const DIPLOMACY_EFFECTS = { truce: { blocksAttackTurns: true }, ally: { tradeBonus: 100 } };

export interface RandomEventState {
  id: string;
  name: string;
  desc: string;
  remainingTurns: number; // or seconds in BR
}

export interface ShopSlot {
  generalId: string;
  price: number;
  sold: boolean;
}

export interface FactionEconomy {
  faction: FactionId;
  name: string;
  isPlayer: boolean;
  playerName?: string;
  gold: number;
  food: number;
  troopPool: Record<string, number>; // 全域通用兵力池
  actionPoints: number;
  maxActionPoints: number;
  kills: number;
  score: number;
  eliminated: boolean;
  inventoryEquipment: string[];
  reputation?: number; // 第七輪名聲 0..100（背叛/處斬下降，結盟儀式/釋放上升）
  supplyReductionActive?: boolean; // 釜底抽薪 debuff turns
  supplyDebuffTurns?: number;
}

export interface IncomingAttackAlert {
  id: string;
  nodeId: string;
  nodeName: string;
  attackerFaction: FactionId;
  attackerGeneralIds: string[];
  attackerUnitId: string;
  attackerTroops: number;
  expiresAtMs: number;
  fromNodeId?: string; // 敵軍出發城：接管防禦開戰時帶回，戰敗生還者歸隊用
  attackerAssignments?: MarchAssignment[]; // 第十輪：攻方逐位角色部隊
}

export type QuickMapPreset = 'standard_3k' | 'river_naval' | 'mountain_pass' | 'full_13_provinces';
export type QuickVictoryRule = 'unify' | 'capture_capital_12' | 'hold_8_turns' | 'kill_30000';
export type BrVictoryRule = 'hold_capital_5m' | 'score_30m' | 'last_survivor';

export interface RoomConfig {
  roomCode: string;
  mode: GameMode;
  maxPlayers: number;
  fillWithAi: boolean;
  playerFaction: Exclude<FactionId, 'neutral'>;
  selectedGeneralIds: string[]; // 開局自選 5 名領隊
  // Quick mode options
  fairLevel10?: boolean;
  mapPreset: QuickMapPreset;
  quickVictory?: QuickVictoryRule;
  // BR options
  brVictory?: BrVictoryRule;
  newbieProtection?: boolean;
  bountyEnabled?: boolean;
  wsUrl?: string;
  difficulty?: Difficulty; // 第七輪 AI 難度
  scenarioId?: ScenarioId | null; // 第七輪勢力戰役
  scenarioObjective?: string;
  scenarioTargetCityIds?: string[]; // 第八輪：依玩家勢力調整後的劇本目標城
  useCustomMap?: boolean; // 第七輪自創地圖
  useCustomGeneral?: boolean; // 第七輪自創角色加入開局
  storyMode?: boolean; // 第十一輪劇情模式（開局對話選擇影響金食物名聲士氣）
}
