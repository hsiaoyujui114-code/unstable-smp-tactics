import { describe, expect, it } from 'vitest';
import {
  BRAWL_FACTIONS,
  aiPickTarget,
  aiUnitAct,
  aliveUnits,
  applyDebateResult,
  applyDuelResult,
  attackUnit,
  beginFactionTurn,
  brawlMvp,
  brawlRanking,
  createBrawlState,
  createDebate,
  createDuel,
  endRound,
  inSafeZone,
  reachableTiles,
  resolveDebateRound,
  resolveDuelRound,
  type BrawlState,
} from '../brawl';
import { hexDistance } from '../hex';

const make = (seed = 42) =>
  createBrawlState({ playerFaction: 'shu', difficulty: 'normal', seed });

describe('大戰場互打：開局', () => {
  it('五勢力各 6 隊、共 30 隊，位置不重疊', () => {
    const s = make();
    expect(s.units).toHaveLength(30);
    for (const f of BRAWL_FACTIONS) {
      expect(aliveUnits(s, f)).toHaveLength(6);
    }
    const keys = new Set(s.units.map((u) => `${u.x},${u.y}`));
    expect(keys.size).toBe(30);
    expect(s.phase).toBe('player');
  });

  it('困難 AI 兵力比簡單多', () => {
    const easy = createBrawlState({ playerFaction: 'shu', difficulty: 'easy', seed: 7 });
    const hard = createBrawlState({ playerFaction: 'shu', difficulty: 'hard', seed: 7 });
    const aiTroops = (s: BrawlState) =>
      aliveUnits(s).filter((u) => u.faction !== 'shu').reduce((sum, u) => sum + u.troops, 0);
    expect(aiTroops(hard)).toBeGreaterThan(aiTroops(easy));
  });
});

describe('大戰場互打：AI 互打（不是只打玩家）', () => {
  it('AI 選目標會打其他 AI 勢力', () => {
    const s = make();
    // 把地獄王國一隊放到 PrinceZam 帝國旁邊、遠離玩家，AI 應選帝國當目標
    const wu = aliveUnits(s, 'wu')[0];
    const qun = aliveUnits(s, 'qun')[0];
    wu.x = qun.x - 1;
    wu.y = qun.y;
    const target = aiPickTarget(s, wu, () => 0.5);
    expect(target).not.toBeNull();
    expect(target!.faction).not.toBe('wu');
    expect(target!.faction).not.toBe('shu');
  });

  it('跑完一整輪 AI，戰報出現 AI 打 AI，且有人掉兵', () => {
    let s = make(123);
    const before = s.units.reduce((sum, u) => sum + u.troops, 0);
    // 模擬 3 輪：玩家不動，4 個 AI 勢力依序行動
    for (let round = 0; round < 3 && s.phase !== 'finished'; round++) {
      for (const f of BRAWL_FACTIONS.filter((x) => x !== s.playerFaction)) {
        s = beginFactionTurn(s, f);
        for (const u of aliveUnits(s, f)) {
          s = aiUnitAct(s, u.id);
          if (s.phase === 'finished') break;
        }
      }
      s = endRound(s);
      s = beginFactionTurn(s, s.playerFaction);
    }
    const after = s.units.reduce((sum, u) => sum + u.troops, 0);
    expect(after).toBeLessThan(before);
    const aiVsAi = s.logs.some(
      (line) =>
        line.includes('攻擊') &&
        !line.startsWith('主世界聯軍') &&
        !line.includes('攻擊 主世界聯軍')
    );
    expect(aiVsAi).toBe(true);
  });
});

describe('大戰場互打：淘汰與勝負', () => {
  it('勢力全滅被淘汰，玩家最後存活獲勝，名次正確', () => {
    let s = make();
    // 直接把其他四勢力打到剩 1 兵，再用攻擊收尾其中一勢力
    for (const u of s.units) {
      if (u.faction !== 'shu') u.troops = 1;
    }
    const me = aliveUnits(s, 'shu')[0];
    const victim = aliveUnits(s, 'wei')[0];
    me.x = victim.x - 1;
    me.y = victim.y;
    // 先殺 wei 一隊，wei 還沒淘汰
    s = attackUnit(s, me.id, victim.id, () => 0.5);
    expect(s.eliminationOrder).not.toContain('wei');
    // 其餘 wei 全滅（模擬被其他勢力打光）後跑一輪結算
    for (const u of s.units) if (u.faction === 'wei') u.troops = 0;
    s = endRound(s);
    expect(s.eliminationOrder).toContain('wei');
    // 全部 AI 勢力全滅 -> 玩家獲勝
    for (const u of s.units) if (u.faction !== 'shu') u.troops = 0;
    s = endRound(s);
    expect(s.phase).toBe('finished');
    expect(s.winner).toBe('shu');
    expect(s.playerDefeated).toBe(false);
    const ranking = brawlRanking(s);
    expect(ranking[0]).toBe('shu');
    expect(ranking).toHaveLength(5);
    expect(brawlMvp(s)).not.toBeNull();
  });

  it('玩家全滅判敗北', () => {
    let s = make();
    for (const u of s.units) if (u.faction === 'shu') u.troops = 0;
    s = endRound(s);
    expect(s.phase).toBe('finished');
    expect(s.playerDefeated).toBe(true);
    expect(s.winner).not.toBe('shu');
  });

  it('擊殺統計與擊殺獎勵回血', () => {
    let s = make();
    const me = aliveUnits(s, 'shu')[0];
    const victim = aliveUnits(s, 'wu')[0];
    me.x = victim.x - 1;
    me.y = victim.y;
    me.troops = Math.round(me.maxTroops * 0.5);
    victim.troops = 10;
    const hpBefore = me.troops;
    s = attackUnit(s, me.id, victim.id, () => 0.5);
    const meAfter = s.units.find((u) => u.id === me.id)!;
    expect(meAfter.kills).toBe(1);
    expect(s.killsByFaction.shu).toBe(1);
    expect(meAfter.troops).toBeGreaterThan(hpBefore);
    expect(s.logs.some((l) => l.includes('擊敗了'))).toBe(true);
  });
});

