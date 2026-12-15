// 大戰場互打模式畫面：選勢力/難度 -> 30 隊同場混戰 -> 結算名次。
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FACTION_META } from '../data/maps';
import { STRATAGEM_MAP } from '../data/stratagems';
import { TERRAIN_INFO, UNIT_MAP } from '../data/units';
import {
  BRAWL_FACTIONS,
  BRAWL_H,
  BRAWL_STRAT_KIND,
  BRAWL_STRAT_RANGE,
  BRAWL_STRAT_STAMINA,
  BRAWL_W,
  aiUnitAct,
  aliveUnits,
  applyDebateResult,
  applyDuelResult,
  attackRangeOf,
  attackUnit,
  beginFactionTurn,
  brawlMvp,
  brawlRanking,
  castStratagem,
  createBrawlState,
  createDebate,
  createDuel,
  defaultBrawlTeam,
  endFactionTurn,
  endRound,
  estimateDamage,
  inSafeZone,
  moveUnit,
  randomBrawlTeam,
  reachableTiles,
  resolveDebateRound,
  resolveDuelRound,
  waitUnit,
  type BrawlDebate,
  type BrawlDuel,
  type BrawlEvent,
  type BrawlFaction,
  type BrawlState,
  type BrawlUnit,
} from '../engine/brawl';
import {
  DEBATE_CARD_LABEL,
  DUEL_MOVE_LABEL,
  duelUltimateName,
  hexDistance,
  type DebateCardKind,
  type DuelMoveKind,
} from '../engine/hex';
import type { Difficulty } from '../types/game';
import { isSoundEnabled, playSound, setSoundEnabled } from '../utils/sound';
import { GeneralAvatar } from './GeneralAvatar';

