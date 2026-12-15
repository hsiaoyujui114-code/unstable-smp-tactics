// 大戰場互打（FFA 混戰模式）：五大勢力各 6 隊、共 30 支隊伍同場互打，
// 沒有經營、沒有佔據點，活到最後的勢力獲勝。獨立引擎，不影響原本戰略地圖玩法。
import { getFactionSeeds, type GeneralSeed} from '../data/generals';
import { FACTION_META} from '../data/maps';
import { STRATAGEM_MAP} from '../data/stratagems';
import { TERRAIN_INFO, UNIT_COUNTER_MATRIX, UNIT_MAP} from '../data/units';
import type { Difficulty, FactionId, GeneralStats, TerrainType} from '../types/game';
import {
DEBATE_CARD_LABEL,
DEBATE_HAND,
DUEL_MOVE_LABEL,
debateCardBeats,
duelMoveBeats,
duelUltimateName,
hexDistance,
hexNeighbors,
knockbackTile,
type DebateCardKind,
type DuelMoveKind,
} from './hex';

export type BrawlFaction = Exclude<FactionId, 'neutral'>;
export const BRAWL_FACTIONS: BrawlFaction[] = ['wei', 'shu', 'wu', 'qun', 'nanman'];
export const BRAWL_W = 16;
export const BRAWL_H = 12;
export const TEAMS_PER_FACTION = 6;

export interface BrawlUnit {
id: string;
faction: BrawlFaction;
generalId: string;
name: string;
title: string;
stats: GeneralStats;
unitId: string;
troops: number;
maxTroops: number;
x: number;
y: number;
morale: number;
stamina: number;
moved: boolean;
acted: boolean;
confusedTurns: number;
rootedTurns: number;
woundedTurns: number;
kills: number;
damageDealt: number;
stratagems: string[];
cooldowns: Record<string, number>;
}

export interface SupplyDrop {
x: number;
y: number;
kind: 'diamond' | 'apple';
}

export interface BrawlEvent {
kind: 'damage' | 'heal' | 'kill' | 'info';
x: number;
y: number;
text: string;
faction?: BrawlFaction;
}

export interface BrawlState {
playerFaction: BrawlFaction;
difficulty: Difficulty;
terrain: TerrainType[][];
fireTurns: Record<string, number>;
units: BrawlUnit[];
turn: number;
phase: 'player' | 'ai' | 'finished';
activeFaction: BrawlFaction;
logs: string[];
killsByFaction: Record<BrawlFaction, number>;
eliminationOrder: BrawlFaction[];
winner: BrawlFaction | null;
playerDefeated: boolean;
drops: SupplyDrop[];
zoneLevel: number;
events: BrawlEvent[];
}

// ===== 計謀（大戰場版效果對照） =====
export type BrawlStratKind = 'fire' | 'blast' | 'rain' | 'confuse' | 'root' | 'sneak' | 'drain' | 'morale';
export const BRAWL_STRAT_KIND: Record<string, BrawlStratKind> = {
fire: 'fire', fire_camps: 'fire',
rockfall: 'blast', thunder_sky: 'blast',
arrow_rain: 'rain',
confuse: 'confuse', false_report: 'confuse', attack_heart: 'confuse',
sow_discord: 'confuse', beauty_trap: 'confuse', surrender: 'confuse',
slow: 'root', chain: 'root', eight_gates: 'root',
ambush: 'sneak', night_raid: 'sneak', ten_ambush: 'sneak',
secret_chencang: 'sneak', feint_east: 'sneak', lure_tiger: 'sneak',
borrow_path: 'sneak', challenge: 'sneak',
poison_mist: 'drain', water_attack: 'drain', cut_supply: 'drain',
loot_in_fire: 'drain', raid_supply: 'drain', siege_starve: 'drain',
goad_morale: 'morale',
};
export const BRAWL_STRAT_RANGE = 3;
export const BRAWL_STRAT_STAMINA = 15;

const TEAM_UNIT_SLOTS = [
't3_xiandeng', // 重錘戰士（擊退）
't1_light_cav', // 鞘翅飛行隊（飛越水域）
't2_crossbow', // 弩手（射程3）
't2_heavy_spear', // 鑽石甲守衛
't3_hubao', // 隱形刺客（擊退）
't1_short_bow', // 弓箭手
];

// 五個進場點（繞戰場一圈，彼此相距約 6 格，1-2 回合就接戰）
const SPAWNS: Record<BrawlFaction, { x: number; y: number}> = {
wei: { x: 2, y: 4},
shu: { x: 7, y: 1},
wu: { x: 13, y: 4},
qun: { x: 11, y: 9},
nanman: { x: 4, y: 9},
};
const SPAWN_OFFSETS: Array<[number, number]> = [
[0, 0], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1],
];

