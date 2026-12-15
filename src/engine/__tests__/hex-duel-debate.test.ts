// 六角格戰場 + PvP決鬥 + 談判戰 單元測試
import { describe, expect, it } from 'vitest';
import {
  attackBattleUnit,
  beginSideTurn,
  checkBattleFinished,
  closeDebateModal,
  closeDuelModal,
  createBattleState,
  resolveDebateRound,
  resolveDuelRound,
  startBattleDebate,
  startBattleDuel,
} from '../battleEngine';
import { getReachableTiles, getTileMoveCost } from '../combat';
import {
  debateCardBeats,
  duelMoveBeats,
  duelUltimateName,
  hexDistance,
  hexNeighbors,
  hexRange,
  knockbackTile,
} from '../hex';
import { createMapNodes } from '../../data/maps';
import { createInitialGenerals } from '../../data/generals';
import type { BattleState } from '../../types/game';

function makeState(atkUnit = 't1_militia', defUnit = 't1_militia'): BattleState {
  const nodes = createMapNodes('standard_3k', false, 'shu');
  const node = nodes.find((n) => n.id === 'luoyang') ?? nodes[0];
  const gens = createInitialGenerals('shu', false, ['liubei', 'guanyu', 'zhangfei', 'zhaoyun', 'zhugeliang']);
  return createBattleState({
    mode: 'quick',
    node,
    attackerFaction: 'shu',
    defenderFaction: 'wei',
    attackers: [{ general: gens.find((g) => g.id === 'guanyu')!, unitId: atkUnit, troops: 20000, formation: 'yulin' }],
    defenders: [{ general: gens.find((g) => g.id === 'caocao')!, unitId: defUnit, troops: 20000, formation: 'yulin' }],
    weather: 'sunny',
    isAutoAttacker: false,
    isAutoDefender: true,
  });
}

/** 把攻守雙方放到相鄰位置（偶數列） */
function placeAdjacent(state: BattleState): BattleState {
  const atk = state.units.find((u) => u.side === 'attacker')!;
  const def = state.units.find((u) => u.side === 'defender')!;
  atk.x = 4; atk.y = 4;
  def.x = 5; def.y = 4;
  state.terrain[4][4] = 'plain';
  state.terrain[4][5] = 'plain';
  return state;
}

describe('六角座標', () => {
  it('每個格子有 6 個鄰居，鄰居距離都是 1 且對稱', () => {
    for (const [x, y] of [[0, 0], [3, 4], [5, 5], [9, 9], [2, 7]] as const) {
      const ns = hexNeighbors(x, y);
      expect(ns).toHaveLength(6);
      for (const n of ns) {
        expect(hexDistance(x, y, n.x, n.y)).toBe(1);
        expect(hexNeighbors(n.x, n.y).some((m) => m.x === x && m.y === y)).toBe(true);
      }
    }
  });
  it('距離正確（同格 0、直線、斜線）', () => {
    expect(hexDistance(2, 2, 2, 2)).toBe(0);
    expect(hexDistance(0, 0, 3, 0)).toBe(3);
    expect(hexDistance(0, 0, 0, 4)).toBe(4);
    expect(hexDistance(1, 1, 4, 4)).toBe(hexDistance(4, 4, 1, 1));
  });
  it('hexRange 半徑 1 有 7 格、半徑 2 有 19 格', () => {
    expect(hexRange(5, 5, 1)).toHaveLength(7);
    expect(hexRange(5, 5, 2)).toHaveLength(19);
  });
  it('擊退落點離攻擊者更遠', () => {
    const dest = knockbackTile({ x: 4, y: 4 }, { x: 5, y: 4 })!;
    expect(hexDistance(4, 4, dest.x, dest.y)).toBe(2);
    expect(hexDistance(5, 4, dest.x, dest.y)).toBe(1);
  });
});

