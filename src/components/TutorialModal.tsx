// 第四輪：教學／新手引導。原本 24 兵種、36 計謀、預案、外交、抽卡零教學，
// 新玩家只能自己摸索。這裡用 7 步一步一步講，另附各系統一句話說明。
import React, { useState } from 'react';

export const TUTORIAL_STEPS: { title: string; body: string }[] = [
  {
    title: '1. 目標：統一全服',
    body: '快速遊戲選一種勝利條件（統一、12 回合奪核心據點、堅守 8 回合、殲敵 3 萬）；大亂鬥則是即時制，守核心據點 5 分鐘、30 分鐘積分第一，或成為最後存活者。失去所有據點就敗北。',
  },
  {
    title: '2. 出征：點己方據點，再點鄰居（可帶多位角色、可以圍攻）',
    body: '每一座據點都一樣：點敵方據點按「我要進攻」，先出現出征選擇畫面，勾選領隊（最多 5 位），每位領隊自己選兵種、自己選派多少兵，看總兵力與攻防預估，選好按「進攻○○」（例如進攻Proton 監獄）才進戰鬥，戰場單位就是你選的角色、兵種和兵力，不會自動平分或換兵種。出兵會同時扣總兵池和出發據點守軍，超過上限會擋下來。同一座據點被多個方向進攻就是圍攻：2 面攻方傷害 ×1.1、守軍士氣 −5，3 面以上守軍無路可退。行軍中的角色不能同時去別處打仗。',
  },
  {
    title: '3. 據點經營：每回合 3 行動點',
    body: '收鑽石稅拿鑽石、屯食物拿食物、修據點補據點大門據點圍牆、休整回體力、犒賞要花 100 食物。行動點不夠就先結束回合（快速遊戲）或等它慢慢恢復（大亂鬥每 30 秒回 1 點）。',
  },
  {
    title: '4. 戰鬥：8×8 野戰／10×10 攻據點，陣剋陣',
    body: '戰鬥是回合制棋盤：移動、普攻、放計謀、單挑。攻據點要先打據點大門再打據點圍牆。八種陣型有相剋：我方陣剋對方陣傷害 ×1.25、勝率 +12%，被剋則傷害 ×0.8、勝率 −12%，戰鬥畫面按「陣剋表」看誰剋誰。變陣只是變陣、不會攻擊也不佔行動，每回合限變 1 次，變完要自己按攻擊或攻據點才下令。守軍可以「出據點迎擊」衝出來打，不用只待在據點裡。還有合擊：全體攻擊是全部角色一起上、威力最大但冷卻 3 回合；部分攻擊勾選一部分角色一起打、每回合限 1 次，未參戰的還能行動。按之前都有預覽，看攻擊力、防禦力、陣剋和預估傷害再決定。',
  },
  {
    title: '5. 角色：升級、計謀、裝備、羈絆',
    body: '角色花鑽石升級，也能靠打仗解任務免費升級；計謀越高能裝的計謀越多。傳說裝備與移動裝備在兵營商店買，裝上去加屬性。湊齊羈絆組合（例如主世界五大戰力）有加成，角色卡上看得到。',
  },
  {
    title: '6. 外交與謀略：別只會打',
    body: '外交可以停戰、同盟（同盟每回合多 100 鑽石貿易）、勸降只剩孤據點的勢力。戰略計謀有燒補給、離間、劫補給隊、借道突襲、暗度黑曜石關口（無視關隘一次）等，都在「外交／謀略」分頁。戰鬥裡還有《Unstable SMP劇情》的玩法：圍城斷補給、掘地道破牆、詐敗誘敵、勸降、單挑叫陣，士氣崩潰的敵方角色勸降會當場投降。',
  },
  {
    title: '7. 抽卡、商店與存檔',
    body: '招募台 300 鑽石抽一次，第 10 抽保底知名角色；招募大廳直接買角色。記得用右上角「存檔」存進度，關掉頁面再開還能繼續；「戰績」裡看得到生涯勝場和每一仗的戰報。',
  },
];

export const TutorialModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [step, setStep] = useState(0);
  const current = TUTORIAL_STEPS[step];
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>📖 新手教學（{step + 1} / {TUTORIAL_STEPS.length}）</h3>
          <button className="btn-mini" onClick={onClose}>
            關閉
          </button>
        </div>
        <div className="sub-box">
          <h3>{current.title}</h3>
          <p>{current.body}</p>
        </div>
        <div className="btn-wrap" style={{ marginTop: 10 }}>
          <button className="btn-secondary btn-sm" disabled={step === 0} onClick={() => setStep(step - 1)}>
            ← 上一步
          </button>
          {step < TUTORIAL_STEPS.length - 1 ? (
            <button className="btn-primary btn-sm" onClick={() => setStep(step + 1)}>
              下一步 →
            </button>
          ) : (
            <button className="btn-primary btn-sm" onClick={onClose}>
              開始玩！
            </button>
          )}
        </div>
        <div className="hint-text" style={{ marginTop: 8 }}>
          兵種 25 種、計謀 42 計、知名角色 92 位：細節隨時按「❓ 怎麼玩」看完整介紹（大廳、大地圖、戰鬥畫面都能開），計謀看大廳的「Unstable SMP計謀圖鑑」。
        </div>
      </div>
    </div>
  );
};
