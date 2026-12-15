# Unstable SMP 戰棋｜勢力大戰・沙盤對戰

> 本遊戲由三國戰棋程式改版而來：玩法與數值平衡保留，勢力、角色、地點、兵種、計謀、裝備與文字全面換成 Unstable SMP 主題。

五大勢力爭奪全服的沙盤戰棋：選一個勢力、挑 5 名領隊，在大地圖上經營據點、招募角色、組建部隊，攻下其他勢力的據點統一全服。

## 五大勢力

| 勢力 | 首領 | 特色 |
| --- | --- | --- |
| Invisible Mafia（隱形黑手黨） | Ashswagg | 隱形刺客、階級裝飾、坐鎮 Mafia City |
| 主世界聯軍 | ParrotX2 | 守護 Newtopia、LAW 執法、聯軍謀士 |
| 地獄王國 | ClownPierce | 地獄大軍、岩漿陷阱、ClownPierce 地獄城堡 |
| PrinceZam 帝國 | PrinceZam | 帝國騎士團、Mapicc 最強戰士 |
| 終界文明（大亂鬥可選） | SpokeIsHere | End Civilization 城堡、終界重裝隊 |

無主據點（靜滯核心城、Proton 監獄、Guardian City、Merchant City、Highwater、Ironclad 等）等你攻下；控制靜滯核心城等於控制靜滯核心，收入與士氣都有加成。

## 玩法重點

- **92 位角色**：ParrotX2、Wemmbu、SpokeIsHere、FlameFrags、Ashswagg、ClownPierce、PrinceZam、eggchan 等已知角色，加上各勢力的階級／職位角色。五維是 PvP／指揮／計謀／建設／號召。
- **25 種兵種**：新手玩家、鞘翅飛行隊、弓箭手、小船隊、鑽石甲守衛、獄髓重甲兵、TNT 炮兵、隱形刺客、重錘戰士、紅石工程兵等，T1～T3 分級。
- **42 種計謀**：Chunk Ban 包圍、隱形藥水伏擊、末影珍珠靜滯傳送、TNT 轟炸機、閃電三叉戟、蜘蛛網陷阱、岩漿陷阱、黑曜石封牆、臥底潛入、斷補給、營地縱火、離間、勸降、單挑叫陣、圍城斷補給、掘地道破牆、詐敗誘敵等。
- **裝備**：重錘、獄髓劍、獄髓斧、鑽石劍、三叉戟、鞘翅、末影珍珠、隱形藥水、鑽石階級裝飾（trim）、快船、冰船、紅石機關書、紅石工程手冊、計謀筆記、界伏盒、末影龍蛋。
- **八種陣型**：盾牆陣、鞘翅突襲陣、隱形包夾陣、黑曜石方陣、珍珠傳送陣、弓箭高台陣、重錘錐形陣、Chunk Ban 迷陣，陣剋陣各有勝負。
- **資源**：鑽石與食物（金胡蘿蔔）。外交可以結盟儀式、繳納鑽石、全服通緝令。
- **模式**：快速遊戲（回合制）、大亂鬥（即時多人）、勢力戰役（Mafia City 潛入戰、地獄軍團渡海戰、主世界反攻戰、Proton 監獄越獄戰等 8 場）、劇情模式 7 章、自創角色／地圖、存檔讀檔、排行榜。
- **離線可玩**：有網路先開一次，之後沒網路重新整理也能玩單人（Service Worker 快取）。

## 開發

```bash
npm install
npm run dev     # 本機開發
npm test        # 跑測試（vitest）
npm run build   # 建置到 dist/
npm run server  # 多人房間 WebSocket 伺服器（選用）
```

技術：React + Vite + TypeScript。存檔存在瀏覽器 localStorage（key 前綴 `unstable-smp-tactics`，與原版不混檔）。雲端存檔設定見 `FIREBASE_SETUP.md`（預設未設定，只存本機）。

頭像為程式繪製的方塊風格 SVG（名字縮寫＋勢力色），不使用任何人物圖片或版權美術。
