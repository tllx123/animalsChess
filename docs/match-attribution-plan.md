# 对局因果归因 · 实施计划

> 目标读者：执行本计划的 AI 编码助手 / 开发者。
> 本文档是**可独立执行**的施工单：每一期都能单独上线、单独回滚，不依赖后续期。

---

## 0. 一页速览

**要解决的问题**：玩家输了之后，只能看到流水账战报，无法回答"我是在哪一步输的"。机制越复杂，"我不懂"越容易被玩家归因为"这游戏随机"。

**要做的东西**：给每局每位玩家算出一份**结构化账本**（过路费净流、决斗胜负、买兽支出、丢兽战力、生态套、字牌收益），再基于账本生成**可解释的归因结论**（"你付了 1260 过路费，全场第一"），每条结论都能反查到原始战报行。

**非目标**（明确不做）：

- 不做 AI/LLM 生成式总结（不可复现、可能编造）
- 不做实时对局内提示（只在结算页和历史详情页展示）
- 不改任何玩法规则、不改任何数值平衡
- 不改 `PlayerState` 结构、不改房间快照 schema 版本号

**四期路线**：

| 期 | 内容 | 侵入度 | 工期 |
|---|---|---|---|
| P1 | 建表 + 战报文本解析 + 只算过路费净流 + 结算卡 | 零侵入（不碰引擎） | 1 天 |
| P2 | 引擎旁路累加（含 `otherCashNet` 全现金流闭环）+ 广播裁剪 + `matchId` 回填 + **走势图采样** + 断言测试 + 历史回填脚本 | 低（1 个函数 + 约 12 个落点） | 2.5 天 |
| P3 | 三模式（`ffa` / `fixed_2v2` / `boss_hunt`）归因算法 + 引用原始战报行 + 历史详情页 & 结算页直达入口 | 零侵入（纯函数 + UI） | 1~2 天 |
| P4 | 对局走势图（三模式曲线，手写 SVG，支持按轮次拉取战报联动） | 零侵入（读 P2 采样 + UI） | 1.5 天 |

> P4 的采样代码（8.4 节）必须并入 P2 同一次上线，否则每等一天就少一天的可视化数据。

---

## 1. 铁律与禁区（每一期都适用）

1. **禁止修改 `ACTIVE_ROOM_SCHEMA_VERSION`**（`apps/server/src/storage/ProfileStore.ts:149`，当前为 `1`）。
   `RoomManager.ts:1879` 在恢复时按版本号比对，**版本不等会直接 `deleteActiveRoom()`**，改动它会静默删掉所有正在挂起的对局。
   新增表用 `CREATE TABLE IF NOT EXISTS`，新增字段一律 optional，都不需要动版本号。
2. **禁止修改 `PlayerState` 结构**（`packages/shared/src/types.ts`）。它是局内状态机的核心，会被 `PendingAction`、广播事件、快照、`players_json` 多处引用。账本属于"结算产物"，不进 `PlayerState`。
3. **P1 阶段禁止修改 `apps/server/src/engine/GameEngine.ts` 的任何一行**。P1 只允许新增文件 + 改 `ProfileStore.ts` / `index.ts` / 前端。
4. 所有新增字段/类型一律 **optional + `?? 0` / `?? {}` 兜底**，保证 29 局历史数据和旧快照不会崩。
5. 结算写库必须与 `match_participants` **在同一个事务内**，要么全成功要么全回滚。
6. **归因结论必须由规则计算得出**，且每条结论都要带 `evidence: string[]`（原始战报行）。禁止任何"模型自由发挥"的文案。
7. **局内广播必须裁剪沉重历史字段**：`ledgerByPlayer` 与 `timeline` 随 `GameState` 持久化进 `active_rooms`（不改 schema 版本号，重启不丢），但在 `apps/server/src/index.ts` 的 `room:state` 广播中，对局进行中（`phase !== 'GAME_OVER'`）必须做浅拷贝投影剔除这两个字段，防止每回合全量下发导致网络包膨胀。
8. 提交前必须通过 `pnpm build && pnpm typecheck && pnpm test`（见 `AGENTS.md` 提交闭环规范）。

---

## 2. 数据模型

### 2.1 新表（P1 建立，P2/P3 复用，不再改结构）

位置：`apps/server/src/storage/ProfileStore.ts` 的建表区，紧跟 `match_participants`（约第 406~426 行）之后。

