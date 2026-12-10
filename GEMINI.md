# 🦁 动物大富翁 · 项目开发与玩法速查指南 (`GEMINI.md`)

> 本文件用于沉淀项目结构索引、核心玩法规则与高频符号定位，**修改或排查问题前请先查阅本表锁定文件路径与核心符号名，再获取实时行号局部读取**，避免盲读旧行号或全目录盲搜消耗上下文额度。

---

## 1. 高效检索与工程约定

- **三层省 Token 检索分流策略（禁止无过滤全仓扫描）**：
  - 仓库已配置 `.code-review-graphignore`（屏蔽 `node_modules/`、`dist/`、`apps/web/public/`、`apps/server/data/`、`*.png`、`pnpm-lock.yaml` 等）与本地向量模型（`sentence-transformers` + `all-MiniLM-L6-v2`），索引覆盖全部 `apps/` 与 `packages/` 源码及单测。
  - **第 1 层（导航表定文件与符号）**：已知高频模块先查本文第 2 节导航表锁定文件路径与精确函数/阶段名（导航表故意不写易漂移的静态行号），再用单文件 `git grep -n "<符号>" -- <具体文件>` 或 MCP 获取实时行号后局部 `read_file`。
  - **第 2 层（语义定位 / 调用链 / 影响面 / 代码审查 → 直接调 `code-review-graph` MCP）**：不知道确切代码命名、跨文件追调用关系、评估改动波及范围或做代码审查时，**直接调用 MCP**，禁止靠猜词连跑多次 `git grep`。
  - **第 3 层（精确字面量 / 枚举 / 样式 / 超大组件内部 JSX 分支 → 直接 `git grep -n`）**：已知准确标识、中文文案、CSS 类名，或在 `ActionModals.tsx` / `GameView.tsx` 等超大单组件函数内部找具体分支行号时，直接用 `git grep -n -E "..." -- apps/ packages/` 再局部 `read_file`，不强行绕 AST 图谱。
- **常用 MCP 直调参数速查**（`ServerName: "code-review-graph"`，直接调用 `call_mcp_tool` 无需额外读 `.json` schema）：
  - `semantic_search_nodes_tool`：`{"query":"...","detail_level":"minimal","limit":10,"repo_root":"f:/practiceDemo/animalsChess"}`（语义/关键词找符号或文件）
  - `query_graph_tool`：`{"pattern":"callers_of|callees_of|tests_for|file_summary","target":"<符号或相对路径>","detail_level":"minimal","repo_root":"f:/practiceDemo/animalsChess"}`（查调用链、关联单测、文件结构）
  - `get_impact_radius_tool`：`{"changed_files":["..."],"detail_level":"minimal","repo_root":"f:/practiceDemo/animalsChess"}`（查改动影响半径）
  - `get_review_context_tool`：`{"detail_level":"minimal","repo_root":"f:/practiceDemo/animalsChess"}`（代码审查上下文）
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

