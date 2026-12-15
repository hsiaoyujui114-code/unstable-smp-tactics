// Unstable SMP 版不使用人物圖片，頭像一律用方塊風格 SVG fallback。
import { PORTRAIT_IMAGES } from './portraitImages';

export const PORTRAIT_GENERAL_IDS: ReadonlySet<string> = new Set();

export function hasPortrait(generalId: string): boolean {
  return PORTRAIT_GENERAL_IDS.has(generalId) && !!PORTRAIT_IMAGES[generalId];
}

export function portraitUrl(generalId: string): string {
  return PORTRAIT_IMAGES[generalId] || '';
}