```sql
CREATE TABLE IF NOT EXISTS match_player_ledger (
  match_id          INTEGER NOT NULL,
  player_name       TEXT    NOT NULL,
  source            TEXT    NOT NULL DEFAULT 'engine', -- engine=引擎精确统计 / parsed=历史局文本估算
  toll_paid_out     INTEGER NOT NULL DEFAULT 0,
  toll_received     INTEGER NOT NULL DEFAULT 0,
  duel_win          INTEGER NOT NULL DEFAULT 0,
  duel_loss         INTEGER NOT NULL DEFAULT 0,
  animal_spend      INTEGER NOT NULL DEFAULT 0,
  animal_income     INTEGER NOT NULL DEFAULT 0,
  animal_lost_power INTEGER NOT NULL DEFAULT 0,
  eco_set_hits      INTEGER NOT NULL DEFAULT 0,
  word_bonus        INTEGER NOT NULL DEFAULT 0,
  other_cash_net    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (match_id, player_name),
  FOREIGN KEY (match_id) REFERENCES match_history(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_match_player_ledger_player
  ON match_player_ledger (player_name);
```

`source` 列**必须有**：历史局是文本解析的估算值，UI 要标注"估算"，否则玩家拿一个错的数字复盘比没有更糟。

### 2.2 共享类型

位置：`packages/shared/src/types.ts`，紧邻 `MatchPlayerDetail`。

```ts
export type LedgerSource = 'engine' | 'parsed';

/** 账本因子名（不含 source），用于累加与归因的类型收口 */
export type LedgerFactor = Exclude<keyof MatchPlayerLedger, 'source'>;

/** 单局单人结构化账本（因果归因的数据基础） */
export interface MatchPlayerLedger {
  source: LedgerSource;
  /** 付给对手的过路费/防守费合计（含福祸相依分摊与延迟抵债/破产实付） */
  tollPaidOut: number;
  /** 从对手收到的过路费合计（不含银行发放的丰收祭补贴） */
  tollReceived: number;
  duelWin: number;
  duelLoss: number;
  /** 买兽（含常规购兽、拍卖成交、破产回购）支出 */
  animalSpend: number;
  /** 变卖抵债退现及向对手出售动物所得 */
  animalIncome: number;
  /** 因决斗战败丢坐骑、坐骑掉包卡净战力差 Math.max(0, lostPower - gainedPower) 及其他毁兽/夺兽损失的动物战力合计 */
  animalLostPower: number;
  /** 生态套收租触发次数（settleAnimalToll 触发 synergyExtra > 0 时给收租方 +1） */
  ecoSetHits: number;
  /** 字牌成组收益 */
  wordBonus: number;
  /** 其他现金净流（奇遇、银行补贴、cash_raid 掠夺、保释等未归入上述现金项的收支净额，用于全现金流精确对账闭环） */
  otherCashNet: number;
}

/** 单条归因结论 */
export interface MatchAttribution {
  playerName: string;
  /** 主因（按影响绝对值降序，最多 2 条） */
  reasons: Array<{
    factor: keyof Omit<MatchPlayerLedger, 'source'>;
    /** 模板文案，已渲染好 */
    text: string;
    /** 与该因子的冠军值之差（正数=你更好） */
    delta: number;
    /** 原始战报行，供点击回看 */
    evidence: string[];
  }>;
  /** 一句话结论 */
  summary: string;
}
```

### 2.3 局内累计字段

位置：`packages/shared/src/types.ts` 的 `GameState`（约第 2532 行），**必须 optional**：

```ts
/** 本局逐玩家结构化账本（key 为 playerId），随房间快照持久化，重启不丢 */
ledgerByPlayer?: Record<string, MatchPlayerLedger>;
/** 终局写库成功后回填的 match_history.id，供 GAME_OVER 结算弹窗直达复盘/走势 */
matchId?: number;
```

- `ledgerByPlayer` 以 `playerId` 为 key（落库时再按 `player.name.trim()` 映射为 `player_name`；若极少数测试/异常局存在同名玩家，则按字段相加合并写入，防止后写覆盖前写）。
- `apps/server/src/index.ts` 在广播 `room:state`（约第 46、304 行）时，若 `room.game && room.game.phase !== 'GAME_OVER'`，须浅拷贝剔除 `ledgerByPlayer` 与 `timeline`，仅在持久化和终局结算态保留。
- 不放进 `PlayerState`，理由见铁律 2。

---

## 3. P1：文本解析 + 过路费净流（零侵入）

**目标**：一天内让 29 局历史数据都能出一张"你付了多少过路费"的卡片，用来验证玩家有没有感觉。

### 3.1 改动文件

| 文件 | 动作 |
|---|---|
| `apps/server/src/storage/ProfileStore.ts` | 建表；`recordGameResult` 内写库（P1 可先写全 0 占位或直接跳过） |
| `apps/server/src/storage/ledgerParser.ts` | **新建**：战报文本解析器 |
| `apps/server/src/storage/attribution.ts` | **新建**：归因纯函数（P1 只算过路费一项） |
| `apps/server/src/index.ts` | `/api/matches/:matchId`（约 201 行）返回体加 `ledger` 和 `attribution` |
| `apps/web/src/components/PlayerStatsModal.tsx` | 单局详情插入「本局复盘」卡片 |
| `scripts/backfill-ledger.mjs` | **新建**：历史 29 局回填脚本 |

