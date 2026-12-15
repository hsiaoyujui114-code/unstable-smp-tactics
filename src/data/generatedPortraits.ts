// Unstable SMP 版不使用繪製人物圖：頭像改用方塊風格 SVG（名字縮寫＋勢力色）。
export const GENERATED_PORTRAIT_NOTE = '方塊風格頭像（名字縮寫＋勢力色）';
export const GENERATED_PORTRAITS: Record<string, string> = {};
export const GENERATED_PORTRAIT_IDS: readonly string[] = [];
export function hasGeneratedPortrait(generalId: string): boolean {
  return generalId in GENERATED_PORTRAITS;
}