function mulberry(seed: number) {
let a = seed >>> 0;
return () => {
a |= 0; a = (a + 0x6d2b79f5) | 0;
let t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}

/** 角色不足 6 位的勢力（終界文明 5 位）補守衛隊長湊滿 6 隊。 */
function fillerSeeds(faction: BrawlFaction, count: number): GeneralSeed[] {
  const names: Record<BrawlFaction, string[]> = {
    wei: ['Mafia 守衛隊長', 'Mafia 巡邏隊長'],
    shu: ['聯軍守衛隊長', '聯軍巡邏隊長'],
    wu: ['地獄守衛隊長', '地獄巡邏隊長'],
    qun: ['帝國守衛隊長', '帝國巡邏隊長'],
    nanman: ['終界守衛隊長', '終界巡邏隊長'],
  };
  return Array.from({ length: count }, (_, i) => ({
    id: `${faction}_guard_${i}`,
    name: names[faction][i] ?? `${FACTION_META[faction].name}守衛隊長`,
    title: '大戰場守衛隊',
    faction,
    primaryStat: 'tong' as const,
    stats: { wu: 82, tong: 84, zhi: 66, zheng: 60, mei: 70 },
    priceTier: 'common' as const,
    defaultStratagems: ['taunt', 'slow'],
  }));
}


/** 各勢力代表隊名單（領袖+知名角色優先，不足再用綜合能力補）。 */
const PREFERRED_TEAM: Record<BrawlFaction, string[]> = {
  wei: ['caocao', 'simayi', 'zhangliao', 'dianwei', 'xuchu', 'guojia'],
  shu: ['liubei', 'guanyu', 'zhangfei', 'zhaoyun', 'zhugeliang', 'machao'],
  wu: ['sunquan', 'sunce', 'zhouyu', 'taishici', 'ganning', 'luxun'],
  qun: ['yuanshao', 'lvbu', 'diaochan', 'jiaxu', 'gaoshun', 'yanliang'],
  nanman: ['menghuo', 'zhurong', 'mengyou', 'wutugu', 'shamoke'],
};

/** 每勢力代表隊：首領必帶 + 綜合能力最強的其餘 5 位。 */
export function defaultBrawlTeam(faction: BrawlFaction): GeneralSeed[] {
  const seeds = getFactionSeeds(faction);
  const byId = new Map(seeds.map((g) => [g.id, g]));
  const team: GeneralSeed[] = [];
  for (const id of PREFERRED_TEAM[faction]) {
    const g = byId.get(id);
    if (g && !team.includes(g)) team.push(g);
  }
  const rest = seeds
    .filter((g) => !team.includes(g))
    .sort((a, b) => b.stats.wu + b.stats.tong + b.stats.zhi - (a.stats.wu + a.stats.tong + a.stats.zhi));
  team.push(...rest.slice(0, TEAMS_PER_FACTION - team.length));
  if (team.length < TEAMS_PER_FACTION) team.push(...fillerSeeds(faction, TEAMS_PER_FACTION - team.length));
  return team.slice(0, TEAMS_PER_FACTION);
}

export function randomBrawlTeam(faction: BrawlFaction, rng: () => number = Math.random): GeneralSeed[] {
const seeds = [...getFactionSeeds(faction)];
const leader = seeds.shift()!;
for (let i = seeds.length - 1; i > 0; i--) {
const j = Math.floor(rng() * (i + 1));
[seeds[i], seeds[j]] = [seeds[j], seeds[i]];
}
const team = [leader, ...seeds.slice(0, TEAMS_PER_FACTION - 1)];
  if (team.length < TEAMS_PER_FACTION) team.push(...fillerSeeds(faction, TEAMS_PER_FACTION - team.length));
  return team;
}

function unitStratagems(seed: GeneralSeed): string[] {
const supported = (seed.defaultStratagems?? []).filter((id) => BRAWL_STRAT_KIND[id]);
const picks = supported.slice(0, 2);
for (const fallback of ['fire', 'confuse', 'goad_morale']) {
if (picks.length >= 2) break;
if (!picks.includes(fallback)) picks.push(fallback);
}
return picks;
}

function generateTerrain(rng: () => number): TerrainType[][] {
const terrain: TerrainType[][] = Array.from({ length: BRAWL_H}, () =>
Array.from({ length: BRAWL_W}, () => 'plain' as TerrainType)
);
const scatter = (t: TerrainType, count: number) => {
let placed = 0;
let guard = 0;
while (placed < count && guard++ < 400) {
const x = Math.floor(rng() * BRAWL_W);
const y = Math.floor(rng() * BRAWL_H);
if (terrain[y][x]!== 'plain') continue;
// 出生點附近保持平地，避免一開局卡住
if (BRAWL_FACTIONS.some((f) => hexDistance(x, y, SPAWNS[f].x, SPAWNS[f].y) <= 2)) continue;
terrain[y][x] = t;
placed++;
}
};
scatter('forest', 26);
scatter('mountain', 12);
// 中央混戰區：黑曜石牆掩體 + 高台山地 + 小水池
const center: Array<[number, number, TerrainType]> = [
[7, 5, 'wall'], [8, 5, 'wall'], [7, 6, 'mountain'], [8, 6, 'mountain'],
[6, 5, 'forest'], [9, 6, 'forest'], [7, 4, 'water'], [8, 7, 'water'],
[5, 6, 'wall'], [10, 5, 'wall'],
];
for (const [x, y, t] of center) terrain[y][x] = t;
scatter('water', 6);
return terrain;
}

export function createBrawlState(params: {
playerFaction: BrawlFaction;
difficulty: Difficulty;
playerTeam?: GeneralSeed[];
seed?: number;
}): BrawlState {
const rng = mulberry(params.seed?? Math.floor(Math.random() * 1e9));
const terrain = generateTerrain(rng);
const aiTroopMult = params.difficulty === 'easy'? 0.8: params.difficulty === 'hard'? 1.25: 1;
const units: BrawlUnit[] = [];
for (const faction of BRAWL_FACTIONS) {
const team =
faction === params.playerFaction && params.playerTeam
? params.playerTeam
: defaultBrawlTeam(faction);
const spawn = SPAWNS[faction];
team.forEach((seed, i) => {
const [dx, dy] = SPAWN_OFFSETS[i];
const x = Math.max(0, Math.min(BRAWL_W - 1, spawn.x + dx));
const y = Math.max(0, Math.min(BRAWL_H - 1, spawn.y + dy));
terrain[y][x] = 'plain';
const base = 8000 * (faction === params.playerFaction? 1: aiTroopMult);
const troops = Math.round(base * (0.9 + (seed.stats.tong / 100) * 0.2));
units.push({
id: `${faction}_${seed.id}`,
faction,
generalId: seed.id,
name: seed.name,
title: seed.title,
stats: {...seed.stats},
unitId: TEAM_UNIT_SLOTS[i % TEAM_UNIT_SLOTS.length],
troops,
maxTroops: troops,
x, y,
morale: 85,
stamina: 100,
moved: false,
acted: false,
confusedTurns: 0,
rootedTurns: 0,
woundedTurns: 0,
kills: 0,
damageDealt: 0,
stratagems: unitStratagems(seed),
cooldowns: {},
});
});
}
return {
playerFaction: params.playerFaction,
difficulty: params.difficulty,
terrain,
fireTurns: {},
units,
turn: 1,
phase: 'player',
activeFaction: params.playerFaction,
logs: [
`五大勢力、30 支隊伍同場混戰！沒有據點要佔，活到最後的勢力獲勝。`,
`第 6 回合起每 3 回合縮圈（圈外每回合扣 10% 兵）；第 3 回合起空投補給；擊敗敵隊回血；第 4 回合起偶爾閃電風暴。`,
],
killsByFaction: { wei: 0, shu: 0, wu: 0, qun: 0, nanman: 0},
eliminationOrder: [],
winner: null,
playerDefeated: false,
drops: [],
zoneLevel: 0,
events: [],
};
}

export const aliveUnits = (s: BrawlState, faction?: BrawlFaction) =>
s.units.filter((u) => u.troops > 0 && (!faction || u.faction === faction));
export const factionAlive = (s: BrawlState, f: BrawlFaction) => aliveUnits(s, f).length > 0;
export const isFlying = (u: BrawlUnit) => u.unitId === 't1_light_cav';
export const unitAt = (s: BrawlState, x: number, y: number) =>
s.units.find((u) => u.troops > 0 && u.x === x && u.y === y);

/** 縮圈安全範圍：zoneLevel 每升 1，四邊各內縮 1 格。 */
export function inSafeZone(s: BrawlState, x: number, y: number): boolean {
const z = s.zoneLevel;
return x >= z && x < BRAWL_W - z && y >= z && y < BRAWL_H - z;
}

function tileCost(s: BrawlState, unit: BrawlUnit, x: number, y: number): number {
const t = s.terrain[y][x];
if (t === 'wall') return Infinity;
if (isFlying(unit)) return 1;
if (t === 'water') return Infinity;
let cost = t === 'forest'? 2: t === 'mountain'? 3: t === 'fire'? 2: 1;
// 敵方控制區：貼著敵人移動變慢
const nearEnemy = hexNeighbors(x, y).some((n) => {
const o = unitAt(s, n.x, n.y);
return o && o.faction!== unit.faction;
});
if (nearEnemy) cost += 1;
return cost;
}

/** 可移動到的格子（key="x,y" -> 消耗）。 */
export function reachableTiles(s: BrawlState, unit: BrawlUnit): Map<string, number> {
const out = new Map<string, number>();
if (unit.troops <= 0 || unit.moved || unit.rootedTurns > 0 || unit.confusedTurns > 0) return out;
const movePts = UNIT_MAP[unit.unitId]?.move?? 3;
const dist = new Map<string, number>([[`${unit.x},${unit.y}`, 0]]);
const queue: Array<[number, number]> = [[unit.x, unit.y]];
while (queue.length) {
const [cx, cy] = queue.shift()!;
const cd = dist.get(`${cx},${cy}`)!;
for (const n of hexNeighbors(cx, cy)) {
if (n.x < 0 || n.y < 0 || n.x >= BRAWL_W || n.y >= BRAWL_H) continue;
const occ = unitAt(s, n.x, n.y);
if (occ && occ.faction!== unit.faction) continue; // 不能穿過敵人
const cost = tileCost(s, unit, n.x, n.y);
if (!isFinite(cost)) continue;
const nd = cd + cost;
if (nd > movePts) continue;
const key = `${n.x},${n.y}`;
if (dist.has(key) && dist.get(key)! <= nd) continue;
dist.set(key, nd);
queue.push([n.x, n.y]);
if (!occ) out.set(key, nd); // 友軍格可穿過但不能停
}
}
out.delete(`${unit.x},${unit.y}`);
return out;
}

export function attackRangeOf(unit: BrawlUnit): { min: number; max: number} {
const def = UNIT_MAP[unit.unitId];
return { min: def?.rangeMin?? 1, max: def?.rangeMax?? 1};
}

function effectiveWu(u: BrawlUnit): number {
return u.stats.wu - (u.woundedTurns > 0? 10: 0);
}

/** 預估傷害（不含隨機浮動，crit 為暴擊值）。 */
export function estimateDamage(
s: BrawlState,
attacker: BrawlUnit,
defender: BrawlUnit
): { dmg: number; crit: number} {
const atkDef = UNIT_MAP[attacker.unitId];
const defDef = UNIT_MAP[defender.unitId];
if (!atkDef ||!defDef) return { dmg: 0, crit: 0};
const counter = UNIT_COUNTER_MATRIX[atkDef.category][defDef.category];
const terrainDef = TERRAIN_INFO[s.terrain[defender.y][defender.x]].defBonus;
const moraleF = 0.8 + attacker.morale / 250;
const troopF = 0.55 + 0.45 * (attacker.troops / attacker.maxTroops);
const raw =
atkDef.atk * 14 * (0.75 + effectiveWu(attacker) / 250) * counter * moraleF * troopF;
const dmg = Math.max(60, Math.round(raw / ((0.7 + defDef.def / 200) * (1 + Math.max(0, terrainDef)))));
return { dmg, crit: Math.round(dmg * 1.4)};
}

function clone(s: BrawlState): BrawlState {
return structuredClone(s);
}

function checkEliminations(s: BrawlState): void {
for (const f of BRAWL_FACTIONS) {
if (!factionAlive(s, f) &&!s.eliminationOrder.includes(f)) {
s.eliminationOrder.push(f);
s.logs.push(`${FACTION_META[f].name} 全軍覆沒，被淘汰出局！`);
s.events.push({ kind: 'info', x: BRAWL_W / 2, y: 1, text: `${FACTION_META[f].name} 淘汰！`, faction: f});
}
}
const alive = BRAWL_FACTIONS.filter((f) => factionAlive(s, f));
if (!factionAlive(s, s.playerFaction)) {
s.phase = 'finished';
s.playerDefeated = true;
s.winner = alive.sort(
(a, b) =>
aliveUnits(s, b).reduce((sum, u) => sum + u.troops, 0) -
aliveUnits(s, a).reduce((sum, u) => sum + u.troops, 0)
)[0]?? null;
s.logs.push(`${FACTION_META[s.playerFaction].name} 全軍覆沒……`);
} else if (alive.length === 1) {
s.phase = 'finished';
s.winner = alive[0];
s.logs.push(`${FACTION_META[alive[0]].name} 是最後存活的勢力，稱霸大戰場！`);
}
}

/** 造成傷害並處理擊殺/淘汰/擊殺獎勵。回傳實際傷害。 */
function dealDamage(
s: BrawlState,
attacker: BrawlUnit | null,
defender: BrawlUnit,
rawDmg: number,
label: string
): number {
if (defender.troops <= 0) return 0;
const dmg = Math.min(defender.troops, Math.max(0, Math.round(rawDmg)));
defender.troops -= dmg;
if (attacker) attacker.damageDealt += dmg;
s.events.push({ kind: 'damage', x: defender.x, y: defender.y, text: `-${dmg}`});
if (defender.troops <= 0) {
defender.troops = 0;
if (attacker) {
attacker.kills += 1;
s.killsByFaction[attacker.faction] += 1;
const heal = Math.round(attacker.maxTroops * 0.15);
attacker.troops = Math.min(attacker.maxTroops, attacker.troops + heal);
attacker.morale = Math.min(100, attacker.morale + 15);
s.logs.push(
`${attacker.name}（${FACTION_META[attacker.faction].name}）${label}擊敗了 ${defender.name}（${FACTION_META[defender.faction].name}）！回血 ${heal}、士氣上升。`
);
s.events.push({ kind: 'kill', x: defender.x, y: defender.y, text: '擊敗！', faction: attacker.faction});
} else {
s.logs.push(`${defender.name}（${FACTION_META[defender.faction].name}）${label}退場。`);
}
}
checkEliminations(s);
return dmg;
}

function pickupDrop(s: BrawlState, unit: BrawlUnit): void {
const idx = s.drops.findIndex((d) => d.x === unit.x && d.y === unit.y);
if (idx < 0) return;
const [drop] = s.drops.splice(idx, 1);
const heal = Math.round(unit.maxTroops * (drop.kind === 'apple'? 0.35: 0.25));
unit.troops = Math.min(unit.maxTroops, unit.troops + heal);
unit.morale = Math.min(100, unit.morale + 20);
unit.stamina = Math.min(100, unit.stamina + 30);
s.logs.push(
`${unit.name} 撿到${drop.kind === 'apple'? '金蘋果': '鑽石補給'}，回血 ${heal}、士氣 +20！`
);
s.events.push({ kind: 'heal', x: unit.x, y: unit.y, text: `+${heal}`});
}

export function moveUnit(prev: BrawlState, unitId: string, x: number, y: number): BrawlState {
const s = clone(prev);
s.events = [];
const unit = s.units.find((u) => u.id === unitId);
if (!unit || s.phase === 'finished') return prev;
if (!reachableTiles(s, unit).has(`${x},${y}`)) return prev;
unit.x = x;
unit.y = y;
unit.moved = true;
pickupDrop(s, unit);
return s;
}

export function attackUnit(
prev: BrawlState,
attackerId: string,
defenderId: string,
rng: () => number = Math.random
): BrawlState {
const s = clone(prev);
s.events = [];
const atk = s.units.find((u) => u.id === attackerId);
const def = s.units.find((u) => u.id === defenderId);
if (!atk ||!def || atk.acted || atk.troops <= 0 || def.troops <= 0) return prev;
if (atk.faction === def.faction || atk.confusedTurns > 0) return prev;
const dist = hexDistance(atk.x, atk.y, def.x, def.y);
const range = attackRangeOf(atk);
if (dist < range.min || dist > range.max) return prev;

const crit = rng() < 0.1;
const est = estimateDamage(s, atk, def);
const dmg = (crit? est.crit: est.dmg) * (0.85 + rng() * 0.3);
atk.acted = true;
atk.moved = true;
const dealt = dealDamage(s, atk, def, dmg, '');
s.logs.push(
`${FACTION_META[atk.faction].name} 的 ${atk.name} 攻擊 ${FACTION_META[def.faction].name} 的 ${def.name}，造成 ${dealt} 傷害${crit? '（暴擊！）': ''}。`
);

// 擊退（重錘戰士／隱形刺客）
if (def.troops > 0 && (atk.unitId === 't3_xiandeng' || atk.unitId === 't3_hubao')) {
const dest = knockbackTile(atk, def);
if (dest && dest.x >= 0 && dest.y >= 0 && dest.x < BRAWL_W && dest.y < BRAWL_H) {
const occ = unitAt(s, dest.x, dest.y);
const t = s.terrain[dest.y][dest.x];
if (!occ && t!== 'wall' && t!== 'water') {
def.x = dest.x;
def.y = dest.y;
s.logs.push(`${def.name} 被打飛到 (${dest.x},${dest.y})！`);
pickupDrop(s, def);
} else {
const extra = dealDamage(s, atk, def, 400, '擊退撞擊');
s.logs.push(`${def.name} 撞上障礙，額外損失 ${extra} 兵。`);
}
}
}

// 反擊
if (def.troops > 0 && atk.troops > 0 && def.confusedTurns <= 0) {
const defRange = attackRangeOf(def);
const d2 = hexDistance(def.x, def.y, atk.x, atk.y);
if (d2 >= defRange.min && d2 <= defRange.max) {
const counterDmg = estimateDamage(s, def, atk).dmg * 0.5 * (0.85 + rng() * 0.3);
const dealt2 = dealDamage(s, def, atk, counterDmg, '反擊');
s.logs.push(`${def.name} 反擊 ${atk.name}，造成 ${dealt2} 傷害。`);
}
}
checkEliminations(s);
return s;
}

export function castStratagem(
prev: BrawlState,
casterId: string,
stratId: string,
targetId: string,
rng: () => number = Math.random
): BrawlState {
const s = clone(prev);
s.events = [];
const caster = s.units.find((u) => u.id === casterId);
const target = s.units.find((u) => u.id === targetId);
const kind = BRAWL_STRAT_KIND[stratId];
if (!caster ||!target ||!kind || caster.acted || caster.troops <= 0) return prev;
if ((caster.cooldowns[stratId]?? 0) > 0 || caster.stamina < BRAWL_STRAT_STAMINA) return prev;
const name = STRATAGEM_MAP[stratId]?.name?? stratId;
caster.acted = true;
caster.moved = true;
caster.stamina -= BRAWL_STRAT_STAMINA;
caster.cooldowns[stratId] = 3;

if (kind === 'morale') {
for (const ally of aliveUnits(s, caster.faction)) {
if (hexDistance(caster.x, caster.y, ally.x, ally.y) <= 2) {
ally.morale = Math.min(100, ally.morale + 20);
const heal = Math.round(ally.maxTroops * 0.08);
ally.troops = Math.min(ally.maxTroops, ally.troops + heal);
s.events.push({ kind: 'heal', x: ally.x, y: ally.y, text: `+${heal}`});
}
}
s.logs.push(`${caster.name} 施放「${name}」，周圍友軍士氣 +20 並回復兵力！`);
return s;
}

if (target.faction === caster.faction || target.troops <= 0) return prev;
if (hexDistance(caster.x, caster.y, target.x, target.y) > BRAWL_STRAT_RANGE) return prev;
const chance = Math.max(0.55, Math.min(0.95, 0.75 + (caster.stats.zhi - target.stats.zhi) / 200));
if (rng() > chance) {
s.logs.push(`${caster.name} 的「${name}」被 ${target.name} 躲開了！`);
return s;
}
const zhiF = 0.8 + caster.stats.zhi / 200;
if (kind === 'confuse') {
target.confusedTurns = Math.max(target.confusedTurns, 2);
target.morale = Math.max(0, target.morale - 15);
s.logs.push(`${caster.name}「${name}」命中 ${target.name}，混亂 2 回合！`);
} else if (kind === 'root') {
target.rootedTurns = Math.max(target.rootedTurns, 2);
const dealt = dealDamage(s, caster, target, 500 * zhiF, '計謀');
s.logs.push(`${caster.name}「${name}」定住 ${target.name}（${dealt} 傷害），2 回合不能移動！`);
} else if (kind === 'fire') {
const dealt = dealDamage(s, caster, target, 1100 * zhiF, '火攻');
if (s.terrain[target.y][target.x]!== 'water' && s.terrain[target.y][target.x]!== 'wall') {
s.terrain[target.y][target.x] = 'fire';
s.fireTurns[`${target.x},${target.y}`] = 2;
}
s.logs.push(`${caster.name}「${name}」燒傷 ${target.name}（${dealt} 傷害），地面燃起火焰！`);
} else if (kind === 'rain') {
const victims = aliveUnits(s).filter(
(u) => u.faction!== caster.faction && hexDistance(target.x, target.y, u.x, u.y) <= 1
);
let total = 0;
for (const v of victims) total += dealDamage(s, caster, v, 800 * zhiF, '箭雨');
s.logs.push(`${caster.name}「${name}」覆蓋 ${target.name} 周圍，總共 ${total} 傷害！`);
} else if (kind === 'blast') {
const dealt = dealDamage(s, caster, target, 1500 * zhiF, '轟炸');
s.logs.push(`${caster.name}「${name}」轟炸 ${target.name}，${dealt} 傷害！`);
} else if (kind === 'sneak') {
const dealt = dealDamage(s, caster, target, 1200 * zhiF, '奇襲');
target.morale = Math.max(0, target.morale - 10);
s.logs.push(`${caster.name}「${name}」奇襲 ${target.name}，${dealt} 傷害！`);
} else {
const dealt = dealDamage(s, caster, target, 900 * zhiF, '計謀');
target.morale = Math.max(0, target.morale - 20);
s.logs.push(`${caster.name}「${name}」重創 ${target.name}（${dealt} 傷害），士氣大跌！`);
}
checkEliminations(s);
return s;
}

export function waitUnit(prev: BrawlState, unitId: string): BrawlState {
const s = clone(prev);
s.events = [];
const u = s.units.find((x) => x.id === unitId);
if (!u) return prev;
u.acted = true;
u.moved = true;
return s;
}

// ===== PvP 決鬥 / 談判戰（大戰場版，沿用相剋規則） =====
export interface BrawlDuel {
aId: string; bId: string;
aName: string; bName: string;
aFaction: BrawlFaction; bFaction: BrawlFaction;
aGeneralId: string; bGeneralId: string;
aWu: number; bWu: number;
aHp: number; bHp: number;
aSpirit: number; bSpirit: number;
round: number;
lastA: DuelMoveKind | null; lastB: DuelMoveKind | null;
logs: string[];
finished: boolean;
winner: 'a' | 'b' | 'draw' | null;
}

export function createDuel(s: BrawlState, aId: string, bId: string): BrawlDuel | null {
const a = s.units.find((u) => u.id === aId);
const b = s.units.find((u) => u.id === bId);
if (!a ||!b) return null;
return {
aId, bId, aName: a.name, bName: b.name,
aFaction: a.faction, bFaction: b.faction,
aGeneralId: a.generalId, bGeneralId: b.generalId,
aWu: effectiveWu(a), bWu: effectiveWu(b),
aHp: 100, bHp: 100, aSpirit: 30, bSpirit: 30,
round: 1, lastA: null, lastB: null,
logs: [`${a.name} 向 ${b.name} 發起 PvP 決鬥！`],
finished: false, winner: null,
};
}

function aiDuelMove(spirit: number, lastPlayer: DuelMoveKind | null, difficulty: Difficulty, rng: () => number): DuelMoveKind {
if (spirit >= 50 && rng() < 0.8) return 'ultimate';
const moves: DuelMoveKind[] = ['smash', 'guard', 'counter'];
if (lastPlayer && lastPlayer!== 'ultimate' && difficulty!== 'easy' && rng() < 0.45) {
// 猜玩家會重複出招，出剋制招
return moves.find((m) => duelMoveBeats(m, lastPlayer))!;
}
return moves[Math.floor(rng() * 3)];
}

export function resolveDuelRound(
prev: BrawlDuel,
playerMove: DuelMoveKind,
difficulty: Difficulty,
rng: () => number = Math.random
): BrawlDuel {
const d = structuredClone(prev);
if (d.finished) return d;
const aiMove = aiDuelMove(d.bSpirit, d.lastA, difficulty, rng);
const dmgFor = (wuDiff: number, move: DuelMoveKind, opp: DuelMoveKind) => {
if (move === 'ultimate') return 30 + Math.max(0, wuDiff) / 2;
const base = 13 + wuDiff / 3;
if (duelMoveBeats(move, opp)) return base * 1.6;
if (duelMoveBeats(opp, move)) return base * 0.35;
return base * 0.8;
};
const dmgToB = Math.round(dmgFor(d.aWu - d.bWu, playerMove, aiMove) * (0.9 + rng() * 0.2));
const dmgToA = Math.round(dmgFor(d.bWu - d.aWu, aiMove, playerMove) * (0.9 + rng() * 0.2));
d.bHp = Math.max(0, d.bHp - dmgToB);
d.aHp = Math.max(0, d.aHp - dmgToA);
d.aSpirit = playerMove === 'ultimate'? 0: Math.min(100, d.aSpirit + 18 + (duelMoveBeats(playerMove, aiMove)? 12: 0));
d.bSpirit = aiMove === 'ultimate'? 0: Math.min(100, d.bSpirit + 18 + (duelMoveBeats(aiMove, playerMove)? 12: 0));
d.lastA = playerMove;
d.lastB = aiMove;
d.logs.push(
`第 ${d.round} 合：${d.aName}「${playerMove === 'ultimate'? duelUltimateName(d.aGeneralId, d.aName): DUEL_MOVE_LABEL[playerMove]}」vs ${d.bName}「${aiMove === 'ultimate'? duelUltimateName(d.bGeneralId, d.bName): DUEL_MOVE_LABEL[aiMove]}」，${d.bName} -${dmgToB}、${d.aName} -${dmgToA}。`
);
if (d.aHp <= 0 || d.bHp <= 0 || d.round >= 5) {
d.finished = true;
d.winner = d.aHp === d.bHp? 'draw': d.aHp > d.bHp? 'a': 'b';
} else {
d.round += 1;
}
return d;
}

export function applyDuelResult(prev: BrawlState, duel: BrawlDuel): BrawlState {
const s = clone(prev);
s.events = [];
const a = s.units.find((u) => u.id === duel.aId);
const b = s.units.find((u) => u.id === duel.bId);
if (!a ||!b ||!duel.finished) return prev;
a.acted = true; a.moved = true;
if (duel.winner === 'draw') {
dealDamage(s, null, a, a.maxTroops * 0.1, '決鬥平手');
dealDamage(s, null, b, b.maxTroops * 0.1, '決鬥平手');
s.logs.push(`${a.name} 與 ${b.name} 打成平手，雙方小損。`);
} else {
const winner = duel.winner === 'a'? a: b;
const loser = duel.winner === 'a'? b: a;
loser.woundedTurns = Math.max(loser.woundedTurns, 3);
loser.morale = Math.max(0, loser.morale - 15);
winner.morale = Math.min(100, winner.morale + 10);
dealDamage(s, winner, loser, loser.maxTroops * 0.3, '決鬥');
s.logs.push(
`${winner.name} 擊敗 ${loser.name}！${loser.name} 損失三成兵力並負傷 3 回合。`
);
}
checkEliminations(s);
return s;
}

export interface BrawlDebate {
aId: string; bId: string;
aName: string; bName: string;
aFaction: BrawlFaction; bFaction: BrawlFaction;
aPower: number; bPower: number;
aPoints: number; bPoints: number;
aHand: Record<DebateCardKind, number>;
bHand: Record<DebateCardKind, number>;
round: number;
lastA: DebateCardKind | null; lastB: DebateCardKind | null;
logs: string[];
finished: boolean;
winner: 'a' | 'b' | 'draw' | null;
}

export function createDebate(s: BrawlState, aId: string, bId: string): BrawlDebate | null {
const a = s.units.find((u) => u.id === aId);
const b = s.units.find((u) => u.id === bId);
if (!a ||!b) return null;
return {
aId, bId, aName: a.name, bName: b.name,
aFaction: a.faction, bFaction: b.faction,
aPower: a.stats.zhi + a.stats.mei, bPower: b.stats.zhi + b.stats.mei,
aPoints: 100, bPoints: 100,
aHand: {...DEBATE_HAND}, bHand: {...DEBATE_HAND},
round: 1, lastA: null, lastB: null,
logs: [`${a.name} 向 ${b.name} 發起談判戰！`],
finished: false, winner: null,
};
}

export function resolveDebateRound(
prev: BrawlDebate,
playerCard: DebateCardKind,
rng: () => number = Math.random
): BrawlDebate {
const d = structuredClone(prev);
if (d.finished || d.aHand[playerCard] <= 0) return d;
const aiCards = (Object.keys(d.bHand) as DebateCardKind[]).filter((c) => d.bHand[c] > 0);
const aiCard = aiCards[Math.floor(rng() * aiCards.length)];
d.aHand[playerCard] -= 1;
d.bHand[aiCard] -= 1;
const powerDiff = (d.aPower - d.bPower) / 8;
let dmgToB: number, dmgToA: number;
if (debateCardBeats(playerCard, aiCard)) { dmgToB = 24 + powerDiff; dmgToA = 6;}
else if (debateCardBeats(aiCard, playerCard)) { dmgToA = 24 - powerDiff; dmgToB = 6;}
else { dmgToA = 12; dmgToB = 12;}
d.bPoints = Math.max(0, Math.round(d.bPoints - dmgToB));
d.aPoints = Math.max(0, Math.round(d.aPoints - dmgToA));
d.lastA = playerCard;
d.lastB = aiCard;
d.logs.push(
`第 ${d.round} 合：${d.aName}「${DEBATE_CARD_LABEL[playerCard]}」vs ${d.bName}「${DEBATE_CARD_LABEL[aiCard]}」，論點 ${d.aPoints}: ${d.bPoints}。`
);
if (d.aPoints <= 0 || d.bPoints <= 0 || d.round >= 5) {
d.finished = true;
d.winner = d.aPoints === d.bPoints? 'draw': d.aPoints > d.bPoints? 'a': 'b';
} else {
d.round += 1;
}
return d;
}

export function applyDebateResult(prev: BrawlState, debate: BrawlDebate): BrawlState {
const s = clone(prev);
s.events = [];
const a = s.units.find((u) => u.id === debate.aId);
const b = s.units.find((u) => u.id === debate.bId);
if (!a ||!b ||!debate.finished) return prev;
a.acted = true; a.moved = true;
if (debate.winner === 'draw') {
a.morale = Math.max(0, a.morale - 8);
b.morale = Math.max(0, b.morale - 8);
s.logs.push(`${a.name} 與 ${b.name} 談判破裂，雙方士氣 -8。`);
} else if (debate.winner === 'a') {
b.confusedTurns = Math.max(b.confusedTurns, 2);
b.morale = Math.max(0, b.morale - 25);
s.logs.push(`${a.name} 說服了 ${b.name} 的部隊，${b.name} 混亂 2 回合、士氣 -25！`);
} else {
a.confusedTurns = Math.max(a.confusedTurns, 1);
a.morale = Math.max(0, a.morale - 25);
s.logs.push(`${b.name} 反將一軍，${a.name} 混亂 1 回合、士氣 -25！`);
}
checkEliminations(s);
return s;
}

// ===== 回合流程 =====

/** 某勢力回合開始：重置行動、狀態倒數、火焰/縮圈扣血。 */
export function beginFactionTurn(prev: BrawlState, faction: BrawlFaction): BrawlState {
const s = clone(prev);
s.events = [];
s.activeFaction = faction;
for (const u of aliveUnits(s, faction)) {
u.moved = false;
u.acted = false;
u.stamina = Math.min(100, u.stamina + 12);
for (const k of Object.keys(u.cooldowns)) {
if (u.cooldowns[k] > 0) u.cooldowns[k] -= 1;
}
if (s.terrain[u.y][u.x] === 'fire') {
dealDamage(s, null, u, u.maxTroops * 0.08, '站在火焰格');
s.logs.push(`${u.name} 站在火焰格上，損失兵力。`);
}
if (!inSafeZone(s, u.x, u.y)) {
dealDamage(s, null, u, u.maxTroops * 0.1, '在縮圈外');
s.logs.push(`${u.name} 在安全圈外，被虛空侵蝕損失兵力！快往中央跑！`);
}
}
checkEliminations(s);
return s;
}

/** 某勢力回合結束：狀態回合數 -1。 */
export function endFactionTurn(prev: BrawlState, faction: BrawlFaction): BrawlState {
const s = clone(prev);
for (const u of aliveUnits(s, faction)) {
if (u.confusedTurns > 0) u.confusedTurns -= 1;
if (u.rootedTurns > 0) u.rootedTurns -= 1;
if (u.woundedTurns > 0) u.woundedTurns -= 1;
}
return s;
}

/** 一整輪結束（所有勢力都行動完）：回合+1、縮圈、空投、閃電、火焰熄滅。 */
export function endRound(prev: BrawlState, rng: () => number = Math.random): BrawlState {
const s = clone(prev);
s.events = [];
s.turn += 1;

// 火焰熄滅
for (const key of Object.keys(s.fireTurns)) {
s.fireTurns[key] -= 1;
if (s.fireTurns[key] <= 0) {
const [x, y] = key.split(',').map(Number);
if (s.terrain[y][x] === 'fire') s.terrain[y][x] = 'plain';
delete s.fireTurns[key];
}
}

// 縮圈：第 6 回合起每 3 回合縮 1 格（最多 5）
if (s.turn >= 6 && (s.turn - 6) % 3 === 0 && s.zoneLevel < 5) {
s.zoneLevel += 1;
s.logs.push(`戰場縮小了！安全圈外每回合扣 10% 兵，往中央打！（縮圈等級 ${s.zoneLevel}）`);
s.events.push({ kind: 'info', x: BRAWL_W / 2, y: 1, text: '⚠️ 縮圈！'});
} else if (s.turn === 5) {
s.logs.push(`下一回合開始縮圈，邊緣的部隊準備往中央移動！`);
}

// 空投補給：第 3 回合起每 3 回合 2 個
if (s.turn >= 3 && s.turn % 3 === 0) {
let placed = 0;
let guard = 0;
while (placed < 2 && guard++ < 200) {
const x = Math.floor(rng() * BRAWL_W);
const y = Math.floor(rng() * BRAWL_H);
const t = s.terrain[y][x];
if (t === 'water' || t === 'wall' || t === 'fire') continue;
if (!inSafeZone(s, x, y) || unitAt(s, x, y)) continue;
if (s.drops.some((d) => d.x === x && d.y === y)) continue;
s.drops.push({ x, y, kind: rng() < 0.4? 'apple': 'diamond'});
placed++;
}
if (placed > 0) s.logs.push(`補給從天而降！站上去回血加士氣（💎鑽石補給／🍎金蘋果）。`);
}

// 閃電風暴：第 4 回合起每 4 回合劈 3 支隨機隊伍
if (s.turn >= 4 && s.turn % 4 === 0) {
const alive = aliveUnits(s);
const shuffled = [...alive].sort(() => rng() - 0.5).slice(0, 3);
s.logs.push(`天空劈下閃電，隨機命中 3 支隊伍！`);
for (const u of shuffled) {
dealDamage(s, null, u, 600, '被閃電劈中');
s.logs.push(`⚡ ${u.name}（${FACTION_META[u.faction].name}）被閃電劈中，損失兵力。`);
s.events.push({ kind: 'damage', x: u.x, y: u.y, text: '⚡-600'});
}
}

s.logs.push(`—— 第 ${s.turn} 回合 ——`);
checkEliminations(s);
return s;
}

// ===== AI =====

/** AI 選目標：距離近、殘血、威脅大優先；困難集火玩家；簡單比較隨便。 */
export function aiPickTarget(
s: BrawlState,
unit: BrawlUnit,
rng: () => number = Math.random
): BrawlUnit | null {
const enemies = aliveUnits(s).filter((u) => u.faction!== unit.faction);
if (!enemies.length) return null;
let best: BrawlUnit | null = null;
let bestScore = -Infinity;
for (const e of enemies) {
const dist = hexDistance(unit.x, unit.y, e.x, e.y);
const lowHp = 1 - e.troops / e.maxTroops;
const threat = (UNIT_MAP[e.unitId]?.atk?? 50) / 10;
let score = -dist * 12 + lowHp * 70 + threat;
if (s.difficulty === 'hard') {
score += lowHp * 50;
if (e.faction === s.playerFaction) score += 30;
} else if (s.difficulty === 'easy') {
score += rng() * 90; // 簡單：常常亂打，互打感更強
} else {
score += rng() * 25;
}
// 已經被淘汰邊緣的勢力（只剩 1-2 隊）優先收掉
if (aliveUnits(s, e.faction).length <= 2) score += 20;
if (score > bestScore) {
bestScore = score;
best = e;
}
}
return best;
}

/** AI 一支隊伍的完整行動（移動＋攻擊/計謀）。回傳新 state（含 events 浮字）。 */
export function aiUnitAct(prev: BrawlState, unitId: string, rng: () => number = Math.random): BrawlState {
let s = clone(prev);
s.events = [];
const unit = s.units.find((u) => u.id === unitId);
if (!unit || unit.troops <= 0 || s.phase === 'finished') return prev;
if (unit.confusedTurns > 0) {
s.logs.push(`${unit.name} 混亂中，無法行動。`);
unit.acted = true;
unit.moved = true;
return s;
}
const target = aiPickTarget(s, unit, rng);
if (!target) return s;

// 移動：往目標靠近，挑能打到目標或離目標最近、且地形好的格子
const range = attackRangeOf(unit);
const reach = reachableTiles(s, unit);
let bestTile: [number, number] | null = null;
let bestScore = -Infinity;
const consider = (x: number, y: number) => {
const d = hexDistance(x, y, target.x, target.y);
let score = -d * 20;
if (d >= range.min && d <= range.max) score += 200; // 能打到最好
score += (TERRAIN_INFO[s.terrain[y][x]].defBonus?? 0) * 60;
if (s.terrain[y][x] === 'fire') score -= 120;
if (!inSafeZone(s, x, y)) score -= 150;
if (s.drops.some((dr) => dr.x === x && dr.y === y)) score += 80;
// 不要一頭衝進一堆敵人中間（簡單難度除外）
if (s.difficulty!== 'easy') {
const around = aliveUnits(s).filter(
(u) => u.faction!== unit.faction && hexDistance(x, y, u.x, u.y) <= 1
).length;
score -= Math.max(0, around - 1) * 25;
}
if (score > bestScore) {
bestScore = score;
bestTile = [x, y];
}
};
consider(unit.x, unit.y);
for (const key of reach.keys()) {
const [x, y] = key.split(',').map(Number);
consider(x, y);
}
if (bestTile && (bestTile[0]!== unit.x || bestTile[1]!== unit.y)) {
s = moveUnit(s, unit.id, bestTile[0], bestTile[1]);
const movedEvents = s.events;
s.events = movedEvents;
}
const me = s.units.find((u) => u.id === unitId)!;
if (me.troops <= 0 || s.phase === 'finished') return s;

// 計謀：目標在計謀射程內且冷卻好，有機率施放
const stratChance = s.difficulty === 'hard'? 0.5: s.difficulty === 'normal'? 0.3: 0.15;
const usableStrats = me.stratagems.filter(
(id) => (me.cooldowns[id]?? 0) <= 0 && me.stamina >= BRAWL_STRAT_STAMINA
);
const targetNow = s.units.find((u) => u.id === target.id);
if (
usableStrats.length &&
targetNow &&
targetNow.troops > 0 &&
hexDistance(me.x, me.y, targetNow.x, targetNow.y) <= BRAWL_STRAT_RANGE &&
rng() < stratChance
) {
const stratId = usableStrats[Math.floor(rng() * usableStrats.length)];
const before = s.events;
s = castStratagem(s, me.id, stratId, BRAWL_STRAT_KIND[stratId] === 'morale'? me.id: targetNow.id, rng);
s.events = [...before,...s.events];
return s;
}

// 攻擊：射程內挑最值得打的（殘血優先）
const inRange = aliveUnits(s).filter((u) => {
if (u.faction === me.faction) return false;
const d = hexDistance(me.x, me.y, u.x, u.y);
return d >= range.min && d <= range.max;
});
if (inRange.length) {
inRange.sort((a, b) => {
const score = (u: BrawlUnit) =>
(1 - u.troops / u.maxTroops) * 100 +
(s.difficulty === 'hard' && u.faction === s.playerFaction? 40: 0) +
rng() * (s.difficulty === 'easy'? 60: 15);
return score(b) - score(a);
});
const before = s.events;
s = attackUnit(s, me.id, inRange[0].id, rng);
s.events = [...before,...s.events];
} else {
me.acted = true;
me.moved = true;
}
return s;
}

/** 結算名次：冠軍第一，其餘存活依總兵力，淘汰者依淘汰順序倒排。 */
export function brawlRanking(s: BrawlState): BrawlFaction[] {
const alive = BRAWL_FACTIONS.filter((f) => factionAlive(s, f)).sort(
(a, b) =>
aliveUnits(s, b).reduce((sum, u) => sum + u.troops, 0) -
aliveUnits(s, a).reduce((sum, u) => sum + u.troops, 0)
);
const eliminated = [...s.eliminationOrder].reverse();
const ranked = [...alive,...eliminated.filter((f) =>!alive.includes(f))];
if (s.winner && ranked[0]!== s.winner) {
return [s.winner,...ranked.filter((f) => f!== s.winner)];
}
return ranked;
}

export function brawlMvp(s: BrawlState): BrawlUnit | null {
const sorted = [...s.units].sort(
(a, b) => b.kills - a.kills || b.damageDealt - a.damageDealt
);
return sorted[0]?? null;
}