### 3.2 解析规则（P1 只做这几条）

样本取自真实数据（`match_history.highlights_json`）：

| 因子 | 正则 / 规则 | 真实样本 |
|---|---|---|
| `tollPaidOut` / `tollReceived`（常规） | `^(.+?) 踏入 (.+?) 的【(.+?)】，支付防守费 (\d+) 金币` | `🐼 森林熊猫AI 踏入 狂野雄狮AI 的【屎壳郎】，支付防守费 100 金币（含天气+20）。` |
| `tollPaidOut` / `tollReceived`（福祸相依分摊） | `^🤝?\s*(.+?) 踏入 (.+?) 的【(.+?)】（过路费 \d+），与契约搭档 (.+?) 一人一半（(\d+) / (\d+)）` | `🤝 🐼 森林熊猫AI 踏入 狂野雄狮AI 的【屎壳郎】（过路费 100），与契约搭档 小D 一人一半（50 / 50）。` |
| `animalSpend` | `^(.+?) 花费 (\d+) 金币.*?购得【(.+?)】`（**排除 `【出狱券】` 或校验名称存在于动物图鉴 `ANIMALS`**） | `🦁 狂野雄狮AI 花费 493 金币（🌾 丰收祭 85 折，原价 580！）购得【双峰驼】` |
| `animalLostPower` | `^.+?掉包换走了 .+? 的骑行神兽【(.+?)】` | `🔀 🦁 狂野雄狮AI 发动【坐骑掉包卡】，用【金钱豹】强行掉包换走了 🦊 小D 的骑行神兽【犀牛】！` |

**实现要求**：

- 先剥离 `[第N轮] ` 前缀（正则 `^\s*\[第\s*(\d+)\s*轮\]\s*`），再剥离玩家 emoji 前缀（复用 `apps/web/src/utils/playerView.tsx` 的 `escapeRegExp` 思路，服务端另写一份，不要跨端引用前端文件）。
- 金额只取**第一个** `\d+` 后面紧跟 `金币` 的数字，忽略括号内的修饰（`含天气+20`、`原价 580`、`银行另补主人🌾+XX`）；购得【出狱券】（`GameEngine.ts:11274`）必须排除，不得误计入 `animalSpend`。
- 匹配不到的行直接跳过，**不要抛错**。解析器必须对任意字符串输入安全（`try/catch` + 返回零值账本）。
- `source` 固定写 `'parsed'`；注意历史长局因 `highlights_json` 受 `MAX_ARCHIVED_HIGHLIGHTS = 1000` 截断，极端长局早期战报可能缺失，属历史估算预期误差。
- 本解析器中的行匹配逻辑在 P3 中继续作为 `evidenceIndex` 证据行匹配器复用（匹配 `${playerName}::${factor}` 对应的原始战报行）。

### 3.3 历史回填脚本

参考 `scripts/recalc-scores.mjs` 的既有写法（`node:sqlite` + `--dry-run` / `--apply` + 自动备份）：

```bash
node --experimental-sqlite scripts/backfill-ledger.mjs            # 预演，打印每局解析结果与合计
node --experimental-sqlite scripts/backfill-ledger.mjs --apply    # 写库（自动备份 db+wal+shm）
```

脚本要求：

- 只处理 `match_player_ledger` 中**不存在**的 `match_id`，可重复执行（幂等）
- 写完后执行 `PRAGMA wal_checkpoint(TRUNCATE)`（本项目用 S3 快照直接读主 db 文件，不刷 WAL 会漏数据）
- 打印对账结果：`Σ toll_paid_out` 应等于 `Σ toll_received`

### 3.4 验收标准

- [ ] `pnpm typecheck` 通过
- [ ] 回填后 `SELECT COUNT(*) FROM match_player_ledger` = 29 局 × 各局人数（127 条）
- [ ] `SELECT SUM(toll_paid_out), SUM(toll_received) FROM match_player_ledger` 两者相等（允许 5% 误差，文本解析存在漏行）
- [ ] 单局详情页能看到「本局复盘」卡片，含"你付了 X 过路费，全场第 N"文案
- [ ] 历史局卡片带「估算」标记

---

## 4. P2：引擎旁路累加（精确化）

**目标**：新局的账本由引擎精确累加，不再依赖文本解析；历史局保留 `source='parsed'` 不变。

### 4.1 唯一收口点

`apps/server/src/engine/GameEngine.ts:1185` 的 `changeCash(player, delta, reason)` 是**全仓现金流唯一收口**（104 个调用点）。

