# 🦁 动物大富翁 · 项目开发与玩法速查指南 (`GEMINI.md`)

> 本文件用于沉淀项目结构索引、核心玩法规则与高频代码定位，**修改或排查问题前请先查阅本表并直接按路径/行号局部读取**，避免全目录盲搜消耗上下文额度。

---

## 1. 高效检索与工程约定

- **检索代码优先走 `code-review-graph` MCP（禁止无过滤全仓扫描）**：
  - 仓库已注册并配置 `.code-review-graphignore`（屏蔽 `node_modules/`、`dist/`、`apps/web/public/`、`apps/server/data/`、`*.png`、`pnpm-lock.yaml` 等），图谱索引覆盖全部 `apps/` 与 `packages/` 源码及单测。
  - **标准省 Token 检索链路**：
    1. 复杂任务先调用 `get_minimal_context_tool`（`repo_root: "f:/practiceDemo/animalsChess"`）获取紧凑上下文与建议工具；
    2. 查符号/文件优先用 `semantic_search_nodes_tool`（已配置本地向量语义检索 `sentence-transformers` + `all-MiniLM-L6-v2`，支持语义与 FTS5 混合检索，`detail_level: "minimal"`）或 `query_graph_tool`（`callers_of` / `callees_of` / `tests_for` / `file_summary`，`detail_level: "minimal"`）；
    3. 需要正则/字面量精确行号时，用 `git grep -n -E "..." -- apps/ packages/`，再用 `read_file` 按起止行号局部读取。
  - **图谱增量维护**：代码大改或拉取更新后，执行 `code-review-graph update && code-review-graph embed`（或依次调用 `build_or_update_graph_tool` 与 `embed_graph_tool`）同步增量结构图谱与本地向量语义索引。
- **修改共享包后必须先编共享包**：修改 `packages/shared` 后需先运行 `pnpm --filter @animal-monopoly/shared build`（或直接 `pnpm build`），否则 `apps/server` 和 `apps/web` 会读取旧的 `dist/` 产物或报错。
- **Windows 下避免并发构建**：`pnpm build`（含 Vite 清理 `apps/web/dist`）不要和另一个 `build` 进程同时运行，以免触发 `ENOTEMPTY` 目录占用报错。
- **常用命令**：
  - 全量构建：`pnpm build`
  - 类型检查：`pnpm typecheck`
  - 服务端单测：`pnpm test`（Vitest，`apps/server/src/engine/__tests__/GameEngine.test.ts` 与 `apps/server/src/rooms/__tests__/RoomManager.test.ts`）
  - 图谱状态 / 增量刷新 / 向量索引：`code-review-graph status` / `code-review-graph update` / `code-review-graph embed`

---

## 2. Monorepo 核心文件与大文件导航表

项目采用 `pnpm` workspace：`packages/shared`（共享类型/数据）、`apps/server`（Node + Express + Socket.IO 引擎）、`apps/web`（React 19 + Vite + TailwindCSS 4）。

