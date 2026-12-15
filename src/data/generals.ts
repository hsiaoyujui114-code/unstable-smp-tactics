import { FactionId, General, GeneralStats } from '../types/game';
import { canLearnStratagem, getMaxStratagemSlots, STRATAGEMS } from './stratagems';

export interface GeneralSeed {
  id: string;
  name: string;
  title: string;
  faction: Exclude<FactionId, 'neutral'>;
  primaryStat: keyof GeneralStats;
  stats: GeneralStats;
  isStarter?: boolean;
  priceTier: 'common' | 'elite' | 'legend';
  defaultStratagems?: string[];
}

export const GENERAL_SEEDS: GeneralSeed[] = [
  // ===================== Invisible Mafia（隱形黑手黨）(24名) =====================
  { id: 'caocao', name: 'Ashswagg', title: 'Invisible Mafia 首領', faction: 'wei', primaryStat: 'tong', stats: { wu: 78, tong: 96, zhi: 92, zheng: 95, mei: 96 }, priceTier: 'legend', defaultStratagems: ['cut_supply', 'loot_in_fire', 'escape_gold', 'reverse_host'] },
  { id: 'simayi', name: '鑽石階副首領', title: '幕後謀劃者', faction: 'wei', primaryStat: 'zhi', stats: { wu: 66, tong: 94, zhi: 97, zheng: 92, mei: 84 }, priceTier: 'legend', defaultStratagems: ['wait_at_ease', 'confuse', 'borrow_path', 'empty_fort'] },
  { id: 'guojia', name: '鑽石階謀士', title: '隱形智囊', faction: 'wei', primaryStat: 'zhi', stats: { wu: 38, tong: 74, zhi: 96, zheng: 85, mei: 88 }, priceTier: 'legend', defaultStratagems: ['confuse', 'ten_ambush', 'fire', 'sow_discord'] },
  { id: 'xunyu', name: '鑽石階總管', title: 'Mafia 後勤總管', faction: 'wei', primaryStat: 'zheng', stats: { wu: 42, tong: 70, zhi: 94, zheng: 98, mei: 92 }, priceTier: 'legend', defaultStratagems: ['false_report', 'drive_tiger', 'confuse', 'slow'] },
  { id: 'xunyou', name: '金階謀士', title: '珍珠靜滯策劃者', faction: 'wei', primaryStat: 'zhi', stats: { wu: 45, tong: 78, zhi: 94, zheng: 88, mei: 80 }, priceTier: 'legend', defaultStratagems: ['water_attack', 'false_report', 'fire', 'confuse'] },
  { id: 'zhangliao', name: '鑽石階守衛長', title: 'Mafia City 守衛長', faction: 'wei', primaryStat: 'tong', stats: { wu: 92, tong: 93, zhi: 78, zheng: 68, mei: 84 }, priceTier: 'legend', defaultStratagems: ['night_raid', 'ambush'] },
  { id: 'xiahoudun', name: '金階突擊隊長', title: '獨眼鑽石階統帥', faction: 'wei', primaryStat: 'wu', stats: { wu: 91, tong: 88, zhi: 64, zheng: 72, mei: 82 }, priceTier: 'elite', defaultStratagems: ['back_to_water', 'taunt'] },
  { id: 'xiahouyuan', name: '金階神射隊長', title: '疾行弓手', faction: 'wei', primaryStat: 'wu', stats: { wu: 91, tong: 86, zhi: 64, zheng: 56, mei: 75 }, priceTier: 'elite', defaultStratagems: ['ambush', 'arrow_rain'] },
  { id: 'dianwei', name: '鑽石階近衛', title: '首領近衛', faction: 'wei', primaryStat: 'wu', stats: { wu: 96, tong: 74, zhi: 40, zheng: 32, mei: 65 }, priceTier: 'legend', defaultStratagems: ['back_to_water'] },
  { id: 'xuchu', name: '鑽石階重裝守衛', title: 'Mafia 重錘守衛', faction: 'wei', primaryStat: 'wu', stats: { wu: 96, tong: 76, zhi: 42, zheng: 34, mei: 68 }, priceTier: 'legend', defaultStratagems: ['taunt'] },
  { id: 'caoren', name: '鑽石階防線指揮', title: '鐵壁防線', faction: 'wei', primaryStat: 'tong', stats: { wu: 86, tong: 92, zhi: 74, zheng: 68, mei: 78 }, priceTier: 'legend', defaultStratagems: ['eight_gates', 'slow'] },
  { id: 'xuhuang', name: '金階破陣隊長', title: '穩重破陣手', faction: 'wei', primaryStat: 'wu', stats: { wu: 90, tong: 89, zhi: 72, zheng: 60, mei: 75 }, priceTier: 'elite', defaultStratagems: ['ambush', 'slow'] },
  { id: 'zhanghe', name: '金階機動隊長', title: '巧變機動手', faction: 'wei', primaryStat: 'tong', stats: { wu: 89, tong: 89, zhi: 76, zheng: 65, mei: 76 }, priceTier: 'elite', defaultStratagems: ['ambush', 'lure_tiger'] },
  { id: 'yujin', name: '鐵階紀律隊長', title: '紀律嚴明', faction: 'wei', primaryStat: 'tong', stats: { wu: 80, tong: 86, zhi: 70, zheng: 66, mei: 62 }, priceTier: 'common', defaultStratagems: ['slow', 'wait_at_ease'] },
  { id: 'lejin', name: '鐵階先登成員', title: '先登勇士', faction: 'wei', primaryStat: 'wu', stats: { wu: 84, tong: 82, zhi: 60, zheng: 55, mei: 70 }, isStarter: true, priceTier: 'common', defaultStratagems: ['taunt', 'ambush'] },
  { id: 'caohong', name: '鐵階護衛成員', title: '忠誠護衛', faction: 'wei', primaryStat: 'wu', stats: { wu: 81, tong: 78, zhi: 58, zheng: 54, mei: 68 }, isStarter: true, priceTier: 'common', defaultStratagems: ['taunt'] },
  { id: 'lidian', name: '鐵階巡邏成員', title: '冷靜巡邏手', faction: 'wei', primaryStat: 'tong', stats: { wu: 77, tong: 80, zhi: 76, zheng: 70, mei: 74 }, isStarter: true, priceTier: 'common', defaultStratagems: ['slow', 'confuse'] },
  { id: 'chengyu', name: '金階埋伏策劃者', title: '埋伏專家', faction: 'wei', primaryStat: 'zhi', stats: { wu: 56, tong: 78, zhi: 90, zheng: 82, mei: 66 }, priceTier: 'elite', defaultStratagems: ['ten_ambush', 'ambush', 'fire', 'confuse'] },
  { id: 'haozhao', name: '金階要塞守衛指揮', title: '要塞鐵壁', faction: 'wei', primaryStat: 'tong', stats: { wu: 80, tong: 89, zhi: 78, zheng: 72, mei: 76 }, priceTier: 'elite', defaultStratagems: ['slow', 'rockfall'] },
  { id: 'dengai', name: '鑽石階潛入指揮', title: '潛入專家', faction: 'wei', primaryStat: 'tong', stats: { wu: 86, tong: 93, zhi: 92, zheng: 84, mei: 74 }, priceTier: 'legend', defaultStratagems: ['secret_chencang', 'rockfall', 'ambush', 'slow'] },
  { id: 'pangde', name: '金階決鬥隊長', title: '決鬥好手', faction: 'wei', primaryStat: 'wu', stats: { wu: 93, tong: 84, zhi: 60, zheng: 48, mei: 72 }, priceTier: 'elite', defaultStratagems: ['back_to_water', 'arrow_rain'] },
  { id: 'caozhang', name: '金階突襲隊長', title: '突襲好手', faction: 'wei', primaryStat: 'wu', stats: { wu: 90, tong: 82, zhi: 55, zheng: 48, mei: 74 }, priceTier: 'elite', defaultStratagems: ['goad_morale'] },
  { id: 'manchong', name: '鐵階防線成員', title: '防線老手', faction: 'wei', primaryStat: 'zheng', stats: { wu: 68, tong: 84, zhi: 84, zheng: 86, mei: 74 }, priceTier: 'common', defaultStratagems: ['wait_at_ease', 'fire', 'slow'] },
  { id: 'zhonghui', name: '金階情報策劃者', title: '情報策劃者', faction: 'wei', primaryStat: 'zhi', stats: { wu: 62, tong: 82, zhi: 91, zheng: 84, mei: 70 }, priceTier: 'elite', defaultStratagems: ['sow_discord', 'confuse', 'fire', 'false_report'] },

  // ===================== 主世界聯軍 (23名) =====================
  { id: 'liubei', name: 'ParrotX2', title: '主世界聯軍領袖', faction: 'shu', primaryStat: 'mei', stats: { wu: 76, tong: 84, zhi: 78, zheng: 82, mei: 99 }, priceTier: 'legend', defaultStratagems: ['goad_morale', 'reverse_host'] },
  { id: 'guanyu', name: 'Wemmbu', title: '隱形騎士', faction: 'shu', primaryStat: 'wu', stats: { wu: 97, tong: 95, zhi: 85, zheng: 68, mei: 93 }, priceTier: 'legend', defaultStratagems: ['water_attack', 'taunt', 'ambush'] },
  { id: 'zhangfei', name: 'FlameFrags', title: '火焰戰士', faction: 'shu', primaryStat: 'wu', stats: { wu: 98, tong: 88, zhi: 45, zheng: 38, mei: 75 }, priceTier: 'legend', defaultStratagems: ['taunt'] },
  { id: 'zhaoyun', name: 'LettuceK', title: 'LAW 執法者', faction: 'shu', primaryStat: 'wu', stats: { wu: 96, tong: 92, zhi: 78, zheng: 68, mei: 88 }, priceTier: 'legend', defaultStratagems: ['escape_gold', 'ambush'] },
  { id: 'machao', name: 'Saparata', title: '主世界之王', faction: 'shu', primaryStat: 'wu', stats: { wu: 96, tong: 88, zhi: 54, zheng: 45, mei: 82 }, priceTier: 'legend', defaultStratagems: ['goad_morale'] },
  { id: 'huangzhong', name: 'eggchan', title: '內部消息傳播者', faction: 'shu', primaryStat: 'wu', stats: { wu: 94, tong: 86, zhi: 64, zheng: 52, mei: 78 }, priceTier: 'legend', defaultStratagems: ['arrow_rain', 'ambush'] },
  { id: 'zhugeliang', name: 'Wifies', title: '聯軍謀略家', faction: 'shu', primaryStat: 'zhi', stats: { wu: 42, tong: 93, zhi: 100, zheng: 96, mei: 94 }, priceTier: 'legend', defaultStratagems: ['empty_fort', 'east_wind', 'borrow_arrows', 'attack_heart'] },
  { id: 'pangtong', name: 'FerreMC', title: '聯軍策劃者', faction: 'shu', primaryStat: 'zhi', stats: { wu: 44, tong: 78, zhi: 96, zheng: 84, mei: 72 }, priceTier: 'legend', defaultStratagems: ['chain', 'besiege_wei', 'fire', 'confuse'] },
  { id: 'fazheng', name: 'MinuteTech', title: '紅石工程師', faction: 'shu', primaryStat: 'zhi', stats: { wu: 50, tong: 82, zhi: 95, zheng: 82, mei: 74 }, priceTier: 'legend', defaultStratagems: ['lure_tiger', 'confuse', 'fire', 'ambush'] },
  { id: 'jiangwei', name: 'Leo', title: '聯軍新銳', faction: 'shu', primaryStat: 'tong', stats: { wu: 90, tong: 91, zhi: 90, zheng: 74, mei: 82 }, priceTier: 'legend', defaultStratagems: ['ambush', 'rockfall', 'fire', 'confuse'] },
  { id: 'weiyan', name: '主世界突擊隊長', title: '奇襲好手', faction: 'shu', primaryStat: 'wu', stats: { wu: 92, tong: 86, zhi: 72, zheng: 52, mei: 62 }, priceTier: 'elite', defaultStratagems: ['night_raid', 'ambush'] },
  { id: 'xushu', name: '聯軍參謀', title: '冷靜參謀', faction: 'shu', primaryStat: 'zhi', stats: { wu: 72, tong: 82, zhi: 92, zheng: 80, mei: 84 }, priceTier: 'elite', defaultStratagems: ['eight_gates', 'besiege_wei', 'confuse', 'fire'] },
  { id: 'huangyueying', name: '紅石機關師', title: '機關巧手', faction: 'shu', primaryStat: 'zhi', stats: { wu: 46, tong: 76, zhi: 92, zheng: 86, mei: 82 }, priceTier: 'elite', defaultStratagems: ['fire', 'rockfall', 'confuse', 'slow'] },
  { id: 'wangping', name: 'Newtopia 守衛指揮', title: '守據點磐石', faction: 'shu', primaryStat: 'tong', stats: { wu: 82, tong: 87, zhi: 76, zheng: 66, mei: 75 }, priceTier: 'elite', defaultStratagems: ['rockfall', 'slow'] },
  { id: 'guanping', name: 'Newtopia 騎士', title: '聯軍騎士', faction: 'shu', primaryStat: 'wu', stats: { wu: 85, tong: 82, zhi: 68, zheng: 62, mei: 78 }, priceTier: 'common', defaultStratagems: ['taunt', 'ambush'] },
  { id: 'zhoucang', name: '主世界重裝士兵', title: '重裝先鋒', faction: 'shu', primaryStat: 'wu', stats: { wu: 83, tong: 72, zhi: 48, zheng: 40, mei: 66 }, isStarter: true, priceTier: 'common', defaultStratagems: ['taunt'] },
  { id: 'guanxing', name: '主世界先鋒士兵', title: '年輕先鋒', faction: 'shu', primaryStat: 'wu', stats: { wu: 86, tong: 80, zhi: 66, zheng: 60, mei: 76 }, priceTier: 'common', defaultStratagems: ['ambush', 'goad_morale'] },
  { id: 'zhangbao', name: '主世界三叉戟隊長', title: '三叉戟好手', faction: 'shu', primaryStat: 'wu', stats: { wu: 87, tong: 78, zhi: 52, zheng: 45, mei: 72 }, priceTier: 'common', defaultStratagems: ['taunt'] },
  { id: 'madai', name: '主世界偵察兵', title: '帝國邊境隱形藥水伏擊', faction: 'shu', primaryStat: 'wu', stats: { wu: 85, tong: 81, zhi: 65, zheng: 55, mei: 74 }, priceTier: 'common', defaultStratagems: ['ambush', 'arrow_rain'] },
  { id: 'masu', name: '聯軍書記官', title: '攻心書記', faction: 'shu', primaryStat: 'zhi', stats: { wu: 58, tong: 72, zhi: 86, zheng: 78, mei: 72 }, priceTier: 'common', defaultStratagems: ['attack_heart', 'rockfall', 'confuse'] },
  { id: 'liaohua', name: '主世界老兵', title: '經驗老兵', faction: 'shu', primaryStat: 'tong', stats: { wu: 78, tong: 80, zhi: 66, zheng: 60, mei: 74 }, priceTier: 'common', defaultStratagems: ['slow', 'escape_gold'] },
  { id: 'mizhu', name: 'Merchant City 商人', title: '聯軍資助者', faction: 'shu', primaryStat: 'zheng', stats: { wu: 36, tong: 54, zhi: 72, zheng: 85, mei: 82 }, isStarter: true, priceTier: 'common', defaultStratagems: ['wait_at_ease', 'slow'] },
  { id: 'jianyong', name: '聯軍外交使者', title: '能言善道', faction: 'shu', primaryStat: 'mei', stats: { wu: 42, tong: 56, zhi: 74, zheng: 78, mei: 80 }, isStarter: true, priceTier: 'common', defaultStratagems: ['confuse', 'slow'] },

  // ===================== 地獄王國 (21名) =====================
  { id: 'sunquan', name: 'ClownPierce', title: '地獄之王', faction: 'wu', primaryStat: 'mei', stats: { wu: 72, tong: 85, zhi: 82, zheng: 90, mei: 94 }, priceTier: 'legend', defaultStratagems: ['goad_morale', 'fire', 'confuse'] },
  { id: 'sunce', name: '地獄先鋒統帥', title: '地獄王國小霸王', faction: 'wu', primaryStat: 'wu', stats: { wu: 95, tong: 91, zhi: 74, zheng: 70, mei: 92 }, priceTier: 'legend', defaultStratagems: ['goad_morale', 'night_raid'] },
  { id: 'sunjian', name: '地獄老將統帥', title: '地獄王國猛虎', faction: 'wu', primaryStat: 'wu', stats: { wu: 93, tong: 92, zhi: 76, zheng: 74, mei: 90 }, priceTier: 'legend', defaultStratagems: ['goad_morale', 'back_to_water'] },
  { id: 'zhouyu', name: '地獄大謀士', title: '地獄智囊', faction: 'wu', primaryStat: 'zhi', stats: { wu: 76, tong: 95, zhi: 96, zheng: 86, mei: 95 }, priceTier: 'legend', defaultStratagems: ['fire', 'fire_camps', 'water_attack', 'east_wind'] },
  { id: 'luxun', name: '地獄火攻策劃者', title: '火攻專家', faction: 'wu', primaryStat: 'zhi', stats: { wu: 70, tong: 94, zhi: 95, zheng: 88, mei: 88 }, priceTier: 'legend', defaultStratagems: ['fire_camps', 'fire', 'wait_at_ease', 'confuse'] },
  { id: 'lumeng', name: '地獄潛入指揮', title: '潛入指揮', faction: 'wu', primaryStat: 'tong', stats: { wu: 84, tong: 92, zhi: 89, zheng: 78, mei: 82 }, priceTier: 'legend', defaultStratagems: ['feint_east', 'borrow_path', 'ambush'] },
  { id: 'lusu', name: '地獄外交官', title: '外交謀士', faction: 'wu', primaryStat: 'zheng', stats: { wu: 56, tong: 82, zhi: 92, zheng: 93, mei: 92 }, priceTier: 'legend', defaultStratagems: ['borrow_arrows', 'attack_heart', 'confuse', 'fire'] },
  { id: 'taishici', name: '地獄神射手', title: '神射手', faction: 'wu', primaryStat: 'wu', stats: { wu: 94, tong: 86, zhi: 70, zheng: 60, mei: 82 }, priceTier: 'legend', defaultStratagems: ['arrow_rain', 'ambush'] },
  { id: 'ganning', name: '地獄夜襲隊長', title: '夜襲好手', faction: 'wu', primaryStat: 'wu', stats: { wu: 94, tong: 88, zhi: 74, zheng: 52, mei: 78 }, priceTier: 'legend', defaultStratagems: ['night_raid', 'loot_in_fire'] },
  { id: 'zhoutai', name: '地獄近衛隊長', title: '不屈近衛', faction: 'wu', primaryStat: 'wu', stats: { wu: 91, tong: 84, zhi: 54, zheng: 46, mei: 74 }, priceTier: 'elite', defaultStratagems: ['back_to_water'] },
  { id: 'huanggai', name: '地獄老將', title: '經驗老將', faction: 'wu', primaryStat: 'wu', stats: { wu: 86, tong: 84, zhi: 76, zheng: 64, mei: 80 }, priceTier: 'elite', defaultStratagems: ['bitter_flesh', 'fire'] },
  { id: 'lingtong', name: '地獄護衛騎士', title: '護衛騎士', faction: 'wu', primaryStat: 'wu', stats: { wu: 89, tong: 82, zhi: 64, zheng: 56, mei: 76 }, priceTier: 'elite', defaultStratagems: ['ambush', 'goad_morale'] },
  { id: 'xusheng', name: '地獄要塞守衛指揮', title: '要塞守衛', faction: 'wu', primaryStat: 'tong', stats: { wu: 83, tong: 87, zhi: 80, zheng: 68, mei: 74 }, priceTier: 'elite', defaultStratagems: ['false_report', 'fire', 'slow'] },
  { id: 'dingfeng', name: '地獄雪地突擊隊長', title: '雪地突擊手', faction: 'wu', primaryStat: 'wu', stats: { wu: 86, tong: 84, zhi: 74, zheng: 62, mei: 72 }, priceTier: 'elite', defaultStratagems: ['night_raid', 'ambush'] },
  { id: 'lukang', name: '地獄防線統帥', title: '地獄王國最後知名角色', faction: 'wu', primaryStat: 'tong', stats: { wu: 74, tong: 92, zhi: 90, zheng: 84, mei: 86 }, priceTier: 'legend', defaultStratagems: ['lure_tiger', 'fire', 'wait_at_ease', 'confuse'] },
  { id: 'chengpu', name: '地獄老臣', title: '資深老臣', faction: 'wu', primaryStat: 'tong', stats: { wu: 82, tong: 85, zhi: 72, zheng: 68, mei: 78 }, isStarter: true, priceTier: 'common', defaultStratagems: ['slow', 'fire'] },
  { id: 'handang', name: '地獄弓箭隊長', title: '弓箭隊長', faction: 'wu', primaryStat: 'wu', stats: { wu: 84, tong: 80, zhi: 58, zheng: 52, mei: 70 }, isStarter: true, priceTier: 'common', defaultStratagems: ['arrow_rain'] },
  { id: 'zhuhuan', name: '地獄守衛隊長', title: '守衛隊長', faction: 'wu', primaryStat: 'tong', stats: { wu: 83, tong: 84, zhi: 74, zheng: 64, mei: 70 }, isStarter: true, priceTier: 'common', defaultStratagems: ['ambush', 'fire'] },
  { id: 'zhangzhao', name: '地獄據點經營官', title: '據點經營重臣', faction: 'wu', primaryStat: 'zheng', stats: { wu: 30, tong: 50, zhi: 84, zheng: 96, mei: 82 }, priceTier: 'elite', defaultStratagems: ['wait_at_ease', 'confuse', 'slow'] },
  { id: 'xiaoqiao', name: '馬戲團小鎮使者', title: '小鎮使者', faction: 'wu', primaryStat: 'mei', stats: { wu: 34, tong: 46, zhi: 80, zheng: 68, mei: 96 }, priceTier: 'elite', defaultStratagems: ['beauty_trap', 'goad_morale', 'confuse'] },
  { id: 'daqiao', name: '馬戲團小鎮總管', title: '小鎮總管', faction: 'wu', primaryStat: 'mei', stats: { wu: 32, tong: 48, zhi: 78, zheng: 72, mei: 96 }, priceTier: 'elite', defaultStratagems: ['beauty_trap', 'slow'] },

  // ===================== PrinceZam 帝國／終界文明 (24名) =====================
  { id: 'lvbu', name: 'Mapicc', title: '帝國最強戰士', faction: 'qun', primaryStat: 'wu', stats: { wu: 100, tong: 90, zhi: 35, zheng: 25, mei: 55 }, priceTier: 'legend', defaultStratagems: ['back_to_water'] },
  { id: 'diaochan', name: 'Reina', title: '帝國使者', faction: 'qun', primaryStat: 'mei', stats: { wu: 32, tong: 45, zhi: 86, zheng: 70, mei: 100 }, priceTier: 'legend', defaultStratagems: ['beauty_trap', 'sow_discord', 'confuse'] },
  { id: 'jiaxu', name: '帝國謀士', title: '毒計謀士', faction: 'qun', primaryStat: 'zhi', stats: { wu: 48, tong: 84, zhi: 96, zheng: 84, mei: 62 }, priceTier: 'legend', defaultStratagems: ['sow_discord', 'poison_mist', 'confuse', 'ten_ambush'] },
  { id: 'zhangjiao', name: '帝國演說者', title: '號召演說者', faction: 'qun', primaryStat: 'mei', stats: { wu: 52, tong: 82, zhi: 92, zheng: 74, mei: 94 }, priceTier: 'legend', defaultStratagems: ['thunder_sky', 'east_wind', 'confuse', 'fire'] },
  { id: 'yuanshao', name: 'PrinceZam', title: '帝國皇帝', faction: 'qun', primaryStat: 'mei', stats: { wu: 70, tong: 84, zhi: 72, zheng: 80, mei: 90 }, priceTier: 'elite', defaultStratagems: ['goad_morale', 'slow'] },
  { id: 'yanliang', name: '帝國重裝騎士長', title: '帝國領地上將', faction: 'qun', primaryStat: 'wu', stats: { wu: 94, tong: 82, zhi: 48, zheng: 40, mei: 68 }, priceTier: 'legend', defaultStratagems: ['back_to_water'] },
  { id: 'wenchou', name: '帝國騎士長', title: '帝國領地知名角色', faction: 'qun', primaryStat: 'wu', stats: { wu: 93, tong: 80, zhi: 50, zheng: 42, mei: 68 }, priceTier: 'legend', defaultStratagems: ['arrow_rain'] },
  { id: 'dongzhuo', name: '帝國重臣', title: '帝國邊境魔王', faction: 'qun', primaryStat: 'wu', stats: { wu: 86, tong: 82, zhi: 68, zheng: 40, mei: 35 }, priceTier: 'elite', defaultStratagems: ['loot_in_fire', 'taunt'] },
  { id: 'huaxiong', name: '帝國先鋒騎士', title: '先鋒騎士', faction: 'qun', primaryStat: 'wu', stats: { wu: 91, tong: 80, zhi: 52, zheng: 38, mei: 62 }, priceTier: 'elite', defaultStratagems: ['taunt'] },
  { id: 'chengong', name: '帝國參謀', title: '帝國智囊', faction: 'qun', primaryStat: 'zhi', stats: { wu: 52, tong: 78, zhi: 90, zheng: 82, mei: 76 }, priceTier: 'elite', defaultStratagems: ['drive_tiger', 'fire', 'confuse', 'slow'] },
  { id: 'gaoshun', name: '帝國盾牆統領', title: '盾牆統領', faction: 'qun', primaryStat: 'tong', stats: { wu: 86, tong: 89, zhi: 64, zheng: 58, mei: 72 }, isStarter: true, priceTier: 'common', defaultStratagems: ['back_to_water', 'slow'] },
  { id: 'zhangren', name: '帝國伏擊隊長', title: '伏擊專家', faction: 'qun', primaryStat: 'tong', stats: { wu: 85, tong: 87, zhi: 76, zheng: 64, mei: 74 }, isStarter: true, priceTier: 'common', defaultStratagems: ['ambush', 'arrow_rain'] },
  { id: 'jiling', name: '帝國三叉戟騎士', title: '三叉戟騎士', faction: 'qun', primaryStat: 'wu', stats: { wu: 82, tong: 76, zhi: 54, zheng: 48, mei: 64 }, isStarter: true, priceTier: 'common', defaultStratagems: ['taunt'] },
  { id: 'gongsunzan', name: '帝國鞘翅隊長', title: '鞘翅隊長', faction: 'qun', primaryStat: 'tong', stats: { wu: 85, tong: 86, zhi: 66, zheng: 60, mei: 78 }, priceTier: 'elite', defaultStratagems: ['arrow_rain', 'goad_morale'] },
  { id: 'mateng', name: '帝國邊境領主', title: '帝國邊境領主', faction: 'qun', primaryStat: 'tong', stats: { wu: 84, tong: 85, zhi: 62, zheng: 64, mei: 82 }, priceTier: 'elite', defaultStratagems: ['goad_morale', 'ambush'] },
  { id: 'menghuo', name: 'SpokeIsHere', title: '終界文明王', faction: 'nanman', primaryStat: 'wu', stats: { wu: 88, tong: 82, zhi: 52, zheng: 45, mei: 82 }, priceTier: 'elite', defaultStratagems: ['poison_mist'] },
  { id: 'zhurong', name: 'Prismarina', title: '終界守護者', faction: 'nanman', primaryStat: 'wu', stats: { wu: 87, tong: 78, zhi: 64, zheng: 48, mei: 84 }, priceTier: 'elite', defaultStratagems: ['poison_mist', 'fire'] },
  { id: 'mengyou', name: '終界副官', title: '終界文明副王', faction: 'nanman', primaryStat: 'wu', stats: { wu: 76, tong: 70, zhi: 58, zheng: 40, mei: 65 }, priceTier: 'common', defaultStratagems: ['poison_mist'] },
  { id: 'wutugu', name: '終界重裝守衛', title: '重甲守衛', faction: 'nanman', primaryStat: 'wu', stats: { wu: 90, tong: 75, zhi: 42, zheng: 38, mei: 60 }, priceTier: 'elite', defaultStratagems: ['poison_mist'] },
  { id: 'shamoke', name: '終界外島守衛', title: '外島守衛', faction: 'nanman', primaryStat: 'wu', stats: { wu: 84, tong: 72, zhi: 50, zheng: 42, mei: 62 }, priceTier: 'common', defaultStratagems: ['ambush'] },
  { id: 'tianfeng', name: '帝國進諫官', title: '帝國領地名謀', faction: 'qun', primaryStat: 'zhi', stats: { wu: 40, tong: 74, zhi: 92, zheng: 88, mei: 74 }, priceTier: 'elite', defaultStratagems: ['wait_at_ease', 'confuse', 'fire', 'false_report'] },
  { id: 'jushou', name: '帝國監軍', title: '監軍謀士', faction: 'qun', primaryStat: 'zhi', stats: { wu: 44, tong: 78, zhi: 91, zheng: 86, mei: 78 }, priceTier: 'elite', defaultStratagems: ['slow', 'confuse', 'fire', 'false_report'] },
  { id: 'wangyun', name: '帝國宮廷總管', title: '宮廷總管', faction: 'qun', primaryStat: 'zheng', stats: { wu: 30, tong: 50, zhi: 86, zheng: 88, mei: 82 }, priceTier: 'common', defaultStratagems: ['beauty_trap', 'sow_discord', 'confuse'] },
  { id: 'xuyou', name: '帝國情報官', title: '情報官', faction: 'qun', primaryStat: 'zhi', stats: { wu: 40, tong: 60, zhi: 86, zheng: 76, mei: 52 }, priceTier: 'common', defaultStratagems: ['cut_supply', 'sow_discord', 'fire'] },
];