**不要改这 104 个调用点**。只给函数加一个**可选**第 4 参数：

```ts
private changeCash(
  player: PlayerState,
  delta: number,
  reason: string,
  ledgerTag?: { kind: LedgerFactor; amount?: number; counterparty?: string }
): void
```

`ledgerTag` 缺省时现金变更行为与现在完全一致，但会自动将 `delta` 累入该玩家的 `otherCashNet`（实现 100% 现金流闭环）；只有下面这些落点传参以归类到对应业务因子。

### 4.2 落点清单（约 12 处，以真实源码符号为准）

| 因子 | 落点（以符号名为准，行号仅供定位参考） |
|---|---|
| `tollPaidOut` / `tollReceived` | 1) `settleAnimalToll()`（约 4206）：即付分支中付款方传 `tollPaidOut`，收款方传 `tollReceived`；**严禁将银行发放的 `ownerHarvestSubsidy`（约 4380）计入过路费**（走默认 `otherCashNet`）<br>2) 现金不足转入债务时：给 `PendingDebt` 增加可选字段 `ledgerKind?: 'toll' | 'other'`，在 4 个延迟清偿出口——`handleDebtSellAnimals()`（约 9613）、`handleTeamEmergencyAidDecision()`（约 11701）、`continueAfterDebtResolved()`（约 9837）、`handleDeclareBankrupt()`（约 9683）——按**实际转移金额**成对记账；破产多债权人分账按实际发出总额记账保证零和 |
| `animalSpend` | 常规买兽成功处（约 4579）+ 拍卖成交（`handleAuctionAction()`，约 13720）+ 破产回购（`handleBankruptBuybackDecision()`，约 10984） |
| `animalIncome` | 抵债变卖退现（`handleDebtSellAnimals()`，约 9516）+ 向对手出售/强买动物所得 |
| `duelWin` / `duelLoss` | `resolveStarRedBattleOutcome()`（约 6004）与 `resolveTeamRedBattleOutcome()`（约 6422），单测可与 `PlayerState.stats.redDuelWins` 交叉校验 |
| `animalLostPower` | **非现金流**（不走 `changeCash`）：红星 1v1/2v2 决斗战败失坐骑（约 6004 / 6422）、`swap_mount` 坐骑掉包卡（约 2597，记净损失战力 `Math.max(0, lostPower - gainedPower)`）及其他毁兽/夺兽落点（注：`cash_raid` 约 2383 行为抢金币而非丢动物，走 `otherCashNet`） |
| `wordBonus` | `applyCollectedWordChar()` / `handleWordCoopResponse()` 字牌成组奖励处，可与 `completedWordSets` 交叉校验 |
| `ecoSetHits` | **非现金流**：在 `settleAnimalToll()` 中当 `synergyExtra > 0` 且实际产生收租时，给收租方 `+= 1` |
| `otherCashNet` | `changeCash()` 未传 `ledgerTag` 时自动累加 `delta`（覆盖奇遇卡、银行补贴、`cash_raid` 掠夺、保释、天气补贴等） |

### 4.3 累加实现要求

- 累加语句写在**函数末尾、金额已确定之后**，不要写在 `if` 分支中间，避免提前 `return` 导致漏记或重复记。
- 统一通过一个小助手，避免散落：

```ts
private accrueLedger(
  state: GameState,
  playerId: string,
  factor: keyof Omit<MatchPlayerLedger, 'source'>,
  amount: number
): void {
  if (!state.ledgerByPlayer) state.ledgerByPlayer = {};
  const cur = state.ledgerByPlayer[playerId] ?? emptyLedger();
  state.ledgerByPlayer[playerId] = { ...cur, [factor]: cur[factor] + amount };
}
```

- 共享金库模式（`isSharedWalletMode`）下 `changeCash` 会同步多个队员的现金，**账本按实际出资/收款的那名玩家记一次**，不要按队员数重复累加。
- `recordGameResult()` 落库时，按 `(room_id, finished_at)` 做 DB 级去重早退并**返回 `matchId`**，由 `RoomManager.finalizeGameIfNeeded()` 回填到 `game.matchId`；正常落库时将 `game.ledgerByPlayer`（按 `playerId` 映射到 `player.name.trim()`，同名则累加合并）写入 `match_player_ledger`，`source` 写 `'engine'`，缺失的玩家补零行。

### 4.4 验收标准（三条断言必须写成单测）

