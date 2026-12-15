import React, { useEffect, useMemo, useRef, useState } from 'react';
import { WEATHER_INFO } from '../data/equipment';
import { getGeneralDeed } from '../data/deeds';
import { FORMATION_COUNTERS, formationMatchup } from '../data/formations';
import { GENERAL_SEEDS } from '../data/generals';
import { FACTION_META } from '../data/maps';
import { STRATAGEM_MAP } from '../data/stratagems';
import { FORMATIONS, TERRAIN_INFO, UNIT_MAP } from '../data/units';
import { formatTroops, formatTroopsWithUnit } from '../utils/format';
import { GeneralAvatar } from './GeneralAvatar';
import { HowToPlayModal } from './HowToPlayModal';
import {
  attackBattleUnit,
  beginSideTurn,
  checkBattleFinished,
  closeDebateModal,
  resolveDebateRound,
  runAiBattleTurn,
  startBattleDebate,
  waitBattleUnit,
  combinedAttackAvailability,
  COMBINED_ATTACK_RULES,
  executeCombinedAttack,
  previewCombinedAttack,
  type CombinedAttackMode,
  attackGateOrWall,
  castBattleStratagem,
  closeDuelModal,
  endBattleSideTurn,
  moveBattleUnit,
  resolveDuelRound,
  resolveFullAutoBattle,
  sallyOutUnit,
  startBattleDuel,
  switchUnitFormation,
} from '../engine/battleEngine';
import {
  calculateStratagemChance,
  estimateAttackDamage,
  getEffectiveStats,
  getReachableTiles,
  getUnitAttackRange,
} from '../engine/combat';
import { DEBATE_CARD_LABEL, DUEL_MOVE_LABEL, duelUltimateName, hexDistance } from '../engine/hex';
import { isSoundEnabled, playSound, setSoundEnabled } from '../utils/sound';
import { BattleState, DebateCard, DuelMove, FormationId } from '../types/game';
import { SIEGE_ENGINES, SHIP_TYPES } from '../data/round11';
import { siegeEngineDamage, fireShipDamage, navalWindModifier } from '../utils/round11';
import { loadUiSettings, saveUiSettings, applyUiSettings, type UiSettings } from '../utils/uiSettings';

interface BattleBoardProps {
  battle: BattleState;
  onUpdateBattle: (next: BattleState) => void;
  onFinishBattle: (finalState: BattleState) => void;
}

// 角色種子對照（頭像要勢力＋主屬性；民兵隊沒有種子就用預設）
const GENERAL_SEED_MAP: Record<string, (typeof GENERAL_SEEDS)[number]> = Object.fromEntries(
  GENERAL_SEEDS.map((s) => [s.id, s])
);

// 第五輪：真樹——本地 SVG 樹木，一格 2–3 棵、大小錯落像森林。
// 位置與大小由座標雜湊決定，同一格每次看都一樣（固定大小，不亂跳）。
function ForestTrees({ x, y }: { x: number; y: number }) {
  const seed = (x * 7 + y * 13) % 3;
  const trees = [
    { cx: 10, cy: 22, s: 1 },
    { cx: 22, cy: 18, s: 0.8 },
    { cx: 16, cy: 28, s: 0.65 },
  ].slice(0, 2 + (seed % 2));
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" className="tile-trees" aria-label="樹林">
      {trees.map((t, i) => (
        <g key={i} transform={`translate(${t.cx - 6 * t.s}, ${t.cy - 14 * t.s}) scale(${t.s})`}>
          <rect x="5" y="12" width="2.5" height="6" fill="#5b3a1e" />
          <polygon points="6,0 0,12 12,12" fill="#2f7a33" />
          <polygon points="6,4 2,12 10,12" fill="#3a9a3f" />
        </g>
      ))}
    </svg>
  );
}

function MountainPeaks() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" className="tile-trees" aria-label="山地">
      <polygon points="4,28 12,10 20,28" fill="#8a7a5f" />
      <polygon points="12,10 15,16 10,16" fill="#f5f5f5" />
      <polygon points="16,28 24,14 30,28" fill="#6b5d45" />
    </svg>
  );
}

function WaterWaves() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" className="tile-trees" aria-label="水域">
      <path d="M4 14 Q9 10 14 14 T24 14 T32 14" fill="none" stroke="#7dd3fc" strokeWidth="2.5" />
      <path d="M4 22 Q9 18 14 22 T24 22 T32 22" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
    </svg>
  );
}

// 第五輪：據點圍牆格——按據點大門／據點圍牆血量分三態，破了就是破了，不再永遠完好。
// intact 完好：城垛＋拱門；damaged 受損：裂痕；breached 已破：缺口＋碎石。
function WallTile({ state }: { state: 'intact' | 'damaged' | 'breached' }) {
  if (state === 'breached') {
    return (
      <svg width="34" height="34" viewBox="0 0 34 34" className="tile-trees" aria-label="據點圍牆已破">
        <rect x="2" y="24" width="30" height="8" fill="#5b4a38" />
        <polygon points="4,24 8,16 12,24" fill="#6b5d45" />
        <polygon points="20,24 25,18 30,24" fill="#6b5d45" />
        <text x="17" y="14" textAnchor="middle" fontSize="10" fill="#fca5a5" fontWeight="bold">破</text>
      </svg>
    );
  }
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" className="tile-trees" aria-label={state === 'damaged' ? '據點圍牆受損' : '據點圍牆'}>
      <rect x="2" y="12" width="30" height="20" fill="#7a6a55" />
      <rect x="2" y="8" width="6" height="6" fill="#8a7a5f" />
      <rect x="14" y="8" width="6" height="6" fill="#8a7a5f" />
      <rect x="26" y="8" width="6" height="6" fill="#8a7a5f" />
      <path d="M14 18 Q17 24 14 30" fill="none" stroke="#3f2d20" strokeWidth="2" />
      {state === 'damaged' && (
        <>
          <path d="M8 14 L12 20 L9 26" fill="none" stroke="#3f2d20" strokeWidth="1.8" />
          <path d="M24 14 L21 22" fill="none" stroke="#3f2d20" strokeWidth="1.8" />
        </>
      )}
    </svg>
  );
}

