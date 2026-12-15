import React, { useRef, useState } from 'react';
import { FACTION_META } from '../data/maps';
import { formatTroops } from '../utils/format';
import { FactionId, GameMode, General, MapNode, MarchOrder } from '../types/game';

interface StrategicMapProps {
  nodes: MapNode[];
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
  marches: MarchOrder[];
  nowMs: number;
  turn: number;
  mode: GameMode;
  playerFaction: FactionId;
  bountyFaction?: FactionId | null;
  generals?: General[]; // 第五輪：據點指標要顯示駐守領隊（看 cityId／防禦預案）
}

export const StrategicMap: React.FC<StrategicMapProps> = ({
  nodes,
  selectedNodeId,
  onSelectNode,
  marches,
  nowMs,
  turn,
  mode,
  playerFaction,
  bountyFaction,
  generals = [],
}) => {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  // 第七輪手機操作：地圖可拖曳平移＋按鈕縮放（觸控 pointer 事件，桌面滑鼠也能拖）。
  // 拖超過 6px 就不算點城，避免滑地圖時誤選據點。
  const [view, setView] = useState({ x: 0, y: 0, w: 980 });
  const dragRef = useRef<{ startX: number; startY: number; viewX: number; viewY: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const viewH = (view.w * 600) / 980;
  const clampView = (v: { x: number; y: number; w: number }) => {
    const w = Math.max(320, Math.min(980, v.w));
    const h = (w * 600) / 980;
    return {
      w,
      x: Math.max(0, Math.min(980 - w, v.x)),
      y: Math.max(0, Math.min(600 - h, v.y)),
    };
  };
  const zoomBy = (factor: number) =>
    setView((v) => {
      const w = Math.max(320, Math.min(980, v.w * factor));
      return clampView({ w, x: v.x + (v.w - w) / 2, y: v.y + ((v.w - w) * 600) / 980 / 2 });
    });

  // 偵察情報只在期限內有效：快速遊戲看回合，大亂鬥看時間戳
  const scoutVisible = (node: MapNode) => {
    if (node.owner === playerFaction) return true;
    if (mode === 'battle_royale') {
      return node.scoutedUntilMs !== undefined && node.scoutedUntilMs > nowMs;
    }
    return node.scoutedUntilTurn !== undefined && node.scoutedUntilTurn > turn;
  };

  const edges: { a: MapNode; b: MapNode }[] = [];
  const seen = new Set<string>();
  for (const n of nodes) {
    for (const nbId of n.neighbors) {
      const nb = nodeMap.get(nbId);
      if (!nb) continue;
      const key = [n.id, nb.id].sort().join('--');
      if (!seen.has(key)) {
        seen.add(key);
        edges.push({ a: n, b: nb });
      }
    }
  }

  return (
    <div className="map-wrapper" style={{ position: 'relative' }}>
      <div className="map-zoom-controls">
        <button type="button" className="touch-target" onClick={() => zoomBy(0.75)} aria-label="放大地圖">＋</button>
        <button type="button" className="touch-target" onClick={() => zoomBy(1.33)} aria-label="縮小地圖">－</button>
        <button type="button" className="touch-target" onClick={() => setView({ x: 0, y: 0, w: 980 })}>全圖</button>
      </div>
      <svg
        viewBox={`${view.x} ${view.y} ${view.w} ${viewH}`}
        className="strategic-svg"
        style={{ touchAction: 'none', cursor: 'grab' }}
        onPointerDown={(e) => {
          dragRef.current = { startX: e.clientX, startY: e.clientY, viewX: view.x, viewY: view.y, moved: false };
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d) return;
          const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const scale = view.w / Math.max(1, rect.width);
          const dx = (e.clientX - d.startX) * scale;
          const dy = (e.clientY - d.startY) * scale;
          if (Math.abs(e.clientX - d.startX) + Math.abs(e.clientY - d.startY) > 6) d.moved = true;
          if (d.moved) setView((v) => clampView({ ...v, x: d.viewX - dx, y: d.viewY - dy }));
        }}
        onPointerUp={() => {
          if (dragRef.current?.moved) {
            suppressClickRef.current = true;
            setTimeout(() => { suppressClickRef.current = false; }, 50);
          }
          dragRef.current = null;
        }}
        onPointerLeave={() => { dragRef.current = null; }}
      >
        <defs>
          {/* Minecraft 方塊地形背景：草原／雪地／大海／地獄／終界 */}
          <linearGradient id="grassBg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#356b2e" />
            <stop offset="55%" stopColor="#2a5726" />
            <stop offset="100%" stopColor="#1e4220" />
          </linearGradient>
          <pattern id="grassBlocks" width="64" height="64" patternUnits="userSpaceOnUse">
            <rect width="64" height="64" fill="#2f662b" />
            <rect x="0" y="0" width="32" height="32" fill="#357431" />
            <rect x="32" y="32" width="32" height="32" fill="#2a5c27" />
            <rect x="8" y="40" width="8" height="8" fill="#4c8a3d" />
            <rect x="44" y="10" width="8" height="8" fill="#47853a" />
            <rect x="52" y="48" width="8" height="8" fill="#6b4a2a" />
            <rect x="16" y="16" width="6" height="6" fill="#5da34a" />
          </pattern>
          <pattern id="snowBlocks" width="64" height="64" patternUnits="userSpaceOnUse">
            <rect width="64" height="64" fill="#dfe9ee" />
            <rect x="0" y="0" width="32" height="32" fill="#eef5f8" />
            <rect x="32" y="32" width="32" height="32" fill="#cfdde6" />
            <rect x="10" y="44" width="8" height="8" fill="#ffffff" />
            <rect x="46" y="12" width="8" height="8" fill="#b9cdd9" />
          </pattern>
          <pattern id="stoneBlocks" width="64" height="64" patternUnits="userSpaceOnUse">
            <rect width="64" height="64" fill="#262b36" />
            <rect x="0" y="0" width="32" height="32" fill="#2e3442" />
            <rect x="32" y="32" width="32" height="32" fill="#20242e" />
            <rect x="12" y="40" width="8" height="8" fill="#3d4659" />
            <rect x="48" y="14" width="6" height="6" fill="#67e8f9" opacity="0.7" />
          </pattern>
          <pattern id="netherBlocks" width="64" height="64" patternUnits="userSpaceOnUse">
            <rect width="64" height="64" fill="#4a1712" />
            <rect x="0" y="0" width="32" height="32" fill="#5c1e16" />
            <rect x="32" y="32" width="32" height="32" fill="#3d120e" />
            <rect x="10" y="42" width="10" height="6" fill="#f97316" opacity="0.85" />
            <rect x="46" y="12" width="8" height="8" fill="#7f1d1d" />
          </pattern>
          <pattern id="endBlocks" width="64" height="64" patternUnits="userSpaceOnUse">
            <rect width="64" height="64" fill="#8f8a6d" />
            <rect x="0" y="0" width="32" height="32" fill="#a39d7c" />
            <rect x="32" y="32" width="32" height="32" fill="#7d785e" />
            <rect x="14" y="44" width="7" height="7" fill="#c084fc" opacity="0.8" />
            <rect x="48" y="14" width="6" height="6" fill="#581c87" opacity="0.8" />
          </pattern>
          <pattern id="waterBlocks" width="64" height="64" patternUnits="userSpaceOnUse">
            <rect width="64" height="64" fill="#1d5f9e" />
            <rect x="0" y="0" width="32" height="32" fill="#2373b8" />
            <rect x="32" y="32" width="32" height="32" fill="#1a5490" />
            <rect x="8" y="14" width="16" height="5" fill="#7dd3fc" opacity="0.7" />
            <rect x="40" y="46" width="16" height="5" fill="#7dd3fc" opacity="0.55" />
          </pattern>
          <pattern id="blockGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#000000" strokeWidth="1" strokeOpacity="0.22" />
          </pattern>
          <filter id="nodeGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.7" />
          </filter>
        </defs>

        {/* 草原底圖 */}
        <rect x="0" y="0" width="980" height="600" fill="url(#grassBg)" />
        <rect x="0" y="0" width="980" height="600" fill="url(#grassBlocks)" opacity="0.85" />

        {/* 生態域：雪地（西北）／地下 Mafia 區（東北深板岩）／終界區（南中）／地獄區（東南） */}
        <polygon points="0,0 310,0 268,150 190,215 0,245" fill="url(#snowBlocks)" opacity="0.82" />
        <polygon points="565,0 980,0 980,205 845,185 705,205 600,120" fill="url(#stoneBlocks)" opacity="0.88" />
        <polygon points="305,455 565,435 625,600 330,600" fill="url(#endBlocks)" opacity="0.72" />
        <polygon points="650,355 980,320 980,600 725,600 635,475" fill="url(#netherBlocks)" opacity="0.9" />
        {/* 大海（東側） */}
        <path d="M 892 0 L 980 0 L 980 600 L 918 600 L 900 455 L 928 340 L 905 205 L 922 95 Z" fill="url(#waterBlocks)" opacity="0.92" />
        <rect x="0" y="0" width="980" height="600" fill="url(#blockGrid)" />
        <rect x="0" y="0" width="980" height="600" fill="#000000" opacity="0.14" />

        {/* 方塊河流（階梯狀） */}
        <polyline points="20,105 150,105 150,135 300,135 300,120 470,120 470,140 650,140 650,125 830,125 830,145 965,145" fill="none" stroke="#1d5f9e" strokeWidth="15" strokeLinejoin="miter" opacity="0.9" />
        <polyline points="20,105 150,105 150,135 300,135 300,120 470,120 470,140 650,140 650,125 830,125 830,145 965,145" fill="none" stroke="#7dd3fc" strokeWidth="4" strokeDasharray="14 18" opacity="0.65" />
        <polyline points="70,485 210,485 210,460 380,460 380,445 560,445 560,425 730,425 730,405 880,405 880,390 970,390" fill="none" stroke="#1d5f9e" strokeWidth="17" strokeLinejoin="miter" opacity="0.9" />
        <polyline points="70,485 210,485 210,460 380,460 380,445 560,445 560,425 730,425 730,405 880,405 880,390 970,390" fill="none" stroke="#7dd3fc" strokeWidth="4" strokeDasharray="14 18" opacity="0.65" />

        {/* 方塊山（階梯金字塔＋雪頂） */}
        <g opacity="0.9">
          {[[150,245],[240,250],[90,395],[620,95],[475,90],[285,580]].map(([x,y],i)=>(
            <g key={i}>
              <rect x={x-42} y={y-14} width="84" height="14" fill="#5b6470" />
              <rect x={x-30} y={y-28} width="60" height="14" fill="#6b7480" />
              <rect x={x-18} y={y-42} width="36" height="14" fill="#7d8794" />
              <rect x={x-9} y={y-52} width="18" height="10" fill="#eef5f8" />
            </g>
          ))}
        </g>

        {/* 像素樹 */}
        <g opacity="0.95">
          {[[70,300],[330,300],[520,255],[410,360],[250,420],[600,320],[120,150],[700,260],[355,190],[820,300]].map(([x,y],i)=>(
            <g key={i}>
              <rect x={x-3} y={y} width="6" height="14" fill="#5a3d22" />
              <rect x={x-14} y={y-22} width="28" height="22" fill="#1f5c2e" />
              <rect x={x-9} y={y-32} width="18" height="12" fill="#2c7a3c" />
              <rect x={x-11} y={y-18} width="6" height="6" fill="#3f9e4d" />
            </g>
          ))}
        </g>

        {/* 地獄傳送門（黑曜石框＋紫色門面） */}
        <g opacity="0.9">
          {[[432,62],[762,512]].map(([x,y],i)=>(
            <g key={i}>
              <rect x={x} y={y} width="30" height="42" fill="#17101f" />
              <rect x={x+6} y={y+6} width="18" height="30" fill="#7e22ce" opacity="0.85" />
              <rect x={x+10} y={y+10} width="4" height="10" fill="#d8b4fe" opacity="0.8" />
            </g>
          ))}
        </g>

        {/* 生態域標籤 */}
        <text x="78" y="42" fill="#334155" fontSize="15" fontWeight="bold" opacity="0.75" letterSpacing="3">雪地</text>
        <text x="742" y="42" fill="#a5f3fc" fontSize="14" fontWeight="bold" opacity="0.8" letterSpacing="2">地下 Mafia 區</text>
        <text x="452" y="312" fill="#dcfce7" fontSize="14" fontWeight="bold" opacity="0.55" letterSpacing="3">主世界平原</text>
        <text x="440" y="578" fill="#3b0764" fontSize="15" fontWeight="bold" opacity="0.75" letterSpacing="3">終界區</text>
        <text x="862" y="565" fill="#fdba74" fontSize="15" fontWeight="bold" opacity="0.9" letterSpacing="3">地獄區</text>
        <text x="940" y="292" fill="#e0f2fe" fontSize="15" fontWeight="bold" opacity="0.85" letterSpacing="3">大海</text>

        {/* 石磚邊框＋方塊指南針 */}
        <rect x="8" y="8" width="964" height="584" fill="none" stroke="#111827" strokeWidth="6" />
        <rect x="14" y="14" width="952" height="572" fill="none" stroke="#9ca3af" strokeWidth="3" strokeDasharray="16 8" opacity="0.75" />
        <g transform="translate(58,538)" opacity="0.95">
          <rect x="-20" y="-20" width="40" height="40" fill="#1f2937" stroke="#9ca3af" strokeWidth="2" />
          <polygon points="0,-15 5,4 0,0 -5,4" fill="#ef4444" />
          <polygon points="0,15 5,-2 0,2 -5,-2" fill="#e5e7eb" />
          <text x="0" y="-26" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">北</text>
        </g>

        {/* Roads */}
        {edges.map(({ a, b }) => {
          const isPassBlocked =
            (a.type === 'pass' && a.owner !== playerFaction && a.owner !== 'neutral') ||
            (b.type === 'pass' && b.owner !== playerFaction && b.owner !== 'neutral');
          return (
            <g key={`${a.id}-${b.id}`}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#0c0906"
                strokeWidth={isPassBlocked ? 5 : 4}
                opacity={0.45}
              />
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isPassBlocked ? '#ef4444' : '#d6b57a'}
                strokeWidth={isPassBlocked ? 2.5 : 2}
                strokeDasharray={isPassBlocked ? '6 4' : undefined}
                opacity={0.8}
              />
            </g>
          );
        })}

        {/* Active Marches (Battle Royale real-time movement) */}
        {marches.map((m) => {
          // 已抵達的行軍不畫標記（狀態已清掉是正常路徑；這裡多一道防線，避免殘留）
          if (m.arriveTimeMs <= nowMs) return null;
          const from = nodeMap.get(m.fromNodeId);
          const to = nodeMap.get(m.toNodeId);
          if (!from || !to) return null;
          const total = Math.max(1, m.arriveTimeMs - m.startTimeMs);
          const prog = Math.max(0, Math.min(1, (nowMs - m.startTimeMs) / total));
          const cx = from.x + (to.x - from.x) * prog;
          const cy = from.y + (to.y - from.y) * prog;
          const remSec = Math.max(0, Math.ceil((m.arriveTimeMs - nowMs) / 1000));
          const meta = FACTION_META[m.owner];
          return (
            <g key={m.id}>
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={meta.color}
                strokeWidth={3}
                strokeDasharray="5 4"
              />
              <circle cx={cx} cy={cy} r={11} fill={meta.color} stroke="#fef3c7" strokeWidth={2} />
              <text x={cx} y={cy - 15} textAnchor="middle" fill="#fef3c7" fontSize="11" fontWeight="bold">
                {m.isFake ? '疑兵' : `${formatTroops(m.troops)}`} ({remSec}s)
              </text>
            </g>
          );
        })}

        {/* Map Nodes */}
        {nodes.map((node) => {
          const meta = FACTION_META[node.owner];
          const isSelected = node.id === selectedNodeId;
          // 大城與名城同級顯示（大圓＋金邊＋內圈）；小城／中城依次縮小
          const isLarge = node.tier === 'capital' || node.tier === 'famous';
          const r = isLarge ? 24 : node.tier === 'medium' ? 19 : 15;
          const totalGarrison = Object.values(node.garrisonTroops).reduce((s, v) => s + v, 0);
          const isBounty = bountyFaction && node.owner === bountyFaction;

          return (
            <g
              key={node.id}
              onClick={() => { if (!suppressClickRef.current) onSelectNode(node.id); }}
              style={{ cursor: 'pointer' }}
              filter="url(#nodeGlow)"
            >
              {/* 第七輪：透明大觸控圈，手機手指好點、不誤觸鄰城 */}
              <circle cx={node.x} cy={node.y} r={r + 12} fill="transparent" />
              {isSelected && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={r + 8}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth={3}
                  strokeDasharray="4 2"
                />
              )}

              {node.type === 'pass' ? (
                <rect
                  x={node.x - r}
                  y={node.y - r * 0.8}
                  width={r * 2}
                  height={r * 1.6}
                  rx={4}
                  fill={meta.bg}
                  stroke={isSelected ? '#fbbf24' : '#e2b96f'}
                  strokeWidth={2.5}
                />
              ) : node.type === 'ferry' ? (
                <polygon
                  points={`${node.x},${node.y - r} ${node.x + r},${node.y} ${node.x},${node.y + r} ${node.x - r},${node.y}`}
                  fill={meta.bg}
                  stroke={isSelected ? '#fbbf24' : '#38bdf8'}
                  strokeWidth={2.5}
                />
              ) : (
                <>
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r}
                    fill={meta.bg}
                    stroke={isSelected ? '#fbbf24' : isLarge ? '#e2b96f' : meta.border}
                    strokeWidth={isLarge ? 3.5 : 2.5}
                  />
                  {isLarge && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={r - 4}
                      fill="none"
                      stroke="#fde68a"
                      strokeWidth={0.8}
                      strokeOpacity={0.6}
                    />
                  )}
                  {/* 第五輪：大城／名城加城垛，看起來更像據點（固定大小，不隨狀態變） */}
                  {isLarge && node.type === 'city' && (
                    <g fill={meta.bg} stroke="#e2b96f" strokeWidth="1">
                      <rect x={node.x - 14} y={node.y - r - 7} width="6" height="7" />
                      <rect x={node.x - 3} y={node.y - r - 7} width="6" height="7" />
                      <rect x={node.x + 8} y={node.y - r - 7} width="6" height="7" />
                    </g>
                  )}
                </>
              )}

              {/* Faction Seal */}
              <text
                x={node.x}
                y={node.y + 4}
                textAnchor="middle"
                fill={meta.color}
                fontSize={isLarge ? 13 : 11}
                fontWeight="bold"
              >
                {meta.name}
              </text>

              {/* City Name Pill */}
              <rect
                x={node.x - 32}
                y={node.y + r + 3}
                width={64}
                height={16}
                rx={4}
                fill="#17120c"
                fillOpacity={0.82}
                stroke="#c9a25e"
                strokeOpacity={0.3}
                strokeWidth={0.8}
              />
              <text
                x={node.x}
                y={node.y + r + 15}
                textAnchor="middle"
                fill="#f5ebd6"
                fontSize="11"
                fontWeight="600"
              >
                {node.name}
              </text>

              {/* Garrison & Badges */}
              <text
                x={node.x}
                y={node.y - r - 6}
                textAnchor="middle"
                fill="#fde68a"
                fontSize="10"
                fontWeight="600"
              >
                {node.owner === playerFaction && node.defensePreset.generalIds.length > 0 ? '🛡' : ''}
                {scoutVisible(node) ? `${formatTroops(totalGarrison)}兵` : ''}
                {node.hasEmperor ? ' 👑獻' : ''}
                {node.isCapitalTarget ? ' ★皇' : ''}
                {node.hasTreasureBox ? ' 🎁寶' : ''}
                {isBounty ? ' 🎯懸賞' : ''}
              </text>

              {/* 第五輪：據點指標——駐守領隊＋兵力，一眼看到這座據點有誰守、多少兵。
                  敵方據點要偵察過才看得到領隊名字，沒偵察只顯示兵力未知。 */}
              {(() => {
                // 第八輪：一位角色一地——指標只認 cityId 駐守，不再把防禦預案名單也算進來，
                // 否則劇本把角色移到別的據點後，原據點預案還會顯示他在兩座據點（海盜渡口ParrotX2同時在主世界大本營／熔岩渡口）。
                const stationed = generals.filter(
                  (g) => !g.capturedBy && !g.transfer && g.cityId === node.id
                );
                const portraitGen = scoutVisible(node) ? stationed[0] : undefined;
                const names = [...new Set(stationed.map((g) => g.name))].slice(0, 2);
                const label = scoutVisible(node)
                  ? `${names.length > 0 ? names.join('·') : '無領隊'}｜${formatTroops(totalGarrison)}兵`
                  : '？兵力未知';
                const w = Math.max(64, label.length * 11 + 12);
                return (
                  <g>
                    {portraitGen && (
                      <>
                        <rect x={node.x + r - 9} y={node.y - r - 9} width={22} height={22} fill={meta.bg} stroke={meta.border} strokeWidth={1.5} />
                        <text x={node.x + r + 2} y={node.y - r + 6} textAnchor="middle" fontSize={10} fontWeight="bold" fill={meta.color}>
                          {/^[A-Za-z]/.test(portraitGen.name) ? portraitGen.name.slice(0, 2).toUpperCase() : portraitGen.name.slice(0, 1)}
                        </text>
                      </>
                    )}
                    <rect
                      x={node.x - w / 2}
                      y={node.y + r + 21}
                      width={w}
                      height={15}
                      rx={4}
                      fill="#17120c"
                      fillOpacity={0.85}
                      stroke="#c9a25e"
                      strokeOpacity={0.35}
                      strokeWidth={0.8}
                    />
                    <text
                      x={node.x}
                      y={node.y + r + 32}
                      textAnchor="middle"
                      fill="#e7d9b8"
                      fontSize="10"
                    >
                      {label}
                    </text>
                  </g>
                );
              })()}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