```
1. Σ toll_paid_out == Σ toll_received
   过路费（含延迟抵债清偿与破产余款实转）是零和搬运，不含银行丰收祭补贴；不平即记账错误

2. 全现金流精确闭环（误差 = 0）：
   个人模式：tollReceived - tollPaidOut + animalIncome - animalSpend + wordBonus + otherCashNet == 终局现金 - 起始资金
   共享金库模式：同队全员上述现金流净额之和 == 队伍终局现金 - 队伍起始资金总和

3. 幂等防重入（DB 级去重 + 房间级防重入）：
   同一局重复调用 recordGameResult() 两次，match_history 不新增重复行、leaderboard 积分不翻倍、账本不翻倍；
   同时测试 RoomManager.finalizeGameIfNeeded() 防重入与返回一致的 matchId
```

- [ ] `pnpm test` 全绿，新增至少 3 条用例（含 1 局共享金库 2v2 与 1 局延迟抵债/破产场景）
- [ ] 跑一局新对局后，该局 `source='engine'`，且与 P1 解析结果同量级（差值 < 10%）

---

## 5. P3：归因算法 + 展示

### 5.1 算法（纯函数，放 `apps/server/src/storage/attribution.ts`）

```ts
/**
 * 对每个玩家，找出与冠军差距最大的两个因子，生成可解释结论。
 * 全程无随机、无模型调用，同样输入必得同样输出。
 */
export function buildAttribution(
  players: Array<{ playerName: string; ledger: MatchPlayerLedger; rank: number; teamId?: string; factionRole?: 'boss' | 'alliance' }>,
  evidenceIndex: Map<string, string[]>,  // `${playerName}::${factor}` -> 原始战报行
  teamMode: 'ffa' | 'fixed_2v2' | 'boss_hunt' = 'ffa'
): MatchAttribution[]
```

**三模式分流规则**：

- **个人混战 `ffa`**：所有玩家同池对比，冠军取排名第 1 的玩家；
- **固定组队 `fixed_2v2`**：先按 `teamId` 聚合队伍账本（因有 2 位冠军且队友常分担囤地与战斗职责），对冠军队做队间因子对比，个人层面附加展示队内贡献/失血占比；
- **魔王围猎 `boss_hunt`**：非对称阵营必须分流——勇者联盟仅在 `factionRole === 'alliance'` 内部横向对比（基准取表现最佳勇者或联盟均值）；大魔王单独按破甲承压、防守费收支与守擂效率归因，**严禁将魔王与勇者混算均值/标准差**。

计算步骤：

1. 在各自对比池内对每个因子算均值 `mean` 与标准差 `sd`（`sd` 为 0 时取 1，防除零）
2. 对每个主体算 `z = (value - benchmarkValue) / sd`（`tollPaidOut`、`duelLoss`、`animalLostPower` 这类"越少越好"的因子取反）
3. 按 `|z|` 降序取前 2 条，`delta` 保留原始差值（不是 z 值），文案用原始数字
4. 每条绑定 `evidence`（最多 3 条原始战报行，来自 P1 解析匹配器生成的 `evidenceIndex`）
5. 生成 `summary`：一句自然语言，模板化，例如
   `你的动物都在自己身上、不在高流量格上` / `你的失血主要来自防守费` / `你的资产周转太慢`

**文案模板要求**：必须是常量表，不允许运行时拼接自由文本；每条模板必须能在 UI 上追溯到对应因子。

### 5.2 UI

- **历史详情页**：`apps/web/src/components/PlayerStatsModal.tsx`，插入在「积分规则」卡之后、「本局终局战报摘录」之前。
- **终局结算弹窗闭环**：`apps/web/src/components/ActionModals.tsx`（约 892 行 `phase === 'GAME_OVER'`）拿到 `game.matchId` 后，提供「查看本局复盘 / 走势」直达入口（或直接复用紧凑版复盘卡组件），避免把终局弹窗撑得过长。
- **按轮次战报查询支持**：`apps/server/src/index.ts` 的 `/api/matches/:matchId/highlights` 新增可选 `round` 查询参数，便于 UI 点击拐点或证据时按轮次定位战报。

卡片结构：

```
本局复盘                      [估算]（source=parsed 时显示）
─────────────────────────────────────
小D · 第 2 名 · 67 分
├ 最大失血：向对手实付防守费 1260（占总支出 41%，全场第 1）
│   └ 依据：第15轮 🐼 森林熊猫AI 踏入… 支付防守费 100 金币
├ 隐形损失：被【坐骑掉包卡】换走犀牛（攻 1200）
└ 一句话：你的动物都在自己身上、不在高流量格上
```

要求：

- `evidence` 每条可展开/收起，展示原始战报行（复用 `RichGameLogRow` 渲染，保持头像一致）
- `source === 'parsed'` 时卡片右上角显示「估算」小标签
- 移动端单列，不横向滚动

### 5.3 验收标准