export const BattleBoard: React.FC<BattleBoardProps> = ({
  battle: propBattle,
  onUpdateBattle,
  onFinishBattle,
}) => {
  // AI 回合動畫：先顯示換邊狀態，再顯示 AI 行動結果（單位滑動），最後才寫回上層
  const [aiPreview, setAiPreview] = useState<BattleState | null>(null);
  const [aiAnimating, setAiAnimating] = useState(false);
  const battle = aiPreview ?? propBattle;
  const [previewTargetId, setPreviewTargetId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [floaters, setFloaters] = useState<Array<{ key: number; x: number; y: number; text: string; kind: 'dmg' | 'heal' }>>([]);
  const prevTroopsRef = useRef<Map<string, number>>(new Map());
  const floaterKeyRef = useRef(0);

  // 傷害浮字：兵力變化時在單位位置跳出 -N
  useEffect(() => {
    const prev = prevTroopsRef.current;
    const next = new Map<string, number>();
    const newFloaters: typeof floaters = [];
    for (const u of battle.units) {
      next.set(u.id, u.troops);
      const before = prev.get(u.id);
      if (before !== undefined && before !== u.troops && u.troops > 0) {
        const diff = u.troops - before;
        newFloaters.push({
          key: ++floaterKeyRef.current,
          x: u.x,
          y: u.y,
          text: diff < 0 ? `${diff}` : `+${diff}`,
          kind: diff < 0 ? 'dmg' : 'heal',
        });
      }
    }
    prevTroopsRef.current = next;
    if (newFloaters.length > 0) {
      setFloaters((f) => [...f, ...newFloaters]);
      const keys = new Set(newFloaters.map((f) => f.key));
      window.setTimeout(() => setFloaters((f) => f.filter((x) => !keys.has(x.key))), 1300);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle.units]);

  useEffect(() => {
    if (battle.finished) {
      playSound(battle.winner === (battle.isAutoAttacker ? 'defender' : 'attacker') ? 'victory' : 'defeat');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle.finished]);
  // 第八輪：玩家方——攻方由 AI 操作時玩家是守方，反之玩家是攻方。
  // 所有選取／下令都必須同時符合「玩家方＋行動方」，敵軍不可選、不可下令。
  const playerSide: 'attacker' | 'defender' = battle.isAutoAttacker ? 'defender' : 'attacker';
  const isPlayerTurn = battle.activeSide === playerSide;
  const pickPlayerUnit = (b: BattleState) =>
    b.units.find((u) => u.id === b.selectedUnitId && u.side === playerSide && u.troops > 0)?.id ||
    b.units.find((u) => u.side === playerSide && u.troops > 0)?.id ||
    null;
  const [selectedId, setSelectedId] = useState<string | null>(() => pickPlayerUnit(battle));
  const [castingStratagemId, setCastingStratagemId] = useState<string | null>(null);
  // 操作提示：點到射程外／行動已用完／計謀目標無效時顯示原因，不再靜默無反應
  const [hint, setHint] = useState<string | null>(null);
  // 第十輪：全體／部分攻擊預覽、怎麼玩、合擊動畫閃爍
  const [combinedMode, setCombinedMode] = useState<CombinedAttackMode | null>(null);
  const [partialPickIds, setPartialPickIds] = useState<string[]>([]);
  const [showHowTo, setShowHowTo] = useState(false);
  const [combinedFlash, setCombinedFlash] = useState(false);
  const [uiSettings, setUiSettings] = useState<UiSettings>(() => loadUiSettings()); // 第十一輪戰鬥速度/跳過動畫/自動
  const lastLog = battle.logs[battle.logs.length - 1] ?? '';
  const fxClass = uiSettings.skipAnimations ? '' : /全體攻擊|部分攻擊|合擊/.test(lastLog) ? 'fx-combined' : /據點大門.*破|據點圍牆.*破|攻破/.test(lastLog) ? 'fx-breach' : /計謀|火攻|水攻|隱形藥水伏擊/.test(lastLog) ? 'fx-stratagem' : '';
  const siegeEngine = SIEGE_ENGINES.find((e) => e.id === battle.siegeEngineId);
  const shipType = SHIP_TYPES.find((s) => s.id === battle.shipTypeId);
  const fireSiegeEngine = () => {
    if (!siegeEngine || battle.siegeEngineUsed || battle.finished) return;
    const troops = battle.units.filter((u) => u.side === playerSide).reduce((s, u) => s + u.troops, 0);
    const dmg = siegeEngineDamage(siegeEngine.id, troops);
    onUpdateBattle({ ...battle, siegeEngineUsed: true, gateHp: Math.max(0, battle.gateHp - dmg.gate), wallHp: Math.max(0, battle.wallHp - dmg.wall), logs: [...battle.logs, `【攻據點器械】${siegeEngine.name}施放：據點大門 -${dmg.gate}、據點圍牆 -${dmg.wall}${battle.gateHp - dmg.gate <= 0 ? '，據點大門攻破！' : ''}`] });
  };
  const launchFireShip = () => {
    if (battle.fireShipUsed || battle.finished) return;
    const enemy = [...battle.units].filter((u) => u.side !== playerSide && u.troops > 0).sort((a, b) => b.troops - a.troops)[0];
    if (!enemy) return;
    const troops = battle.units.filter((u) => u.side === playerSide).reduce((s, u) => s + u.troops, 0);
    const windMod = navalWindModifier(battle.shipTypeId ?? 'huochuan', battle.windDirection ?? 'calm', 'east');
    const windKind = (battle.windDirection ?? 'calm') === 'calm' ? 'calm' as const : battle.windDirection === 'east' ? 'tailwind' as const : 'headwind' as const;
    const dmg = Math.min(enemy.troops, fireShipDamage({ troops, chained: shipType?.id === 'lianhuan', wind: windKind }));
    onUpdateBattle({ ...battle, fireShipUsed: true, units: battle.units.map((u) => u.id === enemy.id ? { ...u, troops: Math.max(0, u.troops - dmg), morale: Math.max(0, u.morale - 15) } : u), logs: [...battle.logs, `【TNT 船】TNT 船衝向${enemy.generalName}，造成 ${dmg} 傷、士氣 -15（${windMod.desc}）。`] });
  };

  // 新戰鬥開始時重選部隊（舊 selectedId 可能指向上一場的部隊）
  useEffect(() => {
    setSelectedId(pickPlayerUnit(battle));
    setCastingStratagemId(null);
    setCombinedMode(null);
    setPartialPickIds([]);
  }, [battle.id]);

  const selectedUnit = useMemo(
    () => battle.units.find((u) => u.id === selectedId && u.side === playerSide && u.troops > 0) || null,
    [battle.units, selectedId]
  );

  const reachable = useMemo(() => {
    if (!selectedUnit || selectedUnit.moved || selectedUnit.side !== battle.activeSide || selectedUnit.side !== playerSide) {
      return new Set<string>();
    }
    return getReachableTiles(battle, selectedUnit);
  }, [battle, selectedUnit]);

  const attackRange = useMemo(() => {
    if (!selectedUnit) return { min: 1, max: 1 };
    return getUnitAttackRange(selectedUnit, battle.terrain[selectedUnit.y][selectedUnit.x]);
  }, [battle.terrain, selectedUnit]);

  // 隱形藥水伏擊只對所屬方（玩家方）可見，不依回合行動方（playerSide 見元件開頭）

  const wallCol = battle.gridSize - 4;
  const canHitGate =
    battle.isSiege &&
    battle.gateHp > 0 &&
    selectedUnit &&
    selectedUnit.side === 'attacker' &&
    selectedUnit.side === playerSide &&
    selectedUnit.side === battle.activeSide &&
    !selectedUnit.acted &&
    Math.abs(wallCol - selectedUnit.x) >= attackRange.min &&
    Math.abs(wallCol - selectedUnit.x) <= attackRange.max;

  const handleEndTurn = () => {
    if (!isPlayerTurn || aiAnimating || battle.finished) return;
    setPreviewTargetId(null);
    playSound('click');
    if (uiSettings.skipAnimations) {
      onUpdateBattle(endBattleSideTurn(battle));
      return;
    }
    const step1 = checkBattleFinished(beginSideTurn(battle));
    const aiWillAct =
      !step1.finished &&
      ((step1.activeSide === 'defender' && step1.isAutoDefender) ||
        (step1.activeSide === 'attacker' && step1.isAutoAttacker));
    if (!aiWillAct) {
      onUpdateBattle(endBattleSideTurn(battle));
      return;
    }
    setAiAnimating(true);
    setAiPreview(step1);
    const speed = uiSettings.battleSpeed || 1;
    window.setTimeout(() => {
      const step2 = runAiBattleTurn(step1);
      setAiPreview(step2);
      playSound('battle');
      window.setTimeout(() => {
        setAiPreview(null);
        setAiAnimating(false);
        onUpdateBattle(step2);
      }, 950 / speed);
    }, 650 / speed);
  };

  const handleTileClick = (x: number, y: number) => {
    if (battle.finished || battle.duel || battle.debate || aiAnimating) return;
    const occupant = battle.units.find(
      (u) => u.troops > 0 && u.x === x && u.y === y && (!u.status.hidden || u.side === playerSide)
    );

    // If casting a targeted stratagem
    if (castingStratagemId && selectedUnit) {
      const sDef = STRATAGEM_MAP[castingStratagemId];
      if (occupant && sDef) {
        const isFriendlySkill = castingStratagemId === 'reverse_host';
        const dist = hexDistance(selectedUnit.x, selectedUnit.y, occupant.x, occupant.y);
        const rightSide = isFriendlySkill
          ? occupant.side === selectedUnit.side && occupant.id !== selectedUnit.id
          : occupant.side !== selectedUnit.side;
        if (rightSide && dist <= sDef.range) {
          onUpdateBattle(castBattleStratagem(battle, selectedUnit.id, castingStratagemId, occupant.id));
          setCastingStratagemId(null);
          setHint(null);
          return;
        }
        // 目標無效要給理由，不再靜默取消（挑釁喊話點錯目標、超出射程都曾被誤認為按鈕壞了）
        setHint(
          !rightSide
            ? `「${sDef.name}」需指定${isFriendlySkill ? '友軍殘部' : '敵軍'}，點到的是${occupant.side === selectedUnit.side ? '友軍' : '敵軍'}。`
            : `「${sDef.name}」目標超出射程（距離 ${dist} 格，射程 ${sDef.range} 格）。`
        );
      } else {
        setHint('已取消施放，請重新點選計謀。');
      }
      setCastingStratagemId(null);
      return;
    }

    // Select own unit（第八輪：只能選玩家方單位，點敵軍只會提示、不能操控敵軍）
    if (occupant && occupant.side !== playerSide && !castingStratagemId) {
      if (!selectedUnit || selectedUnit.acted || !isPlayerTurn) {
        setHint(`那是敵軍 ${occupant.generalName}，不能下令給敵軍；請選我方部隊。`);
        return;
      }
      // 我方單位已選且在射程判定走下方攻擊分支
    }
    if (occupant && occupant.side === playerSide) {
      setSelectedId(occupant.id);
      setPreviewTargetId(null);
      setHint(null);
      return;
    }

    // Attack enemy unit
    if (occupant && selectedUnit && selectedUnit.side === playerSide && selectedUnit.side === battle.activeSide && occupant.side !== selectedUnit.side) {
      if (selectedUnit.acted) {
        setHint('本回合行動已用完，請按「結束本回合」。');
        return;
      }
      const dist = hexDistance(selectedUnit.x, selectedUnit.y, occupant.x, occupant.y);
      if (dist >= attackRange.min && dist <= attackRange.max) {
        // 傷害預測：先點敵人看預估傷害，再點一次（或按確認攻擊）才真的打
        if (previewTargetId === occupant.id) {
          playSound('battle');
          onUpdateBattle(attackBattleUnit(battle, selectedUnit.id, occupant.id));
          setPreviewTargetId(null);
          setHint(null);
        } else {
          setPreviewTargetId(occupant.id);
          playSound('click');
          setHint(null);
        }
        return;
      }
      setHint(
        `目標超出射程：${occupant.generalName} 距離 ${dist} 格，${selectedUnit.generalName}（${UNIT_MAP[selectedUnit.unitId]?.name}）射程 ${attackRange.min}-${attackRange.max} 格，請先移動靠近。`
      );
      return;
    }

    // Move selected unit
    if (!occupant && selectedUnit && !selectedUnit.moved && reachable.has(`${x},${y}`)) {
      playSound('march');
      setPreviewTargetId(null);
      onUpdateBattle(moveBattleUnit(battle, selectedUnit.id, x, y));
      setHint(null);
    } else if (!occupant && selectedUnit && selectedUnit.acted) {
      setHint('本回合行動已用完，請按「結束本回合」。');
    } else if (!occupant && selectedUnit && !selectedUnit.moved) {
      setHint('該格超出移動範圍，請點選亮起的格子。');
    }
  };

  const handleCastStratagemClick = (stratId: string) => {
    if (!selectedUnit || selectedUnit.acted || selectedUnit.side !== playerSide || selectedUnit.side !== battle.activeSide) return;
    const sDef = STRATAGEM_MAP[stratId];
    if (!sDef) return;
    if (sDef.range === 0 || sDef.range === 99 || stratId === 'siege_starve' || stratId === 'tunnel') {
      onUpdateBattle(castBattleStratagem(battle, selectedUnit.id, stratId));
      setCastingStratagemId(null);
    } else {
      setCastingStratagemId(castingStratagemId === stratId ? null : stratId);
    }
  };

  const handleCloseDuel = () => {
    // 單挑勝已由引擎在 resolveDuelRound 結算時記入 duelWinsByGeneral，
    // 戰後由 App 寫入任務；此處只關窗，不再另行回報（舊寫法先點「確認戰果」就漏計）
    onUpdateBattle(closeDuelModal(battle));
  };

  const adjacentEnemy =
    selectedUnit && !selectedUnit.acted && selectedUnit.side === playerSide && selectedUnit.side === battle.activeSide
      ? battle.units.find(
          (u) =>
            u.side !== selectedUnit.side &&
            u.troops > 0 &&
            hexDistance(u.x, u.y, selectedUnit.x, selectedUnit.y) === 1
        )
      : null;

  // 談判戰：距離 2 格內的敵方領隊
  const debateEnemies =
    selectedUnit && !selectedUnit.acted && selectedUnit.side === playerSide && selectedUnit.side === battle.activeSide
      ? battle.units.filter(
          (u) =>
            u.side !== selectedUnit.side &&
            u.troops > 0 &&
            !u.status.hidden &&
            hexDistance(u.x, u.y, selectedUnit.x, selectedUnit.y) <= 2
        )
      : [];

  const previewTarget = previewTargetId
    ? battle.units.find((u) => u.id === previewTargetId && u.troops > 0) || null
    : null;

  // 第六輪：陣剋對照的參考敵軍——優先看鄰接敵軍，否則看離我最近的存活敵軍
  const matchupEnemy = useMemo(() => {
    if (!selectedUnit) return null;
    const enemies = battle.units.filter((u) => u.side !== selectedUnit.side && u.troops > 0);
    if (enemies.length === 0) return null;
    return (
      adjacentEnemy ??
      [...enemies].sort(
        (a, b) =>
          hexDistance(a.x, a.y, selectedUnit.x, selectedUnit.y) -
          hexDistance(b.x, b.y, selectedUnit.x, selectedUnit.y)
      )[0]
    );
  }, [battle.units, selectedUnit, adjacentEnemy]);

  // 第十輪合擊預覽：全體／部分共用同一份判定（人物＋陣容 vs 敵方防禦）
  const allPreview = previewCombinedAttack(battle, playerSide, 'all');
  const partialPreview = previewCombinedAttack(battle, playerSide, 'partial', partialPickIds);
  // 第十一輪小修：部分攻擊按鈕與全體一致——不能用直接停用並寫原因，
  // 不再看起來能點、進預覽才被擋（本回合已用過／無人可參戰／人數不足）。
  const allAvail = combinedAttackAvailability(battle, playerSide, 'all');
  const partialAvail = combinedAttackAvailability(battle, playerSide, 'partial');
  const combinedPreview =
    combinedMode === 'all' ? allPreview : combinedMode === 'partial' ? partialPreview : null;
  const openCombined = (mode: CombinedAttackMode) => {
    if (mode === 'partial' && partialPickIds.length === 0) {
      // 預設勾攻擊點最高 2 位，玩家可再改勾選
      const eligible = battle.units.filter(
        (u) => u.side === playerSide && u.troops > 0 && !u.acted && u.status.confusedTurns <= 0
      );
      setPartialPickIds(
        [...eligible]
          .sort((a, b) => b.troops * (b.stats.wu + b.stats.tong) - a.troops * (a.stats.wu + a.stats.tong))
          .slice(0, 2)
          .map((u) => u.id)
      );
    }
    setCombinedMode(mode);
  };
  const confirmCombined = () => {
    if (!combinedMode || !combinedPreview?.canUse) return;
    const next = executeCombinedAttack(
      battle,
      playerSide,
      combinedMode,
      combinedMode === 'partial' ? partialPickIds : undefined
    );
    setCombinedMode(null);
    setCombinedFlash(true);
    window.setTimeout(() => setCombinedFlash(false), 900);
    setHint(
      `${COMBINED_ATTACK_RULES[combinedMode].name}完成：預估造成 ${combinedPreview.estimatedTotalDamage} 傷、敵軍反擊 ${combinedPreview.estimatedCounterDamage} 傷，詳情看戰報。參戰角色本回合已行動${combinedMode === 'partial' ? '，未參戰的還能行動' : ''}。`
    );
    onUpdateBattle(next);
  };


  // 第五輪：據點圍牆狀態（完好／受損／已破）——據點大門據點圍牆血量一半以下算受損，兩者都歸零算已破
  const wallState: 'intact' | 'damaged' | 'breached' =
    battle.isSiege && battle.gateHp <= 0 && battle.wallHp <= 0
      ? 'breached'
      : battle.isSiege && (battle.gateHp < battle.maxGateHp || battle.wallHp < battle.maxWallHp)
        ? 'damaged'
        : 'intact';
  const wallStateName = wallState === 'breached' ? '已破' : wallState === 'damaged' ? '受損' : '完好';

  // 第五輪：出據點迎擊——守方單位在據點圍牆後、還沒行動、本回合由玩家操作時可衝出據點大門
  const canSally =
    battle.isSiege &&
    selectedUnit !== null &&
    selectedUnit.side === 'defender' &&
    selectedUnit.side === playerSide &&
    selectedUnit.side === battle.activeSide &&
    !selectedUnit.moved &&
    !selectedUnit.acted &&
    !battle.isAutoDefender &&
    selectedUnit.x >= wallCol;

  return (
    <div
      className="battle-overlay"
      style={{
        backgroundImage: 'linear-gradient(rgba(8, 20, 14, 0.72), rgba(10, 16, 24, 0.82))',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className={`battle-modal ${fxClass}`}>
        {/* Top Header */}
        <div className="battle-header">
          <div>
            <h2>
              戰場：{battle.targetNodeName}（六角格 {battle.gridSize}×{battle.gridSize}{' '}
              {battle.isSiege ? '攻據點戰' : '野戰'}）
            </h2>
            <div className="battle-meta">
              <span>第 {battle.turn} / {battle.turnLimit ?? 20} 回合（上限到守方勝）</span>
              <span>行動方：{battle.activeSide === 'attacker' ? '攻方' : '守方'}</span>
              <span>
                天氣：{WEATHER_INFO[battle.weather].name}（{WEATHER_INFO[battle.weather].desc}）
              </span>
              {battle.isSiege && (
                <span>
                  據點大門 HP：{battle.gateHp}/{battle.maxGateHp}｜據點圍牆 HP：{battle.wallHp}/
                  {battle.maxWallHp}
                </span>
              )}
              {battle.isNaval && <span className="badge highlight">水戰｜風向：{battle.windDirection === 'east' ? '東風（向東順風）' : battle.windDirection === 'west' ? '西風（向西順風）' : '無風'}｜船隊水上優勢、TNT 船加傷</span>}
              {(battle.encirclementSides ?? 1) >= 2 && (
                <span className="badge highlight">
                  ⚔ 圍攻 {battle.encirclementSides} 面：攻方傷害 ×
                  {(battle.encirclementMult ?? 1).toFixed(1)}，守軍士氣 -
                  {5 * ((battle.encirclementSides ?? 1) - 1)}
                  {(battle.encirclementSides ?? 1) >= 3 ? '、無路可退' : ''}
                </span>
              )}
            </div>
          </div>
          <div className="battle-header-actions">
            <button className="btn-secondary" onClick={() => setShowHowTo(true)}>
              ❓ 怎麼玩
            </button>
            <button
              className="btn-secondary"
              title={soundOn ? '關閉音效' : '開啟音效'}
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setSoundEnabled(next);
                if (next) playSound('click');
              }}
            >
              {soundOn ? '🔊 音效開' : '🔇 音效關'}
            </button>
            {!battle.finished && (
              <>
                <button
                  className="btn-danger"
                  disabled={!allAvail.canOpen}
                  title={allAvail.canOpen ? '全部可參戰角色一起攻擊，先看預覽' : allAvail.reasons.join('；')}
                  onClick={() => openCombined('all')}
                >
                  ⚔ 全體攻擊{allAvail.shortReason ? `（${allAvail.shortReason}）` : ''}
                </button>
                <button
                  className="btn-warning"
                  disabled={!partialAvail.canOpen}
                  title={partialAvail.canOpen ? '勾選一部分角色一起攻擊，先看預覽' : partialAvail.reasons.join('；')}
                  onClick={() => openCombined('partial')}
                >
                  ⚔ 部分攻擊{partialAvail.shortReason ? `（${partialAvail.shortReason}）` : ''}
                </button>
                {siegeEngine && (
                  <button className="btn-warning" disabled={battle.siegeEngineUsed} onClick={fireSiegeEngine} title={siegeEngine.desc}>
                    🏰 {siegeEngine.name}{battle.siegeEngineUsed ? '（已施放）' : '施放'}
                  </button>
                )}
                {battle.isNaval && (
                  <button className="btn-warning" disabled={battle.fireShipUsed} onClick={launchFireShip} title="TNT 船衝撞敵軍，順風與連環船隊加傷">
                    🔥 TNT 船{shipType ? `（${shipType.name}）` : ''}{battle.fireShipUsed ? '（已施放）' : ''}
                  </button>
                )}
                <label>速度
                  <select aria-label="戰鬥速度" value={uiSettings.battleSpeed} onChange={(e) => setUiSettings(applyUiSettings(saveUiSettings({ ...uiSettings, battleSpeed: Number(e.target.value) as UiSettings['battleSpeed'] })))}>
                    <option value={1}>正常</option><option value={2}>快2倍</option><option value={4}>快4倍</option>
                  </select>
                </label>
                <label><input type="checkbox" checked={uiSettings.skipAnimations} onChange={(e) => setUiSettings(applyUiSettings(saveUiSettings({ ...uiSettings, skipAnimations: e.target.checked })))} />跳過動畫</label>
                <button
                  className="btn-secondary"
                  onClick={() => onUpdateBattle(resolveFullAutoBattle(battle))}
                >
                  {uiSettings.autoBattle === 'auto' ? '電腦幫我打（自動結算）' : '一鍵自動結算'}
                </button>
                <button
                  className="btn-primary"
                  disabled={!isPlayerTurn || aiAnimating}
                  title={isPlayerTurn ? undefined : '現在是敵軍回合，不能下令'}
                  onClick={handleEndTurn}
                >
                  {aiAnimating ? '敵軍行動中…' : isPlayerTurn ? '結束本回合' : '敵軍回合中…'}
                </button>
              </>
            )}
            {battle.finished && (
              <button className="btn-primary" onClick={() => onFinishBattle(battle)}>
                確認戰果並返回大地圖
              </button>
            )}
          </div>
        </div>

        {/* 第九輪：戰果視窗——自動結算／手動打完都先顯示勝負與損失，按確認才結算回大地圖。
            大亂鬥舊版自動結算後戰鬥直接消失、無戰果無戰報，現在結算前一定看得到這張。 */}
        {battle.finished && (
          <div className="battle-result-banner" role="alert">
            <strong>
              {battle.winner === 'draw'
                ? '🤝 平手，雙方同歸於盡'
                : battle.winner === 'attacker'
                  ? `🏆 攻方獲勝，攻克 ${battle.targetNodeName}！`
                  : `🛡 守方獲勝，守住 ${battle.targetNodeName}！`}
            </strong>
            <span>
              攻方損失 {formatTroopsWithUnit(battle.summary?.attackerLosses ?? 0)}｜守方損失{' '}
              {formatTroopsWithUnit(battle.summary?.defenderLosses ?? 0)}
              {(battle.summary?.capturedGeneralIds?.length ?? 0) > 0
                ? `｜俘虜 ${battle.summary!.capturedGeneralIds
                    .map((gid) => GENERAL_SEED_MAP[gid]?.name ?? gid)
                    .join('、')}`
                : ''}
              {battle.winner === 'attacker' && (battle.summary?.goldLooted ?? 0) > 0
                ? `｜繳獲 ${battle.summary!.goldLooted} 鑽石`
                : ''}
            </span>
            <span className="hint-text">按「確認戰果並返回大地圖」後，據點歸屬、角色位置、戰報與戰績才會正式結算。</span>
          </div>
        )}

        <div className="battle-body">
          {/* 六角格戰場（odd-r offset，pointy-top） */}
          <div
            className="grid-panel"
            style={{
              backgroundImage: 'linear-gradient(rgba(20, 36, 24, 0.55), rgba(24, 18, 12, 0.65))',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {(() => {
              const cols = battle.gridSize;
              const rows = battle.gridSize;
              const size = 30;
              const w = Math.sqrt(3) * size;
              const viewW = w * (cols + 0.5);
              const viewH = size * (1.5 * rows + 0.5);
              const center = (x: number, y: number) => ({
                cx: w * (x + 0.5 + (y % 2 === 1 ? 0.5 : 0)),
                cy: size * (1.5 * y + 1),
              });
              const points = (x: number, y: number) => {
                const { cx, cy } = center(x, y);
                return Array.from({ length: 6 }, (_, i) => {
                  const angle = (Math.PI / 180) * (60 * i - 90);
                  return `${(cx + size * 0.96 * Math.cos(angle)).toFixed(1)},${(cy + size * 0.96 * Math.sin(angle)).toFixed(1)}`;
                }).join(' ');
              };
              const terrainFill: Record<string, string> = {
                plain: '#3f6212',
                forest: '#14532d',
                mountain: '#57534e',
                water: '#1d4ed8',
                wall: '#292524',
                fire: '#9a3412',
              };
              const terrainIcon: Record<string, string> = {
                plain: '',
                forest: '🌲',
                mountain: '⛰️',
                water: '🌊',
                wall: '🧱',
                fire: '🔥',
              };
              const visibleUnits = battle.units.filter(
                (u) => u.troops > 0 && (!u.status.hidden || u.side === playerSide)
              );
              return (
                <div className="hex-board-wrap">
                  <svg
                    className="hex-board"
                    viewBox={`0 0 ${viewW} ${viewH}`}
                    role="img"
                    aria-label="六角格戰場"
                  >
                    {battle.terrain.map((row, y) =>
                      row.map((t, x) => {
                        const unit = visibleUnits.find((u) => u.x === x && u.y === y);
                        const isReach = reachable.has(`${x},${y}`);
                        const isSelected = unit && unit.id === selectedUnit?.id;
                        const distToSel = selectedUnit ? hexDistance(selectedUnit.x, selectedUnit.y, x, y) : 99;
                        const inAtkRange =
                          selectedUnit &&
                          !selectedUnit.acted &&
                          selectedUnit.side === battle.activeSide &&
                          distToSel >= attackRange.min &&
                          distToSel <= attackRange.max;
                        const enemyHere = unit && selectedUnit && unit.side !== selectedUnit.side;
                        const inStratRange =
                          castingStratagemId &&
                          selectedUnit &&
                          unit &&
                          distToSel <= (STRATAGEM_MAP[castingStratagemId]?.range || 0);
                        const { cx, cy } = center(x, y);
                        return (
                          <g key={`${x}-${y}`} onClick={() => handleTileClick(x, y)} className="hex-cell">
                            <title>{`(${x},${y}) ${TERRAIN_INFO[t].name}: ${TERRAIN_INFO[t].desc}`}</title>
                            <polygon
                              points={points(x, y)}
                              fill={terrainFill[t]}
                              fillOpacity={isReach ? 0.95 : 0.82}
                              stroke={
                                isSelected
                                  ? '#facc15'
                                  : enemyHere && inAtkRange
                                    ? '#f97316'
                                    : inStratRange
                                      ? '#c084fc'
                                      : isReach
                                        ? '#4ade80'
                                        : inAtkRange
                                          ? 'rgba(249,115,22,0.45)'
                                          : 'rgba(0,0,0,0.55)'
                              }
                              strokeWidth={isSelected || (enemyHere && inAtkRange) ? 3.5 : isReach ? 2.5 : 1.2}
                            />
                            {isReach && (
                              <polygon points={points(x, y)} fill="rgba(74,222,128,0.35)" pointerEvents="none" />
                            )}
                            {!unit && terrainIcon[t] && (
                              <text x={cx} y={cy + 6} textAnchor="middle" fontSize="17" pointerEvents="none">
                                {terrainIcon[t]}
                              </text>
                            )}
                            {t === 'wall' && (
                              <text x={cx} y={cy - 14} textAnchor="middle" fontSize="9" fill="#fca5a5" fontWeight="bold" pointerEvents="none">
                                {wallState === 'breached' ? '破' : '牆'}
                              </text>
                            )}
                            {(battle.elevation?.[y]?.[x] ?? 1) === 2 && t !== 'mountain' && (
                              <text x={cx + 13} y={cy - 12} textAnchor="middle" fontSize="9" fill="#fde68a" pointerEvents="none">
                                ▲
                              </text>
                            )}
                          </g>
                        );
                      })
                    )}
                  </svg>
                  {/* 單位棋子（絕對定位，移動時滑動動畫） */}
                  {visibleUnits.map((unit) => {
                    const { cx, cy } = center(unit.x, unit.y);
                    const isSelected = unit.id === selectedUnit?.id;
                    return (
                      <div
                        key={unit.id}
                        className={`hex-token side-${unit.side} ${unit.acted ? 'acted' : ''} ${isSelected ? 'selected' : ''} ${previewTargetId === unit.id ? 'preview-target' : ''}`}
                        style={{
                          left: `${(cx / viewW) * 100}%`,
                          top: `${(cy / viewH) * 100}%`,
                          borderColor: FACTION_META[unit.faction].color,
                          backgroundColor: FACTION_META[unit.faction].bg,
                        }}
                        onClick={() => handleTileClick(unit.x, unit.y)}
                        title={`${unit.generalName}（${UNIT_MAP[unit.unitId]?.name}）兵力 ${formatTroops(unit.troops)}`}
                      >
                        <GeneralAvatar
                          generalId={unit.generalId}
                          name={unit.generalName}
                          faction={unit.faction}
                          primaryStat={GENERAL_SEED_MAP[unit.generalId]?.primaryStat || 'wu'}
                          size={22}
                        />
                        <div className="token-name">{unit.generalName}</div>
                        <div className="token-troops-bar">
                          <div
                            className="token-troops-fill"
                            style={{ width: `${Math.max(0, Math.min(100, (unit.troops / unit.maxTroops) * 100))}%` }}
                          />
                        </div>
                        <div className="token-sub">
                          {formatTroops(unit.troops)}・{UNIT_MAP[unit.unitId]?.name.slice(0, 3)}
                          {unit.status.confusedTurns > 0 ? ' 暈' : ''}
                          {unit.status.burnTurns > 0 ? ' 火' : ''}
                          {(unit.status.rootedTurns ?? 0) > 0 ? ' 網' : ''}
                          {(unit.status.woundedTurns ?? 0) > 0 ? ' 傷' : ''}
                          {unit.status.hidden ? ' 伏' : ''}
                        </div>
                      </div>
                    );
                  })}
                  {/* 傷害浮字 */}
                  {floaters.map((f) => {
                    const { cx, cy } = center(f.x, f.y);
                    return (
                      <div
                        key={f.key}
                        className={`damage-floater ${f.kind}`}
                        style={{ left: `${(cx / viewW) * 100}%`, top: `${(cy / viewH) * 100}%` }}
                      >
                        {f.text}
                      </div>
                    );
                  })}
                  {aiAnimating && <div className="ai-acting-banner">⚔️ 敵軍行動中…</div>}
                </div>
              );
            })()}
            <div className="terrain-legend">
              <span>🟩平原</span>
              <span>🌲森林（移動+1、防+15%）</span>
              <span>⛰️山地（移動+2、防+25%）</span>
              <span>🌊水域（船隊/飛行才能進）</span>
              <span>🧱黑曜石牆（防+40%）</span>
              <span>🔥火焰格（站上每回合-8%兵）</span>
              <span>綠格=可移動｜橙框=可攻擊｜點敵人先看傷害預測</span>
              {battle.isSiege && <span>據點圍牆狀態：{wallStateName}（破門後踏上最右欄核心獲勝）</span>}
            </div>
            {battle.isSiege && (
              <div className="castle-facade" title={`據點大門 ${battle.gateHp}/${battle.maxGateHp}｜據點圍牆 ${battle.wallHp}/${battle.maxWallHp}（${wallStateName}）`}>
                <svg width="220" height="52" viewBox="0 0 220 52" role="img" aria-label={`據點立面（${wallStateName}）`}>
                  <rect x="6" y="18" width="34" height="34" fill="#7a6a55" stroke="#3f2d20" strokeWidth="1.5" />
                  <rect x="180" y="18" width="34" height="34" fill="#7a6a55" stroke="#3f2d20" strokeWidth="1.5" />
                  <rect x="40" y="26" width="140" height="26" fill="#8a7a5f" stroke="#3f2d20" strokeWidth="1.5" />
                  <rect x="40" y="20" width="12" height="7" fill="#8a7a5f" stroke="#3f2d20" />
                  <rect x="66" y="20" width="12" height="7" fill="#8a7a5f" stroke="#3f2d20" />
                  <rect x="142" y="20" width="12" height="7" fill="#8a7a5f" stroke="#3f2d20" />
                  <rect x="168" y="20" width="12" height="7" fill="#8a7a5f" stroke="#3f2d20" />
                  <rect x="100" y="6" width="20" height="14" fill="#b91c1c" />
                  <text x="110" y="17" textAnchor="middle" fontSize="9" fill="#fff" fontWeight="bold">{battle.targetNodeName}</text>
                  {battle.gateHp > 0 ? (
                    <g>
                      <path d="M100 52 L100 38 Q110 30 120 38 L120 52 Z" fill="#5b3a1e" stroke="#3f2d20" strokeWidth="1.5" />
                      <line x1="110" y1="34" x2="110" y2="52" stroke="#3f2d20" strokeWidth="1.5" />
                    </g>
                  ) : (
                    <g>
                      <path d="M100 52 L104 38 L116 38 L120 52 Z" fill="#1f2937" />
                      <polygon points="102,52 108,44 114,52" fill="#6b5d45" />
                      <polygon points="112,52 118,46 122,52" fill="#5b4a38" />
                    </g>
                  )}
                  {wallState === 'damaged' && (
                    <g stroke="#3f2d20" strokeWidth="1.8" fill="none">
                      <path d="M60 28 L66 38 L62 46" />
                      <path d="M160 28 L155 38" />
                    </g>
                  )}
                </svg>
                <span>
                  據點大門 {battle.gateHp}/{battle.maxGateHp}（{wallStateName}）｜據點圍牆 {battle.wallHp}/{battle.maxWallHp}
                </span>
              </div>
            )}
          </div>


          {/* Right Controls & Logs */}
          <div className="battle-sidebar">
            {selectedUnit ? (
              <div className="unit-inspector">
                <div className="inspector-title">
                  {/* 第五輪：角色詳情有頭像＋事蹟 */}
                  <GeneralAvatar
                    generalId={selectedUnit.generalId}
                    name={selectedUnit.generalName}
                    faction={selectedUnit.faction}
                    primaryStat={GENERAL_SEED_MAP[selectedUnit.generalId]?.primaryStat || 'wu'}
                    size={52}
                  />
                  <div>
                    <strong>{selectedUnit.generalName}</strong>
                    <span>{UNIT_MAP[selectedUnit.unitId]?.name}</span>
                    <div className="deed-text">🏅 {getGeneralDeed(selectedUnit.generalId)}</div>
                    <div className="hint-text">
                      所在格高度 {(battle.elevation?.[selectedUnit.y]?.[selectedUnit.x] ?? 1)} 級
                      {((battle.elevation?.[selectedUnit.y]?.[selectedUnit.x] ?? 1) === 2 ? '（高地）' : '')}
                    </div>
                  </div>
                </div>
                <div className="stat-pills">
                  <span>兵力 {formatTroops(selectedUnit.troops)}/{formatTroops(selectedUnit.maxTroops)}</span>
                  <span>體力 {selectedUnit.stamina}/{selectedUnit.maxStamina}</span>
                  <span>士氣 {selectedUnit.morale}</span>
                  <span>陣型 {FORMATIONS[selectedUnit.formation].name}</span>
                </div>
                <div className="stat-pills">
                  {(() => {
                    // 第八輪：顯示基礎數值（與大地圖一致），有效值不同時標明加成／疲勞，不再看起來像兩組數值
                    const es = getEffectiveStats(selectedUnit, battle.units);
                    const fmt = (label: string, base: number, eff: number) =>
                      eff === base ? `${label} ${base}` : `${label} ${base}（有效 ${eff}）`;
                    return (
                      <>
                        <span>{fmt('武', selectedUnit.stats.wu, es.wu)}</span>
                        <span>{fmt('統', selectedUnit.stats.tong, es.tong)}</span>
                        <span>{fmt('智', selectedUnit.stats.zhi, es.zhi)}</span>
                      </>
                    );
                  })()}
                </div>

                {/* Actions */}
                <div className="action-section">
                  <div className="section-label">戰鬥指令</div>
                  <div className="btn-wrap">
                    {canHitGate && (
                      <button
                        className="btn-warning"
                        onClick={() => onUpdateBattle(attackGateOrWall(battle, selectedUnit.id))}
                      >
                        猛攻據點門／據點圍牆
                      </button>
                    )}
                    {/* 第五輪：出據點迎擊——守軍衝出據點大門打據點外敵軍，不用等在據點裡被打 */}
                    {canSally && (
                      <button
                        className="btn-warning"
                        onClick={() => onUpdateBattle(sallyOutUnit(battle, selectedUnit.id))}
                        title="從據點圍牆後經據點大門衝到據點外一格，本回合還能攻擊"
                      >
                        出據點迎擊（衝出據點大門）
                      </button>
                    )}
                    {!canSally && playerSide === 'defender' && isPlayerTurn && battle.isSiege && (() => {
                      const sallyUnit = battle.units.find(
                        (u) => u.side === 'defender' && u.troops > 0 && !u.moved && !u.acted && u.x >= wallCol
                      );
                      return sallyUnit ? (
                        <button
                          className="btn-warning"
                          onClick={() => { setSelectedId(sallyUnit.id); onUpdateBattle(sallyOutUnit(battle, sallyUnit.id)); }}
                          title="守軍衝出據點大門迎戰據點外敵軍"
                        >
                          出據點迎擊（{sallyUnit.generalName} 衝出據點大門）
                        </button>
                      ) : null;
                    })()}
                    {adjacentEnemy && (
                      <button
                        className="btn-danger"
                        title="5 回合出招相剋：重錘猛擊＞盾牌格擋＞反擊連段，鬥志滿放必殺技。贏了敵軍大損＋領隊負傷"
                        onClick={() => {
                          playSound('battle');
                          onUpdateBattle(startBattleDuel(battle, selectedUnit.id, adjacentEnemy.id));
                        }}
                      >
                        ⚔️ PvP決鬥（vs {adjacentEnemy.generalName}）
                      </button>
                    )}
                    {debateEnemies.map((e) => (
                      <button
                        key={e.id}
                        className="btn-warning"
                        title="5 回合出牌相剋：證據＞威脅＞承諾，贏了敵軍混亂 2 回合"
                        onClick={() => {
                          playSound('click');
                          onUpdateBattle(startBattleDebate(battle, selectedUnit.id, e.id));
                        }}
                      >
                        💬 談判戰（vs {e.generalName}）
                      </button>
                    ))}
                    {!selectedUnit.acted && selectedUnit.side === battle.activeSide && (
                      <button
                        className="btn-secondary"
                        onClick={() => onUpdateBattle(waitBattleUnit(battle, selectedUnit.id))}
                      >
                        ⏸ 待機
                      </button>
                    )}
                  </div>
                  {previewTarget && selectedUnit && !selectedUnit.acted && (
                    <div className="attack-preview-box">
                      {(() => {
                        const est = estimateAttackDamage(battle, selectedUnit, previewTarget);
                        const counterRange = getUnitAttackRange(previewTarget, battle.terrain[previewTarget.y][previewTarget.x]);
                        const dist = hexDistance(selectedUnit.x, selectedUnit.y, previewTarget.x, previewTarget.y);
                        const willCounter =
                          previewTarget.troops - est.damage > 0 &&
                          dist >= counterRange.min &&
                          dist <= counterRange.max &&
                          previewTarget.status.confusedTurns === 0;
                        const counterEst = willCounter
                          ? Math.round(estimateAttackDamage(battle, previewTarget, selectedUnit).damage * 0.65)
                          : 0;
                        return (
                          <>
                            <div>
                              🎯 攻擊 {previewTarget.generalName}（{UNIT_MAP[previewTarget.unitId]?.name}，
                              {formatTroops(previewTarget.troops)} 兵）：預估造成 <strong>{est.damage}</strong> 傷害
                              （暴擊 {est.critDamage}）
                              {willCounter ? `，敵人會反擊約 ${counterEst} 傷害` : '，敵人無法反擊'}
                            </div>
                            <div className="btn-wrap">
                              <button
                                className="btn-danger"
                                onClick={() => {
                                  playSound('battle');
                                  onUpdateBattle(attackBattleUnit(battle, selectedUnit.id, previewTarget.id));
                                  setPreviewTargetId(null);
                                }}
                              >
                                ⚔️ 確認攻擊
                              </button>
                              <button className="btn-secondary" onClick={() => setPreviewTargetId(null)}>
                                取消
                              </button>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  )}
                  {hint && <div className="hint-text">💡 {hint}</div>}
                  {!hint && !canHitGate && !adjacentEnemy && selectedUnit.side === battle.activeSide && (
                    <div className="hint-text">
                      {selectedUnit.acted
                        ? '本回合行動已用完，請按「結束本回合」。'
                        : '提示：點綠格移動，點射程內敵人先看傷害預測；與敵人相鄰可 PvP決鬥，2 格內可談判戰。'}
                    </div>
                  )}
                </div>

                {/* 第十輪：全體攻擊／部分攻擊（合擊） */}
                <div className="action-section">
                  <div className="section-label">合擊（依人物與陣容判定，先看預覽）</div>
                  <div className="btn-wrap">
                    <button
                      className="btn-danger"
                      disabled={!allAvail.canOpen}
                      title={allAvail.canOpen ? undefined : allAvail.reasons.join('；')}
                      onClick={() => openCombined('all')}
                    >
                      ⚔ 全體攻擊{allAvail.shortReason ? `（${allAvail.shortReason}）` : ''}
                    </button>
                    <button
                      className="btn-warning"
                      disabled={!partialAvail.canOpen}
                      title={partialAvail.canOpen ? undefined : partialAvail.reasons.join('；')}
                      onClick={() => openCombined('partial')}
                    >
                      ⚔ 部分攻擊{partialAvail.shortReason ? `（${partialAvail.shortReason}）` : '（勾選角色）'}
                    </button>
                  </div>
                  <div className="hint-text">
                    全體：全部可參戰角色一起上，威力最大，耗體 12、冷卻 3 回合。
                    部分：勾 2 位以上但不是全部，耗體 8、每回合限 1 次，未參戰的還能行動。
                    {!allAvail.canOpen
                      ? ` 全體攻擊目前不能用：${allAvail.reasons.join('；')}。`
                      : ` 全體攻擊預估：攻擊力 ${allPreview.attackScore} vs 防禦力 ${allPreview.defenseScore}，約造成 ${allPreview.estimatedTotalDamage} 傷。`}
                    {!partialAvail.canOpen
                      ? ` 部分攻擊目前不能用：${partialAvail.reasons.join('；')}。`
                      : ` 部分攻擊可勾選 ${partialAvail.eligibleCount} 位可參戰角色中的一部分。`}
                  </div>
                </div>

                {/* Stratagems */}
                <div className="action-section">
                  <div className="section-label">
                    計謀施放 {castingStratagemId ? '（請點選戰場上目標）' : ''}
                  </div>
                  <div className="btn-wrap">
                    {[
                      ...selectedUnit.equippedStratagems,
                      // 第八輪劇情戰法入口：符合條件（計謀門檻或專屬角色）就顯示按鈕，
                      // 不再只有圖鑑有列、戰場找不到（圍城斷補給／掘地道破牆／詐敗誘敵／單挑叫陣／劫補給隊／勸降）
                      ...['siege_starve', 'tunnel', 'feigned_retreat', 'challenge', 'raid_supply', 'surrender'].filter(
                        (id) =>
                          !selectedUnit.equippedStratagems.includes(id) &&
                          (STRATAGEM_MAP[id]?.signatureGenerals.includes(selectedUnit.generalId) ||
                            selectedUnit.stats.zhi >= (STRATAGEM_MAP[id]?.zhiThreshold ?? 999))
                      ),
                    ]
                      .filter((id) => STRATAGEM_MAP[id]?.scope !== 'strategic')
                      .map((id) => {
                        const s = STRATAGEM_MAP[id];
                        const cd = selectedUnit.cooldowns[id] || 0;
                        return (
                          <button
                            key={id}
                            disabled={selectedUnit.acted || selectedUnit.side !== playerSide || selectedUnit.side !== battle.activeSide || cd > 0 || ((id === 'siege_starve' || id === 'tunnel') && !battle.isSiege)}
                            className={`btn-strat ${castingStratagemId === id ? 'active' : ''}`}
                            onClick={() => handleCastStratagemClick(id)}
                            title={`${s.effectDesc}｜專屬：${s.signatureDesc}`}
                          >
                            {s.name} (體{s.staminaCost}
                            {cd > 0 ? ` CD${cd}` : ''})
                          </button>
                        );
                      })}
                  </div>
                  {castingStratagemId && adjacentEnemy && (
                    <div className="hint-text">
                      {(() => {
                        const ch = calculateStratagemChance(
                          selectedUnit,
                          adjacentEnemy,
                          battle.units,
                          castingStratagemId
                        );
                        return `預估對 ${adjacentEnemy.generalName}：命中 ${Math.round(
                          ch.successRate * 100
                        )}%｜識破 ${Math.round(ch.seeThroughRate * 100)}%`;
                      })()}
                    </div>
                  )}
                </div>

                {/* 8 Formations — 第六輪：變陣只是變陣，不攻擊、不佔行動；變完要自己按攻擊／攻據點才下令 */}
                <div className="action-section">
                  <div className="section-label">
                    切換八種陣型（耗體 5，每回合限變 1 次；變陣不攻擊）
                  </div>
                  {selectedUnit.formationChanged && (
                    <div className="hint-text">
                      已變陣 1 次（本回合）。變陣不會自動開打，請點選敵軍攻擊，或按「猛攻據點門／據點圍牆」下令。
                    </div>
                  )}
                  {matchupEnemy && (
                    <div className="hint-text">
                      對上 {matchupEnemy.generalName}（{FORMATIONS[matchupEnemy.formation].name}）：我方
                      {FORMATIONS[selectedUnit.formation].name}為
                      {formationMatchup(selectedUnit.formation, matchupEnemy.formation).label}（
                      {formationMatchup(selectedUnit.formation, matchupEnemy.formation).note}，
                      {formationMatchup(selectedUnit.formation, matchupEnemy.formation).winChanceDelta >= 0 ? '+' : ''}
                      {formationMatchup(selectedUnit.formation, matchupEnemy.formation).winChanceDelta}% 勝率）
                    </div>
                  )}
                  <div className="btn-wrap">
                    {(Object.keys(FORMATIONS) as FormationId[]).map((fid) => {
                      const f = FORMATIONS[fid];
                      const locked =
                        f.zhiReq && getEffectiveStats(selectedUnit, battle.units).zhi < f.zhiReq;
                      const mm = matchupEnemy
                        ? formationMatchup(fid, matchupEnemy.formation)
                        : null;
                      return (
                        <button
                          key={fid}
                          disabled={Boolean(locked) || selectedUnit.formationChanged || selectedUnit.side !== playerSide || selectedUnit.side !== battle.activeSide || selectedUnit.formation === fid}
                          className={`btn-mini ${selectedUnit.formation === fid ? 'active' : ''}`}
                          onClick={() =>
                            onUpdateBattle(switchUnitFormation(battle, selectedUnit.id, fid))
                          }
                          title={`${f.desc}｜對上${matchupEnemy ? matchupEnemy.generalName : '敵軍'}：${mm ? `${mm.label}（傷害 ×${mm.atkMult}）` : ''}`}
                        >
                          {f.name}
                          {mm && mm.relation !== 'even' ? (mm.relation === 'advantage' ? ' ▲' : ' ▼') : ''}
                        </button>
                      );
                    })}
                  </div>
                  <details>
                    <summary className="hint-text">陣剋表（點開看誰剋誰）</summary>
                    <div className="hint-text">
                      {(Object.keys(FORMATION_COUNTERS) as FormationId[]).map((fid) => (
                        <div key={fid}>
                          {FORMATION_COUNTERS[fid].name}（{FORMATION_COUNTERS[fid].role}）：剋
                          {FORMATION_COUNTERS[fid].counters.map((c) => FORMATION_COUNTERS[c].name).join('、')}
                          ；被
                          {FORMATION_COUNTERS[fid].counteredBy.map((c) => FORMATION_COUNTERS[c].name).join('、')}
                          剋
                        </div>
                      ))}
                      <div>剋對方：傷害 ×1.25、勝率 +12%；被對方剋：傷害 ×0.8、勝率 −12%。</div>
                    </div>
                  </details>
                </div>
              </div>
            ) : (
              <div className="hint-text">點擊棋盤上的己方部隊進行移動、攻擊或施計。</div>
            )}

            <div className="battle-log-box">
              <div className="section-label">戰報紀錄</div>
              <div className="log-list">
                {battle.logs
                  .slice()
                  .reverse()
                  .map((line, i) => (
                    <div key={i} className="log-line">
                      {line}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* 第十輪合擊預覽：參戰人物、攻擊力、防禦力、陣剋、預估傷害看懂再按 */}
        {combinedMode && combinedPreview && (
          <div className="modal-overlay combined-overlay" onClick={() => setCombinedMode(null)}>
            <div className="modal-card wide combined-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>
                  ⚔ {COMBINED_ATTACK_RULES[combinedMode].name}預覽
                  {combinedMode === 'partial' ? '（勾選要一起打的角色）' : '（全部可參戰角色一起上）'}
                </h3>
                <button className="btn-mini" onClick={() => setCombinedMode(null)}>
                  取消
                </button>
              </div>
              <div className="combined-scroll">
                {combinedMode === 'partial' && (
                  <div className="sub-box">
                    <div className="section-label">
                      勾選參戰角色（2 位以上、不是全部；可參戰共 {partialPreview.eligibleCount} 位）
                    </div>
                    <div className="btn-wrap">
                      {battle.units
                        .filter((u) => u.side === playerSide && u.troops > 0)
                        .map((u) => {
                          const inPreview = partialPreview.participants.some((p) => p.unitId === u.id);
                          const excluded = partialPreview.excluded.find((x) => x.generalName === u.generalName);
                          const checked = partialPickIds.includes(u.id);
                          return (
                            <label key={u.id} className="check-item" title={excluded?.reason}>
                              <input
                                type="checkbox"
                                checked={checked && !excluded}
                                disabled={Boolean(excluded)}
                                onChange={(e) =>
                                  setPartialPickIds((prev) =>
                                    e.target.checked
                                      ? [...prev, u.id]
                                      : prev.filter((id) => id !== u.id)
                                  )
                                }
                              />
                              {u.generalName}（{UNIT_MAP[u.unitId]?.name} {formatTroops(u.troops)}）
                              {excluded ? `（${excluded.reason}）` : inPreview ? '' : ''}
                            </label>
                          );
                        })}
                    </div>
                  </div>
                )}
                <div className="sub-box">
                  <div className="section-label">
                    參戰人物（攻擊力 {combinedPreview.attackScore}）
                  </div>
                  {combinedPreview.participants.map((p) => (
                    <div key={p.unitId} className="hint-text">
                      {p.generalName}（{p.unitName}・{p.formationName}）武 {p.wu}／統 {p.tong}／兵{' '}
                      {formatTroops(p.troops)}／體 {p.stamina}／士氣 {p.morale} → 攻擊點 {p.attackPoints}
                    </div>
                  ))}
                  {combinedPreview.participants.length === 0 && (
                    <div className="hint-text">還沒有參戰角色。</div>
                  )}
                  {combinedPreview.excluded.length > 0 && (
                    <div className="hint-text">
                      不能參戰：{combinedPreview.excluded.map((x) => `${x.generalName}（${x.reason}）`).join('、')}
                    </div>
                  )}
                </div>
                <div className="sub-box">
                  <div className="section-label">
                    敵方防禦（防禦力 {combinedPreview.defenseScore}，陣剋{combinedPreview.formationLabel} ×
                    {combinedPreview.formationMult.toFixed(2)}，{combinedPreview.compositionNote}）
                  </div>
                  {combinedPreview.targets.map((t) => (
                    <div key={t.unitId} className="hint-text">
                      {t.generalName}（{t.unitName}・{t.formationName}）統 {t.tong}／兵{' '}
                      {formatTroops(t.troops)}／防禦點 {t.defensePoints} → 預估損失{' '}
                      {t.estimatedDamage} 兵（{t.estimatedPct}%）
                    </div>
                  ))}
                  <div>
                    預估總傷害 <strong>{combinedPreview.estimatedTotalDamage}</strong>，敵軍反擊約{' '}
                    <strong>{combinedPreview.estimatedCounterDamage}</strong>
                    {combinedPreview.gateDamage > 0
                      ? `，據點大門 -${combinedPreview.gateDamage}、據點圍牆 -${combinedPreview.wallDamage}`
                      : ''}
                    。
                  </div>
                </div>
                <div className="sub-box">
                  <div className="section-label">判定公式（透明計算）</div>
                  {combinedPreview.formulaLines.map((line, i) => (
                    <div key={i} className="hint-text">
                      {line}
                    </div>
                  ))}
                  {combinedPreview.reasons.map((r) => (
                    <div key={r} className="hint-text attack-error">
                      ⚠️ {r}
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn-secondary" onClick={() => setCombinedMode(null)}>
                  先不打
                </button>
                <button
                  className="btn-danger"
                  disabled={!combinedPreview.canUse}
                  title={combinedPreview.canUse ? undefined : combinedPreview.reasons.join('；')}
                  onClick={confirmCombined}
                >
                  {COMBINED_ATTACK_RULES[combinedMode].name}！
                </button>
              </div>
            </div>
          </div>
        )}

        {showHowTo && <HowToPlayModal onClose={() => setShowHowTo(false)} />}

{/* PvP 決鬥視窗 */}
{battle.duel && (
<div className="duel-overlay">
<div className="duel-card battle-anim-duel">
<h3>⚔️ PvP 決鬥（第 {battle.duel.round} / 5 回合）</h3>
<div className="duel-rules">
重錘猛擊 ＞ 盾牌格擋 ＞ 反擊連段 ＞ 重錘猛擊｜鬥志滿 50 可放必殺技｜贏了敵軍損失 30% 兵力＋領隊負傷
</div>
<div className="duel-versus">
{(
[
{
name: battle.duel.attackerName,
gid: battle.duel.attackerGeneralId?? '',
stat: `PvP ${battle.duel.attackerWu}`,
hp: battle.duel.attackerHp,
spirit: battle.duel.attackerSpirit?? 0,
last: battle.duel.lastAttackerMove,
side: 'attacker' as const,
},
{
name: battle.duel.defenderName,
gid: battle.duel.defenderGeneralId?? '',
stat: `PvP ${battle.duel.defenderWu}`,
hp: battle.duel.defenderHp,
spirit: battle.duel.defenderSpirit?? 0,
last: battle.duel.lastDefenderMove,
side: 'defender' as const,
},
] as const
).map((f, i) => (
<React.Fragment key={f.side}>
{i === 1 && <div className="vs-badge">VS</div>}
<div className={`duel-fighter ${f.side}`}>
<GeneralAvatar
generalId={f.gid}
name={f.name}
faction={battle.units.find((u) => u.generalId === f.gid)?.faction?? 'neutral'}
primaryStat="wu"
size={64}
/>
<strong>{f.name}</strong>
<span>{f.stat}</span>
<div className="duel-bar hp">
<div style={{ width: `${f.hp}%`}} />
<span>體力 {f.hp}/100</span>
</div>
<div className="duel-bar spirit">
<div style={{ width: `${f.spirit}%`}} />
<span>鬥志 {f.spirit}{f.spirit >= 50? '（必殺技就緒！）': ''}</span>
</div>
{f.last && <div className="duel-last-move">上一招：{DUEL_MOVE_LABEL[f.last]}</div>}
</div>
</React.Fragment>
))}
</div>

{!battle.duel.finished? (
<div className="duel-moves">
{(
[
['smash', '🔨 重錘猛擊', '剋盾牌格擋'],
['guard', '🛡️ 盾牌格擋', '剋反擊連段'],
['counter', '⚡ 反擊連段', '剋重錘猛擊'],
] as [DuelMove, string, string][]
).map(([mv, label, desc]) => (
<button
key={mv}
className="btn-secondary duel-move-btn"
onClick={() => {
playSound('battle');
onUpdateBattle(resolveDuelRound(battle, mv));
}}
>
{label}
<small>{desc}</small>
</button>
))}
<button
className="btn-danger duel-move-btn"
disabled={(battle.duel.attackerSpirit?? 0) < 50}
title={
(battle.duel.attackerSpirit?? 0) >= 50
? '鬥志已滿，釋放必殺技！'
: `鬥志 ${(battle.duel.attackerSpirit?? 0)}/50，還不能放必殺技`
}
onClick={() => {
playSound('battle');
onUpdateBattle(resolveDuelRound(battle, 'ultimate'));
}}
>
🌟 必殺技「{duelUltimateName(battle.duel.attackerGeneralId ?? '', battle.duel.attackerName)}」
<small>
{(battle.duel.attackerSpirit?? 0) >= 50
? '大傷害！'
: `鬥志 ${battle.duel.attackerSpirit?? 0}/50`}
</small>
</button>
</div>
): (
<button className="btn-primary" onClick={handleCloseDuel}>
{battle.duel.winner === 'attacker'
? '🏆 決鬥獲勝！返回戰場'
: battle.duel.winner === 'defender'
? '💥 決鬥落敗，返回戰場'
: '🤝 平手，返回戰場'}
</button>
)}

<div className="log-list small">
{battle.duel.logs.slice().reverse().map((l, idx) => (
<div key={idx} className="log-line">
{l}
</div>
))}
</div>
</div>
</div>
)}

{/* 談判戰視窗 */}
{battle.debate && (
<div className="duel-overlay">
<div className="duel-card debate-card battle-anim-duel">
<h3>💬 談判戰（第 {battle.debate.round} / 5 回合）</h3>
<div className="duel-rules">
證據 ＞ 威脅 ＞ 承諾 ＞ 證據｜「揭穿」剋承諾與威脅、被證據剋｜贏了敵軍混亂 2 回合＋士氣 -25
</div>
<div className="duel-versus">
{(
[
{
name: battle.debate.attackerName,
gid: battle.debate.attackerGeneralId,
stat: `計謀 ${battle.debate.attackerZhi}／號召 ${battle.debate.attackerMei}`,
points: battle.debate.attackerPoints,
last: battle.debate.lastAttackerCard,
side: 'attacker' as const,
},
{
name: battle.debate.defenderName,
gid: battle.debate.defenderGeneralId,
stat: `計謀 ${battle.debate.defenderZhi}／號召 ${battle.debate.defenderMei}`,
points: battle.debate.defenderPoints,
last: battle.debate.lastDefenderCard,
side: 'defender' as const,
},
] as const
).map((f, i) => (
<React.Fragment key={f.side}>
{i === 1 && <div className="vs-badge">VS</div>}
<div className={`duel-fighter ${f.side}`}>
<GeneralAvatar
generalId={f.gid}
name={f.name}
faction={battle.units.find((u) => u.generalId === f.gid)?.faction?? 'neutral'}
primaryStat="zhi"
size={64}
/>
<strong>{f.name}</strong>
<span>{f.stat}</span>
<div className="duel-bar points">
<div style={{ width: `${f.points}%`}} />
<span>論點 {f.points}/100</span>
</div>
{f.last && <div className="duel-last-move">上一張：「{DEBATE_CARD_LABEL[f.last]}」</div>}
</div>
</React.Fragment>
))}
</div>

{!battle.debate.finished? (
<div className="duel-moves debate-hand">
{(
[
['evidence', '📜 證據', '剋威脅、揭穿'],
['threat', '😤 威脅', '剋承諾'],
['promise', '🤝 承諾', '剋證據'],
['expose', '🔍 揭穿', '剋承諾、威脅'],
] as [DebateCard, string, string][]
).map(([card, label, desc]) => {
const left = battle.debate!.attackerHand[card];
return (
<button
key={card}
className="btn-secondary duel-move-btn"
disabled={left <= 0}
title={left > 0? desc: '這張牌用完了'}
onClick={() => {
playSound('click');
onUpdateBattle(resolveDebateRound(battle, card));
}}
>
{label} ×{left}
<small>{left > 0? desc: '已用完'}</small>
</button>
);
})}
</div>
): (
<button className="btn-primary" onClick={() => onUpdateBattle(closeDebateModal(battle))}>
{battle.debate.winner === 'attacker'
? '🏆 談判獲勝！返回戰場'
: battle.debate.winner === 'defender'
? '💥 談判落敗，返回戰場'
: '🤝 平手，返回戰場'}
</button>
)}

<div className="log-list small">
{battle.debate.logs.slice().reverse().map((l, idx) => (
<div key={idx} className="log-line">
{l}
</div>
))}
</div>
</div>
</div>
)}
      </div>
    </div>
  );
};
