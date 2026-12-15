import React, { useMemo, useState } from 'react';
import { getGeneralDeed } from '../data/deeds';
import { GeneralAvatar } from './GeneralAvatar';
import { TutorialModal } from './TutorialModal';
import { HowToPlayModal } from './HowToPlayModal';
import { CustomEditor } from './CustomEditor';
import { DIFFICULTIES, SCENARIOS } from '../data/round7';
import { createMapNodes } from '../data/maps';
import { loadCustomGeneral, loadCustomMap, saveCustomGeneral, saveCustomMap } from '../utils/round7';
import { cloudStatusText } from '../utils/cloudSave';
import { SettingsPanel } from './SettingsPanel';
import { loadUiSettings, saveUiSettings, applyUiSettings, type UiSettings } from '../utils/uiSettings';
import { listLocalScores } from '../utils/leaderboard';
import { STORY_CHAPTERS } from '../data/round11';
import { getFactionSeeds } from '../data/generals';
import { STRATAGEMS, STRATAGEM_MAP } from '../data/stratagems';
import {
  BrVictoryRule,
  FactionId,
  GameMode,
  QuickMapPreset,
  QuickVictoryRule,
  RoomConfig,
  Difficulty,
  ScenarioId,
} from '../types/game';

interface LobbyProps {
  onStartGame: (config: RoomConfig) => void;
  onStartBrawl?: () => void;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

const RECOMMENDED_5: Record<Exclude<FactionId, 'neutral'>, string[]> = {
  wei: ['caocao', 'simayi', 'zhangliao', 'guojia', 'xuchu'],
  shu: ['liubei', 'zhugeliang', 'guanyu', 'zhangfei', 'zhaoyun'],
  wu: ['sunquan', 'zhouyu', 'luxun', 'ganning', 'taishici'],
  qun: ['lvbu', 'diaochan', 'jiaxu', 'zhangjiao', 'gaoshun'],
  // 終界文明：取該勢力角色前 5 名作推薦（資料組把SpokeIsHere、Prismarina改歸終界文明後自動帶入）
  nanman: getFactionSeeds('nanman').slice(0, 5).map((g) => g.id),
};

const FACTION_DESC: Record<
  Exclude<FactionId, 'neutral'>,
  { name: string; motto: string }
> = {
  wei: { name: 'Invisible Mafia（隱形黑手黨）', motto: 'Ashswagg 首領・隱形刺客・階級裝飾' },
  shu: { name: '主世界聯軍', motto: 'ParrotX2 領軍・守護 Newtopia・LAW 執法' },
  wu: { name: '地獄王國', motto: 'ClownPierce 地獄之王・岩漿陷阱・地獄大軍' },
  qun: { name: 'PrinceZam 帝國', motto: 'PrinceZam 皇帝・Mapicc 最強戰士・帝國騎士團' },
  nanman: { name: '終界文明', motto: 'SpokeIsHere 領軍・End Civilization 城堡・終界重裝隊' },
};

export const Lobby: React.FC<LobbyProps> = ({ onStartGame, onStartBrawl }) => {
  const [step, setStep] = useState<'welcome' | 'setup'>('welcome');
  const [mode, setMode] = useState<GameMode>('quick');
  const [roomCode, setRoomCode] = useState<string>(generateRoomCode());
  const [playerFaction, setPlayerFaction] = useState<Exclude<FactionId, 'neutral'>>('shu');
  const [selectedGeneralIds, setSelectedGeneralIds] = useState<string[]>(RECOMMENDED_5.shu);
  const [sortBy, setSortBy] = useState<'total' | 'wu' | 'zhi' | 'tong'>('total');
  const [searchText, setSearchText] = useState('');

  // Quick Mode
  const [mapPreset, setMapPreset] = useState<QuickMapPreset>('standard_3k');
  const [fairLevel10, setFairLevel10] = useState<boolean>(false);
  const [quickVictory, setQuickVictory] = useState<QuickVictoryRule>('unify');
  // 第七輪：AI 難度、勢力戰役、自創角色／地圖
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [scenarioId, setScenarioId] = useState<ScenarioId | null>(null);
  const [useCustomMap, setUseCustomMap] = useState(false);
  const [useCustomGeneral, setUseCustomGeneral] = useState(false);
  const [showCustomEditor, setShowCustomEditor] = useState(false);
  const [customNotice, setCustomNotice] = useState('');

  // Battle Royale
  const [maxPlayers, setMaxPlayers] = useState<number>(6);
  const [fillWithAi, setFillWithAi] = useState<boolean>(true);
  const [brVictory, setBrVictory] = useState<BrVictoryRule>('hold_capital_5m');
  const [newbieProtection, setNewbieProtection] = useState<boolean>(true);
  const [bountyEnabled, setBountyEnabled] = useState<boolean>(true);
  // 預設留空＝本機 AI 房間（標籤寫「留空即開 AI 房間」）。
  // 原本預填 ws://localhost:8787，每局開局都去連不存在的伺服器並跳斷線重連 log。
  const [wsUrl, setWsUrl] = useState<string>('');

  // Modals on welcome/setup
  const [showStratagemCodex, setShowStratagemCodex] = useState(false);
  // 第四輪：大廳也能看新手教學
  const [showTutorial, setShowTutorial] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false); // 第十輪怎麼玩
  const [storyMode, setStoryMode] = useState(false); // 第十一輪劇情模式
  const [uiSettings, setUiSettings] = useState<UiSettings>(() => loadUiSettings());
  const [showSettings, setShowSettings] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showFutureNotice, setShowFutureNotice] = useState<'quests' | null>(null);

  const factionGenerals = useMemo(() => {
    const list = getFactionSeeds(playerFaction).filter(
      (g) => !searchText.trim() || g.name.includes(searchText.trim()) || g.title.includes(searchText.trim())
    );
    return [...list].sort((a, b) => {
      if (sortBy === 'wu') return b.stats.wu - a.stats.wu;
      if (sortBy === 'zhi') return b.stats.zhi - a.stats.zhi;
      if (sortBy === 'tong') return b.stats.tong - a.stats.tong;
      const totA = a.stats.wu + a.stats.tong + a.stats.zhi + a.stats.zheng + a.stats.mei;
      const totB = b.stats.wu + b.stats.tong + b.stats.zhi + b.stats.zheng + b.stats.mei;
      return totB - totA;
    });
  }, [playerFaction, sortBy, searchText]);

  const handleSelectMode = (chosenMode: GameMode) => {
    setMode(chosenMode);
    if (chosenMode === 'battle_royale') {
      setMapPreset('full_13_provinces');
    }
    // 終界文明只在大亂鬥可選；從大亂鬥切回快速遊戲時若正選終界文明，改回主世界聯軍
    if (chosenMode === 'quick' && playerFaction === 'nanman') {
      setPlayerFaction('shu');
      setSelectedGeneralIds(RECOMMENDED_5.shu);
    }
    setStep('setup');
  };

  const handleSwitchFaction = (f: Exclude<FactionId, 'neutral'>) => {
    setPlayerFaction(f);
    setSelectedGeneralIds(RECOMMENDED_5[f]);
  };

  const toggleGeneral = (id: string) => {
    setSelectedGeneralIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const handleLaunch = () => {
    // 開始按鈕在未選角色時是 disabled，selectedGeneralIds 一定非空，不再留推薦後備分支
    onStartGame({
      roomCode: roomCode.trim().toUpperCase() || generateRoomCode(),
      mode,
      maxPlayers,
      fillWithAi,
      playerFaction,
      selectedGeneralIds,
      fairLevel10,
      mapPreset: mode === 'battle_royale' ? 'full_13_provinces' : mapPreset,
      quickVictory,
      difficulty,
      scenarioId: mode === 'quick' ? scenarioId : null,
      useCustomMap,
      useCustomGeneral,
      brVictory,
      newbieProtection,
      bountyEnabled,
      wsUrl: wsUrl.trim() || undefined,
      storyMode: mode === 'quick' ? storyMode : false,
    });
  };

  return (
    <div
      className="imperial-screen"
      style={{
        backgroundImage: `linear-gradient(160deg, rgba(10, 26, 18, 0.88) 0%, rgba(16, 32, 22, 0.92) 55%, rgba(8, 18, 14, 0.96) 100%), `,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* 方塊風裝飾背景 */}
      <div className="imperial-bg-art" aria-hidden="true" />

      {/* Top Account / Quest Bar (Reserved for Google Login & Quest System) */}
      <div className="welcome-topbar">
        <div className="topbar-brand">
          <span className="seal-stamp">⛏</span>
          <span>Unstable SMP 戰棋・勢力大戰・沙盤對戰</span>
        </div>
        <div className="topbar-actions">
          <button className="btn-ghost" onClick={() => setShowTutorial(true)}>
            📖 新手教學
          </button>
          <button className="btn-ghost" onClick={() => setShowHowTo(true)}>
            ❓ 怎麼玩
          </button>
          <button className="btn-ghost" onClick={() => setShowSettings(true)}>
            ⚙️ 設定（字體／速度）
          </button>
          <button className="btn-ghost" onClick={() => setShowLeaderboard(true)}>
            🏆 排行榜
          </button>
          <button className="btn-ghost" onClick={() => setShowStratagemCodex(true)}>
            📜 計謀圖鑑（{STRATAGEMS.length} 計）
          </button>
          <button className="btn-ghost" onClick={() => setShowFutureNotice('quests')}>
            📋 任務清單（預留）
          </button>
          <button className="btn-ghost" onClick={() => setShowCustomEditor(true)}>
            ✏️ 自創角色／地圖編輯器
          </button>
          <button className="btn-gold-outline" disabled title={cloudStatusText()}>
            👤 Google 雲端存檔（{cloudStatusText()}）
          </button>
        </div>
      </div>

      {/* ===== STEP 1: WELCOME SCREEN ===== */}
      {step === 'welcome' && (
        <div className="welcome-hero">
          <div className="hero-emblem">
            <div className="hero-seal">戰棋</div>
            <h1 className="hero-title">Unstable SMP 戰棋</h1>
            <p className="hero-tagline">
              勢力大戰・沙盤對戰・92 位 Unstable SMP 角色任選 5 名領隊（含終界文明 5 位，大亂鬥可選）・{STRATAGEMS.length} 種計謀攻伐
            </p>
            <div className="hero-badges">
              <span>🗺 全地圖據點連線圖</span>
              <span>⬡ 六角格戰場・PvP決鬥・談判戰</span>
              <span>🔥 岩漿陷阱・Chunk Ban・隱形藥水・末影珍珠靜滯・TNT 大炮</span>
              <span>⚔️ 25 種 T1～T3 兵種與八種陣型</span>
            </div>
          </div>

          <div className="welcome-prompt">請選擇遊玩模式：</div>

          <button className="hero-mode-card card-brawl" onClick={() => onStartBrawl?.()}>
            <div className="mode-card-tag">⭐ 主打模式・不用佔地盤・直接互打</div>
            <h2>⚔️ 大戰場互打</h2>
            <p>
              五大勢力同場混戰・活到最後！Invisible Mafia、主世界聯軍、地獄王國、PrinceZam 帝國、終界文明各帶 6 支隊伍，
              30 支隊伍在一張大六角戰場上直接互打，AI 之間也會互相廝殺。縮圈、空投補給、擊殺回血、閃電風暴，
              像 Unstable SMP 世界大戰一樣，活到最後的勢力獲勝！
            </p>
            <div className="mode-card-cta">選勢力，馬上開打 →</div>
          </button>

          <div className="welcome-mode-cards">
            <button className="hero-mode-card card-quick" onClick={() => handleSelectMode('quick')}>
              <div className="mode-card-tag">回合制・勢力對峙</div>
              <h2>快速遊戲模式</h2>
              <p>
                每回合 3 點行動點精打細算：徵兵、屯食物、修據點、外交控制靜滯核心、戰略計謀與六角格戰場、PvP決鬥與談判戰。本機單人對戰 2 AI；多人連線尚未開放。
              </p>
              <div className="mode-card-cta">進入選勢力與挑領隊 →</div>
            </button>

            <button className="hero-mode-card card-br" onClick={() => handleSelectMode('battle_royale')}>
              <div className="mode-card-tag">即時無等待・多人房間</div>
              <h2>大亂鬥模式</h2>
              <p>
                輸入 6 碼房間代碼同圖混戰（4～16 人／AI 補滿）！每 5 秒產出資源、即時行軍、自訂據點「自動防禦預案」、遇襲 10 秒手動接管、招募大廳與招募台。
              </p>
              <div className="mode-card-cta">建立／加入大亂鬥房間 →</div>
            </button>
          </div>
        </div>
      )}

      {/* ===== STEP 2: SETUP & PICK 5 GENERALS ===== */}
      {step === 'setup' && (
        <div className="setup-container">
          <div className="setup-card">
            <div className="setup-header">
              <div>
                <button className="btn-ghost btn-sm" onClick={() => setStep('welcome')}>
                  ← 返回歡迎畫面
                </button>
                <h2 style={{ margin: '6px 0 2px' }}>
                  {mode === 'quick' ? '快速遊戲模式｜勢力與領隊設定' : '大亂鬥模式｜房間與領隊設定'}
                </h2>
                <span className="subtitle">
                  先選擇所屬勢力，再從該勢力全體角色中挑選 <strong>5 名領隊</strong> 作為開局主力陣容
                </span>
              </div>
              <div className="selected-counter">
                已選領隊：<strong>{selectedGeneralIds.length} / 5</strong>
              </div>
            </div>

            {/* 1. Faction Selector */}
            <div className="setup-section">
              <div className="section-heading">
                一、選擇勢力（{mode === 'battle_royale' ? '共 92 位Unstable SMP知名角色' : '四勢力共 87 將，終界文明 5 將只在大亂鬥可選，總共 92 位'}）
              </div>
              <div className="faction-cards">
                {/* 快速遊戲維持五大勢力；終界文明只在大亂鬥選角出現 */}
                {(mode === 'battle_royale'
                  ? (['shu', 'wei', 'wu', 'qun', 'nanman'] as const)
                  : (['shu', 'wei', 'wu', 'qun'] as const)
                ).map((f) => {
                  const info = FACTION_DESC[f];
                  return (
                    <button
                      key={f}
                      className={`faction-card f-${f} ${playerFaction === f ? 'selected' : ''}`}
                      onClick={() => handleSwitchFaction(f)}
                    >
                      <div className="fc-top">
                        <strong>{info.name}</strong>
                        <span className="badge">{getFactionSeeds(f).length} 將</span>
                      </div>
                      <div className="fc-motto">{info.motto}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Pick 5 Generals from ENTIRE Faction Roster */}
            <div className="setup-section">
              <div className="row-between" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
                <div className="section-heading" style={{ marginBottom: 0 }}>
                  二、從「{FACTION_DESC[playerFaction].name}」全體角色挑選 5 名領隊（點擊選取／取消）
                </div>
                <div className="btn-wrap">
                  <input
                    placeholder="搜尋角色姓名或稱號…"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    style={{ width: 155 }}
                  />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'total' | 'wu' | 'zhi' | 'tong')}
                  >
                    <option value="total">依綜合實力</option>
                    <option value="wu">依PvP高低</option>
                    <option value="zhi">依計謀高低</option>
                    <option value="tong">依指揮高低</option>
                  </select>
                  <button
                    className="btn-secondary btn-sm"
                    onClick={() => setSelectedGeneralIds(RECOMMENDED_5[playerFaction])}
                  >
                    一鍵推薦 5 領隊
                  </button>
                  <button
                    className="btn-mini"
                    onClick={() => setSelectedGeneralIds([])}
                  >
                    清空
                  </button>
                </div>
              </div>

              <div className="general-draft-grid">
                {factionGenerals.map((g) => {
                  const picked = selectedGeneralIds.includes(g.id);
                  const disabled = !picked && selectedGeneralIds.length >= 5;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      disabled={disabled}
                      className={`draft-card tier-${g.priceTier} ${picked ? 'picked' : ''}`}
                      onClick={() => toggleGeneral(g.id)}
                    >
                      <div className="draft-top">
                        {/* 第五輪：選角色就有頭像 */}
                        <GeneralAvatar generalId={g.id} name={g.name} faction={g.faction} primaryStat={g.primaryStat} size={44} />
                        <div>
                          <strong className="draft-name">{g.name}</strong>
                          <span className="draft-title">{g.title}</span>
                        </div>
                        <span className={`tier-pill t-${g.priceTier}`}>
                          {picked ? '✓ 已選' : g.priceTier === 'legend' ? '知名角色' : g.priceTier === 'elite' ? '精銳' : '普通角色'}
                        </span>
                      </div>
                      <div className="draft-stats">
                        <span>武<b>{g.stats.wu}</b></span>
                        <span>統<b>{g.stats.tong}</b></span>
                        <span>智<b>{g.stats.zhi}</b></span>
                        <span>政<b>{g.stats.zheng}</b></span>
                        <span>魅<b>{g.stats.mei}</b></span>
                      </div>
                      <div className="draft-deed">🏅 {getGeneralDeed(g.id)}</div>
                      <div className="draft-strats">
                        {(g.defaultStratagems || []).slice(0, 3).map((sid) => (
                          <span key={sid} className="strat-chip">
                            {STRATAGEM_MAP[sid]?.name || sid}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Battle / Room Settings */}
            <div className="setup-section">
              <div className="section-heading">三、戰局規則與房間設定</div>
              <div className="lobby-grid">
                <div className="form-group">
                  <label>房間代碼（6 碼）</label>
                  <div className="row-inline">
                    <input
                      value={roomCode}
                      maxLength={6}
                      onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                      className="input-code"
                    />
                    <button className="btn-secondary" onClick={() => setRoomCode(generateRoomCode())}>
                      隨機產生
                    </button>
                  </div>
                </div>

                {mode === 'quick' ? (
                  <>
                    <div className="form-group">
                      <label>對戰人數</label>
                      <div className="hint-text">本機單人對戰 2 AI；多人連線尚未開放。</div>
                    </div>
                    <div className="form-group">
                      <label>戰略版圖</label>
                      <select
                        value={mapPreset}
                        onChange={(e) => setMapPreset(e.target.value as QuickMapPreset)}
                      >
                        <option value="standard_3k">標準勢力對峙圖（19 據點）</option>
                        <option value="river_naval">江河水戰圖（多水域與渡口）</option>
                        <option value="mountain_pass">山地關隘圖（五大關隘）</option>
                        <option value="full_13_provinces">全地圖完整大地圖（25 據點）</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>勝利條件</label>
                      <select
                        value={quickVictory}
                        onChange={(e) => setQuickVictory(e.target.value as QuickVictoryRule)}
                      >
                        <option value="unify">霸業統一（佔領全圖或消滅敵對勢力）</option>
                        <option value="capture_capital_12">12 回合內奪下靜滯核心城／Proton 監獄</option>
                        <option value="hold_8_turns">堅守主城 8 回合</option>
                        <option value="kill_30000">累計殲滅敵軍 30,000 兵</option>
                      </select>
                    </div>
                    <div className="form-group checkbox-row">
                      <label>
                        <input
                          type="checkbox"
                          checked={fairLevel10}
                          onChange={(e) => setFairLevel10(e.target.checked)}
                        />
                        公平競技（全員鎖定 Lv.10，開局即解鎖鐵階隊長與 T3 特種兵）
                      </label>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="form-group">
                      <label>房間人數上限（4～16 人）</label>
                      <input
                        type="number"
                        min={4}
                        max={16}
                        value={maxPlayers}
                        onChange={(e) =>
                          setMaxPlayers(Math.max(4, Math.min(16, Number(e.target.value))))
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>勝利條件</label>
                      <select
                        value={brVictory}
                        onChange={(e) => setBrVictory(e.target.value as BrVictoryRule)}
                      >
                        <option value="hold_capital_5m">佔領靜滯核心城／Proton 監獄並連續守住 5 分鐘</option>
                        <option value="score_30m">對局 30 分鐘依總積分結算第一</option>
                        <option value="last_survivor">最後存活者獲勝</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>連線伺服器（選填，留空即開 AI 房間）</label>
                      <input
                        placeholder="ws://localhost:8787"
                        value={wsUrl}
                        onChange={(e) => setWsUrl(e.target.value)}
                      />
                    </div>
                    <div className="form-group checkbox-row">
                      <label>
                        <input
                          type="checkbox"
                          checked={fillWithAi}
                          onChange={(e) => setFillWithAi(e.target.checked)}
                        />
                        以 AI 補滿剩餘席位
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={newbieProtection}
                          onChange={(e) => setNewbieProtection(e.target.checked)}
                        />
                        前 3 分鐘免戰保護期
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={bountyEnabled}
                          onChange={(e) => setBountyEnabled(e.target.checked)}
                        />
                        討伐懸賞（擊敗第一名軍資 +50%）
                      </label>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="setup-section">
              <div className="section-heading">四、加碼設定（難度／勢力戰役／劇情模式）</div>
              <div className="lobby-grid">
                <div className="form-group">
                  <label>AI 難度</label>
                  <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
                    {DIFFICULTIES.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}｜{d.desc}</option>
                    ))}
                  </select>
                </div>
                {mode === 'quick' && (
                  <div className="form-group">
                    <label>勢力戰役（選了直接用劇本開局）</label>
                    <select
                      value={scenarioId ?? ''}
                      onChange={(e) => {
                        const v = e.target.value as ScenarioId | '';
                        setScenarioId(v || null);
                        const sc = SCENARIOS.find((x) => x.id === v);
                        if (sc) setMapPreset(sc.mapPreset);
                      }}
                    >
                      <option value="">不用劇本（一般開局）</option>
                      {SCENARIOS.map((sc) => (
                        <option key={sc.id} value={sc.id}>{sc.name}（{sc.year}）｜{sc.objective}</option>
                      ))}
                    </select>
                    {scenarioId && (
                      <div className="hint-text">{SCENARIOS.find((x) => x.id === scenarioId)?.desc}</div>
                    )}
                    <label>
                      <input type="checkbox" checked={storyMode} onChange={(e) => setStoryMode(e.target.checked)} />
                      劇情模式（開局先看角色對話、做選擇，影響鑽石食物名聲士氣；共 {STORY_CHAPTERS.length} 章對應勢力戰役）
                    </label>
                  </div>
                )}
                <div className="form-group checkbox-row">
                  <label>
                    <input type="checkbox" checked={useCustomGeneral} onChange={(e) => setUseCustomGeneral(e.target.checked)} />
                    加入自創角色{loadCustomGeneral() ? `（${loadCustomGeneral()?.name}）` : '（尚未建立，先點上方編輯器）'}
                  </label>
                  <label>
                    <input type="checkbox" checked={useCustomMap} onChange={(e) => setUseCustomMap(e.target.checked)} />
                    使用自創地圖{loadCustomMap() ? `（${loadCustomMap()?.name}）` : '（尚未建立，先點上方編輯器）'}
                  </label>
                  <button className="btn-secondary btn-sm" onClick={() => setShowCustomEditor(true)}>
                    ✏️ 開啟自創角色／地圖編輯器
                  </button>
                  {customNotice && <div className="hint-text">{customNotice}</div>}
                </div>
              </div>
            </div>

            <button
              className="btn-imperial btn-launch"
              disabled={selectedGeneralIds.length === 0}
              onClick={handleLaunch}
            >
              挑領隊完畢・率領 {selectedGeneralIds.length} 名領隊出征（房間 {roomCode}）
            </button>
          </div>
        </div>
      )}

      {showCustomEditor && (
        <CustomEditor
          nodes={createMapNodes(mapPreset, false, playerFaction).map((n) => ({ id: n.id, name: n.name, owner: n.owner }))}
          onSaveGeneral={(input) => { saveCustomGeneral(input); setUseCustomGeneral(true); setCustomNotice(`已儲存自創角色 ${input.name}，開局會加入。`); }}
          onSaveMap={(input) => { saveCustomMap(input); setUseCustomMap(true); setCustomNotice(`已儲存自創地圖 ${input.name}，開局會套用據點歸屬。`); }}
          onClose={() => setShowCustomEditor(false)}
        />
      )}
      {/* 第四輪：新手教學 */}
      {showTutorial && <TutorialModal onClose={() => setShowTutorial(false)} />}
      {showHowTo && <HowToPlayModal onClose={() => setShowHowTo(false)} />}
      {showSettings && (
        <SettingsPanel
          settings={uiSettings}
          onChange={(next) => setUiSettings(applyUiSettings(saveUiSettings(next)))}
          onClose={() => setShowSettings(false)}
        />
      )}
      {showLeaderboard && (
        <div className="modal-overlay" onClick={() => setShowLeaderboard(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3>🏆 排行榜（本機）</h3><button className="btn-mini" onClick={() => setShowLeaderboard(false)}>關閉</button></div>
            {listLocalScores().length === 0 ? (
              <p className="hint-text">還沒有紀錄。打完一局（勝利或統一）就會記在這裡。雲端排行榜尚未設定（需先完成 Firebase 設定），目前只存本機。</p>
            ) : (
              <ol>{listLocalScores().map((e, i) => (<li key={i}>{e.name}｜{e.faction}｜{e.score} 分｜{e.cities} 城｜{e.turns} 回合</li>))}</ol>
            )}
            <p className="hint-text">雲端排行榜尚未設定，目前只存本機；設定 Firebase 後可上傳（見 FIREBASE_SETUP.md）。</p>
          </div>
        </div>
      )}

      {/* Stratagem Codex Modal */}
      {showStratagemCodex && (
        <div className="modal-overlay" onClick={() => setShowStratagemCodex(false)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📜 《Unstable SMP劇情》×《Unstable SMP志》完整計謀與攻伐總覽（共 {STRATAGEMS.length} 計）</h3>
              <button className="btn-mini" onClick={() => setShowStratagemCodex(false)}>
                關閉
              </button>
            </div>
            <div className="codex-grid">
              {STRATAGEMS.map((s) => (
                <div key={s.id} className="codex-item">
                  <div className="row-between">
                    <strong>{s.name}</strong>
                    <span className="badge">計謀≥{s.zhiThreshold}｜體{s.staminaCost}｜{s.scope === 'strategic' ? '大地圖' : '戰場'}</span>
                  </div>
                  <div className="hint-text" style={{ marginTop: 4 }}>{s.effectDesc}</div>
                  <div className="codex-sig">★ {s.signatureDesc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Future Quests Placeholder Modal（Google 登入按鈕已改為明確標示「尚未開放」的禁用按鈕，不再開預留視窗） */}
      {showFutureNotice && (
        <div className="modal-overlay" onClick={() => setShowFutureNotice(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📋 任務清單（預留模組）</h3>
              <button className="btn-mini" onClick={() => setShowFutureNotice(null)}>
                關閉
              </button>
            </div>
            <p style={{ lineHeight: 1.6, color: '#e2d6be' }}>
              此處已預留每日／每週任務清單面板。目前遊戲內已支援每位角色的「純數據挑戰任務」（累計攻據點 3 次、單挑勝 2 次、計謀命中 5 次、累計殲敵 5,000 兵），未來結合 Google 登入後將可領取跨局獎勵。
            </p>
            <div className="modal-footer">
              <button className="btn-primary" onClick={() => setShowFutureNotice(null)}>
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