| 模块 / 文件 | 职责与核心符号索引（先取实时行号再按块读取，勿整文件通读） |
| :--- | :--- |
| [packages/shared/src/types.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/types.ts) | 领域模型与协议：<br>• `TEAM_META`、`PlayerState`、`TurnPhase`<br>• `PendingAction` 各阶段结构、`TeamBondUltimateSummary`<br>• `GameConfig` & `sanitizeGameConfig`<br>• `battleSummary`、`GameActionPayload`<br>• 领地颜色/标签/组队排名聚合工具函数 |
| [packages/shared/src/data/teamDuel.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/data/teamDuel.ts) | 固定组队分队校验 (`validateFixed2v2Roster`)、福祸相依拆账 (`splitFateBondGain`/`Pay`)、2v2 协同羁绊与鼠象破防 (`evaluateTeamDuelSide`) |
| [packages/shared/src/data/strategyCards.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/data/strategyCards.ts) | 16 种策略手牌元数据 `STRATEGY_CARD_META` |
| [packages/shared/src/data/chanceCards.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/data/chanceCards.ts) | 奇遇卡池与加权抽取 `pickChanceCardByMode` |
| [apps/server/src/engine/GameEngine.ts](file:///f:/practiceDemo/animalsChess/apps/server/src/engine/GameEngine.ts) | 后端核心裁判引擎（大文件，务必按函数定位读取）：<br>• 组队判断/敌队构建/坐骑人数校验：`isFixedTeamMode`、`buildTeamCandidatesForStarRed`、`countTeamMountedFighters`、`handleUseTeamBondUltimate`<br>• 策略卡：`handleUseStrategyCard`、`executeTargetedStrategyCard`、`handleCounterResponse`<br>• 移动与落点：`handleRollDice`、`resolveLandingTile`<br>• 星格与决斗：`resolveStarTile`、`handleStarRedChoose`、`startFixedTeamRedDuel`、`startTeamRedDuel`、`initiateRedDuelBetween`、`handleStarRedDuelRoll`、`resolveStarRedBattleOutcome`、`handleStarRedTeamDuelRoll`、`resolveTeamRedBattleOutcome`<br>• 蓝/黄/黑星：`handleStarBlueConfirm`、`handleStarYellowConfirm`、`handleStarBlackChoose`<br>• 奇遇/抵债/破产/坐牢/拼字：`resolveChanceTile`、`handleChanceConfirm`、`handleDebtSellAnimals`、`handleBankruptBuybackDecision`、`handleJailDecision`、`handleWordCoopPropose` |
| [apps/server/src/engine/AIController.ts](file:///f:/practiceDemo/animalsChess/apps/server/src/engine/AIController.ts) | AI 决策：`STAR_RED_SELECT`、`STAR_RED_TEAM_PICK`、`STAR_RED_DUEL_ROLL`、`STAR_BLACK_SELECT`、合体技及策略卡出牌 |
| [apps/server/src/rooms/RoomManager.ts](file:///f:/practiceDemo/animalsChess/apps/server/src/rooms/RoomManager.ts) | 房间配置互斥（`fixed_2v2` 与 `redStarTeamDuel`）、换队/随机分队、断线重连与回合超时托管 |
| [apps/web/src/components/BoardCanvas.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/BoardCanvas.tsx) | 棋盘渲染（3D/2D 切换、天气氛围、领地格配色、棋子立牌与队伍色铭牌、缩略小地图） |
| [apps/web/src/components/FlightEffectsLayer.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/FlightEffectsLayer.tsx) | 飞跃/放逐/换位抛物线飞行动画与飞行棋子队伍色标识 |
| [apps/web/src/components/ActionModals.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/ActionModals.tsx) | 全屏互动弹窗：<br>• `hasActiveTeamDuelModal`（2v2 拼点与骰台）、`hasActiveDuelModal`（1v1 拼点与骰台）<br>• `STAR_RED_SELECT`（红星选敌）、`STAR_RED_TEAM_PICK`（蛇形点将）<br>• `STAR_BLACK_SELECT`（黑星换乘）、`CHANCE_DRAW`（抽奖转盘）、`GAME_OVER`（结算） |
| [apps/web/src/components/PublicBroadcastOverlay.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/PublicBroadcastOverlay.tsx) | 3D 大事件舞台与合体技路由：`getTeam3DTheme`、1v1 `BattleFighterCard`、2v2 `TeamBattleSideCard`、`BattleStage3D`、觉醒/掠夺/破产/暗箭等 3D 播报舞台 |
| [apps/web/src/components/TeamBondUltimateStage.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/TeamBondUltimateStage.tsx) | 固定组队 2v2 全屏合体技演出舞台：`AssaultUltimateStage`、`AegisUltimateStage`、`DividendUltimateStage` |
| [apps/web/src/components/StrategyCardModal.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/StrategyCardModal.tsx) | 策略手牌槽弹窗（含固定组队战帖卡的单/双打锁定逻辑） |
| [apps/web/src/components/DiceOverlay.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/DiceOverlay.tsx) | 立体点阵骰子 `DiceFace`（支持 `accentColor`）与常规移动掷骰浮层 `DiceOverlay` |
| [apps/web/src/components/GameView.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/GameView.tsx) | 局内主视图、动画队列调度、`duelOutro` 衔接、`pendingPostUltimateBroadcastRef` 合体技串联、底部操作栏 |
| [apps/web/src/components/LobbyView.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/LobbyView.tsx) | 房间大厅：玩家槽/固定分队、赛制与规则配置、历史积分战绩 |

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

---

## 编码规范：玩家头像渲染与前后端数据契约规范

### 1. 前端玩家头像统一组件化渲染（禁止裸渲染 Emoji 原则）
- **严禁的做法**：严禁在任何弹窗、列表、卡片、状态胶囊、提示横幅或标题文案中直接插值渲染 `player.avatarEmoji`（或 `*Emoji` 快照字段）作为玩家头像展示。裸写纯文本 Emoji 会绕过玩家上传的静态自定义头像（`avatarImage`），导致界面表现割裂。
- **强制的标准**：凡涉及展示玩家个人头像的场景（包括文本内嵌的玩家称号与提示语），必须统一使用 `<PlayerAvatar avatarEmoji={...} avatarImage={...} />`（或在弹窗内嵌场景使用如 `InlinePlayerBadge` 的组件化封装），优先渲染自定义头像 `avatarImage`，仅在未上传或加载失败时由组件内部自动回退为 `avatarEmoji`。
- **适用边界与例外**：仅在渲染非玩家个人头像的系统/装饰图标（如阵营徽章 `TEAM_META[tid].emoji`、卡牌/天气/成就/动作类型 `meta.emoji`），或战报日志组件中为配合左侧 `<PlayerAvatar>` 而由 `resolveLogRenderInfo` 自动剥离日志文本中重复的玩家 Emoji 前缀时，允许直接处理文本级 Emoji。

### 2. 前后端事件与挂起状态头像字段成对透传（契约对齐原则）
- **成对透传要求**：在 [packages/shared/src/types.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/types.ts) 定义与 [apps/server/src/engine/GameEngine.ts](file:///f:/practiceDemo/animalsChess/apps/server/src/engine/GameEngine.ts) 构造所有携带玩家头像信息的 `PendingAction`、广播事件、金币变动、被动触发或对局快照数据时，凡定义并赋值了 `xxxEmoji` 字段，必须成对补充并透传对应的 `xxxAvatarImage?: string`（取值 `player.avatarImage`），严禁仅传 Emoji 遗漏静态头像字段。
- **前端多源兜底**：若消费历史/局内状态时遇到某快照字段暂缺，前端消费侧应通过 `avatarImage={snapshotAvatarImage ?? game.players.find((p) => p.id === targetId)?.avatarImage}` 实现状态兜底，确保自定义头像在全链路稳定呈现。

---

## 编码规范：配色元数据驱动与多人互斥资源协商规范

### 1. 枚举配色统一元数据驱动（禁止散落硬编码原则）
- **严禁的做法**：严禁在业务组件或校验逻辑中硬编码数组前缀截断（如 `TEAM_IDS.slice(0, count)` 锁死前 N 种颜色）、散落写死特定色值对比度分支（如 `id === 'yellow'`），或引入与现有色盘色相高度相近、难以肉眼区分的新色值；严禁遗漏 `TeamId` / 颜色枚举的 `switch` 分支。
- **强制的标准**：所有阵营与玩家代表色的色值、名称及文字对比度配置（`solidTextColor`）必须统一收口于 [packages/shared/src/types.ts](file:///f:/practiceDemo/animalsChess/packages/shared/src/types.ts)（`TEAM_META`、`PLAYER_COLOR_OPTIONS`），前端消费端抽取统一样式辅助函数（如 `getFfaColorMeta`）并借助 TypeScript 穷尽检查确保全量同步；校验逻辑按“合法枚举值 + 实际不重复组数”判定；高明度色块如需统一白字展示，须搭配深色文字阴影保证可读性。

### 2. 多人独占资源权限隔离与二次确认（自治与防冲突原则）
- **严禁的做法**：严禁高权限角色（如房主）越权直接篡改其他独立在线真人的个人专属属性，严禁在独占资源（如棋盘唯一代表色）冲突时未经同意强行覆盖另一位在线真人持有的状态，也严禁在玩家离房、移除槽位、切换模式或开局后遗留失效的挂起请求。
- **强制的标准**：涉及个人独占属性修改时，仅本人或经房主代管的 AI / 同屏本地槽位可直接操作；若目标资源正被另一独立在线真人占用，必须在服务端维护待确认队列（如 `RoomState.pendingColorSwaps`），仅被请求方本人有权同意或婉拒，发起方支持撤回，并在所有变更/退出生命周期中对称调用清理逻辑（如 `pruneColorSwapsForSlots`）防止状态污染。

---

## 编码规范：代码审查与提交闭环规范

### 1. 提交前多维审查与去重提纯（质量门禁原则）
- **严禁的做法**：严禁跳过 Diff 复查直接提交代码，严禁在评审中忽略并发竞态、权限越界、生命周期清理缺口与重复逻辑复制，严禁在未通过全仓编译和单元测试的情况下执行 `git commit`。
- **强制的标准**：执行代码提交前必须完成完整闭环：① 通读变更 Diff 并结合 `code-review-graph` 评估影响半径，排查竞态、边界空值、契约对称性与清理缺口；② 抽离重复分支或样式查询为单一共享助手；③ 依次执行 `pnpm build && pnpm typecheck && pnpm test` 确认构建、全仓类型检查与服务端单测全部通过。

### 2. 规范化提交信息与图谱同步（可追溯原则）
- **严禁的做法**：严禁编写笼统无信息的 Commit Message，严禁按“前端 / 后端”技术分层拆分提交条目，严禁大改后跳过代码知识图谱增量刷新导致后续检索失真。
- **强制的标准**：使用 Conventional Commits 格式（`<type>(<scope>): <业务摘要>`），条目统一以业务功能与能力变化为维度精炼归纳（`- 新增/优化/修复/调整 ...`）；提交后同步执行 `code-review-graph update` 刷新增量索引；未得到明确推送指令前默认提交至本地当前分支并如实汇报验证与提交摘要。

---

## 编码规范：局内轻提示分流与视觉时序解耦规范

### 1. 多源高频提示分级分流与当事主体过滤（防移动端遮挡原则）
- **严禁的做法**：严禁将伴随核心操作产生的高频附加反馈（如买地/扣费同帧附带的微增益、跨队轮次结算、非当前财务主体事件）无差别推入全局 Toast 队列，导致移动端小屏被多条弹窗遮挡或在单个收支弹窗内混入他方无关提示。
- **强制的标准**：局内反馈实行分级分流：① 同帧（`linkedActionSeq` 对齐）且归属当前操作/财务当事主体的行动触发（严格排除跨队全局结算如 `round_sync`）走 `inline_only` 内嵌进财务提示卡或原位角标；② 仅高价值、外部突发或满槽事件进入左下角 Toast 流，且移动端严格压缩为最多 1 条单行紧凑胶囊；③ 凡属可选局内规则开关控制的反馈与状态胶囊，前后端均须进行开关门控检查，关闭时彻底静默。

### 2. 演出期视觉锁与延迟反馈对齐（防剧透与动效吞没原则）
- **严禁的做法**：严禁在棋子走步动画、全屏抽奖弹窗或 3D 大舞台播报尚未结束时，让常驻 HUD 直接渲染最新服务端状态并触发数字跳变与闪烁，避免提前剧透结果或因遮罩遮挡导致增减反馈动画不可见。
- **强制的标准**：与核心演出强相关的实时数值（如现金、团队能量槽），在 `targetAnim`、阻断型弹窗或大舞台锁（`isBigStagePlaying`）激活期间，必须通过前端视觉锁（如 `visualCashMap`、`visualBondEnergyMap`）冻结旧值并将关联触发推入延迟队列；待演出收尾调用 `flushDeferredFeedback` 时统一解锁，同步触发数值滚动与脉冲高亮。

---

## 编码规范：常驻 HUD 视觉融合与规则同源同步规范

### 1. 顶部与常驻 HUD 胶囊视觉一致与防抖动（界面融合原则）
- **严禁的做法**：严禁在顶部导航/常驻控制栏内直接使用大尺寸系统 Emoji、与全局色系冲突的拼凑色块或多余边框作为状态胶囊，也严禁在数值变化时因非等宽字符引起容器宽度跳变与移动端换行挤压。
- **强制的标准**：常驻状态胶囊须沿用页面统一的色系与圆角节奏，优先采用精致色点与矢量图标替代突兀大 Emoji；动态数值必须设置 `tabular-nums` 与 `whitespace-nowrap`，确保全端单行稳态展示。

### 2. 真实状态变更才扣配额与规则常量单源插值（防空耗与文案漂移原则）
- **严禁的做法**：严禁在玩家放弃、维持原状态或本次净收益为 0（如未实际更换对象、未实际入账）时提前记录“每轮/每场限 N 次”的消耗标识；亦严禁在多处说明弹窗中硬编码易变的玩法平衡常量，导致调参后说明与逻辑脱节。
- **强制的标准**：带频率限制的奖励/充能逻辑须先校验“对象或状态发生有效变更且实际增量 `delta > 0`”，确认入账后再标记当轮/当次配额已使用；前端规则说明弹窗优先从 [packages/shared](file:///f:/practiceDemo/animalsChess/packages/shared) 导入共享常量动态插值，调整数值或机制时必须同步审校 [LobbyView.tsx](file:///f:/practiceDemo/animalsChess/apps/web/src/components/LobbyView.tsx) 等相关图鉴与规则文本。