| 模块 / 文件 | 职责与核心定位（按块读取，勿整文件通读） |
| :--- | :--- |
| [packages/shared/src/types.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/types.ts) | 领域模型与协议：<br>• `TEAM_META`（~L306）、`PlayerState`（~L353）、`TurnPhase`（~L473）<br>• `PendingAction` 各阶段结构（~L498–L905）<br>• `GameConfig` & `sanitizeGameConfig`（~L1150–L1310）<br>• `battleSummary`（~L1493）、`GameActionPayload`（~L1760）<br>• 领地颜色/标签/组队排名聚合工具函数（~L1878–L2006） |
| [packages/shared/src/data/teamDuel.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/data/teamDuel.ts) | 固定组队分队校验 (`validateFixed2v2Roster`)、福祸相依拆账 (`splitFateBondGain`/`Pay`)、2v2 协同羁绊与鼠象破防 (`evaluateTeamDuelSide`) |
| [packages/shared/src/data/strategyCards.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/data/strategyCards.ts) | 16 种策略手牌元数据 `STRATEGY_CARD_META` |
| [packages/shared/src/data/chanceCards.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/data/chanceCards.ts) | 奇遇卡池与加权抽取 `pickChanceCardByMode`（~L1298） |
| [apps/server/src/engine/GameEngine.ts](file:///f:/practiceDemo/animalsChess/apps/server/src/engine/GameEngine.ts) | 后端核心裁判引擎（~8000 行，务必按函数定位读取）：<br>• 组队判断/敌队构建/坐骑人数校验：`isFixedTeamMode` (~L125)、`buildTeamCandidatesForStarRed` (~L230)、`countTeamMountedFighters` (~L2935)<br>• 策略卡：`handleUseStrategyCard` (~L945)、`executeTargetedStrategyCard` (~L1214)、`handleCounterResponse` (~L1529)<br>• 移动与落点：`handleRollDice` (~L1621)、`resolveLandingTile` (~L1936)<br>• 星格与决斗：`resolveStarTile` (~L2653)、`handleStarRedChoose` (~L2984)、`startFixedTeamRedDuel` (~L3165)、`startTeamRedDuel` (~L3248)、`initiateRedDuelBetween` (~L3338)、`handleStarRedDuelRoll` (~L3403)、`resolveStarRedBattleOutcome` (~L3462)、`handleStarRedTeamDuelRoll` (~L3605)、`resolveTeamRedBattleOutcome` (~L3746)<br>• 蓝/黄/黑星：`handleStarBlueConfirm` (~L4058)、`handleStarYellowConfirm` (~L4127)、`handleStarBlackChoose` (~L4224)<br>• 奇遇/抵债/破产/坐牢/拼字：`resolveChanceTile` (~L4302)、`handleChanceConfirm` (~L5684)、`handleDebtSellAnimals` (~L6340)、`handleBankruptBuybackDecision` (~L7395)、`handleJailDecision` (~L7517)、`handleWordCoopPropose` (~L7697) |
| [apps/server/src/engine/AIController.ts](file:///f:/practiceDemo/animalsChess/apps/server/src/engine/AIController.ts) | AI 决策：`STAR_RED_SELECT` (~L283)、`STAR_RED_TEAM_PICK` (~L382)、`STAR_RED_DUEL_ROLL` (~L424) 及策略卡出牌 |
| [apps/server/src/rooms/RoomManager.ts](file:///f:/practiceDemo/animalsChess/apps/server/src/rooms/RoomManager.ts) | 房间配置互斥（`fixed_2v2` 与 `redStarTeamDuel`）、换队/随机分队、断线重连与回合超时托管 |
| [apps/web/src/components/BoardCanvas.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/BoardCanvas.tsx) | 棋盘渲染（3D/2D 切换、天气氛围、领地格配色、~L2740 起棋子立牌与队伍色铭牌、~L2900 起缩略小地图） |
| [apps/web/src/components/FlightEffectsLayer.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/FlightEffectsLayer.tsx) | 飞跃/放逐/换位抛物线飞行动画与飞行棋子队伍色标识 |
| [apps/web/src/components/ActionModals.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/ActionModals.tsx) | 全屏互动弹窗：<br>• `hasActiveTeamDuelModal` 2v2 拼点与骰台 (~L1233–L1914)<br>• `hasActiveDuelModal` 1v1 拼点与骰台 (~L1917–L2400)<br>• `STAR_RED_SELECT` 红星选敌 (~L3366–L3715)、`STAR_RED_TEAM_PICK` 蛇形点将 (~L3716)<br>• `STAR_BLACK_SELECT` 黑星换乘 (~L4025)、`CHANCE_DRAW` 抽奖转盘 (~L4417)、`GAME_OVER` 结算 (~L746) |
| [apps/web/src/components/PublicBroadcastOverlay.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/PublicBroadcastOverlay.tsx) | 3D 大事件舞台：`getTeam3DTheme` (~L32)、1v1 `BattleFighterCard` (~L391)、2v2 `TeamBattleSideCard` (~L833)、`BattleStage3D` (~L1096)、觉醒/掠夺/破产/暗箭等 3D 播报舞台 |
| [apps/web/src/components/StrategyCardModal.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/StrategyCardModal.tsx) | 策略手牌槽弹窗（含固定组队战帖卡的单/双打锁定逻辑） |
| [apps/web/src/components/DiceOverlay.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/DiceOverlay.tsx) | 立体点阵骰子 `DiceFace`（支持 `accentColor`）与常规移动掷骰浮层 `DiceOverlay` |
| [apps/web/src/components/GameView.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/GameView.tsx) | 局内主视图、动画队列调度、`duelOutro` 衔接 (~L591–L636)、底部操作栏 (~L2800) |
| [apps/web/src/components/LobbyView.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/LobbyView.tsx) | 房间大厅：玩家槽/固定分队 (~L1125–L1345)、赛制与规则配置 (~L1390–L1780)、历史积分战绩 |

---

## 3. 核心玩法机制速查（高频改动约束）

### 3.1 赛制互斥：`ffa`（个人混战） vs `fixed_2v2`（固定组队 2v2）
- **`fixed_2v2` 仅支持 4 / 6 / 8 人偶数局**，分为 `red`（红炎）、`blue`（苍穹）、`yellow`（金耀）、`green`（翠林）四队，每队恰好 2 人。
- 与自由双打互斥：`teamMode === 'fixed_2v2'` 时，`sanitizeGameConfig` 与 `RoomManager` 会强制将 `redStarTeamDuel` 置为 `false`，且奇遇卡池过滤掉 `team_duel_challenge` 和 `balance_team_duel`。
- **组队共享与免责**：踩同队动物免过路费、不共享生态套装羁绊；字牌进度共享且奖金按 `ceil`/`floor` 拆分；可替队友被动打出【无懈可击】、0 元赠与【出狱券】保释队友；个人欠债自负破产，队友存活继续比赛；全队合计动物数达 `teamWinAnimalCount`（默认 16）或仅剩 1 队幸存时整队夺冠。

### 3.2 红星决斗与战帖卡规则（固定组队 `fixed_2v2` 核心约束）
- **单/双打强制判定原则**：
  1. 若己方与选定敌队在场（未破产且未坐牢 `jailTurnsLeft === 0`）且持坐骑人数 **均 >= 2**：**只能进行 2v2 双打，严禁单挑**（前后端均校验拦截 `duelFormat === '1v1'`，策略卡 `duel_challenge` 在 UI 上亦锁定为 2v2 禁用 1v1）。
  2. 若任一方在场持坐骑人数 **< 2**（例如敌队只有 1 人有坐骑或队友坐牢）：**仅可/自动按 1v1 主将单挑**结算。
  3. 仅 1 支可挑战敌队（如 4 人局红 vs 蓝）踩红星直接开战不弹 `STAR_RED_SELECT`；超过 2 队时由发起方选择敌队。
- **2v2 奖惩与协同**：
  - 胜方主将夺走败方主将坐骑；败方副将不掉坐骑，但向胜方副将（若胜方单人则给胜方主将）赔付至多 `200` 金币，且胜方副将当前坐骑永久 `+100` 攻。
  - **协同与克制**（`evaluateTeamDuelSide`）：同生态 `+150`；共享标签按最高优先级取一项 `+100 ~ +150`；小老鼠 (`m_mouse`) 使敌方非洲象 (`m_elephant`) 基础战力减半；拼点同点数对子暴击 `+300`。
- **视觉队伍标识规范**：
  - 棋盘棋子（静态、3D 投影、小地图及飞行动画）、对战拼点面板、骰台/骰子边框、3D 战斗舞台及 8 块碎裂切片均须展示队伍颜色与队伍名称徽章；黄队 (`#EAB308`) 实心标签与铭牌须搭配深字 (`#422006`) 或加深底色保证对比度。

### 3.3 其他高频联动规则
- **坐牢隔离**：坐牢中 (`jailTurnsLeft > 0`) 玩家不参与蓝/黄/红星锁定、策略卡目标筛选及 2v2 组队出战判定。
- **拼点演出链**：开启 `redStarDuelDice` 时，服务端先在 `STAR_RED_DUEL_ROLL` / `STAR_RED_TEAM_DUEL_ROLL` 逐一投骰，最后一人投完立即结算并在 `GameView` 中先通过 `duelOutro` 播完最后颗骰子定格，再切入 `PublicBroadcastOverlay` 的 `BattleStage3D` 3D 碎裂舞台。
