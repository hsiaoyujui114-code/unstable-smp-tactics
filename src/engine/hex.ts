// 六角格戰場核心：odd-r offset 座標（x=欄、y=列，奇數列向右錯半格）。
// 戰鬥單位的 x/y 沿用舊方格座標欄位，但距離／鄰居／範圍全部改用六角幾何，
// 戰略層結算（兵力損失、俘虜）完全不受影響。

export interface HexCoord {
  x: number;
  y: number;
}

// odd-r 六個鄰居方向（依列的奇偶不同）
const NEIGHBORS_EVEN: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1],
];
const NEIGHBORS_ODD: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1],
];

export function hexNeighbors(x: number, y: number): HexCoord[] {
  const dirs = y % 2 === 0 ? NEIGHBORS_EVEN : NEIGHBORS_ODD;
  return dirs.map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
}

export function isHexAdjacent(x1: number, y1: number, x2: number, y2: number): boolean {
  return hexDistance(x1, y1, x2, y2) === 1;
}

// odd-r offset -> cube 座標
function toCube(x: number, y: number): { q: number; r: number; s: number } {
  const q = x - (y - (y & 1)) / 2;
  const r = y;
  return { q, r, s: -q - r };
}

export function hexDistance(x1: number, y1: number, x2: number, y2: number): number {
  const a = toCube(x1, y1);
  const b = toCube(x2, y2);
  return Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.s - b.s));
}

/** 半徑 radius 內所有格（含中心），不做邊界裁切，呼叫端自行過濾。 */
export function hexRange(cx: number, cy: number, radius: number): HexCoord[] {
  const out: HexCoord[] = [];
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius - 1; x <= cx + radius + 1; x++) {
      if (hexDistance(cx, cy, x, y) <= radius) out.push({ x, y });
    }
  }
  return out;
}

/**
 * 擊退落點：defender 的鄰居中離 attacker 最遠的那格（被打飛的方向）。
 * 回傳 null 表示沒有更遠的鄰居（理論上不會發生，保留防禦）。
 */
export function knockbackTile(
  atk: HexCoord,
  def: HexCoord
): HexCoord | null {
  let best: HexCoord | null = null;
  let bestDist = hexDistance(atk.x, atk.y, def.x, def.y);
  for (const n of hexNeighbors(def.x, def.y)) {
    const d = hexDistance(atk.x, atk.y, n.x, n.y);
    if (d > bestDist) {
      bestDist = d;
      best = n;
    }
  }
  return best;
}

// ===== PvP 決鬥出招相剋 =====
// 重錘猛擊 ＞ 盾牌格擋 ＞ 反擊連段 ＞ 重錘猛擊；必殺技不參與相剋（鬥志滿才可放）。
export type DuelMoveKind = 'smash' | 'guard' | 'counter' | 'ultimate';

export const DUEL_MOVE_LABEL: Record<DuelMoveKind, string> = {
  smash: '重錘猛擊',
  guard: '盾牌格擋',
  counter: '反擊連段',
  ultimate: '必殺技',
};

const DUEL_BEATS: Record<string, DuelMoveKind> = {
  smash: 'guard', // 重錘砸碎盾牌
  guard: 'counter', // 盾牌擋下反擊連段
  counter: 'smash', // 反擊連段抓重錘空檔
};

/** a 是否剋 b（必殺技與同招回傳 false）。 */
export function duelMoveBeats(a: DuelMoveKind, b: DuelMoveKind): boolean {
  return DUEL_BEATS[a] === b;
}

/** 角色專屬必殺技名稱（依內部 id 對照 Unstable SMP 角色，查無用通用名）。 */
export function duelUltimateName(generalId: string, generalName: string): string {
  const byId: Record<string, string> = {
    guanyu: '重錘連擊', // Wemmbu
    liubei: '珍珠連段', // ParrotX2
    sunquan: '馬戲團飛刀', // ClownPierce
    menghuo: '虛空放逐', // SpokeIsHere
    caocao: '隱形刺殺', // Ashswagg
    zhangfei: '狂戰士怒吼', // FlameFrags
    zhaoyun: '靜滯珍珠突襲', // LettuceK
    zhugeliang: '紅石機關全開', // Wifies
  };
  return byId[generalId] ?? `${generalName}的必殺技`;
}

// ===== 談判戰出牌相剋 =====
// 證據 ＞ 威脅 ＞ 承諾 ＞ 證據；特殊牌「揭穿」剋承諾與威脅、被證據剋（每場 1 張）。
export type DebateCardKind = 'evidence' | 'threat' | 'promise' | 'expose';

export const DEBATE_CARD_LABEL: Record<DebateCardKind, string> = {
  evidence: '證據',
  threat: '威脅',
  promise: '承諾',
  expose: '揭穿',
};

const DEBATE_BEATS: Record<DebateCardKind, DebateCardKind[]> = {
  evidence: ['threat', 'expose'], // 鐵證壓過威脅，也讓揭穿無話可說
  threat: ['promise'], // 威脅嚇退承諾
  promise: ['evidence'], // 承諾化解證據攻勢
  expose: ['promise', 'threat'], // 揭穿謊言：承諾與威脅都失效
};

export function debateCardBeats(a: DebateCardKind, b: DebateCardKind): boolean {
  return DEBATE_BEATS[a].includes(b);
}

/** 談判手牌（雙方相同）：證據×2、威脅×2、承諾×1、揭穿×1，共 6 張打 5 回合。 */
export const DEBATE_HAND: Record<DebateCardKind, number> = {
  evidence: 2,
  threat: 2,
  promise: 1,
  expose: 1,
};