describe('大戰場互打：縮圈與空投', () => {
  it('第 6 回合縮圈，圈外扣血', () => {
    let s = make();
    s.turn = 5;
    s = endRound(s, () => 0.5);
    expect(s.turn).toBe(6);
    expect(s.zoneLevel).toBe(1);
    expect(inSafeZone(s, 0, 0)).toBe(false);
    expect(inSafeZone(s, 8, 6)).toBe(true);
    const edge = aliveUnits(s, 'wei')[0];
    edge.x = 0;
    edge.y = 0;
    const hp = edge.troops;
    s = beginFactionTurn(s, 'wei');
    const after = s.units.find((u) => u.id === edge.id)!;
    expect(after.troops).toBeLessThan(hp);
  });

  it('第 3 回合空投補給出現', () => {
    let s = make();
    s.turn = 2;
    s = endRound(s, () => 0.37);
    expect(s.turn).toBe(3);
    expect(s.drops.length).toBeGreaterThan(0);
  });
});

describe('大戰場互打：移動與決鬥談判', () => {
  it('移動範圍考慮地形與敵人阻擋', () => {
    const s = make();
    const me = aliveUnits(s, 'shu')[0];
    const reach = reachableTiles(s, me);
    expect(reach.size).toBeGreaterThan(0);
    for (const key of reach.keys()) {
      const [x, y] = key.split(',').map(Number);
      expect(s.terrain[y][x]).not.toBe('wall');
      if (me.unitId !== 't1_light_cav') expect(s.terrain[y][x]).not.toBe('water');
    }
  });

  it('PvP 決鬥打完結算：輸家損三成兵或平手小損', () => {
    let s = make();
    const me = aliveUnits(s, 'shu')[0];
    const foe = aliveUnits(s, 'wu')[0];
    me.x = foe.x - 1;
    me.y = foe.y;
    expect(hexDistance(me.x, me.y, foe.x, foe.y)).toBe(1);
    let duel = createDuel(s, me.id, foe.id)!;
    let guard = 0;
    while (!duel.finished && guard++ < 10) {
      duel = resolveDuelRound(duel, duel.aSpirit >= 50 ? 'ultimate' : 'smash', 'normal', () => 0.5);
    }
    expect(duel.finished).toBe(true);
    const foeHp = foe.troops;
    const meHp = me.troops;
    s = applyDuelResult(s, duel);
    const foeAfter = s.units.find((u) => u.id === foe.id)!;
    const meAfter = s.units.find((u) => u.id === me.id)!;
    expect(foeAfter.troops < foeHp || meAfter.troops < meHp).toBe(true);
    expect(meAfter.acted).toBe(true);
  });

  it('談判戰打完結算：有人混亂或雙方士氣下降', () => {
    let s = make();
    const me = aliveUnits(s, 'shu')[0];
    const foe = aliveUnits(s, 'qun')[0];
    me.x = foe.x - 2;
    me.y = foe.y;
    let debate = createDebate(s, me.id, foe.id)!;
    let guard = 0;
    while (!debate.finished && guard++ < 10) {
      const card = (Object.keys(debate.aHand) as Array<keyof typeof debate.aHand>).find(
        (c) => debate.aHand[c] > 0
      )!;
      debate = resolveDebateRound(debate, card, () => 0.5);
    }
    expect(debate.finished).toBe(true);
    s = applyDebateResult(s, debate);
    const meAfter = s.units.find((u) => u.id === me.id)!;
    const foeAfter = s.units.find((u) => u.id === foe.id)!;
    expect(
      foeAfter.confusedTurns > 0 || meAfter.confusedTurns > 0 || foeAfter.morale < 85
    ).toBe(true);
  });
});