// 雙軌升級之任務軌門檻：單項達標升 1 級（攻據點／單挑勝／計謀命中／殲敵）
export const UPGRADE_TASK_THRESHOLDS = { siege: 3, duelWin: 2, stratagemHit: 5, kills: 50000 };

export function getFactionSeeds(faction: Exclude<FactionId, 'neutral'>): GeneralSeed[] {
  return GENERAL_SEEDS.filter((g) => g.faction === faction);
}

export function createInitialGenerals(
  playerFaction: Exclude<FactionId, 'neutral'>,
  fairLevel10 = false,
  selectedPlayerGeneralIds: string[] = []
): General[] {
  const pickedSet = new Set(selectedPlayerGeneralIds);

  return GENERAL_SEEDS.map((seed) => {
    const level = fairLevel10 ? 10 : 1;
    const bonusLevels = level - 1;
    const stats: GeneralStats = {
      wu: Math.min(100, seed.stats.wu + bonusLevels * (seed.primaryStat === 'wu' ? 2 : 1)),
      tong: Math.min(100, seed.stats.tong + bonusLevels * (seed.primaryStat === 'tong' ? 2 : 1)),
      zhi: Math.min(100, seed.stats.zhi + bonusLevels * (seed.primaryStat === 'zhi' ? 2 : 1)),
      zheng: Math.min(100, seed.stats.zheng + bonusLevels * (seed.primaryStat === 'zheng' ? 2 : 1)),
      mei: Math.min(100, seed.stats.mei + bonusLevels * (seed.primaryStat === 'mei' ? 2 : 1)),
    };
    const maxStamina = 100 + bonusLevels * 3;
    const slots = getMaxStratagemSlots(stats.zhi);
    // 種子預設計謀不設計謀門檻：開局即配好（受格數上限），否則低計謀角色的預設計謀 1 級就被靜默過濾
    const defaultList = (seed.defaultStratagems || []).slice(0, slots);
    for (const s of STRATAGEMS) {
      if (defaultList.length >= slots) break;
      if (!defaultList.includes(s.id) && canLearnStratagem(seed.id, stats.zhi, s.id)) {
        defaultList.push(s.id);
      }
    }

    const isPickedByPlayer =
      pickedSet.size > 0
        ? pickedSet.has(seed.id)
        : seed.faction === playerFaction && Boolean(seed.isStarter);
    const isAiOwned = seed.faction !== playerFaction;

    return {
      id: seed.id,
      name: seed.name,
      title: seed.title,
      faction: seed.faction,
      primaryStat: seed.primaryStat,
      level,
      exp: 0,
      rank: fairLevel10 ? 1 : 0,
      stats,
      stamina: maxStamina,
      maxStamina,
      restTurns: 0,
      loyalty: 90,
      equippedStratagems: defaultList.slice(0, slots),
      equipment: {},
      owned: isPickedByPlayer || isAiOwned,
      isStarter: seed.isStarter,
      priceTier: seed.priceTier,
      tasks: {
        siegesWon: 0,
        duelsWon: 0,
        stratagemsHit: 0,
        troopsKilled: 0,
        completedTasks: [],
      },
      capturedBy: null,
      cityId: null,
    };
  });
}

