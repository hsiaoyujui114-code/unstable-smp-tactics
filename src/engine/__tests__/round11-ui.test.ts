// 回歸測試：方塊風頭像＋畫面設定＋特效/手機 CSS。
import { describe, expect, it } from 'vitest';
// @ts-ignore 專案沒裝 @types/node，測試在 vitest 的 node 環境跑
import { readFileSync } from 'node:fs';
// @ts-ignore 同上
import { fileURLToPath } from 'node:url';
// @ts-ignore 同上
import { dirname, join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GENERAL_SEEDS } from '../../data/generals';
import {
  GENERATED_PORTRAITS,
  GENERATED_PORTRAIT_IDS,
  GENERATED_PORTRAIT_NOTE,
  hasGeneratedPortrait,
} from '../../data/generatedPortraits';
import { SettingsPanel } from '../../components/SettingsPanel';
import {
  applyUiSettings,
  DEFAULT_UI_SETTINGS,
  loadUiSettings,
  normalizeUiSettings,
  saveUiSettings,
  UI_SETTINGS_STORAGE_KEY,
  type UiSettingsStorage,
} from '../../utils/uiSettings';

const here = dirname(fileURLToPath(import.meta.url));
const readSrc = (rel: string) => readFileSync(join(here, rel), 'utf8');

// 抽查的 18 位角色（id 已核對 generals.ts）
const EXPECTED_18: Record<string, string> = {
  lejin: '鐵階先登成員',
  lidian: '鐵階巡邏成員',
  chengyu: '金階埋伏策劃者',
  haozhao: '金階要塞守衛指揮',
  manchong: '鐵階防線成員',
  huangyueying: '紅石機關師',
  lingtong: '地獄護衛騎士',
  xusheng: '地獄要塞守衛指揮',
  chengpu: '地獄老臣',
  handang: '地獄弓箭隊長',
  zhuhuan: '地獄守衛隊長',
  huaxiong: '帝國先鋒騎士',
  gaoshun: '帝國盾牆統領',
  jiling: '帝國三叉戟騎士',
  zhurong: 'Prismarina',
  mengyou: '終界副官',
  wutugu: '終界重裝守衛',
  xuyou: '帝國情報官',
};

describe('方塊風頭像：不用人物圖片，名字縮寫＋勢力色', () => {
  it('繪製頭像表為空，18 位角色姓名對得上 generals.ts', () => {
    expect(Object.keys(GENERATED_PORTRAITS)).toEqual([]);
    expect([...GENERATED_PORTRAIT_IDS]).toEqual([]);
    for (const [id, name] of Object.entries(EXPECTED_18)) {
      const seed = GENERAL_SEEDS.find((g) => g.id === id);
      expect(seed, id).toBeTruthy();
      expect(seed!.name).toBe(name);
      expect(hasGeneratedPortrait(id)).toBe(false);
    }
    expect(hasGeneratedPortrait('caocao')).toBe(false);
  });

  it('來源標示為方塊風格頭像，不外連任何圖片', () => {
    expect(GENERATED_PORTRAIT_NOTE).toBe('方塊風格頭像（名字縮寫＋勢力色）');
    const avatar = readSrc('../../components/GeneralAvatar.tsx');
    expect(avatar).not.toContain('http');
    expect(avatar).not.toContain('<img');
    expect(avatar).not.toContain('data:image');
  });

  it('18 位不在人物圖片清單內（清單為空）', () => {
    const portraitsTs = readSrc('../../data/portraits.ts');
    for (const id of Object.keys(EXPECTED_18)) {
      expect(portraitsTs).not.toContain(`'${id}',`);
    }
  });

  it('GeneralAvatar 用方塊風 SVG：方頭＋名字縮寫＋勢力色', () => {
    const avatar = readSrc('../../components/GeneralAvatar.tsx');
    expect(avatar).toContain('viewBox="0 0 64 64"');
    expect(avatar).toContain('initials');
    expect(avatar).toContain('FACTION_AVATAR_COLORS');
    expect(avatar).not.toContain('hasPortrait');
    expect(avatar).not.toContain('GENERATED_PORTRAITS');
  });
});