- [ ] 三种模式（`ffa` / `fixed_2v2` / `boss_hunt`）详情页均能正确渲染复盘卡，冠军玩家/队伍显示"领先项"而非"失血项"，魔王围猎不将魔王与勇者混算
- [ ] `GAME_OVER` 结算弹窗能凭借 `game.matchId` 直达本局复盘与走势查看
- [ ] 归因函数有单测：覆盖三种模式固定输入，断言输出顺序与文案
- [ ] `source='parsed'` 的局显示「估算」标签，`source='engine'` 不显示

---

## 6. 风险与对策

| 风险 | 对策 |
|---|---|
| 文本解析金额算错（`85折原价580`、`含天气+20`、误把【出狱券】当买动物、漏算福祸相依） | 只取第一个 `金币` 前的数字；排除【出狱券】或校验动物图鉴；补全福祸相依正则；`source='parsed'` 标注"估算" |
| 延迟抵债/破产过路费漏记或银行补贴误计 | `PendingDebt` 携带 `ledgerKind`，在 4 个延迟出口按实际转移额成对记账；`ownerHarvestSubsidy` 进 `otherCashNet` 不计入过路费；断言 1（零和）与断言 2（全现金流误差 = 0）兜底 |
| 引擎累加加错位置导致重复计数 | 累加语句一律放金额确认后的末尾；由断言 1、2 自动抓错 |
| 共享金库模式重复累加 | 账本按"实际出资人"记一次，单测覆盖 2v2 共享金库局 |
| `ledgerByPlayer` 与 `timeline` 膨胀 `room:state` 广播包 | `index.ts` 在 `phase !== 'GAME_OVER'` 广播时浅拷贝剔除这两个字段；仅持久化与终局保留 |
| 组队/魔王模式直接套用个人 z-score 导致归因失真 | `buildAttribution` 按 `teamMode` 分流：`fixed_2v2` 队间聚合比较，`boss_hunt` 盟内横向对比、魔王独立归因 |
| `highlights_json` 1000 条截断或首屏 20 条分页导致拐点跳转空 | `/api/matches/:matchId/highlights` 增加可选 `round` 参数按需拉取；历史超长局 UI 标"估算" |
| 新增字段导致旧快照恢复失败或同名玩家覆盖 | 字段全部 optional + `?? {}` 兜底；**不动 schema 版本号**；落库按 `playerId -> name` 映射合并 |
| 改动 `changeCash` 影响 104 个调用点 | 新参数为 optional，缺省行为保持现金语义完全不变并自动归入 `otherCashNet`；`pnpm test` 全量回归 |

---

## 7. 提交规范

每期单独一次提交，不混在一起：

```
feat(ledger): P1 战报解析与过路费净流复盘卡
feat(ledger): P2 引擎旁路累加结构化账本与走势采样
feat(ledger): P3 因果归因算法与复盘卡明细
feat(timeline): P4 三模式对局走势图
```

提交前按 `AGENTS.md` 要求执行：

```bash
pnpm build && pnpm typecheck && pnpm test
```

---

## 8. P4：对局走势图（结算后曲线）

> 类比：王者荣耀结算后的经济/优势曲线。本文档称「走势图」。

### 8.0 前提与限制（必须先告知用户）

- **历史对局无法回填**。`match_history` 只有终局快照（`players_json`），战报里也没有逐轮资产，属结构性缺失。走势图**只对新产生的对局生效**，因此本期的采样代码应尽早合入。
- **横轴用「轮次」，不用「分钟」**。本项目的对局长度从 12 轮到 69 轮不等，按分钟会把短局挤成一团、长局失去信息量。时间戳照常采集，仅用于 tooltip 展示。
- **无数据时不渲染整张卡**，不要显示空图或占位坐标轴。

### 8.1 统一第二轴：胜利进度（三模式共用）

动物数是三种模式**共同的胜利条件**，因此统一作为第二轴，仅在分母上区分：

| 模式 | 胜利条件 | 分子 | 分母 | 取数位置 |
|---|---|---|---|---|
| 个人混战 `ffa` | 个人集齐 N 只 | 该玩家 `animals.length` | `config.winAnimalCount`（默认 10） | `PlayerState.animals` |
| 固定组队 `fixed_2v2` | 全队集齐 N 只 | **队伍全体动物合计** | `config.teamWinAnimalCount`（默认 16） | 按 `teamId` 聚合 `animals.length` |
| 魔王围猎 `boss_hunt` | 联盟集齐 N 只且破甲达标 | **联盟动物合计** | `bossHuntState.animalGoal` | `factionRole === 'alliance'` 聚合 |

统一归一化为 **0~100%**（`min(100, 分子/分母*100)`），好处：

1. 三条曲线可跨模式横向比较，也能进历史列表做「本局最高完成度」
2. 进度**允许回撤**——动物被掠夺/掉包/决斗失败会掉，回撤点正是归因要解释的拐点（与 `animal_lost_power` 因子对应）
3. 破产玩家的进度自然归 0，不需要特判

