import { useEffect, useRef, useState } from 'react';
import {
  AI_PERSONALITY_META,
  ANIMALS,
  CHANCE_MODE_LABELS,
  DEFAULT_GAME_CONFIG,
  GAME_CONFIG_PRESETS,
  LEADERBOARD_PERIOD_OPTIONS,
  LEADERBOARD_SORT_OPTIONS,
  LEADERBOARD_TEAM_MODE_OPTIONS,
  MAP_NODES,
  PLAYER_AVATARS,
  RANK_SCORE_BY_PLAYERS,
  TEAM_META,
  TEAM_MODE_DEFAULT_WIN_ANIMALS,
  TEAM_RANK_SCORE_BY_TEAMS,
  calcBankruptBuybackAnimalCap,
  getActiveTeamIds,
  validateFixed2v2Roster,
  type ChanceCardMode,
  type GameConfig,
  type LeaderboardPeriod,
  type LeaderboardSortBy,
  type LeaderboardTeamMode,
  type PlayerDexProgress,
  type PlayerHistoryRecord,
  type PlayerProfileInfo,
  type RoomState,
  type TeamId,
} from '@animal-monopoly/shared';
import {
  BookOpen,
  Bot,
  Camera,
  ChevronRight,
  Copy,
  Crown,
  Dices,
  Eye,
  HelpCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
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
import { PlayerAvatar } from './PlayerAvatar';
import { compressStaticAvatarFile } from '../utils/avatarImage';
import { getRoomSession, pruneRoomSessions } from '../utils/roomSession';

interface PublicRoomSummary {
  roomId: string;
  playerCount: number;
  spectatorCount?: number;
  status: RoomState['status'];
  hostName: string;
  disconnectedNames?: string[];
  humanSlotIds?: string[];
}

interface LobbyViewProps {
  connected: boolean;
  room: RoomState | null;
  mySlotId: string | null;
  errorMsg: string | null;
  onCreateRoom: (name: string, avatar: string, avatarImage?: string | null) => void;
  onJoinRoom: (roomId: string, name: string, avatar: string, avatarImage?: string | null) => void;
  onSpectateRoom?: (roomId: string, name: string, avatar: string, avatarImage?: string | null) => void;
  onCycleAIPersonality?: (slotId: string) => void;
  onAssignTeam?: (slotId: string, teamId: TeamId) => void;
  onRandomizeTeams?: () => void;
  onAddSlot: (kind: 'ai' | 'local', name?: string) => void;
  onRemoveSlot: (slotId: string) => void;
  onUpdateConfig: (patch: Partial<GameConfig>) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onDisbandRoom: () => void;
  onOpenDex: () => void;
  onPlayerNameSync?: (name: string) => void;
}

export function LobbyView({
  connected,
  room,
  mySlotId,
  errorMsg,
  onCreateRoom,
  onJoinRoom,
  onSpectateRoom,
  onCycleAIPersonality,
  onAssignTeam,
  onRandomizeTeams,
  onAddSlot,
  onRemoveSlot,
  onUpdateConfig,
  onStartGame,
  onLeaveRoom,
  onDisbandRoom,
  onOpenDex,
  onPlayerNameSync,
}: LobbyViewProps) {
  interface LocalProfileSnapshot {
    nickname: string;
    avatarEmoji: string;
    avatarImage: string | null;
  }
  const LOCAL_PROFILE_STORAGE_KEY = 'animal_monopoly_profile_v1';
  const DEFAULT_NICKNAME = '森林探险家';

  const readLocalProfileSnapshot = (): LocalProfileSnapshot | null => {
    try {
      const raw = window.localStorage.getItem(LOCAL_PROFILE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<LocalProfileSnapshot> | null;
      const nickname =
        typeof parsed?.nickname === 'string' ? parsed.nickname.trim().slice(0, 14) : '';
      if (!nickname) return null;
      const avatarEmoji =
        typeof parsed?.avatarEmoji === 'string' && parsed.avatarEmoji
          ? parsed.avatarEmoji
          : PLAYER_AVATARS[0];
      const avatarImage =
        typeof parsed?.avatarImage === 'string' && parsed.avatarImage
          ? parsed.avatarImage
          : null;
      return { nickname, avatarEmoji, avatarImage };
    } catch {
      return null;
    }
  };

  const writeLocalProfileSnapshot = (snapshot: LocalProfileSnapshot) => {
    const nickname = snapshot.nickname.trim().slice(0, 14);
    if (!nickname) return;
    const avatarEmoji = snapshot.avatarEmoji || PLAYER_AVATARS[0];
    const avatarImage = snapshot.avatarImage ?? null;
    try {
      window.localStorage.setItem(
        LOCAL_PROFILE_STORAGE_KEY,
        JSON.stringify({ nickname, avatarEmoji, avatarImage })
      );
    } catch {
      // 若自定义头像体积触发本地存储配额上限，降级至少保留昵称和预设头像
      try {
        window.localStorage.setItem(
          LOCAL_PROFILE_STORAGE_KEY,
          JSON.stringify({ nickname, avatarEmoji, avatarImage: null })
        );
      } catch {
        // 隐私模式等禁止写入 localStorage 时忽略
      }
    }
  };

  const [localProfileSeed] = useState<LocalProfileSnapshot | null>(() => readLocalProfileSnapshot());
  const [playerName, setPlayerName] = useState(
    () => localProfileSeed?.nickname || DEFAULT_NICKNAME
  );
  const [avatar, setAvatar] = useState(
    () => localProfileSeed?.avatarEmoji || PLAYER_AVATARS[0]
  );
  const [avatarImage, setAvatarImage] = useState<string | null>(
    () => localProfileSeed?.avatarImage ?? null
  );
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [syncedProfileHint, setSyncedProfileHint] = useState<string | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);
  const avatarTouchedRef = useRef(false);
  const nameLookupSeqRef = useRef(0);
  const [joinCode, setJoinCode] = useState('');
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [copied, setCopied] = useState(false);
  const [recognizedIp, setRecognizedIp] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<PlayerHistoryRecord[]>([]);
  const [allTimeLeaderboard, setAllTimeLeaderboard] = useState<PlayerHistoryRecord[]>([]);
  const [leaderboardFilter, setLeaderboardFilter] = useState<'all' | 'human'>('all');
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<LeaderboardPeriod>('all');
  const [leaderboardSortBy, setLeaderboardSortBy] = useState<LeaderboardSortBy>('score');
  const [leaderboardTeamMode, setLeaderboardTeamMode] = useState<LeaderboardTeamMode>('all');
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);
  const [rightTab, setRightTab] = useState<'leaderboard' | 'rules'>('leaderboard');
  const [selectedStatsPlayer, setSelectedStatsPlayer] = useState<string | null>(null);
  const [scoreRuleOpen, setScoreRuleOpen] = useState(false);
  const [scoreRuleModeTab, setScoreRuleModeTab] = useState<'ffa' | 'fixed_2v2'>('ffa');
  const [confirmDisband, setConfirmDisband] = useState(false);
  const [myDex, setMyDex] = useState<PlayerDexProgress | null>(null);
  const confirmTimerRef = useRef<number | null>(null);
  const userEditedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  const fetchRooms = async () => {
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = (await res.json()) as { rooms: PublicRoomSummary[] };
        pruneRoomSessions(data.rooms);
        setPublicRooms(data.rooms);
      }
    } catch {
      // ignore
    }
  };

  /** 判断当前浏览器是否为房间内活跃或离线参战玩家，防止刷新瞬时旧连接未超时误显为“观战” */
  const resolveReconnectInfo = (r: PublicRoomSummary) => {
    const cleanName = playerName.trim();
    const byName = Boolean(cleanName && r.disconnectedNames?.includes(cleanName));
    const saved = getRoomSession(r.roomId);
    const sameIdentity = Boolean(
      saved && (!cleanName || cleanName === DEFAULT_NICKNAME || saved.playerName === cleanName)
    );
    const bySession = Boolean(
      sameIdentity &&
        saved &&
        (Array.isArray(r.humanSlotIds)
          ? r.humanSlotIds.includes(saved.slotId)
          : r.disconnectedNames?.includes(saved.playerName))
    );
    return {
      canReconnect: byName || bySession,
      reconnectName: bySession && saved ? saved.playerName : playerName,
    };
  };

  const fetchLeaderboard = async (
    period: LeaderboardPeriod = leaderboardPeriod,
    sortBy: LeaderboardSortBy = leaderboardSortBy,
    teamMode: LeaderboardTeamMode = leaderboardTeamMode
  ) => {
    try {
      const params = new URLSearchParams({
        period,
        sortBy,
        teamMode,
      });
      const res = await fetch(`/api/leaderboard?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as { leaderboard: PlayerHistoryRecord[] };
        const nextList = data.leaderboard ?? [];
        setLeaderboard(nextList);
        if (period === 'all' && sortBy === 'score' && teamMode === 'all') {
          setAllTimeLeaderboard(nextList);
        }
      }
      // 当处于非默认筛选时，若还没缓存全部总榜，补拉一次以维持上方个人名片累计总分准确
      if ((period !== 'all' || sortBy !== 'score' || teamMode !== 'all') && allTimeLeaderboard.length === 0) {
        const allRes = await fetch('/api/leaderboard');
        if (allRes.ok) {
          const allData = (await allRes.json()) as { leaderboard: PlayerHistoryRecord[] };
          setAllTimeLeaderboard(allData.leaderboard ?? []);
        }
      }
    } catch {
      // ignore
    }
  };

  const persistProfileNow = (
    nextName: string,
    nextAvatar: string,
    nextAvatarImage?: string | null,
    syncNameProfile = true
  ) => {
    const trimmed = nextName.trim().slice(0, 14);
    if (!trimmed) return;
    writeLocalProfileSnapshot({
      nickname: trimmed,
      avatarEmoji: nextAvatar,
      avatarImage: nextAvatarImage === undefined ? avatarImage : nextAvatarImage,
    });
    const payload: {
      nickname: string;
      avatarEmoji: string;
      avatarImage?: string | null;
      syncNameProfile?: boolean;
    } = {
      nickname: trimmed,
      avatarEmoji: nextAvatar,
      syncNameProfile,
    };
    if (nextAvatarImage !== undefined) {
      payload.avatarImage = nextAvatarImage;
    }
    void fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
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

  /** 建房、入房或离焦前立刻冲刷未触发防抖的身份保存，避免因跳转卸载丢掉改名 */
  const flushPendingProfileSave = () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const trimmed = playerName.trim().slice(0, 14);
    if (!trimmed) return;
    persistProfileNow(trimmed, avatar, avatarImage, avatarTouchedRef.current);
  };

  const fetchIpProfile = async () => {
    try {
      const res = await fetch('/api/profile');
      if (!res.ok) return;
      const data = (await res.json()) as { profile?: PlayerProfileInfo };
      if (!data.profile) return;

      setRecognizedIp(data.profile.ip);
      // 若用户在本页已动手改名或换头像，绝不让在途的拉取请求覆盖当前输入
      if (userEditedRef.current) return;

      const localSaved = readLocalProfileSnapshot();
      if (localSaved?.nickname) {
        if (data.profile.nickname === localSaved.nickname) {
          if (data.profile.dex) setMyDex(data.profile.dex);
          if (!avatarTouchedRef.current) {
            const nextEmoji = data.profile.avatarEmoji || localSaved.avatarEmoji;
            const nextImage =
              data.profile.avatarImage !== undefined
                ? (data.profile.avatarImage ?? null)
                : localSaved.avatarImage;
            if (nextEmoji !== avatar) setAvatar(nextEmoji);
            if (nextImage !== avatarImage) setAvatarImage(nextImage);
            writeLocalProfileSnapshot({
              nickname: localSaved.nickname,
              avatarEmoji: nextEmoji,
              avatarImage: nextImage,
            });
          }
          return;
        }

        // 本机已记住身份但公网动态 IP 切换或被同出口其他人覆写：以本机为准并静默同步该昵称的图鉴与当前 IP 绑定
        let nextEmoji = localSaved.avatarEmoji;
        let nextImage = localSaved.avatarImage;
        try {
          const [namedRes, dexRes] = await Promise.all([
            fetch(`/api/players/${encodeURIComponent(localSaved.nickname)}/profile`),
            fetch(`/api/players/${encodeURIComponent(localSaved.nickname)}/dex`),
          ]);
          if (userEditedRef.current) return;
          if (namedRes.ok) {
            const namedData = (await namedRes.json()) as {
              profile?: {
                nickname: string;
                avatarEmoji: string | null;
                avatarImage: string | null;
              } | null;
            };
            const named = namedData.profile;
            if (named && !avatarTouchedRef.current) {
              if (named.avatarEmoji) {
                nextEmoji = named.avatarEmoji;
                setAvatar(named.avatarEmoji);
              }
              if (named.avatarImage !== undefined) {
                nextImage = named.avatarImage ?? null;
                setAvatarImage(nextImage);
              }
            }
          }
          if (dexRes.ok) {
            const dexData = (await dexRes.json()) as { dex?: PlayerProfileInfo['dex'] };
            if (dexData.dex) setMyDex(dexData.dex);
          }
        } catch {
          // 离线或接口失败时仍保留本地记忆
        }
        if (userEditedRef.current) return;
        persistProfileNow(localSaved.nickname, nextEmoji, nextImage, false);
        return;
      }

      // 首次访问或本地缓存为空时，使用服务端按 IP 记住的档案并写回 localStorage
      if (data.profile.nickname) {
        const nextEmoji = data.profile.avatarEmoji || avatar;
        const nextImage =
          data.profile.avatarImage !== undefined ? (data.profile.avatarImage ?? null) : avatarImage;
        setPlayerName(data.profile.nickname);
        onPlayerNameSync?.(data.profile.nickname);
        if (data.profile.avatarEmoji) {
          setAvatar(data.profile.avatarEmoji);
        }
        if (data.profile.avatarImage !== undefined) {
          setAvatarImage(data.profile.avatarImage ?? null);
        }
        writeLocalProfileSnapshot({
          nickname: data.profile.nickname,
          avatarEmoji: nextEmoji,
          avatarImage: nextImage,
        });
      }
      if (data.profile.dex) {
        setMyDex(data.profile.dex);
      }
    } catch {
      // ignore
    }
  };

  /** 方案 A：输入昵称后自动按昵称拉取跨设备头像档案，未在本页手动上传新图前绝不覆写同名已有头像 */
  const syncProfileByName = async (rawName: string) => {
    const trimmed = rawName.trim().slice(0, 14);
    if (!trimmed) {
      setSyncedProfileHint(null);
      return;
    }
    const seq = ++nameLookupSeqRef.current;
    try {
      const res = await fetch(`/api/players/${encodeURIComponent(trimmed)}/profile`);
      if (seq !== nameLookupSeqRef.current) return;
      if (res.ok) {
        const data = (await res.json()) as {
          profile?: {
            nickname: string;
            avatarEmoji: string | null;
            avatarImage: string | null;
          } | null;
        };
        const named = data.profile;
        if (named) {
          if (!avatarTouchedRef.current) {
            const nextEmoji = named.avatarEmoji || avatar;
            if (named.avatarEmoji) setAvatar(named.avatarEmoji);
            setAvatarImage(named.avatarImage ?? null);
            setSyncedProfileHint(
              named.avatarImage
                ? `已自动同步「${named.nickname}」跨设备自定义头像`
                : null
            );
            persistProfileNow(trimmed, nextEmoji, named.avatarImage ?? null, false);
          } else {
            setSyncedProfileHint(null);
            persistProfileNow(trimmed, avatar, avatarImage, true);
          }
          return;
        }
      }
    } catch {
      // 网络异常时回退仅记忆当前状态
    }
    if (seq !== nameLookupSeqRef.current) return;
    setSyncedProfileHint(null);
    persistProfileNow(trimmed, avatar, avatarImage, true);
  };

  const handleNameChange = (val: string) => {
    userEditedRef.current = true;
    setPlayerName(val);
    onPlayerNameSync?.(val);
    setSyncedProfileHint(null);
    const trimmed = val.trim().slice(0, 14);
    if (trimmed) {
      writeLocalProfileSnapshot({
        nickname: trimmed,
        avatarEmoji: avatar,
        avatarImage,
      });
    }
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void syncProfileByName(val);
    }, 350);
  };

  const handleNameBlur = () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      void syncProfileByName(playerName);
    }
  };

  const handleAvatarChange = (em: string) => {
    userEditedRef.current = true;
    avatarTouchedRef.current = true;
    setSyncedProfileHint(null);
    setAvatar(em);
    // 点选预设动物头像时切回对应动物形象，避免被自定义图片遮住
    setAvatarImage(null);
    setAvatarUploadError(null);
    if (avatarFileInputRef.current) avatarFileInputRef.current.value = '';
    persistProfileNow(playerName, em, null, true);
  };

  const handleAvatarFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarUploadError(null);
    setAvatarUploading(true);
    try {
      const dataUrl = await compressStaticAvatarFile(file);
      userEditedRef.current = true;
      avatarTouchedRef.current = true;
      setSyncedProfileHint(null);
      setAvatarImage(dataUrl);
      persistProfileNow(playerName, avatar, dataUrl, true);
    } catch (err) {
      setAvatarUploadError(err instanceof Error ? err.message : '头像处理失败，请重试');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleClearAvatarImage = () => {
    userEditedRef.current = true;
    avatarTouchedRef.current = true;
    setSyncedProfileHint(null);
    setAvatarImage(null);
    setAvatarUploadError(null);
    if (avatarFileInputRef.current) avatarFileInputRef.current.value = '';
    persistProfileNow(playerName, avatar, null, true);
  };

  useEffect(() => {
    if (localProfileSeed?.nickname) {
      onPlayerNameSync?.(localProfileSeed.nickname);
    }
    // 仅在首次挂载时把本地缓存昵称同步至父级状态
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setConfirmDisband(false);
    if (!room) {
      void fetchRooms();
      void fetchIpProfile();
      const timer = window.setInterval(() => {
        void fetchRooms();
      }, 4000);
      return () => window.clearInterval(timer);
    }
  }, [room]);

  useEffect(() => {
    if (!room) {
      void fetchLeaderboard(leaderboardPeriod, leaderboardSortBy, leaderboardTeamMode);
    }
  }, [room, leaderboardPeriod, leaderboardSortBy, leaderboardTeamMode]);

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

  const historySource = allTimeLeaderboard.length > 0 ? allTimeLeaderboard : leaderboard;
  const currentHistory = historySource.find((h) => h.name === playerName.trim()) ?? null;
  const visibleLeaderboard =
    leaderboardFilter === 'human' ? leaderboard.filter((item) => !item.isAI) : leaderboard;
  const currentPeriodMeta =
    LEADERBOARD_PERIOD_OPTIONS.find((opt) => opt.value === leaderboardPeriod) ??
    LEADERBOARD_PERIOD_OPTIONS[0];

  const isHost = Boolean(room && mySlotId === room.hostSlotId);

  const copyRoomCode = () => {
    if (!room) return;
    void navigator.clipboard?.writeText(room.roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F6F1E6] px-3 py-3.5 sm:px-4 sm:py-8">
      <div className="mx-auto max-w-5xl">
        {/* 顶部标题栏：手机端适度收紧字号与间距，避免标题与卡片显笨重 */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-amber-200 bg-white/85 px-4 py-3 shadow-sm backdrop-blur sm:gap-4 sm:rounded-3xl sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-xl shadow-md sm:h-12 sm:w-12 sm:rounded-2xl sm:text-2xl">
              🦁
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-black tracking-tight text-slate-900 sm:text-2xl">
                动物大富翁 · 百兽争霸
              </h1>
              <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-500 sm:text-xs">
                {ANIMALS.length} 种动物图鉴 · {MAP_NODES.length} 格多岔路大地图 · 1-8 人联机 / 同屏 / AI
              </p>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold sm:px-3 sm:text-xs ${
                connected ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
              }`}
            >
              <Wifi className="h-3.5 w-3.5 shrink-0" />
              {connected ? '联机服务已连接' : '连接服务器中...'}
            </span>
            <button
              onClick={() => {
                onPlayerNameSync?.(playerName);
                onOpenDex();
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-extrabold text-amber-900 transition hover:bg-amber-100 sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>查看 {ANIMALS.length} 动物图鉴</span>
              {myDex && myDex.collectedAnimalIds.length > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-black text-white">
                  {myDex.collectedAnimalIds.length}/{ANIMALS.length}
                </span>
              )}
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
                    onBlur={handleNameBlur}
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
                  <label className="text-xs font-bold text-slate-500">棋子头像（预设或上传静态照片）</label>
                  <div className="mt-1 flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-2.5">
                    <PlayerAvatar
                      avatarEmoji={avatar}
                      avatarImage={avatarImage}
                      alt={playerName || '我的头像'}
                      className="h-12 w-12 border-2 border-amber-400 bg-white shadow-xs"
                      emojiClassName="text-2xl"
                    />
                    <div className="min-w-0 flex-1">
                      <input
                        ref={avatarFileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAvatarFileSelected}
                        className="hidden"
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={avatarUploading}
                          onClick={() => avatarFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-2xs transition hover:bg-amber-600 disabled:opacity-50"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          {avatarUploading ? '裁剪压缩中...' : avatarImage ? '更换静态头像' : '上传个性头像'}
                        </button>
                        {avatarImage && (
                          <button
                            type="button"
                            onClick={handleClearAvatarImage}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50"
                          >
                            <RotateCcw className="h-3 w-3" /> 恢复动物头像
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[10px] font-medium text-slate-500">
                        {avatarImage
                          ? '已启用自定义静态头像（支持同 IP 与同名自动同步）'
                          : '支持 JPG / PNG / WebP 静态图，自动居中裁剪压缩'}
                      </p>
                      {syncedProfileHint && (
                        <p className="mt-0.5 text-[10px] font-bold text-emerald-600">
                          ✨ {syncedProfileHint}
                        </p>
                      )}
                      {avatarUploadError && (
                        <p className="mt-0.5 text-[10px] font-bold text-rose-600">
                          {avatarUploadError}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {PLAYER_AVATARS.map((em) => (
                      <button
                        key={em}
                        onClick={() => handleAvatarChange(em)}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 text-lg transition ${
                          !avatarImage && avatar === em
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
                    onClick={() => {
                      flushPendingProfileSave();
                      onCreateRoom(playerName, avatar, avatarImage);
                    }}
                    className="flex flex-col items-start justify-between rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-left text-white shadow-md transition hover:brightness-105 disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2 text-base font-black">
                      <Plus className="h-5 w-5" /> 创建新房间
                    </div>
                    <p className="mt-1 text-xs text-amber-50">
                      支持加AI电脑、本地热座多人、或分享房间码给好友联机（至少 2 人开局）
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
                        onClick={() => {
                          flushPendingProfileSave();
                          onJoinRoom(joinCode, playerName, avatar, avatarImage);
                        }}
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
                        const aMine = resolveReconnectInfo(a).canReconnect ? 1 : 0;
                        const bMine = resolveReconnectInfo(b).canReconnect ? 1 : 0;
                        return bMine - aMine;
                      })
                      .map((r) => {
                        const { canReconnect, reconnectName } = resolveReconnectInfo(r);
                        const canSpectate = r.status !== 'lobby' && !canReconnect && Boolean(onSpectateRoom);
                        return (
                          <div
                            key={r.roomId}
                            className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 sm:px-3.5 ${
                              canReconnect
                                ? 'border-emerald-300 bg-emerald-50/70'
                                : 'border-slate-200 bg-slate-50/70'
                            }`}
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-black text-slate-900">#{r.roomId}</span>
                                <span className="rounded bg-amber-100/90 px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-amber-800">
                                  {r.playerCount}/8 人
                                </span>
                                {(r.spectatorCount ?? 0) > 0 && (
                                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-indigo-700">
                                    <Eye className="h-2.5 w-2.5" /> {r.spectatorCount}
                                  </span>
                                )}
                                {canReconnect && (
                                  <span className="inline-flex shrink-0 items-center rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-white">
                                    可重回
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-[11px] font-medium text-slate-500">
                                房主：{r.hostName}
                              </div>
                            </div>
                            <button
                              disabled={!canReconnect && r.status !== 'lobby' && !canSpectate}
                              onClick={() => {
                                flushPendingProfileSave();
                                if (canSpectate && onSpectateRoom) {
                                  onSpectateRoom(r.roomId, playerName, avatar, avatarImage);
                                } else {
                                  onJoinRoom(r.roomId, reconnectName, avatar, avatarImage);
                                }
                              }}
                              className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white transition ${
                                canReconnect
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : r.status === 'lobby'
                                    ? 'bg-amber-500 hover:bg-amber-600'
                                    : canSpectate
                                      ? 'bg-indigo-600 hover:bg-indigo-700'
                                      : 'bg-slate-300'
                              }`}
                            >
                              {canSpectate && <Eye className="h-3 w-3" />}
                              {canReconnect
                                ? r.status === 'lobby'
                                  ? '回到房间'
                                  : '重连对局'
                                : r.status === 'lobby'
                                  ? '加入'
                                  : canSpectate
                                    ? '观战'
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
                    onClick={() => void fetchLeaderboard(leaderboardPeriod, leaderboardSortBy, leaderboardTeamMode)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" /> 刷新
                  </button>
                )}
              </div>

              {rightTab === 'leaderboard' ? (
                <div className="mt-4 flex flex-1 flex-col justify-between">
                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex shrink-0 items-center gap-1.5">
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
                            onClick={() => {
                              setScoreRuleModeTab(leaderboardTeamMode === 'fixed_2v2' ? 'fixed_2v2' : 'ffa');
                              setScoreRuleOpen(true);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setScoreRuleModeTab(leaderboardTeamMode === 'fixed_2v2' ? 'fixed_2v2' : 'ffa');
                                setScoreRuleOpen(true);
                              }
                            }}
                            aria-label="查看积分规则说明"
                            className="h-4 w-4 cursor-pointer text-amber-500 transition hover:scale-110 hover:text-amber-700"
                          />
                        </span>
                      </div>

                      {(() => {
                        const currentSortMeta =
                          LEADERBOARD_SORT_OPTIONS.find((opt) => opt.value === leaderboardSortBy) ??
                          LEADERBOARD_SORT_OPTIONS[0];
                        const currentTeamModeMeta =
                          LEADERBOARD_TEAM_MODE_OPTIONS.find((opt) => opt.value === leaderboardTeamMode) ??
                          LEADERBOARD_TEAM_MODE_OPTIONS[0];
                        const hasActiveFilter =
                          leaderboardTeamMode !== 'all' ||
                          leaderboardPeriod !== 'all' ||
                          leaderboardSortBy !== 'score';
                        const compactSummary = [
                          leaderboardTeamMode !== 'all' ? currentTeamModeMeta.label : null,
                          leaderboardPeriod !== 'all' ? currentPeriodMeta.label : null,
                          leaderboardSortBy !== 'score' ? currentSortMeta.label : null,
                        ]
                          .filter(Boolean)
                          .join('·');

                        return (
                          <div className="relative flex items-center">
                            {filterPopoverOpen && (
                              <div
                                className="fixed inset-0 z-20"
                                onClick={() => setFilterPopoverOpen(false)}
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => setFilterPopoverOpen((v) => !v)}
                              aria-label="打开排行榜筛选与排序面板"
                              aria-expanded={filterPopoverOpen}
                              className={`relative z-30 inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-black transition ${
                                hasActiveFilter
                                  ? 'border-amber-500 bg-amber-500 text-white shadow-xs hover:brightness-105'
                                  : 'border-amber-200 bg-amber-50/80 text-amber-800 hover:border-amber-400 hover:bg-amber-100/70'
                              }`}
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                              <span className="max-w-[76px] truncate sm:max-w-[120px]">
                                {hasActiveFilter ? compactSummary : '筛选'}
                              </span>
                            </button>

                            {filterPopoverOpen && (
                              <div className="absolute right-0 top-full z-30 mt-1.5 w-[264px] rounded-2xl border border-amber-200 bg-white p-3.5 shadow-xl sm:w-[292px]">
                                <div className="mb-2.5 flex items-center justify-between">
                                  <span className="text-xs font-black text-slate-800">
                                    排行榜筛选
                                  </span>
                                  <div className="flex items-center gap-2">
                                    {hasActiveFilter && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setLeaderboardTeamMode('all');
                                          setLeaderboardPeriod('all');
                                          setLeaderboardSortBy('score');
                                        }}
                                        className="text-[11px] font-bold text-amber-700 hover:underline"
                                      >
                                        重置默认
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setFilterPopoverOpen(false)}
                                      aria-label="关闭筛选面板"
                                      className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <div className="space-y-3">
                                  <div>
                                    <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                                      对局模式
                                    </div>
                                    <div className="grid grid-cols-3 gap-1.5">
                                      {LEADERBOARD_TEAM_MODE_OPTIONS.map((opt) => {
                                        const active = leaderboardTeamMode === opt.value;
                                        return (
                                          <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => setLeaderboardTeamMode(opt.value)}
                                            className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                                              active
                                                ? 'bg-amber-500 text-white shadow-2xs'
                                                : 'bg-amber-50/70 text-slate-700 hover:bg-amber-100'
                                            }`}
                                          >
                                            {opt.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  <div>
                                    <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                                      时间范围
                                    </div>
                                    <div className="grid grid-cols-3 gap-1.5">
                                      {LEADERBOARD_PERIOD_OPTIONS.map((opt) => {
                                        const active = leaderboardPeriod === opt.value;
                                        return (
                                          <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => setLeaderboardPeriod(opt.value)}
                                            className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                                              active
                                                ? 'bg-amber-500 text-white shadow-2xs'
                                                : 'bg-amber-50/70 text-slate-700 hover:bg-amber-100'
                                            }`}
                                          >
                                            {opt.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  <div>
                                    <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                                      排序依据
                                    </div>
                                    <div className="grid grid-cols-3 gap-1.5">
                                      {LEADERBOARD_SORT_OPTIONS.map((opt) => {
                                        const active = leaderboardSortBy === opt.value;
                                        return (
                                          <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => setLeaderboardSortBy(opt.value)}
                                            className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                                              active
                                                ? 'bg-amber-500 text-white shadow-2xs'
                                                : 'bg-amber-50/70 text-slate-700 hover:bg-amber-100'
                                            }`}
                                          >
                                            {opt.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {visibleLeaderboard.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/30 px-4 py-10 text-center">
                        <div className="text-3xl">🏆</div>
                        <div className="mt-2 text-sm font-black text-slate-700">
                          {leaderboardPeriod !== 'all' || leaderboardTeamMode !== 'all'
                            ? `当前筛选暂无${leaderboardFilter === 'human' ? '真人' : ''}完赛记录`
                            : leaderboardFilter === 'human' && leaderboard.length > 0
                              ? '暂无真人玩家历史积分记录'
                              : '暂无历史积分记录'}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          {leaderboardPeriod !== 'all' || leaderboardTeamMode !== 'all'
                            ? '可切换其它模式或时间范围，或完成新对局后自动上榜'
                            : '完成一局游戏后，系统将自动按昵称记录历次积分与冠亚季成绩！'}
                        </div>
                        {(leaderboardPeriod !== 'all' || leaderboardTeamMode !== 'all') && (
                          <button
                            type="button"
                            onClick={() => {
                              setLeaderboardPeriod('all');
                              setLeaderboardTeamMode('all');
                            }}
                            className="mt-3 rounded-lg bg-amber-100 px-3 py-1 text-xs font-black text-amber-800 transition hover:bg-amber-200"
                          >
                            切回全部记录
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                        {visibleLeaderboard.map((item, index) => {
                          const rank = index + 1;
                          const isMe = !item.isAI && item.name === playerName.trim();
                          const winRatePct =
                            item.gamesPlayed > 0
                              ? Math.round((item.firstCount / item.gamesPlayed) * 100)
                              : 0;
                          const avgScoreStr =
                            item.gamesPlayed > 0
                              ? (item.totalScore / item.gamesPlayed).toFixed(1)
                              : '0.0';

                          let primaryMetricValue = `${item.totalScore}`;
                          let primaryMetricLabel = currentPeriodMeta.scoreLabel;
                          if (leaderboardSortBy === 'winRate') {
                            primaryMetricValue = `${winRatePct}%`;
                            primaryMetricLabel = `胜率 · ${item.totalScore}分`;
                          } else if (leaderboardSortBy === 'avgScore') {
                            primaryMetricValue = avgScoreStr;
                            primaryMetricLabel = `场均 · ${item.totalScore}分`;
                          } else if (leaderboardSortBy === 'wins') {
                            primaryMetricValue = `${item.firstCount}冠`;
                            primaryMetricLabel = `${item.totalScore}分 · ${item.gamesPlayed}场`;
                          } else if (leaderboardSortBy === 'games') {
                            primaryMetricValue = `${item.gamesPlayed}场`;
                            primaryMetricLabel = `${item.totalScore}分 · ${item.firstCount}冠`;
                          }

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
                                    <PlayerAvatar
                                      avatarEmoji={item.avatarEmoji}
                                      avatarImage={item.avatarImage}
                                      alt={item.name}
                                      className={`h-5 w-5 border bg-white ${
                                        isMe ? 'border-amber-400' : 'border-amber-200/80'
                                      }`}
                                      emojiClassName="text-xs leading-none"
                                    />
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
                                    {item.gamesPlayed} 场 · {item.firstCount}冠 {item.secondCount}亚 {item.thirdCount}季 · 胜率 {winRatePct}%
                                  </div>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <div className="text-right">
                                  <div className="text-base font-black text-amber-700">
                                    {primaryMetricValue}
                                  </div>
                                  <div className="text-[10px] font-bold text-slate-400">
                                    {primaryMetricLabel}
                                  </div>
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
                    开局所有人掷骰决定从四个角出发（1西南/2西北/3东北/4东南/5~6自选），彻底告别后手吃亏！集齐 <b>规定动物数目(比如:15只)</b> 立即获胜，其余按「现金 + 动物买入价」排序！
                  </li>
                </ul>
              )}
            </div>
          </div>
        ) : (
          /* 已进房间：大厅等待与玩家配置 */
          <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:mt-6 sm:gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6 lg:col-span-8">
              <div className="flex flex-col gap-3 border-b border-slate-100 pb-3.5 sm:flex-row sm:items-center sm:justify-between sm:pb-4">
                <div>
                  <div className="text-[11px] font-bold text-slate-500 sm:text-xs">
                    联机房间号（分享给局域网/在线好友）
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2 sm:justify-start">
                    <span className="rounded-xl bg-amber-100 px-3 py-1 text-xl font-black tracking-widest text-amber-900 sm:px-3.5 sm:text-2xl">
                      {room.roomId}
                    </span>
                    <button
                      onClick={copyRoomCode}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" /> {copied ? '已复制' : '复制房间号'}
                    </button>
                  </div>
                </div>

                <div className={`grid gap-2 sm:flex sm:items-center ${isHost ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {isHost && (
                    <button
                      onClick={handleDisbandClick}
                      className={`whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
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
                    className="whitespace-nowrap rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    退出房间
                  </button>
                </div>
              </div>

              {/* 玩家列表：手机端标题单独占一行防挤断，添加按钮等宽双列对齐 */}
              <div className="mt-3.5 flex flex-col gap-2.5 sm:mt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="inline-flex shrink-0 flex-wrap items-center gap-1.5 whitespace-nowrap text-sm font-black text-slate-900">
                  <Users className="h-4 w-4 text-amber-600" />
                  参赛玩家 ({room.slots.length} / 8)
                  {room.config.teamMode === 'fixed_2v2' && (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-black text-indigo-800">
                      🤝 固定组队 2v2
                    </span>
                  )}
                </div>
                {isHost && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {room.config.teamMode === 'fixed_2v2' && onRandomizeTeams && (
                      <button
                        type="button"
                        onClick={onRandomizeTeams}
                        className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-amber-100 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-900 hover:bg-amber-200 sm:text-xs"
                      >
                        🎲 随机分队
                      </button>
                    )}
                    {room.slots.length < 8 && (
                      <>
                        <button
                          onClick={() => onAddSlot('ai')}
                          className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-indigo-50 px-2.5 py-1.5 text-[11px] font-extrabold text-indigo-700 hover:bg-indigo-100 sm:px-3 sm:text-xs"
                        >
                          <Bot className="h-3.5 w-3.5 shrink-0" />
                          {room.config.teamMode === 'fixed_2v2' &&
                          (room.slots.length < 4 || room.slots.length % 2 !== 0)
                            ? ' + 补AI凑对'
                            : ' + 添加 AI 对手'}
                        </button>
                        <button
                          onClick={() => onAddSlot('local')}
                          className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-emerald-50 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-700 hover:bg-emerald-100 sm:px-3 sm:text-xs"
                        >
                          <UserPlus className="h-3.5 w-3.5 shrink-0" /> + 本地同屏玩家
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {room.config.teamMode === 'fixed_2v2' && (() => {
                const activeTeams = getActiveTeamIds(Math.max(4, room.slots.length));
                const check = validateFixed2v2Roster(room.slots);
                return (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-3 py-2 text-[11px] font-bold">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeTeams.map((tid) => {
                        const meta = TEAM_META[tid];
                        const count = room.slots.filter((sl) => sl.teamId === tid).length;
                        return (
                          <span
                            key={tid}
                            className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-black"
                            style={{
                              backgroundColor: meta.badgeBg,
                              borderColor: meta.borderTint,
                              color: meta.textColor,
                            }}
                          >
                            {meta.emoji} {meta.shortName} {count}/2
                          </span>
                        );
                      })}
                    </div>
                    <span className={check.ok ? 'text-emerald-700' : 'text-rose-600'}>
                      {check.ok ? '✅ 分队就绪，可开始 2v2 对战' : `⚠️ ${check.reason}`}
                    </span>
                  </div>
                );
              })()}

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {room.slots.map((s) => {
                  const isTeamMode = room.config.teamMode === 'fixed_2v2';
                  const activeTeams = isTeamMode
                    ? getActiveTeamIds(Math.max(4, room.slots.length))
                    : [];
                  const teamMeta = isTeamMode && s.teamId ? TEAM_META[s.teamId] : null;
                  return (
                    <div
                      key={s.id}
                      className="flex flex-col gap-2 rounded-2xl border p-3"
                      style={
                        teamMeta
                          ? {
                              borderColor: teamMeta.borderTint,
                              backgroundColor: teamMeta.bgTint,
                            }
                          : {
                              borderColor: '#e2e8f0',
                              backgroundColor: 'rgba(248,250,252,0.6)',
                            }
                      }
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white"
                            style={{ borderColor: s.color }}
                          >
                            <PlayerAvatar
                              avatarEmoji={s.avatarEmoji}
                              avatarImage={s.avatarImage}
                              alt={s.name}
                              className="h-full w-full"
                              emojiClassName="text-xl"
                            />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 text-sm font-extrabold text-slate-900">
                              {s.id === mySlotId ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <span className="rounded bg-blue-700 px-1.5 py-0.2 text-xs font-black text-white">
                                    我
                                  </span>
                                  <span className="text-xs font-bold text-slate-500">({s.name})</span>
                                </span>
                              ) : (
                                s.name
                              )}
                              {s.id === room.hostSlotId && <Crown className="h-3.5 w-3.5 text-amber-500" />}
                              {teamMeta && (
                                <span
                                  className="inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.2 text-[10px] font-black shadow-2xs"
                                  style={{
                                    backgroundColor: teamMeta.badgeBg,
                                    borderColor: teamMeta.borderTint,
                                    color: teamMeta.textColor,
                                  }}
                                >
                                  {teamMeta.emoji} {teamMeta.shortName}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                              {s.isAI ? (
                                <>
                                  <span>🤖 AI 选手</span>
                                  {(() => {
                                    const pers = s.aiPersonality ?? 'steady';
                                    const pMeta = AI_PERSONALITY_META[pers];
                                    return isHost && onCycleAIPersonality ? (
                                      <button
                                        type="button"
                                        onClick={() => onCycleAIPersonality(s.id)}
                                        title={`${pMeta.desc}（点击切换 AI 性格）`}
                                        className="rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.2 text-[10px] font-extrabold text-indigo-700 transition hover:bg-indigo-100"
                                      >
                                        {pMeta.badge} ↻
                                      </button>
                                    ) : (
                                      <span
                                        title={pMeta.desc}
                                        className="rounded-md bg-indigo-50 px-1.5 py-0.2 text-[10px] font-bold text-indigo-700"
                                      >
                                        {pMeta.badge}
                                      </span>
                                    );
                                  })()}
                                </>
                              ) : s.isLocalHuman ? (
                                '🎮 本地同屏玩家'
                              ) : (
                                '🌐 在线玩家'
                              )}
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

                      {isTeamMode && isHost && onAssignTeam && (
                        <div className="flex items-center gap-1 border-t border-white/60 pt-1.5">
                          <span className="text-[10px] font-bold text-slate-500">换队：</span>
                          {activeTeams.map((tid) => {
                            const meta = TEAM_META[tid];
                            const selected = s.teamId === tid;
                            return (
                              <button
                                key={tid}
                                type="button"
                                onClick={() => onAssignTeam(s.id, tid)}
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-black transition ${
                                  selected
                                    ? 'shadow-xs ring-1'
                                    : 'border-slate-200 bg-white/80 text-slate-600 hover:bg-white'
                                }`}
                                style={
                                  selected
                                    ? {
                                        backgroundColor: meta.badgeBg,
                                        borderColor: meta.color,
                                        color: meta.textColor,
                                      }
                                    : undefined
                                }
                              >
                                {meta.emoji} {meta.shortName}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 房主设置 & 开局按钮 */}
            <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5 lg:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-black text-slate-900 sm:text-lg">对局参数设置</h2>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                    {CHANCE_MODE_LABELS[room.config.chanceCardMode ?? 'classic'].badge}
                  </span>
                </div>
                {isHost && (
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-semibold text-emerald-700">
                    <span className="truncate">
                      💾 已按「{room.slots.find((s) => s.id === room.hostSlotId)?.name ?? '房主'}」自动记住设置，下次建房无需重填
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig(DEFAULT_GAME_CONFIG)}
                      className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      ↺ 恢复默认
                    </button>
                  </div>
                )}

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

                {/* 对战赛制选择：个人混战 vs 固定组队 2v2 */}
                <div className="mt-3">
                  <div className="mb-1.5 text-[11px] font-bold text-slate-500">⚔️ 对战赛制</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateConfig({ teamMode: 'ffa' })}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        (room.config.teamMode ?? 'ffa') === 'ffa'
                          ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      } disabled:cursor-not-allowed`}
                    >
                      <div className="text-[11px] font-black">🐾 个人混战</div>
                      <div
                        className={`text-[9.5px] font-medium ${
                          (room.config.teamMode ?? 'ffa') === 'ffa' ? 'text-amber-50' : 'text-slate-400'
                        }`}
                      >
                        2~8 人各自为战
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateConfig({ teamMode: 'fixed_2v2' })}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        room.config.teamMode === 'fixed_2v2'
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                          : 'border-indigo-200 bg-indigo-50/50 text-slate-700 hover:bg-indigo-100/70'
                      } disabled:cursor-not-allowed`}
                    >
                      <div className="text-[11px] font-black">🤝 固定组队 2v2</div>
                      <div
                        className={`text-[9.5px] font-medium ${
                          room.config.teamMode === 'fixed_2v2' ? 'text-indigo-100' : 'text-slate-400'
                        }`}
                      >
                        4/6/8 人双人小队整局对抗
                      </div>
                    </button>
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

                  {room.config.teamMode === 'fixed_2v2' ? (
                    <div>
                      <div className="flex justify-between text-xs font-bold text-indigo-800">
                        <span>🤝 全队获胜所需动物总数</span>
                        <span className="font-black text-indigo-700">
                          {room.config.teamWinAnimalCount ?? TEAM_MODE_DEFAULT_WIN_ANIMALS} 只
                        </span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={40}
                        step={1}
                        disabled={!isHost}
                        value={room.config.teamWinAnimalCount ?? TEAM_MODE_DEFAULT_WIN_ANIMALS}
                        onChange={(e) => onUpdateConfig({ teamWinAnimalCount: Number(e.target.value) })}
                        className="mt-1 w-full accent-indigo-600"
                      />
                      <div className="text-[10px] text-slate-400">
                        队内两人动物合计达标即整队夺冠 · 踩队友地免租 · 字牌共享平分 · 代出无懈/0元保释
                      </div>
                    </div>
                  ) : (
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
                  )}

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
                      <span>🏠 自家领地补贴（踩自家格+100金币且攻+50）</span>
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

                    {room.config.teamMode === 'fixed_2v2' ? (
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-[11px] font-bold text-indigo-800">
                        🤝 固定组队红星规则：双方皆满 2 人有坐骑直接 2v2 对决（&gt;2 队时自选敌队）；若任一方不足 2 人，则自动按 1v1 主将单挑开打
                      </div>
                    ) : (
                      <>
                        <label
                          className={`flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] font-bold text-slate-700 ${
                            room.slots.length > 4 && isHost ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'
                          }`}
                        >
                          <span className="min-w-0">
                            🤝 红星双打组队擂台（2v2，需 &gt;4 人开启）
                            {room.slots.length <= 4 && (
                              <span className="ml-1 text-[10px] font-extrabold text-rose-600">
                                · 当前 {room.slots.length} 人（满5人解锁）
                              </span>
                            )}
                          </span>
                          <input
                            type="checkbox"
                            disabled={!isHost || room.slots.length <= 4}
                            checked={room.slots.length > 4 && Boolean(room.config.redStarTeamDuel)}
                            onChange={(e) => onUpdateConfig({ redStarTeamDuel: e.target.checked })}
                            className="h-4 w-4 shrink-0 accent-rose-600"
                          />
                        </label>
                        {room.slots.length > 4 && room.config.redStarTeamDuel && (
                          <div className="ml-3 rounded-xl border border-rose-200/80 bg-rose-50/60 px-3 py-2 text-[10.5px] font-bold text-rose-900">
                            <div className="mb-1.5 text-[10.5px] font-extrabold text-rose-900">
                              ↳ 红星触发时对战模式决定方式：
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                disabled={!isHost}
                                onClick={() => onUpdateConfig({ redStarTeamMode: 'player_choice' })}
                                className={`rounded-lg border px-2 py-1.5 text-left text-[10.5px] font-extrabold transition ${
                                  (room.config.redStarTeamMode ?? 'player_choice') === 'player_choice'
                                    ? 'border-rose-500 bg-rose-600 text-white shadow-xs'
                                    : 'border-rose-200 bg-white text-slate-700 hover:bg-rose-100/60'
                                } disabled:cursor-not-allowed`}
                              >
                                🎯 玩家自选
                                <div
                                  className={`text-[9.5px] font-medium ${
                                    (room.config.redStarTeamMode ?? 'player_choice') === 'player_choice'
                                      ? 'text-rose-100'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  踩红星时自选1v1或2v2
                                </div>
                              </button>
                              <button
                                type="button"
                                disabled={!isHost}
                                onClick={() => onUpdateConfig({ redStarTeamMode: 'random' })}
                                className={`rounded-lg border px-2 py-1.5 text-left text-[10.5px] font-extrabold transition ${
                                  room.config.redStarTeamMode === 'random'
                                    ? 'border-rose-500 bg-rose-600 text-white shadow-xs'
                                    : 'border-rose-200 bg-white text-slate-700 hover:bg-rose-100/60'
                                } disabled:cursor-not-allowed`}
                              >
                                🎲 系统随机
                                <div
                                  className={`text-[9.5px] font-medium ${
                                    room.config.redStarTeamMode === 'random'
                                      ? 'text-rose-100'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  50%概率随机抽1v1/2v2
                                </div>
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-violet-200 bg-violet-50/70 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>🃏 策略手牌槽（奇遇可获主动卡，上限3张/回合限用1张）</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.strategyCards)}
                        onChange={(e) => onUpdateConfig({ strategyCards: e.target.checked })}
                        className="h-4 w-4 accent-violet-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-sky-200 bg-gradient-to-r from-sky-50/80 to-emerald-50/70 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>🌦️ 生态天气/季度事件（每5轮换季，盘活15种生物标签）</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.ecoWeather)}
                        onChange={(e) => onUpdateConfig({ ecoWeather: e.target.checked })}
                        className="h-4 w-4 accent-sky-600"
                      />
                    </label>
                    {room.config.ecoWeather && (
                      <label className="ml-3 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-sky-200/80 bg-sky-50/60 px-3 py-1.5 text-[10.5px] font-bold text-sky-900">
                        <span>↳ 🎲 随机切换季节顺序（取消则固定按 暴雪→烈日→丰收→季风→狩猎 轮换并预告下季）</span>
                        <input
                          type="checkbox"
                          disabled={!isHost}
                          checked={room.config.ecoWeatherRandom !== false}
                          onChange={(e) => onUpdateConfig({ ecoWeatherRandom: e.target.checked })}
                          className="h-3.5 w-3.5 shrink-0 accent-sky-600"
                        />
                      </label>
                    )}

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>
                        🔄 破产回购动物（120%起每2轮+5%，每回合限赎1只，最高赎回至{' '}
                        {calcBankruptBuybackAnimalCap(room.config.winAnimalCount)}/
                        {room.config.winAnimalCount} 只）
                      </span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.bankruptBuyback)}
                        onChange={(e) => onUpdateConfig({ bankruptBuyback: e.target.checked })}
                        className="h-4 w-4 accent-emerald-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>✨ 扣款/过路费落币雨特效（仅控制天降落币，默认关闭）</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.enableCashEffectAnim)}
                        onChange={(e) => onUpdateConfig({ enableCashEffectAnim: e.target.checked })}
                        className="h-4 w-4 accent-slate-700"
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
                {isHost ? (() => {
                  const isTeamMode = room.config.teamMode === 'fixed_2v2';
                  const teamCheck = isTeamMode ? validateFixed2v2Roster(room.slots) : null;
                  const canStart = isTeamMode ? Boolean(teamCheck?.ok) : room.slots.length >= 2;
                  return (
                    <div className="space-y-1.5">
                      <button
                        onClick={onStartGame}
                        disabled={!canStart}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 py-3.5 text-base font-black text-white shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Dices className="h-5 w-5" />
                        {isTeamMode
                          ? teamCheck?.ok
                            ? `开始 ${teamCheck.teamCount} 队 2v2 对决！`
                            : '请先凑齐 4/6/8 人且每队 2 人'
                          : room.slots.length < 2
                            ? '至少需要 2 名玩家才能开始'
                            : '开始动物大富翁！'}
                      </button>
                      {!canStart && (
                        <p className="text-center text-xs font-semibold text-amber-700">
                          {isTeamMode && teamCheck && !teamCheck.ok
                            ? teamCheck.reason
                            : '请先在上方添加至少 1 位 AI 对手，或将房间码分享给好友加入后再开局'}
                        </p>
                      )}
                    </div>
                  );
                })() : (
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

            <div className="mt-4 max-h-[72dvh] space-y-3 overflow-y-auto pr-0.5 text-xs text-slate-600">
              {/* 个人混战 vs 固定组队 2v2 规则切换 Tab */}
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-1">
                <button
                  type="button"
                  onClick={() => setScoreRuleModeTab('ffa')}
                  className={`rounded-xl py-1.5 text-xs font-black transition ${
                    scoreRuleModeTab === 'ffa'
                      ? 'bg-white text-amber-800 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  👤 个人混战 (2~8人)
                </button>
                <button
                  type="button"
                  onClick={() => setScoreRuleModeTab('fixed_2v2')}
                  className={`rounded-xl py-1.5 text-xs font-black transition ${
                    scoreRuleModeTab === 'fixed_2v2'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  🤝 固定组队 2v2 (2~4队)
                </button>
              </div>

              {scoreRuleModeTab === 'ffa' ? (
                <div className="rounded-2xl bg-amber-50/80 p-3">
                  <div className="mb-2 font-black text-amber-900">
                    🏅 个人混战：按开局人数动态计分
                  </div>
                  <div className="space-y-1.5 font-bold">
                    {Object.entries(RANK_SCORE_BY_PLAYERS).map(([count, scores]) => (
                      <div
                        key={count}
                        className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl bg-white px-2.5 py-1.5 text-slate-800"
                      >
                        <span className="shrink-0 font-black text-amber-900">{count} 人局</span>
                        <div className="flex flex-wrap justify-end gap-1">
                          {scores.map((s, idx) => (
                            <span
                              key={`${count}-${idx}`}
                              className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${
                                idx === 0
                                  ? 'bg-amber-100 text-amber-700'
                                  : idx === 1
                                    ? 'bg-slate-100 text-slate-700'
                                    : 'bg-orange-50 text-orange-700'
                              }`}
                            >
                              第{idx + 1} +{s}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    除第 1 名率先集齐动物（或全员破产幸存）外，其余未破产选手优先按「现金 + 持有动物原价」总资产降序排名；未上榜名次及破产淘汰固定记 0 分（+0）。
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-indigo-50/80 p-3">
                  <div className="mb-2 font-black text-indigo-950">
                    🤝 固定组队 2v2：按队伍数计分（同队每人同享）
                  </div>
                  <div className="space-y-1.5 font-bold">
                    {Object.entries(TEAM_RANK_SCORE_BY_TEAMS).map(([teamCount, scores]) => (
                      <div
                        key={teamCount}
                        className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl bg-white px-2.5 py-1.5 text-slate-800"
                      >
                        <span className="shrink-0 font-black text-indigo-900">
                          {teamCount} 队（{Number(teamCount) * 2} 人局）
                        </span>
                        <div className="flex flex-wrap justify-end gap-1">
                          {scores.map((s, idx) => (
                            <span
                              key={`team-${teamCount}-${idx}`}
                              className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${
                                idx === 0
                                  ? 'bg-amber-100 text-amber-800'
                                  : idx === 1
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              第{idx + 1}队 +{s}/人
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 text-[11px] leading-relaxed text-slate-600">
                    除第 1 队外，其余非全队破产队伍优先按「全队总资产（现金 + 持有动物原价）」降序排名；单人破产但队友撑住拿名次时仍共享本队积分，全队双双破产或未上榜记 0 分。
                  </div>
                </div>
              )}

              <div className="space-y-1.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 leading-relaxed">
                <div className="font-black text-slate-800">🔀 模式切换与榜单说明</div>
                <p>
                  • 点击榜单右上角「筛选」可自由切换 <b>全部模式 / 个人混战 / 固定组队</b>，也可切换「总榜（含AI）」与「只看真人」。
                </p>
                <p>
                  • 「个人混战」与「固定组队」会各自独立统计积分、名次与胜场；切至「全部模式」时将两者总积分与参战场次合并排行。
                </p>
                <p>
                  • 点击任意排行榜玩家，可查看其历次参战对局，再点单局即可查阅全员资产、动物明细与本局对应积分规则。
                </p>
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