const HEX_SIZE = 34;
const HEX_W = Math.sqrt(3) * HEX_SIZE;
const VIEW_W = HEX_W * (BRAWL_W + 0.5);
const VIEW_H = HEX_SIZE * (1.5 * BRAWL_H + 0.5);
const center = (x: number, y: number) => ({
  cx: HEX_W * (x + 0.5 + (y % 2 === 1 ? 0.5 : 0)),
  cy: HEX_SIZE * (1.5 * y + 1),
});
const points = (x: number, y: number) => {
  const { cx, cy } = center(x, y);
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 90);
    return `${(cx + HEX_SIZE * 0.96 * Math.cos(angle)).toFixed(1)},${(cy + HEX_SIZE * 0.96 * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');
};
const TERRAIN_FILL: Record<string, string> = {
  plain: '#3f6212', forest: '#14532d', mountain: '#57534e',
  water: '#1d4ed8', wall: '#292524', fire: '#9a3412',
};
const TERRAIN_ICON: Record<string, string> = {
  plain: '', forest: '🌲', mountain: '⛰️', water: '🌊', wall: '🧱', fire: '🔥',
};
const DIFF_LABEL: Record<Difficulty, string> = { easy: '簡單', normal: '普通', hard: '困難' };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Floater extends BrawlEvent { fid: number }

export const BrawlMode: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const [screen, setScreen] = useState<'setup' | 'battle'>('setup');
  const [faction, setFaction] = useState<BrawlFaction>('shu');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [teamSeed, setTeamSeed] = useState(0);
  const [state, setState] = useState<BrawlState | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewTargetId, setPreviewTargetId] = useState<string | null>(null);
  const [castingId, setCastingId] = useState<string | null>(null);
  const [duel, setDuel] = useState<BrawlDuel | null>(null);
  const [debate, setDebate] = useState<BrawlDebate | null>(null);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [speed, setSpeed] = useState<'normal' | 'fast' | 'skip'>('normal');
  const [zoom, setZoom] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 700 ? 0.52 : 1));
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const runRef = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);

  const team = useMemo(
    () => (teamSeed === 0 ? defaultBrawlTeam(faction) : randomBrawlTeam(faction)),
    [faction, teamSeed]
  );

  useEffect(() => () => { runRef.current += 1; }, []);
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [state?.logs.length]);

  const showEvents = (events: BrawlEvent[]) => {
    if (!events.length) return;
    const now = Date.now();
    const news = events.map((e, i) => ({ ...e, fid: now + i }));
    setFloaters((prev) => [...prev.slice(-24), ...news]);
    const info = events.find((e) => e.kind === 'info');
    if (info) {
      setBanner(info.text);
      setTimeout(() => setBanner(null), 2600);
    }
    setTimeout(() => {
      setFloaters((prev) => prev.filter((f) => !news.some((n) => n.fid === f.fid)));
    }, 1400);
  };

  const apply = (next: BrawlState) => {
    setState(next);
    showEvents(next.events);
    if (next.phase === 'finished') {
      playSound(next.playerDefeated ? 'defeat' : 'victory');
    }
  };

  const start = () => {
    runRef.current += 1;
    const s = createBrawlState({ playerFaction: faction, difficulty, playerTeam: team });
    setState(s);
    setSelectedId(s.units.find((u) => u.faction === faction)?.id ?? null);
    setPreviewTargetId(null);
    setCastingId(null);
    setDuel(null);
    setDebate(null);
    setScreen('battle');
    playSound('battle');
  };

  const selected: BrawlUnit | null = useMemo(
    () => state?.units.find((u) => u.id === selectedId && u.troops > 0) ?? null,
    [state, selectedId]
  );
  const isPlayerTurn = !!state && state.phase === 'player' && !aiBusy && !duel && !debate;
  const reach = useMemo(
    () => (state && selected && selected.faction === state.playerFaction && isPlayerTurn
      ? reachableTiles(state, selected)
      : new Map<string, number>()),
    [state, selected, isPlayerTurn]
  );

  const runAiRound = async (startState: BrawlState) => {
    const run = ++runRef.current;
    setAiBusy(true);
    let s = endFactionTurn(startState, startState.playerFaction);
    s = { ...s, phase: 'ai' };
    setState(s);
    const delay = speed === 'skip' ? 0 : speed === 'fast' ? 130 : 430;
    const aiFactions = BRAWL_FACTIONS.filter((f) => f !== s.playerFaction);
    for (const f of aiFactions) {
      if (runRef.current !== run) return;
      if (s.phase === 'finished') break;
      if (!aliveUnits(s, f).length) continue;
      s = beginFactionTurn(s, f);
      apply(s);
      if (delay) await sleep(delay);
      for (const unit of aliveUnits(s, f)) {
        if (runRef.current !== run) return;
        if (s.phase === 'finished') break;
        const cur = s.units.find((u) => u.id === unit.id);
        if (!cur || cur.troops <= 0) continue;
        s = aiUnitAct(s, unit.id);
        apply(s);
        if (s.events.some((e) => e.kind === 'kill')) playSound('battle');
        if (delay) await sleep(delay);
      }
      s = endFactionTurn(s, f);
    }
    if (runRef.current !== run) return;
    if (s.phase !== 'finished') {
      s = endRound(s);
      s = beginFactionTurn(s, s.playerFaction);
      s = { ...s, phase: s.phase === 'finished' ? 'finished' : 'player' };
      apply(s);
      const first = aliveUnits(s, s.playerFaction).find((u) => !u.acted);
      setSelectedId(first?.id ?? null);
    }
    setAiBusy(false);
  };

  const handleTile = (x: number, y: number) => {
    if (!state || !isPlayerTurn) return;
    const clicked = state.units.find((u) => u.troops > 0 && u.x === x && u.y === y);
    if (clicked && clicked.faction === state.playerFaction) {
      setSelectedId(clicked.id);
      setPreviewTargetId(null);
      setCastingId(null);
      playSound('click');
      return;
    }
    if (!selected || selected.faction !== state.playerFaction || selected.acted) {
      if (clicked) setSelectedId(clicked.id);
      return;
    }
    if (clicked && clicked.faction !== state.playerFaction) {
      if (castingId) {
        if (hexDistance(selected.x, selected.y, clicked.x, clicked.y) <= BRAWL_STRAT_RANGE) {
          apply(castStratagem(state, selected.id, castingId, clicked.id));
          setCastingId(null);
          playSound('battle');
        }
        return;
      }
      const range = attackRangeOf(selected);
      const d = hexDistance(selected.x, selected.y, clicked.x, clicked.y);
      if (d >= range.min && d <= range.max) {
        setPreviewTargetId(clicked.id);
      } else {
        setSelectedId(clicked.id);
      }
      return;
    }
    if (reach.has(`${x},${y}`)) {
      apply(moveUnit(state, selected.id, x, y));
      setPreviewTargetId(null);
      playSound('march');
    }
  };

  if (screen === 'setup' || !state) {
    return (
      <div className="brawl-setup">
        <button className="btn-ghost btn-sm" onClick={onExit}>← 回大廳</button>
        <h1>⚔️ 大戰場互打</h1>
        <p className="brawl-setup-sub">
          五大勢力、30 支隊伍同場混戰，沒有據點要佔，活到最後的勢力獲勝！
          第 6 回合起縮圈逼大家往中央打，空投補給、擊殺回血、閃電風暴都會來攪局。
        </p>
        <h3>一、選你的勢力（每勢力自動帶 6 支隊伍）</h3>
        <div className="brawl-faction-grid">
          {BRAWL_FACTIONS.map((f) => {
            const meta = FACTION_META[f];
            const leader = defaultBrawlTeam(f)[0];
            return (
              <button
                key={f}
                className={`brawl-faction-card${faction === f ? ' selected' : ''}`}
                style={{ borderColor: meta.border, background: meta.bg }}
                onClick={() => { setFaction(f); setTeamSeed(0); }}
              >
                <GeneralAvatar generalId={leader.id} name={leader.name} faction={f} size={52} />
                <strong style={{ color: meta.color }}>{meta.name}</strong>
                <span>領袖 {leader.name}</span>
              </button>
            );
          })}
        </div>
        <h3>二、你的 6 支隊伍</h3>
        <div className="brawl-team-row">
          {team.map((g) => (
            <div key={g.id} className="brawl-team-member">
              <GeneralAvatar generalId={g.id} name={g.name} faction={faction} size={44} />
              <strong>{g.name}</strong>
              <span>PvP {g.stats.wu}・指揮 {g.stats.tong}・計謀 {g.stats.zhi}</span>
            </div>
          ))}
        </div>
        <button className="btn-ghost" onClick={() => setTeamSeed((v) => v + 1)}>🎲 換一批隊員</button>
        <h3>三、選難度</h3>
        <div className="brawl-diff-row">
          {(Object.keys(DIFF_LABEL) as Difficulty[]).map((d) => (
            <button
              key={d}
              className={`btn-ghost${difficulty === d ? ' brawl-diff-selected' : ''}`}
              onClick={() => setDifficulty(d)}
            >
              {DIFF_LABEL[d]}
              <small>{d === 'easy' ? 'AI 兵少、亂打' : d === 'hard' ? 'AI 兵多、集火你' : '公平混戰'}</small>
            </button>
          ))}
        </div>
        <button className="brawl-start-btn" onClick={start}>⚔️ 直接開打！</button>
      </div>
    );
  }

  const previewTarget = previewTargetId
    ? state.units.find((u) => u.id === previewTargetId && u.troops > 0) ?? null
    : null;
  const duelTargets = selected && selected.faction === state.playerFaction && !selected.acted
    ? aliveUnits(state).filter(
        (u) => u.faction !== state.playerFaction && hexDistance(selected.x, selected.y, u.x, u.y) === 1
      )
    : [];
  const debateTargets = selected && selected.faction === state.playerFaction && !selected.acted
    ? aliveUnits(state).filter(
        (u) => u.faction !== state.playerFaction && hexDistance(selected.x, selected.y, u.x, u.y) <= 2
      )
    : [];
  const allActed = aliveUnits(state, state.playerFaction).every((u) => u.acted || u.confusedTurns > 0);
  const ranking = state.phase === 'finished' ? brawlRanking(state) : [];
  const mvp = state.phase === 'finished' ? brawlMvp(state) : null;

  return (
    <div className="brawl-screen">
      <div className="brawl-topbar">
        <button className="btn-ghost btn-sm" onClick={() => { runRef.current += 1; onExit(); }}>← 回大廳</button>
        <strong>⚔️ 大戰場互打・第 {state.turn} 回合</strong>
        <span className="brawl-turn-label">
          {state.phase === 'finished'
            ? '戰鬥結束'
            : aiBusy
              ? `🤖 ${FACTION_META[state.activeFaction].name} 行動中…`
              : '🟢 你的回合'}
          {state.zoneLevel > 0 ? `・縮圈 Lv.${state.zoneLevel}` : state.turn === 5 ? '・⚠️ 下回合縮圈' : ''}
        </span>
        <span className="brawl-top-actions">
          <button className="btn-ghost btn-sm" onClick={() => setZoom((z) => Math.max(0.4, z - 0.12))}>－</button>
          <button className="btn-ghost btn-sm" onClick={() => setZoom((z) => Math.min(1.8, z + 0.15))}>＋</button>
          <button
            className="btn-ghost btn-sm"
            onClick={() => setSpeed((v) => (v === 'normal' ? 'fast' : v === 'fast' ? 'skip' : 'normal'))}
          >
            AI 速度：{speed === 'normal' ? '正常' : speed === 'fast' ? '快' : '跳過'}
          </button>
          <button
            className="btn-ghost btn-sm"
            onClick={() => { const v = !soundOn; setSoundOn(v); setSoundEnabled(v); }}
          >
            {soundOn ? '🔊' : '🔇'}
          </button>
        </span>
      </div>

      <div className="brawl-faction-bars">
        {BRAWL_FACTIONS.map((f) => {
          const alive = aliveUnits(state, f);
          const troops = alive.reduce((sum, u) => sum + u.troops, 0);
          const max = state.units.filter((u) => u.faction === f).reduce((sum, u) => sum + u.maxTroops, 0);
          const meta = FACTION_META[f];
          return (
            <div key={f} className={`brawl-faction-bar${alive.length === 0 ? ' dead' : ''}`} style={{ borderColor: meta.border }}>
              <span style={{ color: meta.color }}>
                {meta.name}{f === state.playerFaction ? '（你）' : ''}・{alive.length}/6 隊・擊殺 {state.killsByFaction[f]}
              </span>
              <div className="brawl-bar-track">
                <div style={{ width: `${max ? (troops / max) * 100 : 0}%`, background: meta.border }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="brawl-body">
        <div className="brawl-board-scroll">
          <div className="brawl-board-wrap" style={{ width: `${Math.round(980 * zoom)}px` }}>
            <svg className="hex-board" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label="大戰場六角格地圖">
              {state.terrain.map((row, y) =>
                row.map((t, x) => {
                  const { cx, cy } = center(x, y);
                  const isReach = reach.has(`${x},${y}`);
                  const drop = state.drops.find((d) => d.x === x && d.y === y);
                  const outside = !inSafeZone(state, x, y);
                  return (
                    <g key={`${x}-${y}`} onClick={() => handleTile(x, y)} className="hex-cell">
                      <title>{`(${x},${y}) ${TERRAIN_INFO[t].name}`}</title>
                      <polygon
                        points={points(x, y)}
                        fill={TERRAIN_FILL[t]}
                        fillOpacity={0.88}
                        stroke={isReach ? '#4ade80' : 'rgba(0,0,0,0.55)'}
                        strokeWidth={isReach ? 3 : 1.2}
                      />
                      {isReach && <polygon points={points(x, y)} fill="rgba(74,222,128,0.35)" pointerEvents="none" />}
                      {outside && <polygon points={points(x, y)} fill="rgba(220,38,38,0.45)" pointerEvents="none" />}
                      {drop && (
                        <text x={cx} y={cy + 7} textAnchor="middle" fontSize="20" pointerEvents="none">
                          {drop.kind === 'apple' ? '🍎' : '💎'}
                        </text>
                      )}
                      {!drop && TERRAIN_ICON[t] && (
                        <text x={cx} y={cy + 6} textAnchor="middle" fontSize="16" pointerEvents="none" opacity="0.85">
                          {TERRAIN_ICON[t]}
                        </text>
                      )}
                    </g>
                  );
                })
              )}
            </svg>
            {aliveUnits(state).map((u) => {
              const { cx, cy } = center(u.x, u.y);
              const meta = FACTION_META[u.faction];
              const isSel = selected?.id === u.id;
              const isPreview = previewTarget?.id === u.id;
              return (
                <div
                  key={u.id}
                  className={`brawl-token${u.acted && u.faction === state.playerFaction ? ' acted' : ''}${isSel ? ' selected' : ''}${isPreview ? ' preview-target' : ''}`}
                  style={{
                    left: `${(cx / VIEW_W) * 100}%`,
                    top: `${(cy / VIEW_H) * 100}%`,
                    background: meta.bg,
                    borderColor: isSel ? '#facc15' : meta.border,
                  }}
                  onClick={() => handleTile(u.x, u.y)}
                  title={`${u.name}（${meta.name}）${UNIT_MAP[u.unitId]?.name} 兵力 ${u.troops}`}
                >
                  <span className="token-name">{u.name}</span>
                  <span className="token-sub">
                    {UNIT_MAP[u.unitId]?.name}
                    {u.confusedTurns > 0 ? '・暈' : ''}{u.rootedTurns > 0 ? '・網' : ''}{u.woundedTurns > 0 ? '・傷' : ''}
                  </span>
                  <span className="token-troops-bar">
                    <span
                      className="token-troops-fill"
                      style={{ width: `${(u.troops / u.maxTroops) * 100}%`, display: 'block' }}
                    />
                  </span>
                  <span className="token-sub">{(u.troops / 10000).toFixed(1)}萬</span>
                </div>
              );
            })}
            {floaters.map((f) => {
              const { cx, cy } = center(Math.min(BRAWL_W - 1, Math.max(0, Math.round(f.x))), Math.min(BRAWL_H - 1, Math.max(0, Math.round(f.y))));
              return (
                <div
                  key={f.fid}
                  className={`damage-floater ${f.kind === 'heal' ? 'heal' : 'dmg'}`}
                  style={{ left: `${(cx / VIEW_W) * 100}%`, top: `${(cy / VIEW_H) * 100}%` }}
                >
                  {f.text}
                </div>
              );
            })}
            {banner && <div className="brawl-banner">{banner}</div>}
            {aiBusy && (
              <div className="ai-acting-banner">🤖 {FACTION_META[state.activeFaction].name} 行動中…</div>
            )}
          </div>
        </div>

        <div className="brawl-sidebar">
          {selected ? (
            <div className="brawl-unit-panel" style={{ borderColor: FACTION_META[selected.faction].border }}>
              <div className="brawl-unit-head">
                <GeneralAvatar generalId={selected.generalId} name={selected.name} faction={selected.faction} size={46} />
                <div>
                  <strong>{selected.name}</strong>
                  <span>
                    {FACTION_META[selected.faction].name}・{UNIT_MAP[selected.unitId]?.name}
                  </span>
                  <span>
                    兵力 {selected.troops}/{selected.maxTroops}・士氣 {selected.morale}・體力 {selected.stamina}
                  </span>
                  <span>
                    PvP {selected.stats.wu}・指揮 {selected.stats.tong}・計謀 {selected.stats.zhi}・擊殺 {selected.kills}
                  </span>
                </div>
              </div>
              {selected.faction === state.playerFaction && isPlayerTurn && !selected.acted && selected.confusedTurns <= 0 && (
                <div className="brawl-actions">
                  <p className="brawl-hint">
                    {castingId
                      ? `點 ${BRAWL_STRAT_RANGE} 格內的敵人施放「${STRATAGEM_MAP[castingId]?.name}」`
                      : '點綠格移動，點射程內的敵人攻擊。'}
                  </p>
                  {selected.stratagems.map((id) => {
                    const cd = selected.cooldowns[id] ?? 0;
                    const disabled = cd > 0 || selected.stamina < BRAWL_STRAT_STAMINA;
                    return (
                      <button
                        key={id}
                        className="btn-ghost btn-sm"
                        disabled={disabled}
                        onClick={() => {
                          if (BRAWL_STRAT_KIND[id] === 'morale') {
                            apply(castStratagem(state, selected.id, id, selected.id));
                          } else {
                            setCastingId(castingId === id ? null : id);
                            setPreviewTargetId(null);
                          }
                        }}
                      >
                        🔮 {STRATAGEM_MAP[id]?.name ?? id}{cd > 0 ? `（冷卻 ${cd}）` : ''}
                      </button>
                    );
                  })}
                  {duelTargets.map((t) => (
                    <button
                      key={`duel-${t.id}`}
                      className="btn-ghost btn-sm"
                      onClick={() => setDuel(createDuel(state, selected.id, t.id))}
                    >
                      ⚔️ PvP決鬥 {t.name}
                    </button>
                  ))}
                  {debateTargets.map((t) => (
                    <button
                      key={`debate-${t.id}`}
                      className="btn-ghost btn-sm"
                      onClick={() => setDebate(createDebate(state, selected.id, t.id))}
                    >
                      💬 談判戰 {t.name}
                    </button>
                  ))}
                  <button className="btn-ghost btn-sm" onClick={() => apply(waitUnit(state, selected.id))}>
                    ⏸ 待機
                  </button>
                </div>
              )}
              {selected.confusedTurns > 0 && <p className="brawl-hint">😵 混亂中，{selected.confusedTurns} 回合不能行動。</p>}
            </div>
          ) : (
            <p className="brawl-hint">點一支隊伍看詳情。</p>
          )}

          {previewTarget && selected && (
            <div className="attack-preview-box">
              <strong>
                {selected.name} 攻擊 {previewTarget.name}（{FACTION_META[previewTarget.faction].name}）
              </strong>
              <span>
                預估傷害 {estimateDamage(state, selected, previewTarget).dmg}
                （暴擊 {estimateDamage(state, selected, previewTarget).crit}），
                目標兵力 {previewTarget.troops}
                {estimateDamage(state, selected, previewTarget).dmg >= previewTarget.troops ? '，可以擊敗！' : ''}
              </span>
              <span>
                <button
                  className="brawl-attack-btn"
                  onClick={() => {
                    apply(attackUnit(state, selected.id, previewTarget.id));
                    setPreviewTargetId(null);
                    playSound('battle');
                  }}
                >
                  ⚔️ 確認攻擊
                </button>{' '}
                <button className="btn-ghost btn-sm" onClick={() => setPreviewTargetId(null)}>取消</button>
              </span>
            </div>
          )}

          <button
            className="brawl-end-turn"
            disabled={!isPlayerTurn}
            onClick={() => { setPreviewTargetId(null); setCastingId(null); void runAiRound(state); }}
          >
            {aiBusy ? 'AI 混戰中…' : allActed ? '✅ 全隊行動完，結束回合' : '結束回合（AI 開始互打）'}
          </button>

          <div className="brawl-log" ref={logRef}>
            {state.logs.slice(-80).map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </div>
      </div>

      {duel && (
        <div className="battle-overlay">
          <div className="battle-modal duel-card">
            <h2>⚔️ PvP 決鬥（第 {duel.round}/5 合）</h2>
            <p className="duel-rules">重錘猛擊 ＞ 盾牌格擋 ＞ 反擊連段 ＞ 重錘猛擊；鬥志滿 50 放必殺技</p>
            <div className="duel-versus">
              {([
                { name: duel.aName, faction: duel.aFaction, generalId: duel.aGeneralId, wu: duel.aWu, hp: duel.aHp, spirit: duel.aSpirit, last: duel.lastA, cls: 'attacker' },
                { name: duel.bName, faction: duel.bFaction, generalId: duel.bGeneralId, wu: duel.bWu, hp: duel.bHp, spirit: duel.bSpirit, last: duel.lastB, cls: 'defender' },
              ] as const).map((f) => (
                <div key={f.cls} className={`duel-fighter ${f.cls}`}>
                  <GeneralAvatar generalId={f.generalId} name={f.name} faction={f.faction} size={56} />
                  <strong>{f.name}</strong>
                  <span>{FACTION_META[f.faction].name}・PvP {f.wu}</span>
                  <div className="duel-bar hp"><div style={{ width: `${f.hp}%` }} /><span>體力 {f.hp}/100</span></div>
                  <div className="duel-bar spirit"><div style={{ width: `${f.spirit}%` }} /><span>鬥志 {f.spirit}</span></div>
                  <span className="duel-last-move">{f.last ? `上一招：${DUEL_MOVE_LABEL[f.last]}` : ''}</span>
                </div>
              ))}
            </div>
            <div className="brawl-log brawl-mini-log">
              {duel.logs.slice(-5).map((line, i) => <div key={i}>{line}</div>)}
            </div>
            {!duel.finished ? (
              <div className="duel-moves" style={{ display: 'grid', gap: 8 }}>
                {(['smash', 'guard', 'counter'] as DuelMoveKind[]).map((m) => (
                  <button key={m} className="duel-move-btn" onClick={() => setDuel(resolveDuelRound(duel, m, difficulty))}>
                    {DUEL_MOVE_LABEL[m]}
                    <small>{m === 'smash' ? '剋盾牌格擋' : m === 'guard' ? '剋反擊連段' : '剋重錘猛擊'}</small>
                  </button>
                ))}
                <button
                  className="duel-move-btn"
                  disabled={duel.aSpirit < 50}
                  onClick={() => setDuel(resolveDuelRound(duel, 'ultimate', difficulty))}
                >
                  🌟 {duelUltimateName(duel.aGeneralId, duel.aName)}
                  <small>{duel.aSpirit >= 50 ? '鬥志已滿！' : `鬥志 ${duel.aSpirit}/50`}</small>
                </button>
              </div>
            ) : (
              <button
                className="brawl-start-btn"
                onClick={() => { apply(applyDuelResult(state, duel)); setDuel(null); }}
              >
                {duel.winner === 'draw' ? '平手，回到戰場' : duel.winner === 'a' ? '🏆 決鬥獲勝！回到戰場' : '💥 決鬥落敗，回到戰場'}
              </button>
            )}
          </div>
        </div>
      )}

      {debate && (
        <div className="battle-overlay">
          <div className="battle-modal duel-card debate-card">
            <h2>💬 談判戰（第 {debate.round}/5 合）</h2>
            <p className="duel-rules">證據 ＞ 威脅 ＞ 承諾 ＞ 證據；揭穿剋承諾與威脅、被證據剋。贏了敵人混亂 2 回合</p>
            <div className="duel-versus">
              {([
                { name: debate.aName, faction: debate.aFaction, points: debate.aPoints, last: debate.lastA, cls: 'attacker' },
                { name: debate.bName, faction: debate.bFaction, points: debate.bPoints, last: debate.lastB, cls: 'defender' },
              ] as const).map((f) => (
                <div key={f.cls} className={`duel-fighter ${f.cls}`}>
                  <strong>{f.name}</strong>
                  <span>{FACTION_META[f.faction].name}</span>
                  <div className="duel-bar points"><div style={{ width: `${f.points}%` }} /><span>論點 {f.points}/100</span></div>
                  <span className="duel-last-move">{f.last ? `上一張：${DEBATE_CARD_LABEL[f.last]}` : ''}</span>
                </div>
              ))}
            </div>
            <div className="brawl-log brawl-mini-log">
              {debate.logs.slice(-5).map((line, i) => <div key={i}>{line}</div>)}
            </div>
            {!debate.finished ? (
              <div className="duel-moves" style={{ display: 'grid', gap: 8 }}>
                {(Object.keys(DEBATE_CARD_LABEL) as DebateCardKind[]).map((c) => (
                  <button
                    key={c}
                    className="duel-move-btn"
                    disabled={debate.aHand[c] <= 0}
                    onClick={() => setDebate(resolveDebateRound(debate, c))}
                  >
                    {DEBATE_CARD_LABEL[c]} ×{debate.aHand[c]}
                    <small>{c === 'evidence' ? '剋威脅、揭穿' : c === 'threat' ? '剋承諾' : c === 'promise' ? '剋證據' : '剋承諾、威脅'}</small>
                  </button>
                ))}
              </div>
            ) : (
              <button
                className="brawl-start-btn"
                onClick={() => { apply(applyDebateResult(state, debate)); setDebate(null); }}
              >
                {debate.winner === 'draw' ? '談判破裂，回到戰場' : debate.winner === 'a' ? '🏆 談判獲勝！回到戰場' : '💥 談判落敗，回到戰場'}
              </button>
            )}
          </div>
        </div>
      )}

      {state.phase === 'finished' && !duel && !debate && (
        <div className="battle-overlay">
          <div className="battle-modal duel-card">
            <h2>{state.playerDefeated ? '💥 全軍覆沒' : '🏆 稱霸大戰場！'}</h2>
            <p className="duel-rules">
              {state.winner ? `${FACTION_META[state.winner].name} 是最後存活的勢力` : ''}
              {mvp ? `・MVP：${mvp.name}（${FACTION_META[mvp.faction].name}，擊殺 ${mvp.kills} 隊）` : ''}
            </p>
            <table className="brawl-result-table">
              <thead>
                <tr><th>名次</th><th>勢力</th><th>擊殺</th><th>存活隊數</th><th>剩餘兵力</th></tr>
              </thead>
              <tbody>
                {ranking.map((f, i) => (
                  <tr key={f} className={f === state.playerFaction ? 'brawl-result-me' : ''}>
                    <td>{i + 1}</td>
                    <td style={{ color: FACTION_META[f].color }}>
                      {FACTION_META[f].name}{f === state.playerFaction ? '（你）' : ''}
                    </td>
                    <td>{state.killsByFaction[f]}</td>
                    <td>{aliveUnits(state, f).length}/6</td>
                    <td>{aliveUnits(state, f).reduce((sum, u) => sum + u.troops, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="brawl-result-actions">
              <button className="brawl-start-btn" onClick={start}>🔁 再來一場</button>
              <button className="btn-ghost" onClick={() => setScreen('setup')}>換勢力/難度</button>
              <button className="btn-ghost" onClick={onExit}>回大廳</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
