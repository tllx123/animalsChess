import { useEffect, useRef, useState } from 'react';
import {
  START_CORNERS,
  WORD_SETS,
  getAnimalDef,
  type GameActionPayload,
  type GameState,
} from '@animal-monopoly/shared';
import {
  Coins,
  Compass,
  Crown,
  Dices,
  GitFork,
  Skull,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { AnimalCard } from './AnimalCard';
import { AnimalAvatar } from './AnimalAvatar';
import { soundService } from '../services/sound';

const LOTTERY_WHEEL_SLOTS = [
  { icon: '💰', label: '+1200 头奖', tone: 'from-amber-400 to-yellow-300 border-amber-500 text-amber-950' },
  { icon: '🐉', label: '生肖赏金', tone: 'from-rose-400 to-orange-300 border-rose-500 text-rose-950' },
  { icon: '🦁', label: '斗兽棋大奖', tone: 'from-emerald-400 to-teal-300 border-emerald-500 text-emerald-950' },
  { icon: '⭐', label: '五色星辰', tone: 'from-sky-400 to-indigo-300 border-sky-500 text-sky-950' },
  { icon: '📜', label: '智能集字', tone: 'from-purple-400 to-fuchsia-300 border-purple-500 text-purple-950' },
  { icon: '🛡️', label: '战力 +300', tone: 'from-cyan-400 to-sky-300 border-cyan-500 text-cyan-950' },
  { icon: '🎟️', label: '免罪出狱券', tone: 'from-lime-400 to-emerald-300 border-lime-500 text-lime-950' },
  { icon: '🚀', label: '风火轮加速', tone: 'from-orange-400 to-amber-300 border-orange-500 text-orange-950' },
];
// 九宫格顺时针转圈顺序（3x3 外圈索引：0->1->2->4->7->6->5->3，中心为抽奖按钮）
const WHEEL_CLOCKWISE_ORDER = [0, 1, 2, 4, 7, 6, 5, 3];

interface ActionModalsProps {
  game: GameState;
  canControlCurrent: boolean;
  suppressModal?: boolean;
  onAction: (actorId: string, action: GameActionPayload) => void;
  onRestartToLobby?: () => void;
  isHost: boolean;
}

export function ActionModals({
  game,
  canControlCurrent,
  suppressModal = false,
  onAction,
  onRestartToLobby,
  isHost,
}: ActionModalsProps) {
  const currentPlayer = game.players[game.currentPlayerIndex];
  const pending = game.pendingAction;

  // 真人抽奖转盘演出控制：点击抽奖后先播放约 1.3 秒九宫格跑马灯 + 音效，随后爆裂揭晓卡片
  const [drawSpinning, setDrawSpinning] = useState(false);
  const [spinStep, setSpinStep] = useState(0);
  const [revealBurst, setRevealBurst] = useState(false);
  const spinTimersRef = useRef<number[]>([]);

  const clearSpinTimers = () => {
    for (const id of spinTimersRef.current) {
      window.clearTimeout(id);
    }
    spinTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearSpinTimers();
  }, []);

  // 每次离开抽奖阶段或换到下一位玩家踩入 CHANCE_DRAW 时重置本地特效标志
  useEffect(() => {
    if (pending?.type === 'CHANCE_DRAW' && !drawSpinning) {
      setRevealBurst(false);
    }
    if (pending?.type !== 'CHANCE_DRAW' && pending?.type !== 'CHANCE_DISPLAY') {
      clearSpinTimers();
      setDrawSpinning(false);
      setRevealBurst(false);
    }
  }, [pending?.type]);

  const triggerInteractiveChanceDraw = (startIndex = 0) => {
    if (!currentPlayer || drawSpinning) return;
    clearSpinTimers();
    setDrawSpinning(true);
    setRevealBurst(false);

    // 16 跳先快后慢九宫格跑马灯（总计约 1360ms）
    const stepDelays = [
      60, 65, 65, 70, 70, 75, 80, 85,
      95, 105, 115, 130, 145, 165,
    ];
    let elapsed = 0;
    stepDelays.forEach((gap, idx) => {
      elapsed += gap;
      const t = window.setTimeout(() => {
        const nextVal = startIndex + idx + 1;
        setSpinStep(nextVal);
        soundService.playSpinTick(nextVal);
      }, elapsed);
      spinTimersRef.current.push(t);
    });

    // 180ms 时提交服务器真抽卡，避免网络往返额外等待
    const sendTimer = window.setTimeout(() => {
      onAction(currentPlayer.id, { type: 'CHANCE_DRAW' });
    }, 180);
    spinTimersRef.current.push(sendTimer);

    // 转盘定格爆裂揭晓
    const endTimer = window.setTimeout(() => {
      setDrawSpinning(false);
      setRevealBurst(true);
      soundService.playStar();
    }, elapsed + 160);
    spinTimersRef.current.push(endTimer);
  };

  // 终局结算弹窗
  if (game.phase === 'GAME_OVER' && game.rankings) {
    const winner = game.rankings[0];
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
        <div className="w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-amber-300 bg-[#FAF6ED] shadow-2xl">
          <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-6 text-center text-white">
            <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-white/20 text-4xl shadow-inner">
              {winner?.avatarEmoji ?? '🏆'}
            </div>
            <h2 className="flex items-center justify-center gap-2 text-2xl font-black">
              <Trophy className="h-7 w-7" /> 动物大富翁 · 终局结算
            </h2>
            <p className="mt-1 text-sm font-semibold text-amber-100">
              🎉 恭喜 {winner?.playerName} 率先集齐 {winner?.animalCount} 只动物夺得冠军！
            </p>
          </div>

          <div className="max-h-[55vh] overflow-y-auto p-6">
            <div className="mb-3 text-xs font-semibold text-slate-500">
              其余玩家按「现金 + 持有动物买入原价(攻击力)折算」总资产排名
            </div>
            <div className="space-y-2.5">
              {game.rankings.map((r) => (
                <div
                  key={r.playerId}
                  className={`flex items-center justify-between rounded-2xl border-2 p-3.5 ${
                    r.isWinner
                      ? 'border-amber-400 bg-amber-50'
                      : r.bankrupt
                        ? 'border-slate-200 bg-slate-100 opacity-70'
                        : 'border-amber-200/70 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black ${
                        r.rank === 1
                          ? 'bg-amber-500 text-white'
                          : r.rank === 2
                            ? 'bg-slate-400 text-white'
                            : r.rank === 3
                              ? 'bg-orange-400 text-white'
                              : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      #{r.rank}
                    </div>
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 bg-white text-xl"
                      style={{ borderColor: r.color }}
                    >
                      {r.avatarEmoji}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                        {r.playerName}
                        {r.isWinner && <Crown className="h-4 w-4 text-amber-500" />}
                        {r.bankrupt && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] text-rose-700">
                            破产
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        持有动物 {r.animalCount} 只（折算 {r.animalValue}） · 现金 {r.cash}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-400">总资产</div>
                    <div className="text-lg font-black text-amber-700">{r.totalAssets}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-amber-200 bg-white/80 px-6 py-4">
            {isHost && onRestartToLobby ? (
              <button
                onClick={onRestartToLobby}
                className="rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-extrabold text-white shadow hover:bg-amber-600"
              >
                返回房间大厅再来一局
              </button>
            ) : (
              <span className="text-xs font-semibold text-slate-500">等待房主开启下一局...</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (suppressModal || !pending || !currentPlayer) return null;

  // 开局掷骰选角直接通过底部主按钮操作，不遮挡棋盘
  if (pending.type === 'START_CORNER_ROLL') return null;

  // 若当前正在行动的是其他在线玩家或 AI，仅在操作台提示，不锁死屏幕观察地图！
  if (!canControlCurrent) {
    return null;
  }

  const send = (action: GameActionPayload) => onAction(currentPlayer.id, action);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[2px] sm:p-4">
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-amber-300 bg-[#FAF6ED] shadow-2xl">
        {/* 0. 幸运 5/6 点自选出发角 */}
        {pending.type === 'START_CORNER_PICK' && (
          <div className="p-6">
            <div className="flex items-center gap-2 text-amber-700">
              <Compass className="h-6 w-6" />
              <h3 className="text-xl font-black">🌟 幸运 {pending.diceValue} 点！自选出发角</h3>
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-600">
              请从以下四个角落中选择一个作为你的专属出生起点（经过自家起点领 +{game.config.passStartBonus}，停在起点领 +{game.config.landStartBonus}）：
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {START_CORNERS.map((c) => {
                const occupantsCount = game.players.filter(
                  (p, idx) => idx < game.currentPlayerIndex && p.homeCornerId === c.nodeId
                ).length;
                return (
                  <button
                    key={c.nodeId}
                    onClick={() => send({ type: 'PICK_START_CORNER', cornerNodeId: c.nodeId })}
                    className="flex flex-col items-start rounded-2xl border-2 border-amber-200 bg-white p-3.5 text-left transition hover:border-amber-500 hover:bg-amber-50/50"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xl">{c.emoji}</span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-black text-white"
                        style={{ backgroundColor: c.color }}
                      >
                        已有 {occupantsCount} 人
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-black text-slate-900">{c.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{c.description}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 0.5 狱中回合抉择（使用自有出狱券 / 500金币向其他玩家购买 / 坐牢等1回合） */}
        {pending.type === 'JAIL_TURN' && (
          <div className="p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-extrabold text-white">
                ⛓️ 生态监狱 · 停赛中
              </span>
              <span className="text-xs font-bold text-slate-600">
                现金 {currentPlayer.cash} · 余 {pending.jailTurnsLeft} 回合
              </span>
            </div>
            <h3 className="mt-3 text-xl font-black text-slate-900">
              {currentPlayer.avatarEmoji} {currentPlayer.name} 正在坐牢
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              原本需停止行动 <b>{pending.jailTurnsLeft}</b> 回合。若有【出狱券】，或向其他玩家购买【出狱券】（<b>{pending.cardPrice}</b> 金币），可立即重获自由并正常投骰前进！
            </p>

            <div className="mt-4 space-y-2.5">
              {pending.hasOwnCard && (
                <button
                  onClick={() => send({ type: 'JAIL_DECISION', choice: 'use_own' })}
                  className="flex w-full items-center justify-between rounded-2xl bg-emerald-600 px-4 py-3 text-left text-sm font-black text-white shadow-md hover:bg-emerald-700"
                >
                  <span>🎫 使用自己的【出狱券】立即出狱</span>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">免费</span>
                </button>
              )}

              {pending.sellers.length > 0 ? (
                <div className="rounded-2xl border-2 border-amber-200 bg-white p-3.5">
                  <div className="mb-2 text-xs font-black text-amber-800">
                    🤝 以下玩家手中有【出狱券】，可花 {pending.cardPrice} 金币向其购买：
                  </div>
                  <div className="space-y-2">
                    {pending.sellers.map((s) => (
                      <button
                        key={s.playerId}
                        disabled={!pending.canAffordBuy}
                        onClick={() =>
                          send({
                            type: 'JAIL_DECISION',
                            choice: 'buy_from_player',
                            sellerId: s.playerId,
                          })
                        }
                        className="flex w-full items-center justify-between rounded-xl border border-amber-300 bg-amber-50/70 px-3 py-2.5 text-xs font-extrabold text-amber-950 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <span>
                          {s.avatarEmoji} 向 <b>{s.playerName}</b> 购买出狱券（余 {s.cardCount} 张）
                        </span>
                        <span className="rounded-lg bg-amber-500 px-2 py-0.5 text-white">
                          {pending.canAffordBuy ? `-${pending.cardPrice} 金币` : '金币不足'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                !pending.hasOwnCard && (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-3 text-center text-xs text-slate-500">
                    当前场上暂无其他玩家持有【出狱券】可供购买。
                  </div>
                )
              )}

              <button
                onClick={() => send({ type: 'JAIL_DECISION', choice: 'wait' })}
                className="w-full rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                {pending.jailTurnsLeft <= 1
                  ? '⛓️ 服完最后 1 回合刑期（下回合自由）'
                  : `⛓️ 狱中停赛 1 回合（还剩 ${pending.jailTurnsLeft - 1} 回合）`}
              </button>
            </div>
          </div>
        )}

        {/* 1. 购买动物询问 */}
        {pending.type === 'BUY_PROMPT' && (
          <div className="p-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                🐾 发现无主动物栖息地
              </span>
              <span className="text-xs font-bold text-slate-600">
                {currentPlayer.avatarEmoji} {currentPlayer.name} · 现金 {currentPlayer.cash}
              </span>
            </div>

            <AnimalCard animalId={pending.animalId} />

            <div className="mt-4 rounded-2xl bg-amber-100/70 p-3 text-xs leading-relaxed text-amber-950">
              💡 花费 <b>{pending.price} 金币</b>（攻击力价格）收服它！别人踩到该格需向你支付{' '}
              <b>{getAnimalDef(pending.animalId).defense} 金币</b>（防守价）。
              {currentPlayer.ridingAnimalId === null && (
                <div className="mt-1 font-bold text-emerald-700">
                  🐎 你当前没有骑行动物，购入后将自动骑行该动物！
                </div>
              )}
            </div>

            <div className="mt-5 flex gap-3">
              <button
                onClick={() => send({ type: 'BUY_DECISION', buy: false })}
                className="flex-1 rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                暂不购买
              </button>
              <button
                disabled={currentPlayer.cash < pending.price}
                onClick={() => send({ type: 'BUY_DECISION', buy: true })}
                className="flex-[1.5] rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {currentPlayer.cash < pending.price
                  ? `金币不足（差 ${pending.price - currentPlayer.cash}）`
                  : `收服它 (-${pending.price} 金币)`}
              </button>
            </div>
          </div>
        )}

        {/* 2. 骰子岔路选择 */}
        {pending.type === 'FORK_CHOICE' && (
          <div className="p-6">
            <div className="flex items-center gap-2.5 text-amber-700">
              <GitFork className="h-6 w-6" />
              <h3 className="text-xl font-black">命运岔路口！投骰决定路线</h3>
            </div>
            <p className="mt-1.5 text-xs font-semibold text-slate-600">
              你还有 <b className="text-amber-700">{pending.remainingSteps} 步</b> 待走，请投出命运岔路骰子：
            </p>

            <div className="mt-4 space-y-2.5">
              {pending.branches.map((b) => (
                <div
                  key={b.targetNodeId}
                  className="rounded-2xl border-2 border-amber-200 bg-white p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900">{b.label}</span>
                    <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-black text-white">
                      投出 {b.diceValues.join(' / ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{b.description}</p>
                </div>
              ))}
            </div>

            <button
              onClick={() => send({ type: 'ROLL_FORK_DICE' })}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-3.5 text-base font-black text-white shadow-lg hover:brightness-105"
            >
              <Dices className="h-5 w-5" /> 投出岔路命运骰！
            </button>
          </div>
        )}

        {/* 3. 红星战斗选对手 */}
        {pending.type === 'STAR_RED_SELECT' && (
          <div className="p-6">
            <div className="flex items-center gap-2 text-rose-600">
              <Swords className="h-6 w-6" />
              <h3 className="text-xl font-black">红星 · 动物擂台决斗</h3>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              我方出战骑行：<b>{getAnimalDef(pending.myRidingAnimal.animalId).name}</b>（总攻{' '}
              <b className="text-rose-600">{pending.myAttack}</b>）。胜者免费夺取败者骑行动物，攻击相同直接平局无事发生！
            </p>

            <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {pending.candidates.map((c) => {
                const targetDef = getAnimalDef(c.ridingAnimal.animalId);
                const status =
                  pending.myAttack > c.attack
                    ? { label: '可碾压获胜', cls: 'bg-emerald-100 text-emerald-700' }
                    : pending.myAttack === c.attack
                      ? { label: '平局无事发生', cls: 'bg-slate-100 text-slate-600' }
                      : { label: '战力劣势慎选', cls: 'bg-rose-100 text-rose-700' };

                return (
                  <button
                    key={c.playerId}
                    onClick={() => send({ type: 'STAR_RED_CHOOSE', targetPlayerId: c.playerId })}
                    className="flex w-full items-center justify-between rounded-2xl border-2 border-rose-200 bg-white p-3 text-left transition hover:border-rose-500 hover:bg-rose-50/40"
                  >
                    <div className="flex items-center gap-3">
                      <AnimalAvatar animalId={targetDef.id} className="h-10 w-10 shrink-0" emojiClassName="text-3xl" />
                      <div>
                        <div className="font-extrabold text-slate-900">
                          {c.playerName} · {targetDef.name}
                        </div>
                        <div className="text-xs font-semibold text-rose-600">
                          对手骑行攻击力：{c.attack}
                          {c.ridingAnimal.bonusAttack > 0 && ` (含绿星 +${c.ridingAnimal.bonusAttack})`}
                        </div>
                      </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${status.cls}`}>
                      {status.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. 蓝星确认 */}
        {pending.type === 'STAR_BLUE_CONFIRM' && (
          <div className="p-6">
            <div className="flex items-center gap-2 text-blue-600">
              <Sparkles className="h-6 w-6" />
              <h3 className="text-xl font-black">🔵 蓝星 · 疾风免费掠夺</h3>
            </div>
            <p className="mt-1 mb-3 text-xs text-slate-600">
              {pending.isOwnAnimal
                ? '前方最近一格的动物已经是你的了，本次无事发生。'
                : pending.ownerId
                  ? `前方最近动物属于对手，你可以免费将它直接夺为己有！`
                  : '前方最近一格是无主动物，你可以直接免费收服！'}
            </p>
            <AnimalCard
              animalId={pending.animalId}
              ownerBadge={
                pending.ownerId
                  ? (() => {
                      const o = game.players.find((p) => p.id === pending.ownerId);
                      return o ? { name: o.name, color: o.color } : undefined;
                    })()
                  : undefined
              }
            />
            <button
              onClick={() => send({ type: 'STAR_BLUE_CONFIRM' })}
              className="mt-4 w-full rounded-2xl bg-blue-600 py-3 text-sm font-extrabold text-white shadow hover:bg-blue-700"
            >
              {pending.isOwnAnimal ? '确认跳过' : '免费收服 / 夺取！'}
            </button>
          </div>
        )}

        {/* 5. 黄星确认 */}
        {pending.type === 'STAR_YELLOW_CONFIRM' && (
          <div className="p-6">
            <div className="flex items-center gap-2 text-amber-600">
              <Coins className="h-6 w-6" />
              <h3 className="text-xl font-black">🟡 黄星 · 半价黄金契约</h3>
            </div>
            <p className="mt-1 mb-3 text-xs text-slate-600">
              {pending.isOwnAnimal
                ? '后方最近一格的动物已归你所有，本次无事发生。'
                : pending.ownerId
                  ? `只需支付半价 ${pending.halfPrice} 金币给原主人，即可强制夺走该动物！`
                  : `只需半价 ${pending.halfPrice} 金币即可买下后方最近动物！`}
            </p>
            <AnimalCard
              animalId={pending.animalId}
              ownerBadge={
                pending.ownerId
                  ? (() => {
                      const o = game.players.find((p) => p.id === pending.ownerId);
                      return o ? { name: o.name, color: o.color } : undefined;
                    })()
                  : undefined
              }
            />
            <div className="mt-4 flex gap-3">
              {!pending.isOwnAnimal && (
                <button
                  onClick={() => send({ type: 'STAR_YELLOW_CONFIRM', accept: false })}
                  className="flex-1 rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700"
                >
                  放弃机会
                </button>
              )}
              <button
                disabled={!pending.isOwnAnimal && !pending.canAfford}
                onClick={() =>
                  send({ type: 'STAR_YELLOW_CONFIRM', accept: !pending.isOwnAnimal })
                }
                className="flex-[1.5] rounded-2xl bg-amber-500 py-3 text-sm font-extrabold text-white shadow hover:bg-amber-600 disabled:bg-slate-300"
              >
                {pending.isOwnAnimal
                  ? '确认无事发生'
                  : pending.canAfford
                    ? `支付半价 ${pending.halfPrice} 夺取！`
                    : `金币不足 ${pending.halfPrice}`}
              </button>
            </div>
          </div>
        )}

        {/* 6. 黑星换乘 */}
        {pending.type === 'STAR_BLACK_SELECT' && (
          <div className="p-6">
            <h3 className="text-xl font-black text-slate-900">⚫ 黑星 · 更换骑行坐骑</h3>
            <p className="mt-1 text-xs text-slate-600">
              选择一只你拥有的动物作为当前骑行坐骑（将用于红星战斗与绿星 +200 强化）：
            </p>
            <div className="mt-4 grid max-h-72 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
              {pending.animals.map((a) => (
                <AnimalCard
                  key={a.instanceId}
                  animalId={a.animalId}
                  bonusAttack={a.bonusAttack}
                  isRiding={a.instanceId === pending.currentRidingId}
                  compact
                  onClick={() =>
                    send({ type: 'STAR_BLACK_CHOOSE', animalInstanceId: a.instanceId })
                  }
                />
              ))}
            </div>
            <button
              onClick={() => send({ type: 'STAR_BLACK_CHOOSE', animalInstanceId: null })}
              className="mt-4 w-full rounded-2xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              保持原样跳过
            </button>
          </div>
        )}

        {/* 7. 抽奖卡展示（支持待玩家点击转盘抽奖 + 开奖破茧特效） */}
        {(pending.type === 'CHANCE_DRAW' || (pending.type === 'CHANCE_DISPLAY' && drawSpinning)) && (
          <div className="relative overflow-hidden p-5 text-center sm:p-6">
            <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3.5 py-1 text-xs font-black text-white shadow">
              <Sparkles className="h-3.5 w-3.5" />
              {pending.type === 'CHANCE_DRAW' ? pending.tileName : '幸运转盘正在开奖...'}
            </div>
            <h3 className="text-xl font-black text-slate-900 sm:text-2xl">
              {drawSpinning ? '✨ 幸运转盘飞速转动中...' : '🎰 欢迎来到幸运大抽奖！'}
            </h3>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {drawSpinning
                ? '祈祷大奖停在你的幸运格子上吧！'
                : '点击中央【立即抽奖】或任意幸运礼盒，亲手揭晓本回合奇遇！'}
            </p>

            {/* 九宫格幸运抽奖转盘 */}
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-amber-100/90 via-violet-100/80 to-rose-100/80 p-3 shadow-inner">
              {[0, 1, 2, 3, -1, 4, 5, 6, 7].map((slotIdx, gridIdx) => {
                if (slotIdx === -1) {
                  return (
                    <button
                      key="center-draw-btn"
                      disabled={drawSpinning}
                      onClick={() => triggerInteractiveChanceDraw(0)}
                      className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 px-2 py-3 text-white shadow-lg transition-all ${
                        drawSpinning
                          ? 'cursor-wait border-amber-300 bg-gradient-to-br from-amber-500 to-rose-500 scale-95'
                          : 'animate-pulse-ring cursor-pointer border-yellow-200 bg-gradient-to-br from-violet-600 via-fuchsia-600 to-amber-500 hover:scale-105 active:scale-95'
                      }`}
                    >
                      <span className="text-2xl leading-none sm:text-3xl">
                        {drawSpinning ? '🌀' : '🎰'}
                      </span>
                      <span className="mt-1 text-xs font-black tracking-wide sm:text-sm">
                        {drawSpinning ? '开奖中...' : '点击抽奖'}
                      </span>
                    </button>
                  );
                }

                const activeSlot = WHEEL_CLOCKWISE_ORDER[spinStep % WHEEL_CLOCKWISE_ORDER.length];
                const isLit = drawSpinning && activeSlot === slotIdx;
                const item = LOTTERY_WHEEL_SLOTS[slotIdx];

                return (
                  <button
                    key={gridIdx}
                    type="button"
                    disabled={drawSpinning}
                    onClick={() => triggerInteractiveChanceDraw(slotIdx)}
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 bg-gradient-to-br p-2 transition-all duration-75 ${
                      item.tone
                    } ${
                      isLit
                        ? 'z-10 scale-105 ring-4 ring-yellow-300 brightness-110 shadow-xl'
                        : drawSpinning
                          ? 'opacity-70'
                          : 'animate-chance-float cursor-pointer shadow hover:scale-[1.03]'
                    }`}
                  >
                    <span className="text-xl leading-none sm:text-2xl">{item.icon}</span>
                    <span className="mt-1 text-[10px] font-black leading-tight sm:text-[11px]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {!drawSpinning && (
              <button
                onClick={() => triggerInteractiveChanceDraw(0)}
                className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-amber-500 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-98"
              >
                ✨ 点击立即抽奖，揭晓你的奇遇大奖！
              </button>
            )}
          </div>
        )}

        {pending.type === 'CHANCE_DISPLAY' && !drawSpinning && (
          <div className={`relative overflow-hidden p-6 text-center ${revealBurst ? 'animate-chance-reveal' : ''}`}>
            {revealBurst && (
              <div className="animate-chance-burst pointer-events-none absolute inset-4 rounded-3xl border-4 border-amber-400/70 bg-gradient-to-tr from-amber-300/25 via-transparent to-fuchsia-300/25" />
            )}
            <div
              className={`mx-auto mb-3 inline-flex rounded-full px-3.5 py-1 text-xs font-extrabold ${
                pending.card.category === 'reward'
                  ? 'bg-emerald-100 text-emerald-800'
                  : pending.card.category === 'penalty'
                    ? 'bg-rose-100 text-rose-800'
                    : pending.card.category === 'collect'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-violet-100 text-violet-800'
              }`}
            >
              {pending.card.category === 'reward'
                ? '🎁 幸运大奖卡'
                : pending.card.category === 'penalty'
                  ? '⚡ 突发事件卡'
                  : pending.card.category === 'collect'
                    ? '🀄 极稀有集字卡'
                    : '🤝 全场互动卡'}
            </div>

            <h3 className="text-2xl font-black text-slate-900">{pending.card.title}</h3>
            <p className="mt-2 rounded-2xl bg-white p-4 text-sm font-medium text-slate-700 shadow-inner">
              {pending.card.description}
            </p>

            {/* 若为集字卡，展示两组集字当前进度 */}
            {pending.card.category === 'collect' && (
              <div className="mt-3 space-y-2 rounded-2xl bg-amber-50 p-3 text-left">
                {WORD_SETS.map((ws) => {
                  const owned = currentPlayer.wordProgress[ws.id] ?? [];
                  return (
                    <div key={ws.id} className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-900">
                        {ws.name} (奖{ws.reward})：
                      </span>
                      <div className="flex gap-1">
                        {ws.chars.map((ch) => {
                          const has = owned.includes(ch) || pending.completedSetName === ws.name;
                          return (
                            <span
                              key={ch}
                              className={`flex h-6 w-6 items-center justify-center rounded-md font-black ${
                                has
                                  ? 'bg-amber-500 text-white shadow-sm'
                                  : 'bg-white text-slate-300 ring-1 ring-amber-200'
                              }`}
                            >
                              {ch}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div
              className={`mt-4 rounded-2xl p-3 text-sm font-extrabold ${
                pending.cashDelta > 0
                  ? 'bg-emerald-50 text-emerald-700 ring-2 ring-emerald-200'
                  : pending.cashDelta < 0
                    ? 'bg-rose-50 text-rose-700 ring-2 ring-rose-200'
                    : 'bg-slate-100 text-slate-700'
              }`}
            >
              {pending.outcomeText}
            </div>

            <button
              onClick={() => {
                setRevealBurst(false);
                send({ type: 'CHANCE_CONFIRM' });
              }}
              className="mt-5 w-full rounded-2xl bg-violet-600 py-3 text-sm font-extrabold text-white shadow hover:bg-violet-700"
            >
              确认并继续
            </button>
          </div>
        )}

        {/* 8. 抵债变卖资产 */}
        {pending.type === 'DEBT_SETTLE' && (
          <div className="p-6">
            <div className="flex items-center gap-2 text-rose-600">
              <Skull className="h-6 w-6" />
              <h3 className="text-xl font-black">现金不足 · 变卖动物抵债</h3>
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-600">{pending.reason}</p>

            <div className="mt-3 flex items-center justify-between rounded-2xl bg-rose-50 px-4 py-3 text-sm font-bold">
              <span className="text-slate-700">当前现金：{currentPlayer.cash}</span>
              <span className="text-rose-700">
                需偿还：{pending.amountOwed}（还差 {Math.max(0, pending.amountOwed - currentPlayer.cash)}）
              </span>
            </div>

            <div className="mt-4 max-h-60 space-y-2 overflow-y-auto">
              {currentPlayer.animals.map((a) => {
                const def = getAnimalDef(a.animalId);
                const refund = Math.floor(def.attack * game.config.sellRefundRate);
                return (
                  <div
                    key={a.instanceId}
                    className="flex items-center justify-between rounded-2xl border border-amber-200 bg-white p-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <AnimalAvatar animalId={def.id} className="h-9 w-9 shrink-0" emojiClassName="text-2xl" />
                      <div>
                        <div className="text-sm font-extrabold text-slate-900">
                          {def.name}
                          {a.instanceId === currentPlayer.ridingAnimalId && (
                            <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                              骑行中
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">原价 {def.attack}</div>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        send({ type: 'DEBT_SELL_ANIMAL', animalInstanceId: a.instanceId })
                      }
                      className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-amber-600"
                    >
                      变卖 +{refund}
                    </button>
                  </div>
                );
              })}
              {currentPlayer.animals.length === 0 && (
                <div className="rounded-2xl bg-slate-100 p-4 text-center text-xs text-slate-500">
                  名下已无任何动物可卖，请点击下方宣布破产淘汰。
                </div>
              )}
            </div>

            <button
              onClick={() => send({ type: 'DEBT_DECLARE_BANKRUPT' })}
              className="mt-4 w-full rounded-2xl bg-rose-600 py-3 text-sm font-extrabold text-white hover:bg-rose-700"
            >
              无力偿还 · 宣布破产淘汰
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