**口径要求**：

- 队伍动物数用「存活队员的动物合计」，破产队员 `animals` 已清空，直接相加即可，不要额外过滤。
- 共享金库模式只影响**现金**，不影响动物计数，不要因为共享金库就把队伍动物数重复计算。

### 8.2 三层图结构

| 模式 | 主图（实线） | 第二轴（实线，统一进度） | 第三轴（虚线，模式特有） |
|---|---|---|---|
| 个人混战 | 每人「与全场均值的总资产差」，零轴上下摆动 | 每人动物数进度 | 无 |
| 固定组队 | 每队合计总资产（共享金库取 `teamWallets[tid]`，否则队员现金相加） | 每队动物进度 | 羁绊能量 0~100%（`teamBondStates[tid].energy`） |
| 魔王围猎 | 魔王资产 vs 联盟合计资产（两条线） | 联盟动物进度 | 破甲进度 `crackCount / requiredCracks` |

**魔王围猎额外要求：双向进度赛跑**

魔王方也有明确的胜利条件（讨伐队全灭），因此除「联盟进度」外再画一条**魔王进度**＝`破产勇者数 / 勇者总数`，同样归一化到 0~100%。两条进度线谁先到 100% 谁的阵营赢，交点即转折点。这是本模式最有信息量的表达，比单纯的资产曲线更能体现非对称对抗。

### 8.3 为什么不用「绝对资产」当主图

- 混战 6~8 人时，绝对资产线会全部向右上堆叠、互相遮挡，看不出谁被甩开。改画「与全场均值的差」后，曲线围绕零轴波动，**跨越零轴的时刻就是局势反转点**。
- 组队模式绝对不能画个人线：同队两人会互相交叉，视觉上误导成「队友在对抗」。必须合并成队伍线。

### 8.4 采样（引擎侧）

**双锚点幂等采样**（按 `state.round` 覆盖更新末条，避免缺终局轮或轮次 +1 错位）：

1. **常规换轮锚点**：`GameEngine.ts` 的 `endTurn()`（约第 10588 行）内部 `state.round += 1`（约第 10617 行）**之前**——记录刚结束的当前 `state.round` 定格；
2. **终局补采锚点**：`checkWinAndFinish()`（约第 10210 行）与 `finishByRoundLimit()`（约第 12033 行）将 `state.phase` 置为 `'GAME_OVER'` 后立即调用一次（覆盖同 `round` 或补齐最终轮定格）。

```ts
// packages/shared/src/types.ts，GameState 新增可选字段
export interface TimelineSubjectSample {
  kind: 'player' | 'team' | 'faction';
  /** 玩家名 / teamId / 'alliance' | 'boss' */
  subject: string;
  assets: number;        // 复用 computeRankings/getSettlementCashShare 口径：cash + 基础 attack 合计（不含 bonusAttack）
  animals: number;
  /** 模式特有：{ bondEnergy } / { crackCount } / { bankruptAllies } */
  extra?: Record<string, number>;
}

export interface TimelineSample {
  round: number;
  ts: number;
  subjects: TimelineSubjectSample[];
}

// GameState 内
timeline?: TimelineSample[];
```

要求：

- 采样函数（建议命名 `captureTimelineSample(state)`）**只读 GameState、只写 `state.timeline`**，不修改任何玩家/棋盘状态，不参与任何判断分支。
- 若 `state.timeline` 末条的 `round === state.round`，直接原地替换为最新快照（保证幂等与终局帧准确）；正常每轮只保留一条，允许因异常跳轮产生缺轮，前端按轮次升序连线即可，不要插值补点。
- `assets` 计算**严格复用 `computeRankings` 与 `getSettlementCashShare` 的同一口径**（基础 `attack` 不含 `bonusAttack`，共享金库取 `teamWallets[tid]` 不重复计算），确保末轮采样与 `players_json` 终局资产完全一致。
- 体量控制：8 人 × 60 轮 ≈ 480 个 subject 采样；建议只保留 `assets` / `animals` 两个必填数字，`extra` 仅在对应模式写入。
- 可选字段，旧快照无此字段时用 `state.timeline ?? []` 兜底，**不改 schema 版本号**（见铁律 1），且 `index.ts` 对局进行中广播 `room:state` 时剔除本字段。

### 8.5 落库（独立表，不进 `players_json`）

**禁止把时序塞进 `players_json`**：该字段已包含 base64 头像，`getMatchDetail()` 每次都要全量 `JSON.parse`，追加时序会明显拖慢详情页。