describe('六角移動與地形', () => {
  it('移動範圍是六角形狀（可達格都與起點距離合理）', () => {
    const state = makeState();
    const atk = state.units.find((u) => u.side === 'attacker')!;
    atk.x = 4; atk.y = 4;
    for (let y = 0; y < state.gridSize; y++) for (let x = 0; x < state.gridSize; x++) state.terrain[y][x] = 'plain';
    const reach = getReachableTiles(state, atk);
    expect(reach.size).toBeGreaterThan(6);
    for (const key of reach) {
      const [x, y] = key.split(',').map(Number);
      expect(hexDistance(4, 4, x, y)).toBeLessThanOrEqual(3);
    }
  });
  it('水域只有船隊與飛行單位能進，山地消耗 +2，飛行無視地形', () => {
    const state = makeState();
    const atk = state.units.find((u) => u.side === 'attacker')!;
    expect(getTileMoveCost('water', atk, false)).toBe(99);
    expect(getTileMoveCost('mountain', atk, false)).toBe(3);
    expect(getTileMoveCost('forest', atk, false)).toBe(2);
    const flyState = makeState('t1_light_cav');
    const fly = flyState.units.find((u) => u.side === 'attacker')!;
    expect(getTileMoveCost('water', fly, false)).toBe(1);
    expect(getTileMoveCost('mountain', fly, false)).toBe(1);
    const boatState = makeState('t1_mengchong');
    const boat = boatState.units.find((u) => u.side === 'attacker')!;
    expect(getTileMoveCost('water', boat, false)).toBe(1);
  });
  it('蜘蛛網定身不能移動', () => {
    const state = placeAdjacent(makeState());
    const atk = state.units.find((u) => u.side === 'attacker')!;
    atk.status.rootedTurns = 2;
    expect(getReachableTiles(state, atk).size).toBe(0);
  });
  it('站在火焰格回合開始扣血', () => {
    const state = placeAdjacent(makeState());
    const def = state.units.find((u) => u.side === 'defender')!;
    state.terrain[def.y][def.x] = 'fire';
    state.fireTurns = { [`${def.x},${def.y}`]: 2 };
    const before = def.troops;
    const next = beginSideTurn(state); // 換守方回合
    const defAfter = next.units.find((u) => u.side === 'defender')!;
    expect(defAfter.troops).toBeLessThan(before);
  });
});

describe('重錘擊退', () => {
  it('重錘戰士攻擊把敵人打飛 1 格', () => {
    const state = placeAdjacent(makeState('t3_xiandeng'));
    const atk0 = state.units.find((u) => u.side === 'attacker')!;
    const def0 = state.units.find((u) => u.side === 'defender')!;
    atk0.x = 2; def0.x = 3; // 避開據點圍牆欄，擊退落點是空地
    state.terrain[4][2] = 'plain'; state.terrain[4][3] = 'plain'; state.terrain[4][4] = 'plain';
    const atk = atk0;
    const def = state.units.find((u) => u.side === 'defender')!;
    const next = attackBattleUnit(state, atk.id, def.id);
    const defAfter = next.units.find((u) => u.side === 'defender')!;
    expect(hexDistance(atk.x, atk.y, defAfter.x, defAfter.y)).toBe(2);
  });
});

