import { useEffect, useRef, useState } from 'react';
import {
  ANIMALS,
  CHANCE_MODE_LABELS,
  GAME_CONFIG_PRESETS,
  MAP_NODES,
  PLAYER_AVATARS,
  type ChanceCardMode,
  type GameConfig,
  type PlayerHistoryRecord,
  type PlayerProfileInfo,
  type RoomState,
} from '@animal-monopoly/shared';
import {
  BookOpen,
  Bot,
  ChevronRight,
  Copy,
  Crown,
  Dices,
  HelpCircle,
  Plus,
  RefreshCw,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { RankCrownBadge } from './RankCrownBadge';
import { PlayerStatsModal } from './PlayerStatsModal';

interface PublicRoomSummary {
  roomId: string;
  playerCount: number;
  status: RoomState['status'];
  hostName: string;
  disconnectedNames?: string[];
}

interface LobbyViewProps {
  connected: boolean;
  room: RoomState | null;
  mySlotId: string | null;
  errorMsg: string | null;
  onCreateRoom: (name: string, avatar: string) => void;
  onJoinRoom: (roomId: string, name: string, avatar: string) => void;
  onAddSlot: (kind: 'ai' | 'local', name?: string) => void;
  onRemoveSlot: (slotId: string) => void;
  onUpdateConfig: (patch: Partial<GameConfig>) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onDisbandRoom: () => void;
  onOpenDex: () => void;
}

export function LobbyView({
  connected,
  room,
  mySlotId,
  errorMsg,
  onCreateRoom,
  onJoinRoom,
  onAddSlot,
  onRemoveSlot,
  onUpdateConfig,
  onStartGame,
  onLeaveRoom,
  onDisbandRoom,
  onOpenDex,
}: LobbyViewProps) {
  const [playerName, setPlayerName] = useState('森林探险家');
  const [avatar, setAvatar] = useState(PLAYER_AVATARS[0]);
  const [joinCode, setJoinCode] = useState('');
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [copied, setCopied] = useState(false);
  const [recognizedIp, setRecognizedIp] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<PlayerHistoryRecord[]>([]);
  const [leaderboardFilter, setLeaderboardFilter] = useState<'all' | 'human'>('all');
  const [rightTab, setRightTab] = useState<'leaderboard' | 'rules'>('leaderboard');
  const [selectedStatsPlayer, setSelectedStatsPlayer] = useState<string | null>(null);
  const [scoreRuleOpen, setScoreRuleOpen] = useState(false);
  const [confirmDisband, setConfirmDisband] = useState(false);
  const confirmTimerRef = useRef<number | null>(null);
  const profileLoadedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  const fetchRooms = async () => {
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = (await res.json()) as { rooms: PublicRoomSummary[] };
        setPublicRooms(data.rooms);
      }
    } catch {
      // ignore
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch('/api/leaderboard');
      if (res.ok) {
        const data = (await res.json()) as { leaderboard: PlayerHistoryRecord[] };
        setLeaderboard(data.leaderboard ?? []);
      }
    } catch {
      // ignore
    }
  };

  const fetchIpProfile = async () => {
    try {
      const res = await fetch('/api/profile');
      if (!res.ok) return;
      const data = (await res.json()) as { profile?: PlayerProfileInfo };
      if (data.profile) {
        setRecognizedIp(data.profile.ip);
        if (data.profile.nickname && !profileLoadedRef.current) {
          setPlayerName(data.profile.nickname);
        }
        if (data.profile.avatarEmoji && !profileLoadedRef.current) {
          setAvatar(data.profile.avatarEmoji);
        }
      }
    } catch {
      // ignore
    } finally {
      profileLoadedRef.current = true;
    }
  };

  const persistProfileNow = (nextName: string, nextAvatar: string) => {
    if (!nextName.trim()) return;
    void fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: nextName.trim(), avatarEmoji: nextAvatar }),
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { profile?: PlayerProfileInfo };
        if (data.profile?.ip) setRecognizedIp(data.profile.ip);
      })
      .catch(() => {
        // ignore
      });
  };

  const handleNameChange = (val: string) => {
    setPlayerName(val);
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      persistProfileNow(val, avatar);
    }, 380);
  };

  const handleAvatarChange = (em: string) => {
    setAvatar(em);
    persistProfileNow(playerName, em);
  };

  useEffect(() => {
    setConfirmDisband(false);
    if (!room) {
      void fetchRooms();
      void fetchIpProfile();
      void fetchLeaderboard();
      const timer = window.setInterval(() => {
        void fetchRooms();
      }, 4000);
      return () => window.clearInterval(timer);
    }
  }, [room]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    };
  }, []);

  const handleDisbandClick = () => {
    if (!confirmDisband) {
      setConfirmDisband(true);
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = window.setTimeout(() => setConfirmDisband(false), 3200);
      return;
    }
    setConfirmDisband(false);
    onDisbandRoom();
  };

  const currentHistory = leaderboard.find((h) => h.name === playerName.trim()) ?? null;
  const visibleLeaderboard =
    leaderboardFilter === 'human' ? leaderboard.filter((item) => !item.isAI) : leaderboard;

  const isHost = Boolean(room && mySlotId === room.hostSlotId);

  const copyRoomCode = () => {
    if (!room) return;
    void navigator.clipboard?.writeText(room.roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F6F1E6] px-4 py-8">
      <div className="mx-auto max-w-5xl">
        {/* 顶部标题栏 */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-200 bg-white/85 px-6 py-4 shadow-sm backdrop-blur">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-2xl shadow-md">
              🦁
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">
                动物大富翁 · 百兽争霸
              </h1>
              <p className="text-xs font-medium text-slate-500">
                {ANIMALS.length} 种动物图鉴 · {MAP_NODES.length} 格多岔路大地图 · 支持 1-8 人联机 / 本地同屏 / AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                connected ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
              }`}
            >
              <Wifi className="h-3.5 w-3.5" />
              {connected ? '联机服务已连接' : '连接服务器中...'}
            </span>
            <button
              onClick={onOpenDex}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 transition hover:bg-amber-100"
            >
              <BookOpen className="h-4 w-4" />
              查看 {ANIMALS.length} 动物图鉴
            </button>
          </div>
        </header>

        {errorMsg && (
          <div className="mt-4 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
            {errorMsg}
          </div>
        )}

        {/* 未进房间：创建 / 加入面板 */}
        {!room ? (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 左侧个人名片 + 创建/加入 */}
            <div className="space-y-5 rounded-3xl border border-amber-200 bg-white p-6 shadow-sm lg:col-span-7">
              <h2 className="text-lg font-black text-slate-900">1. 选择你的形象与昵称</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-500">玩家昵称（同 IP 自动记忆）</label>
                  <input
                    value={playerName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    onBlur={() => persistProfileNow(playerName, avatar)}
                    maxLength={14}
                    placeholder="输入昵称"
                    className="mt-1 w-full rounded-xl border border-amber-200 bg-amber-50/40 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-amber-500"
                  />
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                      <UserCheck className="h-3 w-3" />
                      {recognizedIp ? `IP ${recognizedIp} 已记忆` : '自动识别记忆'}
                    </span>
                    {currentHistory ? (
                      <button
                        type="button"
                        onClick={() => setSelectedStatsPlayer(currentHistory.name)}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-800 transition hover:bg-amber-200"
                        title="点击查看历史每局战绩"
                      >
                        <Trophy className="h-3 w-3" />
                        累计 {currentHistory.totalScore} 分 · {currentHistory.gamesPlayed} 场 · {currentHistory.firstCount} 冠 ›
                      </button>
                    ) : (
                      <span className="text-slate-400">暂无该昵称积分，完赛即上榜</span>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500">棋子头像</label>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {PLAYER_AVATARS.map((em) => (
                      <button
                        key={em}
                        onClick={() => handleAvatarChange(em)}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 text-xl transition ${
                          avatar === em
                            ? 'border-amber-500 bg-amber-100 scale-105'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h2 className="text-lg font-black text-slate-900">2. 创建房间 或 加入好友房间</h2>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <button
                    disabled={!connected}
                    onClick={() => onCreateRoom(playerName, avatar)}
                    className="flex flex-col items-start justify-between rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-left text-white shadow-md transition hover:brightness-105 disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2 text-base font-black">
                      <Plus className="h-5 w-5" /> 创建新房间
                    </div>
                    <p className="mt-1 text-xs text-amber-50">
                      支持 1人单机、加AI电脑、本地热座多人、或分享房间码给好友联机
                    </p>
                  </button>

                  <div className="flex flex-col justify-between rounded-2xl border-2 border-amber-200 bg-amber-50/40 p-4">
                    <div className="text-sm font-black text-slate-900">输入房间码加入联机</div>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="如 AB3K9"
                        maxLength={6}
                        className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm font-black uppercase tracking-widest outline-none focus:border-amber-500"
                      />
                      <button
                        disabled={!connected || !joinCode.trim()}
                        onClick={() => onJoinRoom(joinCode, playerName, avatar)}
                        className="shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-40"
                      >
                        加入
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 公开房间快捷列表 */}
              <div className="border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">当前活跃房间列表</span>
                  <button
                    onClick={fetchRooms}
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" /> 刷新
                  </button>
                </div>
                {publicRooms.length === 0 ? (
                  <div className="mt-2 rounded-xl bg-slate-50 py-3 text-center text-xs text-slate-400">
                    暂无房间，点击上方“创建新房间”即可立即开局
                  </div>
                ) : (
                  <div className="mt-2 space-y-2">
                    {[...publicRooms]
                      .sort((a, b) => {
                        const aMine = a.disconnectedNames?.includes(playerName.trim()) ? 1 : 0;
                        const bMine = b.disconnectedNames?.includes(playerName.trim()) ? 1 : 0;
                        return bMine - aMine;
                      })
                      .map((r) => {
                        const canReconnect = Boolean(
                          r.disconnectedNames?.includes(playerName.trim())
                        );
                        const canEnter = r.status === 'lobby' || canReconnect;
                        return (
                          <div
                            key={r.roomId}
                            className={`flex items-center justify-between rounded-xl border px-3.5 py-2 ${
                              canReconnect
                                ? 'border-emerald-300 bg-emerald-50/70'
                                : 'border-slate-200 bg-slate-50/70'
                            }`}
                          >
                            <div className="text-xs">
                              <span className="font-black text-slate-900">#{r.roomId}</span>
                              <span className="mx-2 text-slate-400">·</span>
                              <span className="text-slate-600">房主 {r.hostName}</span>
                              <span className="mx-2 text-slate-400">·</span>
                              <span className="font-semibold text-amber-700">{r.playerCount}/8 人</span>
                              {canReconnect && (
                                <span className="ml-2 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                  可重回
                                </span>
                              )}
                            </div>
                            <button
                              disabled={!canEnter}
                              onClick={() => onJoinRoom(r.roomId, playerName, avatar)}
                              className={`rounded-lg px-3 py-1 text-xs font-bold text-white transition ${
                                canReconnect
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : r.status === 'lobby'
                                    ? 'bg-amber-500 hover:bg-amber-600'
                                    : 'bg-slate-300'
                              }`}
                            >
                              {canReconnect
                                ? r.status === 'lobby'
                                  ? '回到房间'
                                  : '重连对局'
                                : r.status === 'lobby'
                                  ? '加入'
                                  : '对局中'}
                            </button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>

            {/* 右侧：历史积分榜 / 核心玩法规则速览 */}
            <div className="flex flex-col rounded-3xl border border-amber-200 bg-white p-6 shadow-sm lg:col-span-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex rounded-xl bg-amber-50 p-1">
                  <button
                    onClick={() => setRightTab('leaderboard')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
                      rightTab === 'leaderboard'
                        ? 'bg-white text-amber-800 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Trophy className="h-3.5 w-3.5 text-amber-500" /> 历史积分榜
                  </button>
                  <button
                    onClick={() => setRightTab('rules')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
                      rightTab === 'rules'
                        ? 'bg-white text-amber-800 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5 text-amber-600" /> 玩法速览
                  </button>
                </div>

                {rightTab === 'leaderboard' && (
                  <button
                    onClick={fetchLeaderboard}
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" /> 刷新
                  </button>
                )}
              </div>

              {rightTab === 'leaderboard' ? (
                <div className="mt-4 flex flex-1 flex-col justify-between">
                  <div>
                    <div className="mb-2.5 flex items-center justify-start gap-2">
                      <div className="inline-flex rounded-lg border border-amber-200 bg-amber-50/70 p-0.5">
                        <button
                          onClick={() => setLeaderboardFilter('all')}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-black transition ${
                            leaderboardFilter === 'all'
                              ? 'bg-amber-500 text-white shadow-2xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          总榜（含AI）
                        </button>
                        <button
                          onClick={() => setLeaderboardFilter('human')}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-black transition ${
                            leaderboardFilter === 'human'
                              ? 'bg-amber-500 text-white shadow-2xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          只看真人
                        </button>
                      </div>
                      <span title="积分规则说明" className="inline-flex items-center">
                        <HelpCircle
                          role="button"
                          tabIndex={0}
                          onClick={() => setScoreRuleOpen(true)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setScoreRuleOpen(true);
                            }
                          }}
                          aria-label="查看积分规则说明"
                          className="h-4 w-4 cursor-pointer text-amber-500 transition hover:scale-110 hover:text-amber-700"
                        />
                      </span>
                    </div>

                    {visibleLeaderboard.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/30 px-4 py-10 text-center">
                        <div className="text-3xl">🏆</div>
                        <div className="mt-2 text-sm font-black text-slate-700">
                          {leaderboardFilter === 'human' && leaderboard.length > 0
                            ? '暂无真人玩家历史积分记录'
                            : '暂无历史积分记录'}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          完成一局游戏后，系统将自动按昵称记录历次积分与冠亚季成绩！
                        </div>
                      </div>
                    ) : (
                      <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                        {visibleLeaderboard.map((item, index) => {
                          const rank = index + 1;
                          const isMe = !item.isAI && item.name === playerName.trim();
                          return (
                            <button
                              type="button"
                              key={item.name}
                              onClick={() => setSelectedStatsPlayer(item.name)}
                              className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition ${
                                isMe
                                  ? 'border-amber-400 bg-amber-50/90 shadow-2xs hover:bg-amber-100/80'
                                  : 'border-slate-100 bg-slate-50/60 hover:border-amber-300 hover:bg-amber-50/40'
                              }`}
                              title="点击查看每局历史战绩"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <RankCrownBadge rank={rank} size="sm" />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 text-sm font-black text-slate-900">
                                    <span className="truncate">{item.name}</span>
                                    {item.isAI && (
                                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                        AI
                                      </span>
                                    )}
                                    {isMe && (
                                      <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                                        我
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] font-medium text-slate-500">
                                    {item.gamesPlayed} 场 · {item.firstCount}冠 {item.secondCount}亚 {item.thirdCount}季
                                  </div>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <div className="text-right">
                                  <div className="text-base font-black text-amber-700">{item.totalScore}</div>
                                  <div className="text-[10px] font-bold text-slate-400">总积分</div>
                                </div>
                                <ChevronRight className="h-4 w-4 text-slate-300" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <ul className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600">
                  <li className="rounded-2xl bg-emerald-50/80 p-3">
                    <strong className="text-emerald-900">🐾 攻防双属性动物卡：</strong>
                    买下动物花「攻击力」金币；他人踩到你的动物付「防守」过路费。首只购买或未骑行时获赠自动设为骑行动物。
                  </li>
                  <li className="rounded-2xl bg-amber-50/80 p-3">
                    <strong className="text-amber-900">⭐ 五色星星格：</strong>
                    <div className="mt-1 space-y-0.5">
                      <div>🔴 <b>红星</b>：选对手比拼骑行攻击力，胜者夺其骑行动物（平局无事）</div>
                      <div>🟢 <b>绿星</b>：当前骑行动物攻击力 +200</div>
                      <div>🔵 <b>蓝星(全图唯一)</b>：先找你前方的玩家，再从其位置向前一格格找最近动物免费夺取</div>
                      <div>🟡 <b>黄星(全图唯一)</b>：先找你后方的玩家，再从其位置向后一格格找最近动物半价收服</div>
                      <div>⚫ <b>黑星</b>：更换当前骑行动物</div>
                    </div>
                  </li>
                  <li className="rounded-2xl bg-violet-50/80 p-3">
                    <strong className="text-violet-900">🎴 点击抽奖与生肖/斗兽棋：</strong>
                    踩中紫色抽奖格可亲手点击转盘抽奖！包含十二生肖、斗兽棋赏金、坐骑永强、五色星辰与极稀有集字奖励；注意路过监狱安全，但刚好踩停在监狱格将直接坐牢 3 回合！
                  </li>
                  <li className="rounded-2xl bg-sky-50/80 p-3">
                    <strong className="text-sky-900">🏆 四角出发 & 岔路胜利：</strong>
                    开局所有人掷骰决定从四个角出发（1西南/2西北/3东北/4东南/5~6自选），彻底告别后手吃亏！集齐 <b>10 只动物</b> 立即获胜，其余按「现金 + 动物买入价」排序！
                  </li>
                </ul>
              )}
            </div>
          </div>
        ) : (
          /* 已进房间：大厅等待与玩家配置 */
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-amber-200 bg-white p-6 shadow-sm lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-xs font-bold text-slate-500">联机房间号（分享给局域网/在线好友）</div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="rounded-xl bg-amber-100 px-3.5 py-1 text-2xl font-black tracking-widest text-amber-900">
                      {room.roomId}
                    </span>
                    <button
                      onClick={copyRoomCode}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" /> {copied ? '已复制' : '复制'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isHost && (
                    <button
                      onClick={handleDisbandClick}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                        confirmDisband
                          ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                          : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      {confirmDisband ? '确认解散房间？' : '解散房间'}
                    </button>
                  )}
                  <button
                    onClick={onLeaveRoom}
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    退出房间
                  </button>
                </div>
              </div>

              {/* 玩家列表 */}
              <div className="mt-4 flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 text-sm font-black text-slate-900">
                  <Users className="h-4 w-4 text-amber-600" />
                  参赛玩家 ({room.slots.length} / 8)
                </div>
                {isHost && room.slots.length < 8 && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => onAddSlot('ai')}
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100"
                    >
                      <Bot className="h-3.5 w-3.5" /> + 添加 AI 对手
                    </button>
                    <button
                      onClick={() => onAddSlot('local')}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700 hover:bg-emerald-100"
                    >
                      <UserPlus className="h-3.5 w-3.5" /> + 添加本地同屏玩家
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {room.slots.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/60 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-full border-2 bg-white text-xl"
                        style={{ borderColor: s.color }}
                      >
                        {s.avatarEmoji}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                          {s.name}
                          {s.id === room.hostSlotId && <Crown className="h-3.5 w-3.5 text-amber-500" />}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">
                          {s.isAI ? '🤖 AI 自动选手' : s.isLocalHuman ? '🎮 本地同屏玩家' : '🌐 在线玩家'}
                        </div>
                      </div>
                    </div>

                    {isHost && s.id !== room.hostSlotId && (
                      <button
                        onClick={() => onRemoveSlot(s.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="移除"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 房主设置 & 开局按钮 */}
            <div className="flex flex-col justify-between rounded-3xl border border-amber-200 bg-white p-5 shadow-sm lg:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-black text-slate-900">对局参数设置</h2>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                    {CHANCE_MODE_LABELS[room.config.chanceCardMode ?? 'classic'].badge}
                  </span>
                </div>

                {/* 一键预设流派 */}
                <div className="mt-3">
                  <div className="mb-1.5 text-[11px] font-bold text-slate-500">一键预设模式</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {GAME_CONFIG_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateConfig(preset.patch)}
                        title={preset.desc}
                        className="rounded-xl border border-amber-200 bg-amber-50/60 px-2.5 py-1.5 text-left text-[11px] font-extrabold text-slate-800 transition hover:border-amber-400 hover:bg-amber-100 disabled:opacity-60"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3.5 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-600">
                      <span>初始资金</span>
                      <span className="text-amber-700">{room.config.startingCash} 金币</span>
                    </div>
                    <input
                      type="range"
                      min={1000}
                      max={15000}
                      step={100}
                      disabled={!isHost}
                      value={room.config.startingCash}
                      onChange={(e) => onUpdateConfig({ startingCash: Number(e.target.value) })}
                      className="mt-1 w-full accent-amber-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-600">
                      <span>获胜所需动物数量</span>
                      <span className="text-amber-700">{room.config.winAnimalCount} 只</span>
                    </div>
                    <input
                      type="range"
                      min={3}
                      max={25}
                      step={1}
                      disabled={!isHost}
                      value={room.config.winAnimalCount}
                      onChange={(e) => onUpdateConfig({ winAnimalCount: Number(e.target.value) })}
                      className="mt-1 w-full accent-amber-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-600">
                      <span>棋盘投放动物个数</span>
                      <span className="text-amber-700">{room.config.boardAnimalCount ?? 90} 只</span>
                    </div>
                    <input
                      type="range"
                      min={30}
                      max={90}
                      step={5}
                      disabled={!isHost}
                      value={room.config.boardAnimalCount ?? 90}
                      onChange={(e) => onUpdateConfig({ boardAnimalCount: Number(e.target.value) })}
                      className="mt-1 w-full accent-amber-500"
                    />
                    <div className="text-[10px] text-slate-400">
                      调低动物数会加速地图奇遇与争夺（未投放格自动变为奇遇/宝箱）
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="mb-1 text-[11px] font-bold text-slate-600">过路费倍率</div>
                      <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-0.5">
                        {[0.5, 1, 1.5, 2].map((mult) => (
                          <button
                            key={mult}
                            type="button"
                            disabled={!isHost}
                            onClick={() => onUpdateConfig({ tollMultiplier: mult })}
                            className={`rounded-lg py-1 text-[10px] font-black transition ${
                              (room.config.tollMultiplier ?? 1) === mult
                                ? 'bg-amber-500 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {mult}x
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-600">
                        <span>坐牢停赛</span>
                        <span className="text-amber-700">{room.config.jailTurns ?? 3} 回合</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        disabled={!isHost}
                        value={room.config.jailTurns ?? 3}
                        onChange={(e) => onUpdateConfig({ jailTurns: Number(e.target.value) })}
                        className="mt-2 w-full accent-amber-500"
                      />
                    </div>
                  </div>

                  {/* 回合倒计时 & AI 演出倍速 */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="mb-1 text-[11px] font-bold text-slate-600">⏱️ 回合限时</div>
                      <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-0.5">
                        {[0, 30, 45, 60].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            disabled={!isHost}
                            onClick={() => onUpdateConfig({ turnTimeoutSeconds: sec })}
                            className={`rounded-lg py-1 text-[10px] font-black transition ${
                              (room.config.turnTimeoutSeconds ?? 0) === sec
                                ? 'bg-amber-500 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {sec === 0 ? '不限' : `${sec}s`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-[11px] font-bold text-slate-600">⚡ AI 倍速</div>
                      <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-0.5">
                        {([1, 1.5, 2, 3] as const).map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            disabled={!isHost}
                            onClick={() => onUpdateConfig({ aiSpeed: sp })}
                            className={`rounded-lg py-1 text-[10px] font-black transition ${
                              (room.config.aiSpeed ?? 1) === sp
                                ? 'bg-amber-500 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {sp}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 抽奖卡模式选择 */}
                  <div>
                    <div className="mb-1 text-[11px] font-bold text-slate-600">🃏 抽奖卡模式</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(Object.keys(CHANCE_MODE_LABELS) as ChanceCardMode[]).map((modeKey) => {
                        const info = CHANCE_MODE_LABELS[modeKey];
                        const active = (room.config.chanceCardMode ?? 'classic') === modeKey;
                        return (
                          <button
                            key={modeKey}
                            type="button"
                            disabled={!isHost}
                            onClick={() => onUpdateConfig({ chanceCardMode: modeKey })}
                            className={`rounded-xl border px-2.5 py-1.5 text-left transition ${
                              active
                                ? modeKey === 'hardcore'
                                  ? 'border-rose-500 bg-rose-50 text-rose-900 ring-1 ring-rose-400'
                                  : 'border-amber-500 bg-amber-100/90 text-amber-950 ring-1 ring-amber-400'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <div className="text-[11px] font-black">{info.badge}</div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-1 text-[10px] font-medium text-slate-500">
                      {CHANCE_MODE_LABELS[room.config.chanceCardMode ?? 'classic'].desc}
                    </div>
                  </div>

                  {/* 规则开关组 */}
                  <div className="space-y-1.5">
                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>🐾 开局每人送 1 只初始小坐骑</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.startWithFreeAnimal)}
                        onChange={(e) => onUpdateConfig({ startWithFreeAnimal: e.target.checked })}
                        className="h-4 w-4 accent-emerald-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>➕ 启用十字起点（4格无事件小转盘）</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={room.config.crossStartLoop !== false}
                        onChange={(e) => onUpdateConfig({ crossStartLoop: e.target.checked })}
                        className="h-4 w-4 accent-slate-700"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/60 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>🏠 自家领地补贴（踩自家格+100金币且攻+25）</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.homeTileBonus)}
                        onChange={(e) => onUpdateConfig({ homeTileBonus: e.target.checked })}
                        className="h-4 w-4 accent-sky-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>🗺️ 每局随机地形与飞跃陷阱</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={room.config.dynamicMap !== false}
                        onChange={(e) => onUpdateConfig({ dynamicMap: e.target.checked })}
                        className="h-4 w-4 accent-amber-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/60 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>🌿 生态套装羁绊（同生态凑3只路费+20%，上限+200）</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.ecosystemSynergy)}
                        onChange={(e) => onUpdateConfig({ ecosystemSynergy: e.target.checked })}
                        className="h-4 w-4 accent-teal-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/60 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>🎲 红星决斗拼点波动（双方各投D6×50战力）</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.redStarDuelDice)}
                        onChange={(e) => onUpdateConfig({ redStarDuelDice: e.target.checked })}
                        className="h-4 w-4 accent-rose-600"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                        <span>🎲 随机顺序</span>
                        <input
                          type="checkbox"
                          disabled={!isHost}
                          checked={room.config.randomTurnOrder !== false}
                          onChange={(e) => onUpdateConfig({ randomTurnOrder: e.target.checked })}
                          className="h-3.5 w-3.5 accent-amber-600"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                        <span>🧭 随机四角</span>
                        <input
                          type="checkbox"
                          disabled={!isHost}
                          checked={room.config.randomStartCorner !== false}
                          onChange={(e) => onUpdateConfig({ randomStartCorner: e.target.checked })}
                          className="h-3.5 w-3.5 accent-amber-600"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                {isHost ? (
                  <button
                    onClick={onStartGame}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 py-3.5 text-base font-black text-white shadow-lg transition hover:brightness-105"
                  >
                    <Dices className="h-5 w-5" /> 开始动物大富翁！
                  </button>
                ) : (
                  <div className="rounded-2xl bg-slate-100 py-3.5 text-center text-sm font-bold text-slate-600">
                    等待房主开始游戏...
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <PlayerStatsModal
        playerName={selectedStatsPlayer}
        onClose={() => setSelectedStatsPlayer(null)}
      />

      {scoreRuleOpen && (
        <div
          onClick={() => setScoreRuleOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border-2 border-amber-300 bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-base font-black text-slate-900">
                <Trophy className="h-5 w-5 text-amber-500" /> 历史积分榜规则说明
              </div>
              <button
                type="button"
                onClick={() => setScoreRuleOpen(false)}
                className="rounded-xl p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-600">
              <div className="rounded-2xl bg-amber-50/80 p-3">
                <div className="mb-2 font-black text-amber-900">🏅 单局终局名次加分</div>
                <div className="grid grid-cols-2 gap-1.5 font-bold">
                  <div className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5 text-slate-800">
                    <span>🥇 第 1 名</span>
                    <span className="font-black text-amber-600">+10 分</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5 text-slate-800">
                    <span>🥈 第 2 名</span>
                    <span className="font-black text-slate-600">+5 分</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5 text-slate-800">
                    <span>🥉 第 3 名</span>
                    <span className="font-black text-orange-600">+2 分</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5 text-slate-800">
                    <span>🎖️ 第 4 名</span>
                    <span className="font-black text-slate-500">+1 分</span>
                  </div>
                </div>
                <div className="mt-2 text-[11px] text-slate-500">
                  第 5 名及以后不计分（+0）；排名优先按是否冠军、未破产淘汰顺序、总资产与动物数量排序。
                </div>
              </div>

              <div className="space-y-1.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 leading-relaxed">
                <div className="font-black text-slate-800">📊 统计与战报说明</div>
                <p>• 真人与 AI 对局成绩均按昵称持久化入库，支持在榜单上方切换「总榜（含AI）」与「只看真人」。</p>
                <p>• 点击任意排行榜玩家，可查看其历次参战对局，再点单局即可查阅全员资产、动物明细与高光战报。</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setScoreRuleOpen(false)}
              className="mt-4 w-full rounded-2xl bg-amber-500 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-amber-600"
            >
              我知道了
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