export function getShopPrice(tier: 'common' | 'elite' | 'legend' = 'common'): number {
  if (tier === 'legend') return 1200;
  if (tier === 'elite') return 600;
  return 300;
}

export function getCommandCap(general: General): number {
  return 30000 + (general.level - 1) * 5000 + general.stats.tong * 300;
}

export function applyLevelUp(general: General): General {
  if (general.level >= 30) return general;
  const nextLevel = general.level + 1;
  // 加點封頂 100：不超過種子資料 25–100 的尺度
  const stats: GeneralStats = {
    wu: Math.min(100, general.stats.wu + (general.primaryStat === 'wu' ? 2 : 1)),
    tong: Math.min(100, general.stats.tong + (general.primaryStat === 'tong' ? 2 : 1)),
    zhi: Math.min(100, general.stats.zhi + (general.primaryStat === 'zhi' ? 2 : 1)),
    zheng: Math.min(100, general.stats.zheng + (general.primaryStat === 'zheng' ? 2 : 1)),
    mei: Math.min(100, general.stats.mei + (general.primaryStat === 'mei' ? 2 : 1)),
  };
  const maxStamina = general.maxStamina + 3;
  // 階級隨等級自動晉升（Lv10 鐵階隊長／Lv20 鑽石階統帥／Lv30 鑽石階統帥），不降級
  const levelRank = (nextLevel >= 30 ? 3 : nextLevel >= 20 ? 2 : nextLevel >= 10 ? 1 : 0) as 0 | 1 | 2 | 3;
  const rank = Math.max(general.rank, levelRank) as 0 | 1 | 2 | 3;
  const slots = getMaxStratagemSlots(stats.zhi);
  const equipped = [...general.equippedStratagems];
  if (equipped.length < slots) {
    for (const s of STRATAGEMS) {
      if (equipped.length >= slots) break;
      if (!equipped.includes(s.id) && canLearnStratagem(general.id, stats.zhi, s.id)) {
        equipped.push(s.id);
      }
    }
  }
  return {
    ...general,
    level: nextLevel,
    rank,
    exp: Math.max(0, general.exp - general.level * 100),
    stats,
    maxStamina,
    stamina: Math.min(maxStamina, general.stamina + 3),
    equippedStratagems: equipped,
  };
}