```sql
CREATE TABLE IF NOT EXISTS match_timeline (
  match_id INTEGER NOT NULL,
  round    INTEGER NOT NULL,
  ts       INTEGER NOT NULL,
  kind     TEXT    NOT NULL,   -- player | team | faction
  subject  TEXT    NOT NULL,   -- 玩家名 / teamId / alliance|boss
  assets   INTEGER NOT NULL DEFAULT 0,
  animals  INTEGER NOT NULL DEFAULT 0,
  extra    TEXT,               -- JSON: {bondEnergy} / {crackCount} / {bankruptAllies}
  PRIMARY KEY (match_id, round, kind, subject),
  FOREIGN KEY (match_id) REFERENCES match_history(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_match_timeline_match
  ON match_timeline (match_id, round);
```

写入时机：`recordGameResult()` 内与 `match_participants`、`match_player_ledger` **同一事务**。

### 8.6 渲染（手写 SVG，不引图表库）

理由：数据点 ≤ 480，SVG 足够；项目现有依赖只有 `react / react-dom / socket.io-client / lucide-react`，引入 recharts（约 100KB）与现有「零外部资源」风格（音效为 Web Audio 合成）不一致；且队伍色与黄队深字对比度已有 `solidTextColor` 规范，手写 SVG 才能精确遵循。

组件建议：`apps/web/src/components/MatchTimelineChart.tsx`

必须支持：

- [ ] 三模式分支渲染（props 传入 `teamMode`，内部路由到三套轴配置）
- [ ] 进度轴固定 0~100%，主图轴自动缩放并留 5% 余量
- [ ] 零轴在混战模式下必须显示并加粗（区分正负）
- [ ] 队伍/玩家颜色取 `TEAM_META[tid].color` 或 `PLAYER_COLOR_OPTIONS`，不硬编码
- [ ] hover 十字线 + tooltip：轮次、各主体数值、该轮真实时间
- [ ] 点击图例可隐藏/显示单条线
- [ ] 点击曲线拐点可跳转到「本局终局战报摘录」的对应轮次（若目标轮次不在已加载的前 20 条内，自动请求 `/api/matches/:matchId/highlights?round=N` 按需拉取）
- [ ] 移动端：图高自适应，图例折行，不横向滚动
- [ ] 空数据时返回 `null`（不渲染卡片）

### 8.7 与因果归因的联动

两者共用同一份采样数据的不同维度，应放在**同一张卡片**内：

```
本局走势（曲线区）
   └ 第 9 轮资产差从 +120 掉到 -680
本局复盘（归因区）
   └ 最大失血：向对手实付防守费 1260（附原始战报行）
```

点击曲线回撤点 → 归因区自动定位到该轮的对应条目。这是两个功能的核心联动，不要做成两个独立面板。

### 8.8 验收标准

- [ ] 跑一局 ffa（≥6 人 ≥10 轮）后，`match_timeline` 行数 = 轮数 × 人数，且末轮 `assets` 与 `players_json` 终局资产一致
- [ ] 固定组队局：队伍线数值 = 两名队员现金相加（或等于 `teamWallets`），不重复计算
- [ ] 魔王围猎局：联盟进度与魔王进度两条线都存在；非回合上限（`winReason !== 'round_limit'`）终局时恰好一条为 100%（或魔王破产），回合上限守擂终局（`winReason === 'round_limit'`）允许双线均未达 100% 且清晰标注守擂获胜
- [ ] 历史 29 局打开详情页不报错、不显示空图
- [ ] `pnpm typecheck` / `pnpm test` 通过

### 8.9 工期

| 任务 | 工期 |
|---|---|
| 采样函数 + `timeline` 类型 | 0.5 天 |
| 建表 + 落库 + `/api/matches/:matchId` 返回 | 0.5 天 |
| SVG 组件（三模式分支 + tooltip + 联动） | 1 天 |
| **合计** | **约 2 天** |

**建议排期**：P4 的**8.4 采样部分应并入 P2 一起上线**（同一次改引擎），其余 UI 部分可以晚几天。否则每多等一天，就少一天的可视化数据。

---

## 9. 附：为什么不做另外两种方案

| 方案 | 否决理由 |
|---|---|
| **纯文本解析做到底**（不写 P2） | `85折原价580`、`含天气+20`、`破甲赔款` 等修饰语会让金额系统性偏差；且脏数据无法给后续功能（场均经济效率、AI 调参、排行榜新维度）复用 |
| **账本塞进 `PlayerState`** | 会随 `PendingAction`、广播事件、房间快照、`players_json` 全链路扩散；且为兼容历史数据必须动 `ACTIVE_ROOM_SCHEMA_VERSION`，而版本号变更会**静默删除所有挂起中的对局**（`RoomManager.ts:1879`） |
| **走势图用图表库（recharts / echarts）** | 数据点 ≤ 480 用不上 canvas；且与项目现有零外部资源风格、`solidTextColor` 对比度规范冲突 |