describe('PvP決鬥相剋', () => {
  it('重錘＞盾牌＞反擊＞重錘，必殺不參與相剋', () => {
    expect(duelMoveBeats('smash', 'guard')).toBe(true);
    expect(duelMoveBeats('guard', 'counter')).toBe(true);
    expect(duelMoveBeats('counter', 'smash')).toBe(true);
    expect(duelMoveBeats('guard', 'smash')).toBe(false);
    expect(duelMoveBeats('ultimate', 'smash')).toBe(false);
    expect(duelMoveBeats('smash', 'smash')).toBe(false);
  });
  it('角色專屬必殺技名稱', () => {
    expect(duelUltimateName('guanyu', 'Wemmbu')).toBe('重錘連擊');
    expect(duelUltimateName('liubei', 'ParrotX2')).toBe('珍珠連段');
    expect(duelUltimateName('sunquan', 'ClownPierce')).toBe('馬戲團飛刀');
    expect(duelUltimateName('menghuo', 'SpokeIsHere')).toBe('虛空放逐');
    expect(duelUltimateName('caocao', 'Ashswagg')).toBe('隱形刺殺');
  });
  it('相鄰才能發起，打滿 5 回合分勝負並結算兵力', () => {
    const far = makeState();
    const atkFar = far.units.find((u) => u.side === 'attacker')!;
    const defFar = far.units.find((u) => u.side === 'defender')!;
    expect(startBattleDuel(far, atkFar.id, defFar.id).duel).toBeFalsy();

    let state = placeAdjacent(makeState());
    const atk = state.units.find((u) => u.side === 'attacker')!;
    const def = state.units.find((u) => u.side === 'defender')!;
    state = startBattleDuel(state, atk.id, def.id);
    expect(state.duel).toBeTruthy();
    expect(state.units.find((u) => u.id === atk.id)!.acted).toBe(true);
    for (let i = 0; i < 5 && state.duel && !state.duel.finished; i++) {
      state = resolveDuelRound(state, 'smash');
    }
    expect(state.duel!.finished).toBe(true);
    expect(['attacker', 'defender', 'draw']).toContain(state.duel!.winner);
    const closed = closeDuelModal(state);
    expect(closed.duel).toBeNull();
  });
  it('鬥志累積，滿 50 後必殺技可放且歸零', () => {
    let state = placeAdjacent(makeState());
    const atk = state.units.find((u) => u.side === 'attacker')!;
    const def = state.units.find((u) => u.side === 'defender')!;
    state = startBattleDuel(state, atk.id, def.id);
    state.duel!.attackerSpirit = 80;
    state = resolveDuelRound(state, 'ultimate');
    expect(state.duel!.attackerSpirit).toBe(0);
    expect(state.duel!.defenderHp).toBeLessThan(100);
  });
});

describe('談判戰相剋', () => {
  it('證據＞威脅＞承諾＞證據，揭穿剋承諾與威脅、被證據剋', () => {
    expect(debateCardBeats('evidence', 'threat')).toBe(true);
    expect(debateCardBeats('threat', 'promise')).toBe(true);
    expect(debateCardBeats('promise', 'evidence')).toBe(true);
    expect(debateCardBeats('expose', 'promise')).toBe(true);
    expect(debateCardBeats('expose', 'threat')).toBe(true);
    expect(debateCardBeats('evidence', 'expose')).toBe(true);
    expect(debateCardBeats('expose', 'evidence')).toBe(false);
  });
  it('距離 2 格內可發起，手牌會消耗，打完結算混亂或士氣', () => {
    let state = placeAdjacent(makeState());
    const atk = state.units.find((u) => u.side === 'attacker')!;
    const def = state.units.find((u) => u.side === 'defender')!;
    state = startBattleDebate(state, atk.id, def.id);
    expect(state.debate).toBeTruthy();
    expect(state.debate!.attackerHand.evidence).toBe(2);
    state = resolveDebateRound(state, 'evidence');
    expect(state.debate!.attackerHand.evidence).toBe(1);
    // 用完的牌不能再出
    state = resolveDebateRound(state, 'evidence');
    const before = state.debate!.round;
    const rejected = resolveDebateRound(state, 'evidence');
    expect(rejected.debate!.round).toBe(before);
    state = rejected;
    for (const card of ['threat', 'threat', 'promise'] as const) {
      if (state.debate && !state.debate.finished) state = resolveDebateRound(state, card);
    }
    expect(state.debate!.finished).toBe(true);
    const closed = closeDebateModal(state);
    expect(closed.debate).toBeNull();
  });
  it('距離太遠不能談判', () => {
    const state = makeState();
    const atk = state.units.find((u) => u.side === 'attacker')!;
    const def = state.units.find((u) => u.side === 'defender')!;
    expect(startBattleDebate(state, atk.id, def.id).debate).toBeFalsy();
  });
});

describe('勝負條件', () => {
  it('回合超過上限判守方勝', () => {
    const state = makeState();
    state.turn = 21;
    state.turnLimit = 20;
    const done = checkBattleFinished(state);
    expect(done.finished).toBe(true);
    expect(done.winner).toBe('defender');
  });
  it('破門後踏上核心格判攻方勝', () => {
    const state = makeState();
    state.gateHp = 0;
    const atk = state.units.find((u) => u.side === 'attacker')!;
    atk.x = state.gridSize - 1;
    atk.y = 4;
    const done = checkBattleFinished(state);
    expect(done.finished).toBe(true);
    expect(done.winner).toBe('attacker');
  });
});