function fakeStorage(initial: Record<string, string> = {}): UiSettingsStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe('uiSettings：預設與夾值防呆', () => {
  it('預設值：字體 1、速度 1、不跳過、自己打', () => {
    expect(DEFAULT_UI_SETTINGS).toEqual({
      fontScale: 1,
      battleSpeed: 1,
      skipAnimations: false,
      autoBattle: 'manual',
    });
    expect(loadUiSettings(fakeStorage())).toEqual(DEFAULT_UI_SETTINGS);
    expect(loadUiSettings(null)).toEqual(DEFAULT_UI_SETTINGS);
    expect(normalizeUiSettings(null)).toEqual(DEFAULT_UI_SETTINGS);
    expect(normalizeUiSettings('壞資料')).toEqual(DEFAULT_UI_SETTINGS);
  });

  it('超出範圍夾回合法值，接近的貼到最接近選項', () => {
    expect(normalizeUiSettings({ fontScale: 99 }).fontScale).toBe(1.3);
    expect(normalizeUiSettings({ fontScale: 0.1 }).fontScale).toBe(0.9);
    expect(normalizeUiSettings({ fontScale: 1.1 }).fontScale).toBe(1.15);
    expect(normalizeUiSettings({ fontScale: '很大' }).fontScale).toBe(1);
    expect(normalizeUiSettings({ battleSpeed: 99 }).battleSpeed).toBe(4);
    expect(normalizeUiSettings({ battleSpeed: 0 }).battleSpeed).toBe(1);
    expect(normalizeUiSettings({ battleSpeed: 3 }).battleSpeed).toBe(2); // 平手選較小
    expect(normalizeUiSettings({ battleSpeed: Number.NaN }).battleSpeed).toBe(1);
  });

  it('開關與自動戰鬥只接受合法值', () => {
    expect(normalizeUiSettings({ skipAnimations: true }).skipAnimations).toBe(true);
    expect(normalizeUiSettings({ skipAnimations: 'yes' }).skipAnimations).toBe(false);
    expect(normalizeUiSettings({ autoBattle: 'auto' }).autoBattle).toBe('auto');
    expect(normalizeUiSettings({ autoBattle: '全自動' }).autoBattle).toBe('manual');
  });

  it('存讀往返用 unstable-smp-tactics-ui-settings，壞 JSON 回預設，存失敗不丟錯', () => {
    const storage = fakeStorage();
    const saved = saveUiSettings(
      { fontScale: 1.3, battleSpeed: 4, skipAnimations: true, autoBattle: 'auto' },
      storage,
    );
    expect(saved).toEqual({ fontScale: 1.3, battleSpeed: 4, skipAnimations: true, autoBattle: 'auto' });
    expect(storage.data[UI_SETTINGS_STORAGE_KEY]).toBe(JSON.stringify(saved));
    expect(loadUiSettings(storage)).toEqual(saved);

    const corrupt = fakeStorage({ [UI_SETTINGS_STORAGE_KEY]: '{不是JSON' });
    expect(loadUiSettings(corrupt)).toEqual(DEFAULT_UI_SETTINGS);

    const throwing: UiSettingsStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadUiSettings(throwing)).toEqual(DEFAULT_UI_SETTINGS);
    expect(saveUiSettings({ fontScale: 0.9 }, throwing).fontScale).toBe(0.9);
  });

  it('applyUiSettings 設 CSS 變數與 data 屬性', () => {
    const vars: Record<string, string> = {};
    const root = {
      style: { setProperty: (k: string, v: string) => void (vars[k] = v) },
      dataset: {} as Record<string, string>,
    };
    const applied = applyUiSettings(
      { fontScale: 1.15, battleSpeed: 2, skipAnimations: true, autoBattle: 'auto' },
      root as unknown as HTMLElement,
    );
    expect(applied.fontScale).toBe(1.15);
    expect(vars['--font-scale']).toBe('1.15');
    expect(vars['--battle-speed']).toBe('2');
    expect(root.dataset).toEqual({
      fontScale: '1.15',
      battleSpeed: '2',
      skipAnimations: 'true',
      autoBattle: 'auto',
    });
  });
});

describe('SettingsPanel 與 CSS', () => {
  it('面板有四個設定，文字小學生看得懂', () => {
    const html = renderToStaticMarkup(
      React.createElement(SettingsPanel, {
        settings: DEFAULT_UI_SETTINGS,
        onChange: () => {},
        onClose: () => {},
      }),
    );
    for (const text of ['遊戲設定', '字體大小', '剛剛好', '戰鬥速度', '快 4 倍', '跳過動畫', '自動戰鬥', '我自己打', '電腦幫我打']) {
      expect(html).toContain(text);
    }
    expect(html).toContain('aria-pressed="true"');
  });

  it('styles.css 有三種特效、字體倍率、減少動畫與手機觸控', () => {
    const css = readSrc('../../styles.css');
    for (const cls of ['.fx-combined', '.fx-stratagem', '.fx-breach']) {
      expect(css).toContain(cls);
    }
    expect(css).toContain('@keyframes fx-combined-shake');
    expect(css).toContain('@keyframes fx-stratagem-mist');
    expect(css).toContain('@keyframes fx-breach-crack');
    expect(css).toContain('calc(13px * var(--font-scale, 1))');
    expect(css).toContain("html[data-skip-animations='true']");
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('max-width: calc(100vw - 16px)');
  });
});
