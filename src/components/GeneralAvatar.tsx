// Unstable SMP 版角色頭像：方塊風格 SVG（方頭＋勢力色＋名字縮寫），
// 不使用任何人物圖片或版權美術，離線也能顯示。92 位角色全部有頭像。
import React from 'react';
import type { FactionId, GeneralStats } from '../types/game';

export const FACTION_AVATAR_COLORS: Record<string, { bg: string; bg2: string; accent: string }> = {
  wei: { bg: '#4c1d95', bg2: '#1e1033', accent: '#c4b5fd' }, // Invisible Mafia 紫
  shu: { bg: '#15803d', bg2: '#052e16', accent: '#86efac' }, // 主世界草方塊綠
  wu: { bg: '#b91c1c', bg2: '#450a0a', accent: '#fca5a5' }, // 地獄紅
  qun: { bg: '#a16207', bg2: '#451a03', accent: '#fcd34d' }, // 帝國金
  nanman: { bg: '#6d28d9', bg2: '#2e1065', accent: '#e9d5ff' }, // 終界紫
  neutral: { bg: '#475569', bg2: '#0f172a', accent: '#cbd5e1' },
};

function hashOf(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

interface GeneralAvatarProps {
  generalId: string;
  name: string;
  faction: FactionId;
  primaryStat?: keyof GeneralStats;
  size?: number;
  title?: string;
}

export const GeneralAvatar: React.FC<GeneralAvatarProps> = ({
  generalId,
  name,
  faction,
  primaryStat = 'wu',
  size = 40,
  title,
}) => {
  const c = FACTION_AVATAR_COLORS[faction] || FACTION_AVATAR_COLORS.neutral;
  const h = hashOf(generalId);
  const skin = ['#c98d5e', '#a9713f', '#e0aa72', '#8a5a33'][h % 4];
  const hair = ['#2b1d12', '#171717', '#4a2f1b', '#5b3a1e'][h % 4];
  // 名字縮寫：英文名取前兩個字母，中文名取前兩個字
  const initials = /^[A-Za-z]/.test(name) ? name.slice(0, 2).toUpperCase() : name.slice(0, 2);
  const toolColor =
    primaryStat === 'wu' ? '#e5e7eb' : primaryStat === 'zhi' ? '#67e8f9' : primaryStat === 'tong' ? '#fbbf24' : primaryStat === 'zheng' ? '#86efac' : '#f9a8d4';
  return (
    <svg
      className="gen-avatar"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={title || name}
      style={{ flex: 'none' }}
    >
      <title>{title || name}</title>
      {/* 方塊底（勢力色，方角） */}
      <rect x="0" y="0" width="64" height="64" fill={c.bg2} />
      <rect x="0" y="0" width="64" height="14" fill={c.bg} />
      <rect x="0" y="0" width="64" height="64" fill="none" stroke={c.accent} strokeWidth="3" />
      {/* 方頭 */}
      <rect x="18" y="10" width="28" height="28" fill={skin} />
      <rect x="18" y="10" width="28" height="8" fill={hair} />
      {/* 方眼睛 */}
      <rect x="24" y="24" width="5" height="5" fill="#ffffff" />
      <rect x="35" y="24" width="5" height="5" fill="#ffffff" />
      <rect x="26" y="25" width="3" height="3" fill="#1f2937" />
      <rect x="37" y="25" width="3" height="3" fill="#1f2937" />
      {/* 嘴 */}
      <rect x="28" y="33" width="8" height="2" fill="#7c4a2d" />
      {/* 身體（勢力色方塊）＋主屬性小方塊 */}
      <rect x="14" y="40" width="36" height="14" fill={c.bg} />
      <rect x="46" y="40" width="8" height="8" fill={toolColor} />
      {/* 名字縮寫 */}
      <text x="32" y="61" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#ffffff">
        {initials}
      </text>
    </svg>
  );
};
