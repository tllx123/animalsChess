import { useEffect, useRef, useState } from 'react';
import {
  AI_PERSONALITY_META,
  ANIMALS,
  BOSS_ALLIANCE_TEAM_IDS,
  BOSS_FACTION_META,
  BOSS_HUNT_MIN_BOARD_ANIMALS,
  BOSS_HUNT_VALID_MAX_ROUNDS,
  CHANCE_MODE_LABELS,
  DEFAULT_GAME_CONFIG,
  GAME_CONFIG_PRESETS,
  LEADERBOARD_PERIOD_OPTIONS,
  LEADERBOARD_SORT_OPTIONS,
  LEADERBOARD_TEAM_MODE_OPTIONS,
  MAP_NODES,
  PLAYER_AVATARS,
  PLAYER_COLOR_OPTIONS,
  RANK_SCORE_BY_PLAYERS,
  TEAM_ECONOMY_MODE_META,
  TEAM_IDS,
  TEAM_META,
  TEAM_MODE_DEFAULT_WIN_ANIMALS,
  TEAM_RANK_SCORE_BY_TEAMS,
  calcBankruptBuybackAnimalCap,
  calcBossStartingCash,
  getActiveTeamIds,
  getBossAllianceTeamMeta,
  getBossHuntScaleConfig,
  validateBossHuntRoster,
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
  type TeamEconomyMode,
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

/** 房间列表阶段状态展示元数据 */
function getRoomStatusMeta(status: RoomState['status']): {
  label: string;
  badgeClass: string;
  dotClass: string;
} {
  switch (status) {
    case 'lobby':
      return {
        label: '开盘准备',
        badgeClass: 'bg-sky-100/90 text-sky-800 ring-1 ring-sky-200/80',
        dotClass: 'bg-sky-500',
      };
    case 'playing':
      return {
        label: '游戏中',
        badgeClass: 'bg-orange-100/90 text-orange-800 ring-1 ring-orange-200/80',
        dotClass: 'bg-orange-500 animate-pulse',
      };
    case 'finished':
      return {
        label: '已结算',
        badgeClass: 'bg-slate-200/80 text-slate-700 ring-1 ring-slate-300/70',
        dotClass: 'bg-slate-400',
      };
  }
}

/** 检索个人混战代表色配置与明度高对比投影样式 */
function getFfaColorMeta(hex: string) {
  const upper = hex.toUpperCase();
  const opt = PLAYER_COLOR_OPTIONS.find((o) => o.color.toUpperCase() === upper);
  return {
    name: opt?.name ?? hex,
    solidTextColor: opt?.solidTextColor ?? '#FFFFFF',
    textShadow:
      upper === '#EAB308' || upper === '#84CC16'
        ? '0 1px 2px rgba(54, 83, 20, 0.45)'
        : undefined,
  };
}

/** 大厅实心色块选中态统一样式（全色统一白字，亮色配深投影保障对比度） */
function getLobbySolidChipStyle(color: string) {
  const upper = color.toUpperCase();
  return {
    backgroundColor: color,
    borderColor: color,
    color: '#FFFFFF',
    textShadow:
      upper === '#EAB308' || upper === '#84CC16'
        ? '0 1px 2px rgba(54, 83, 20, 0.48)'
        : undefined,
  };
}

/** 统一正圆形队伍色点（确保8色全部呈一致正圆，选中在实心底色上加白圈防融色） */
function TeamColorDot({
  color,
  onSolidBg = false,
  sizeClass = 'h-2.5 w-2.5',
}: {
  color: string;
  onSolidBg?: boolean;
  sizeClass?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full ${sizeClass} ${
        onSolidBg ? 'border border-white/90 shadow-2xs' : 'ring-1 ring-black/10'
      }`}
      style={{ backgroundColor: color }}
    />
  );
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
  onAssignColor?: (slotId: string, color: string) => void;
  onRespondColorSwap?: (requestId: string, accept: boolean) => void;
  onCancelColorSwap?: (requestId: string) => void;
  onChangeTeamColor?: (oldTeamId: TeamId, newTeamId: TeamId) => void;
  onRandomizeTeams?: () => void;
  onSetBossSlot?: (slotId: string) => void;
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
  onAssignColor,
  onRespondColorSwap,
  onCancelColorSwap,
  onChangeTeamColor,
  onRandomizeTeams,
  onSetBossSlot,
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
  const [scoreRuleModeTab, setScoreRuleModeTab] = useState<'ffa' | 'fixed_2v2' | 'boss_hunt'>('ffa');
  const [configGuideOpen, setConfigGuideOpen] = useState(false);
  const [configGuideTab, setConfigGuideTab] = useState<'all' | 'base' | 'modules' | 'team' | 'boss'>('all');
  const [confirmDisband, setConfirmDisband] = useState(false);
  const [editingTeamColorId, setEditingTeamColorId] = useState<TeamId | null>(null);
  const [editingColorSlotId, setEditingColorSlotId] = useState<string | null>(null);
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
                        const statusMeta = getRoomStatusMeta(r.status);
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
                                <span
                                  className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${statusMeta.badgeClass}`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                                  {statusMeta.label}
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
            <div
              className={`flex flex-col rounded-3xl border border-amber-200 bg-white p-6 shadow-sm lg:col-span-5 ${
                rightTab === 'leaderboard' && visibleLeaderboard.length > 0
                  ? 'lg:h-0 lg:min-h-full'
                  : ''
              }`}
            >
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 pb-3">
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
                <div className="mt-4 flex min-h-0 flex-1 flex-col">
                  <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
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
                              setScoreRuleModeTab(
                                leaderboardTeamMode === 'fixed_2v2'
                                  ? 'fixed_2v2'
                                  : leaderboardTeamMode === 'boss_hunt'
                                    ? 'boss_hunt'
                                    : 'ffa'
                              );
                              setScoreRuleOpen(true);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setScoreRuleModeTab(
                                  leaderboardTeamMode === 'fixed_2v2'
                                    ? 'fixed_2v2'
                                    : leaderboardTeamMode === 'boss_hunt'
                                      ? 'boss_hunt'
                                      : 'ffa'
                                );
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
                      <div className="max-h-[380px] min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 lg:max-h-none">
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
                  <li className="rounded-2xl bg-purple-50/85 p-3">
                    <strong className="text-purple-950">👹 魔王围猎（3~6人 1vN 非对称对抗）：</strong>
                    1 位先手大魔王自带 1140~1250 档不掉地本命兽王、手牌上限 4 张与霸体韧性盾，回合前二选一「双骰狂飙 / 暗影摸牌」；2~5 位勇者共享免租与字牌，踩红星自动 2v1 围殴破甲夺赏金，必须在限时轮数内打倒魔王或达成「动物数 + 破甲」双达标，否则大魔王守擂获胜！
                  </li>
                </ul>
              )}
            </div>
          </div>
        ) : (
          /* 已进房间：大厅等待与玩家配置 */
          <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:mt-6 sm:gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6 lg:col-span-8 lg:min-h-[580px]">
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
                  参赛玩家 ({room.slots.length} / {room.config.teamMode === 'boss_hunt' ? 6 : 8})
                  {room.config.teamMode === 'fixed_2v2' && (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-black text-indigo-800">
                      🤝 固定组队 2v2
                    </span>
                  )}
                  {room.config.teamMode === 'boss_hunt' && (
                    <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-black text-purple-900">
                      👹 魔王围猎 1vN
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
                    {room.slots.length < (room.config.teamMode === 'boss_hunt' ? 6 : 8) && (
                      <>
                        <button
                          onClick={() => onAddSlot('ai')}
                          className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-indigo-50 px-2.5 py-1.5 text-[11px] font-extrabold text-indigo-700 hover:bg-indigo-100 sm:px-3 sm:text-xs"
                        >
                          <Bot className="h-3.5 w-3.5 shrink-0" />
                          {room.config.teamMode === 'fixed_2v2' &&
                          (room.slots.length < 4 || room.slots.length % 2 !== 0)
                            ? ' + 补AI凑对'
                            : room.config.teamMode === 'boss_hunt' && room.slots.length < 3
                              ? ' + 补AI凑3人开战'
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

              {room.config.teamMode === 'ffa' &&
                mySlotId &&
                (room.pendingColorSwaps ?? []).some((req) => req.targetSlotId === mySlotId) && (
                  <div className="mt-2.5 space-y-2">
                    {(room.pendingColorSwaps ?? [])
                      .filter((req) => req.targetSlotId === mySlotId)
                      .map((req) => {
                        const reqSlot = room.slots.find((sl) => sl.id === req.requesterSlotId);
                        const srcMeta = getFfaColorMeta(req.sourceColor);
                        const tgtMeta = getFfaColorMeta(req.targetColor);
                        const isProxy = req.requesterSlotId !== req.sourceSlotId;
                        return (
                          <div
                            key={req.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50/90 px-3 py-2 text-xs font-bold text-amber-950 shadow-sm"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-300 bg-white">
                                <PlayerAvatar
                                  avatarEmoji={req.requesterEmoji}
                                  avatarImage={req.requesterAvatarImage ?? reqSlot?.avatarImage}
                                  alt={req.requesterName}
                                  className="h-full w-full"
                                  emojiClassName="text-sm"
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-1 leading-snug">
                                <span className="font-black text-slate-900">
                                  {req.requesterName}
                                </span>
                                <span>
                                  {isProxy
                                    ? `请求将 ${req.sourceSlotName} 的`
                                    : '请求将 TA 的'}
                                </span>
                                <span
                                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-black shadow-2xs"
                                  style={{
                                    backgroundColor: req.sourceColor,
                                    color: srcMeta.solidTextColor,
                                    textShadow: srcMeta.textShadow,
                                  }}
                                >
                                  {srcMeta.name}
                                </span>
                                <span>⇄ 与你的</span>
                                <span
                                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-black shadow-2xs"
                                  style={{
                                    backgroundColor: req.targetColor,
                                    color: tgtMeta.solidTextColor,
                                    textShadow: tgtMeta.textShadow,
                                  }}
                                >
                                  {tgtMeta.name}
                                </span>
                                <span>互换颜色</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onRespondColorSwap?.(req.id, true)}
                                className="shrink-0 whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-black text-white shadow-2xs transition hover:bg-emerald-700"
                              >
                                ✓ 同意互换
                              </button>
                              <button
                                type="button"
                                onClick={() => onRespondColorSwap?.(req.id, false)}
                                className="shrink-0 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
                              >
                                婉拒
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}

              {room.config.teamMode === 'fixed_2v2' && (() => {
                const activeTeams = getActiveTeamIds(
                  Math.max(4, room.slots.length),
                  room.config.teamColors
                );
                const check = validateFixed2v2Roster(room.slots);
                const activeEditingTeam =
                  isHost &&
                  onChangeTeamColor &&
                  editingTeamColorId &&
                  activeTeams.includes(editingTeamColorId)
                    ? editingTeamColorId
                    : null;
                return (
                  <div className="mt-2.5 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-3 py-2 text-[11px] font-bold">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeTeams.map((tid, idx) => {
                          const meta = TEAM_META[tid];
                          const count = room.slots.filter((sl) => sl.teamId === tid).length;
                          const isEditing = activeEditingTeam === tid;
                          return isHost && onChangeTeamColor ? (
                            <button
                              key={tid}
                              type="button"
                              onClick={() =>
                                setEditingTeamColorId((prev) => (prev === tid ? null : tid))
                              }
                              title={`点击更换第 ${idx + 1} 支队伍的颜色`}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-black transition hover:brightness-95 ${
                                isEditing ? 'ring-2 ring-indigo-500 ring-offset-1' : ''
                              }`}
                              style={{
                                backgroundColor: meta.badgeBg,
                                borderColor: isEditing ? meta.color : meta.borderTint,
                                color: meta.textColor,
                              }}
                            >
                              <TeamColorDot color={meta.color} />
                              <span>
                                {meta.shortName} {count}/2
                              </span>
                              <span className="ml-0.5 text-[9px] opacity-75">🎨</span>
                            </button>
                          ) : (
                            <span
                              key={tid}
                              className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-black"
                              style={{
                                backgroundColor: meta.badgeBg,
                                borderColor: meta.borderTint,
                                color: meta.textColor,
                              }}
                            >
                              <TeamColorDot color={meta.color} />
                              <span>
                                {meta.shortName} {count}/2
                              </span>
                            </span>
                          );
                        })}
                        {isHost && onChangeTeamColor && (
                          <span className="text-[10px] font-semibold text-indigo-700/80">
                            点队标换色
                          </span>
                        )}
                      </div>
                      <span className={check.ok ? 'text-emerald-700' : 'text-rose-600'}>
                        {check.ok ? '✅ 分队就绪，可开始 2v2 对战' : `⚠️ ${check.reason}`}
                      </span>
                    </div>

                    {activeEditingTeam && (
                      <div className="mt-2 rounded-xl border border-indigo-200 bg-white/95 p-2 shadow-xs">
                        <div className="mb-1.5 flex items-start justify-between gap-2 text-[10.5px]">
                          <span className="min-w-0 flex-1 font-black text-slate-800">
                            🎨 为「
                            <TeamColorDot color={TEAM_META[activeEditingTeam].color} />{' '}
                            {TEAM_META[activeEditingTeam].name}」选择新颜色（8 色可选，选已用色自动互换）：
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingTeamColorId(null)}
                            className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          >
                            收起
                          </button>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                          {TEAM_IDS.map((tid) => {
                            const cMeta = TEAM_META[tid];
                            const isCurrent = tid === activeEditingTeam;
                            const isOtherActive = !isCurrent && activeTeams.includes(tid);
                            return (
                              <button
                                key={tid}
                                type="button"
                                onClick={() => {
                                  if (!isCurrent) {
                                    onChangeTeamColor?.(activeEditingTeam, tid);
                                  }
                                  setEditingTeamColorId(null);
                                }}
                                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg border px-1.5 py-1 text-[10px] font-black transition ${
                                  isCurrent
                                    ? 'shadow-xs ring-2 ring-amber-400'
                                    : 'hover:brightness-95'
                                }`}
                                style={
                                  isCurrent
                                    ? getLobbySolidChipStyle(cMeta.color)
                                    : {
                                        backgroundColor: cMeta.badgeBg,
                                        borderColor: cMeta.borderTint,
                                        color: cMeta.textColor,
                                      }
                                }
                              >
                                <span className="flex items-center gap-1">
                                  <TeamColorDot color={cMeta.color} onSolidBg={isCurrent} />
                                  <span>{cMeta.shortName}</span>
                                </span>
                                <span className="text-[9px] font-bold opacity-85">
                                  {isCurrent ? '✓ 当前' : isOtherActive ? '⇄ 互换' : cMeta.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {room.config.teamMode === 'boss_hunt' && (() => {
                const check = validateBossHuntRoster(room.slots);
                const allianceCount = Math.max(2, Math.min(5, room.slots.length - 1));
                const scale = getBossHuntScaleConfig(allianceCount);
                const isSharedWallet = (room.config.teamEconomyMode ?? 'emergency_aid') === 'shared_wallet';
                const bossCash = calcBossStartingCash(
                  room.config.startingCash,
                  allianceCount,
                  isSharedWallet
                );
                const allianceMeta = getBossAllianceTeamMeta(room.config);
                return (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-50 via-fuchsia-50/60 to-slate-50/70 px-3 py-2 text-[11px] font-bold">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-purple-300 bg-purple-100 px-2 py-0.5 text-[10.5px] font-black text-purple-900">
                        👑 大魔王 1 位 · {bossCash}金 · +{scale.bossPressureAtk}威压
                      </span>
                      <span
                        className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-black"
                        style={{
                          backgroundColor: allianceMeta.badgeBg,
                          borderColor: allianceMeta.borderTint,
                          color: allianceMeta.textColor,
                        }}
                      >
                        🛡️ 勇者联盟 ({allianceMeta.shortName}色) {Math.max(0, room.slots.length - 1)} 位 · 目标{scale.allianceAnimalGoal}兽 &amp; 破甲≥{scale.requiredBossCracks}次
                      </span>
                    </div>
                    <span className={check.ok ? 'text-emerald-700' : 'text-rose-600'}>
                      {check.ok ? `✅ 1v${check.allianceCount} 阵型就绪` : `⚠️ ${check.reason}`}
                    </span>
                  </div>
                );
              })()}

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {room.slots.map((s) => {
                  const isTeamMode = room.config.teamMode === 'fixed_2v2';
                  const isBossHunt = room.config.teamMode === 'boss_hunt';
                  const activeTeams = isTeamMode
                    ? getActiveTeamIds(Math.max(4, room.slots.length), room.config.teamColors)
                    : [];
                  const teamMeta = isTeamMode && s.teamId ? TEAM_META[s.teamId] : null;
                  const allianceMeta = isBossHunt ? getBossAllianceTeamMeta(room.config) : null;
                  const bossSlot = isBossHunt && Boolean(s.isBoss);
                  return (
                    <div
                      key={s.id}
                      className="flex flex-col gap-2 rounded-2xl border p-3"
                      style={
                        bossSlot
                          ? {
                              borderColor: BOSS_FACTION_META.color,
                              backgroundColor: 'rgba(243, 232, 255, 0.72)',
                            }
                          : isBossHunt && allianceMeta
                            ? {
                                borderColor: allianceMeta.borderTint,
                                backgroundColor: allianceMeta.bgTint,
                              }
                            : teamMeta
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
                                  className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.2 text-[10px] font-black shadow-2xs"
                                  style={{
                                    backgroundColor: teamMeta.badgeBg,
                                    borderColor: teamMeta.borderTint,
                                    color: teamMeta.textColor,
                                  }}
                                >
                                  <TeamColorDot color={teamMeta.color} sizeClass="h-2 w-2" />
                                  <span>{teamMeta.shortName}</span>
                                </span>
                              )}
                              {isBossHunt && (
                                <span
                                  className="inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.2 text-[10px] font-black shadow-2xs"
                                  style={
                                    bossSlot
                                      ? {
                                          borderColor: '#A855F7',
                                          backgroundColor: BOSS_FACTION_META.color,
                                          color: BOSS_FACTION_META.solidTextColor,
                                        }
                                      : allianceMeta
                                        ? {
                                            borderColor: allianceMeta.borderTint,
                                            backgroundColor: allianceMeta.color,
                                            color: allianceMeta.solidTextColor,
                                          }
                                        : undefined
                                  }
                                >
                                  {bossSlot ? '👑 大魔王' : '🛡️ 勇者'}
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

                      {isBossHunt && (
                        <div className="flex items-center justify-between gap-2 border-t border-white/60 pt-1.5">
                          <span className="text-[10px] font-bold text-slate-600">
                            {bossSlot
                              ? '⚡ 先手 1 号位 · 自带兽王与双骰/摸牌二选一'
                              : '🛡️ 勇者讨伐联盟成员（共享免租与字牌）'}
                          </span>
                          {isHost && onSetBossSlot && !bossSlot && (
                            <button
                              type="button"
                              onClick={() => onSetBossSlot(s.id)}
                              className="shrink-0 rounded-md border border-purple-300 bg-purple-600 px-2 py-0.5 text-[10px] font-black text-white shadow-2xs transition hover:bg-purple-700"
                            >
                              👑 设为魔王
                            </button>
                          )}
                        </div>
                      )}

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
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-black transition ${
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
                                <TeamColorDot color={meta.color} sizeClass="h-2 w-2" />
                                <span>{meta.shortName}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {!isTeamMode && !isBossHunt && (() => {
                        const colorMeta = getFfaColorMeta(s.color);
                        // 在线真人可自由改自己的代表色（无需房主）；房主也可替 AI / 本地同屏玩家改色
                        const canEditColor =
                          Boolean(onAssignColor) &&
                          (s.id === mySlotId || (isHost && (s.isAI || s.isLocalHuman)));
                        const isEditingColor = canEditColor && editingColorSlotId === s.id;
                        const outgoingSwap = (room.pendingColorSwaps ?? []).find(
                          (req) => req.sourceSlotId === s.id
                        );
                        const outgoingTargetMeta = outgoingSwap
                          ? getFfaColorMeta(outgoingSwap.targetColor)
                          : undefined;
                        return (
                          <div className="flex flex-col gap-1.5 border-t border-slate-200/70 pt-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-slate-600">
                                <span>代表色：</span>
                                <span
                                  className="inline-flex items-center gap-1 rounded-full border border-white/90 px-2 py-0.5 text-[10px] font-black shadow-2xs"
                                  style={{
                                    backgroundColor: s.color,
                                    color: colorMeta.solidTextColor,
                                    textShadow: colorMeta.textShadow,
                                  }}
                                >
                                  {colorMeta.name}
                                </span>
                              </span>
                              {canEditColor && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingColorSlotId((prev) => (prev === s.id ? null : s.id))
                                  }
                                  className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-black text-slate-700 transition hover:bg-slate-100"
                                >
                                  {isEditingColor ? '收起色板' : '🎨 换色'}
                                </button>
                              )}
                            </div>

                            {outgoingSwap && (
                              <div className="flex items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/90 px-2 py-1 text-[10px] font-bold text-sky-900">
                                <span className="truncate">
                                  ⏳ 已向「{outgoingSwap.targetSlotName}」申请互换「
                                  {outgoingTargetMeta?.name ?? outgoingSwap.targetColor}」
                                </span>
                                {outgoingSwap.requesterSlotId === mySlotId && onCancelColorSwap && (
                                  <button
                                    type="button"
                                    onClick={() => onCancelColorSwap(outgoingSwap.id)}
                                    className="shrink-0 rounded border border-sky-300 bg-white px-1.5 py-0.2 text-[9.5px] font-black text-sky-700 hover:bg-sky-100"
                                  >
                                    撤回
                                  </button>
                                )}
                              </div>
                            )}

                            {isEditingColor && (
                              <div className="grid grid-cols-6 gap-1 rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xs">
                                {PLAYER_COLOR_OPTIONS.map((opt) => {
                                  const isCurrent =
                                    s.color.toUpperCase() === opt.color.toUpperCase();
                                  const optMeta = getFfaColorMeta(opt.color);
                                  const occupant = !isCurrent
                                    ? room.slots.find(
                                        (other) =>
                                          other.id !== s.id &&
                                          other.color.toUpperCase() === opt.color.toUpperCase()
                                      )
                                    : undefined;
                                  const isRemoteHumanOccupant = Boolean(
                                    occupant && !occupant.isAI && !occupant.isLocalHuman
                                  );
                                  return (
                                    <button
                                      key={opt.color}
                                      type="button"
                                      title={
                                        isCurrent
                                          ? `当前颜色：${opt.name}`
                                          : occupant
                                            ? isRemoteHumanOccupant
                                              ? `${opt.name}（点击向 ${occupant.name} 发起互换请求）`
                                              : `${opt.name}（点击直接与 ${occupant.name} 互换颜色）`
                                            : `切换为${opt.name}`
                                      }
                                      onClick={() => {
                                        if (!isCurrent) {
                                          onAssignColor?.(s.id, opt.color);
                                        }
                                        setEditingColorSlotId(null);
                                      }}
                                      className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border py-1 text-[9.5px] font-black transition ${
                                        isCurrent
                                          ? 'shadow-2xs ring-2 ring-amber-400'
                                          : isRemoteHumanOccupant
                                            ? 'border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100/70'
                                            : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                                      }`}
                                      style={
                                        isCurrent
                                          ? {
                                              backgroundColor: opt.color,
                                              borderColor: opt.color,
                                              color: optMeta.solidTextColor,
                                              textShadow: optMeta.textShadow,
                                            }
                                          : undefined
                                      }
                                    >
                                      <span
                                        className="inline-block h-3.5 w-3.5 rounded-full border border-white shadow-2xs"
                                        style={{ backgroundColor: opt.color }}
                                      />
                                      <span className="leading-none">
                                        {isCurrent
                                          ? '✓当前'
                                          : occupant
                                            ? isRemoteHumanOccupant
                                              ? '🤝申请'
                                              : '⇄互换'
                                            : opt.name.slice(0, 2)}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 房主设置 & 开局按钮 */}
            <div className="flex flex-col rounded-2xl border border-amber-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5 lg:col-span-4 lg:h-0 lg:min-h-full">
              <div className="shrink-0 border-b border-slate-100 pb-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-base font-black text-slate-900 sm:text-lg">对局参数设置</h2>
                    <button
                      type="button"
                      onClick={() => setConfigGuideOpen(true)}
                      title="查看所有对局参数与玩法选项详细说明"
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600 transition hover:border-amber-400 hover:bg-amber-100 hover:text-amber-800 active:scale-95"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                    </button>
                  </div>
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
              </div>

              <div className="mt-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
                {/* 一键预设流派 */}
                <div>
                  <div className="mb-1.5 text-[11px] font-bold text-slate-500">一键预设模式</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {GAME_CONFIG_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateConfig({
                            ...DEFAULT_GAME_CONFIG,
                            randomStartCorner: room.config.randomStartCorner,
                            randomTurnOrder: room.config.randomTurnOrder,
                            dynamicMap: room.config.dynamicMap,
                            crossStartLoop: room.config.crossStartLoop,
                            aiSpeed: room.config.aiSpeed,
                            turnTimeoutSeconds: room.config.turnTimeoutSeconds,
                            enableCashEffectAnim: room.config.enableCashEffectAnim,
                            ...preset.patch,
                          })
                        }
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
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateConfig({ teamMode: 'ffa' })}
                      className={`rounded-xl border px-2 py-2 text-left transition ${
                        (room.config.teamMode ?? 'ffa') === 'ffa'
                          ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      } disabled:cursor-not-allowed`}
                    >
                      <div className="text-[11px] font-black">🐾 个人混战</div>
                      <div
                        className={`text-[9px] font-medium ${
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
                      className={`rounded-xl border px-2 py-2 text-left transition ${
                        room.config.teamMode === 'fixed_2v2'
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                          : 'border-indigo-200 bg-indigo-50/50 text-slate-700 hover:bg-indigo-100/70'
                      } disabled:cursor-not-allowed`}
                    >
                      <div className="text-[11px] font-black">🤝 固定 2v2</div>
                      <div
                        className={`text-[9px] font-medium ${
                          room.config.teamMode === 'fixed_2v2' ? 'text-indigo-100' : 'text-slate-400'
                        }`}
                      >
                        4/6/8 人双人小队
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateConfig({ teamMode: 'boss_hunt' })}
                      className={`rounded-xl border px-2 py-2 text-left transition ${
                        room.config.teamMode === 'boss_hunt'
                          ? 'border-purple-600 bg-gradient-to-br from-purple-600 to-fuchsia-700 text-white shadow-xs'
                          : 'border-purple-200 bg-purple-50/50 text-slate-700 hover:bg-purple-100/70'
                      } disabled:cursor-not-allowed`}
                    >
                      <div className="text-[11px] font-black">👹 魔王围猎</div>
                      <div
                        className={`text-[9px] font-medium ${
                          room.config.teamMode === 'boss_hunt' ? 'text-purple-100' : 'text-slate-400'
                        }`}
                      >
                        3~6 人 1vN 非对称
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
                  ) : room.config.teamMode === 'boss_hunt' ? (() => {
                    const allianceCount = Math.max(2, Math.min(5, room.slots.length - 1));
                    const scale = getBossHuntScaleConfig(allianceCount);
                    const isSharedWallet = (room.config.teamEconomyMode ?? 'emergency_aid') === 'shared_wallet';
                    const bossCash = calcBossStartingCash(
                      room.config.startingCash,
                      allianceCount,
                      isSharedWallet
                    );
                    return (
                      <div className="rounded-xl border border-purple-200 bg-purple-50/80 px-2.5 py-2 text-[10.5px] font-bold text-purple-900">
                        <div className="flex items-center justify-between">
                          <span>👹 1v{allianceCount} 动态平衡参数（随人数自动缩放）</span>
                          <span className="rounded bg-purple-600 px-1.5 py-0.2 text-[9.5px] font-black text-white">
                            建议限时 {scale.recommendedMaxRounds} 轮
                          </span>
                        </div>
                        <div className="mt-1 grid grid-cols-2 gap-1 text-[10px] text-purple-800">
                          <div>👑 魔王开局：{bossCash}金 · +{scale.bossPressureAtk}威压</div>
                          <div>🛡️ 勇者目标：{scale.allianceAnimalGoal}只动物 + 破甲≥{scale.requiredBossCracks}次</div>
                        </div>
                      </div>
                    );
                  })() : (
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
                      <span className="text-amber-700">
                        {Math.max(
                          room.config.teamMode === 'boss_hunt' ? BOSS_HUNT_MIN_BOARD_ANIMALS : 30,
                          room.config.boardAnimalCount ?? 90
                        )} 只
                      </span>
                    </div>
                    <input
                      type="range"
                      min={room.config.teamMode === 'boss_hunt' ? BOSS_HUNT_MIN_BOARD_ANIMALS : 30}
                      max={90}
                      step={5}
                      disabled={!isHost}
                      value={Math.max(
                        room.config.teamMode === 'boss_hunt' ? BOSS_HUNT_MIN_BOARD_ANIMALS : 30,
                        room.config.boardAnimalCount ?? 90
                      )}
                      onChange={(e) => onUpdateConfig({ boardAnimalCount: Number(e.target.value) })}
                      className="mt-1 w-full accent-amber-500"
                    />
                    <div className="text-[10px] text-slate-400">
                      {room.config.teamMode === 'boss_hunt'
                        ? `魔王围猎棋盘至少投放 ${BOSS_HUNT_MIN_BOARD_ANIMALS} 只动物，确保勇者与魔王争夺空间充足`
                        : '调低动物数会加速地图奇遇与争夺（未投放格自动变为奇遇/宝箱）'}
                    </div>
                  </div>

                  {/* 限时回合积分赛 / 魔王围猎限时守擂切换 */}
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
                      <span>
                        {room.config.teamMode === 'boss_hunt'
                          ? '⏱️ 魔王围猎限时（必选，不可不限）'
                          : '⏱️ 限时回合积分赛'}
                      </span>
                      <span className="text-right text-[10px] font-semibold text-slate-400">
                        {room.config.teamMode === 'boss_hunt'
                          ? `满 ${room.config.maxRounds || 20} 轮未双达标则魔王胜（推荐 ${
                              getBossHuntScaleConfig(Math.max(2, Math.min(5, room.slots.length - 1)))
                                .recommendedMaxRounds
                            } 轮）`
                          : (room.config.maxRounds ?? 0) > 0
                            ? `满 ${room.config.maxRounds} 轮按综合积分决胜`
                            : '不限回合（凑齐动物即胜）'}
                      </span>
                    </div>
                    <div
                      className={`grid gap-1 rounded-xl bg-slate-100 p-0.5 ${
                        room.config.teamMode === 'boss_hunt' ? 'grid-cols-5' : 'grid-cols-4'
                      }`}
                    >
                      {(room.config.teamMode === 'boss_hunt'
                        ? BOSS_HUNT_VALID_MAX_ROUNDS.map((val) => ({ val, label: `${val}轮` }))
                        : [
                            { val: 0, label: '不限' },
                            { val: 15, label: '15轮' },
                            { val: 20, label: '20轮' },
                            { val: 30, label: '30轮' },
                          ]
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onUpdateConfig({ maxRounds: opt.val })}
                          className={`rounded-lg py-1 text-[10px] font-black transition ${
                            (room.config.teamMode === 'boss_hunt'
                              ? (room.config.maxRounds || 20) === opt.val
                              : (room.config.maxRounds ?? 0) === opt.val)
                              ? room.config.teamMode === 'boss_hunt'
                                ? 'bg-purple-600 text-white shadow-2xs'
                                : 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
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
                      <div className="space-y-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5 text-[11px] font-bold text-indigo-900">
                        <div className="text-indigo-800">
                          🤝 固定组队红星规则：双方皆满 2 人有坐骑直接 2v2 对决（&gt;2 队时自选敌队）；若任一方不足 2 人，则自动按 1v1 主将单挑开打
                        </div>
                        <div className="border-t border-indigo-200/70 pt-1.5 text-[10.5px] font-extrabold text-indigo-700">
                          ✨ 组队专属趣味模组（可按需勾选）：
                        </div>
                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-indigo-200/80 bg-white/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                          <span>🌿 共享生态套装羁绊（两人合凑同生态3只路费+20%）</span>
                          <input
                            type="checkbox"
                            disabled={!isHost}
                            checked={Boolean(room.config.teamSharedSynergy)}
                            onChange={(e) =>
                              onUpdateConfig(
                                e.target.checked
                                  ? { teamSharedSynergy: true, ecosystemSynergy: true }
                                  : { teamSharedSynergy: false }
                              )
                            }
                            className="h-3.5 w-3.5 shrink-0 accent-indigo-600"
                          />
                        </label>
                        <div className="rounded-lg border border-indigo-200/80 bg-white/80 p-2 text-[11px] font-bold text-slate-700">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="font-extrabold text-indigo-900">💸 组队经济模式（三选一）</span>
                            <span className="text-[10px] font-bold text-indigo-600">
                              {TEAM_ECONOMY_MODE_META[room.config.teamEconomyMode ?? 'separate'].label}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {(['separate', 'emergency_aid', 'shared_wallet'] as TeamEconomyMode[]).map(
                              (mode) => {
                                const meta = TEAM_ECONOMY_MODE_META[mode];
                                const active = (room.config.teamEconomyMode ?? 'separate') === mode;
                                return (
                                  <button
                                    key={mode}
                                    type="button"
                                    disabled={!isHost}
                                    onClick={() => onUpdateConfig({ teamEconomyMode: mode })}
                                    title={meta.desc}
                                    className={`rounded-lg border px-1.5 py-1.5 text-center transition ${
                                      active
                                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                                        : 'border-indigo-100 bg-indigo-50/40 text-slate-700 hover:bg-indigo-50'
                                    } disabled:cursor-not-allowed`}
                                  >
                                    <div className="text-[10.5px] font-black">{meta.label}</div>
                                    <div
                                      className={`mt-0.5 text-[9px] font-bold ${
                                        active ? 'text-indigo-100' : 'text-slate-400'
                                      }`}
                                    >
                                      {meta.badge}
                                    </div>
                                  </button>
                                );
                              }
                            )}
                          </div>
                          <div className="mt-1.5 text-[10px] font-medium leading-snug text-slate-500">
                            {TEAM_ECONOMY_MODE_META[room.config.teamEconomyMode ?? 'separate'].desc}
                          </div>
                        </div>
                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-indigo-200/80 bg-white/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                          <span>🏕️ 踩队友地友军补给站（特训+100攻 / 借骑 / +80金）</span>
                          <input
                            type="checkbox"
                            disabled={!isHost}
                            checked={Boolean(room.config.teamAllyStation)}
                            onChange={(e) => onUpdateConfig({ teamAllyStation: e.target.checked })}
                            className="h-3.5 w-3.5 shrink-0 accent-indigo-600"
                          />
                        </label>
                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-indigo-200/80 bg-white/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                          <span>
                            👻 幽灵军师 &amp; 付金复活（破产助战 / 复活1次
                            {room.config.teamEconomyMode === 'shared_wallet' ? '·联合金库实扣1000' : '·1500起'}）
                          </span>
                          <input
                            type="checkbox"
                            disabled={!isHost}
                            checked={Boolean(room.config.teamReviveOrGhost)}
                            onChange={(e) => onUpdateConfig({ teamReviveOrGhost: e.target.checked })}
                            className="h-3.5 w-3.5 shrink-0 accent-indigo-600"
                          />
                        </label>
                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-indigo-200/80 bg-white/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                          <span>🛡️ 队内双人职业分工（9职业抽6互补，开启将关闭领主天赋）</span>
                          <input
                            type="checkbox"
                            disabled={!isHost}
                            checked={Boolean(room.config.teamRoles)}
                            onChange={(e) =>
                              onUpdateConfig(
                                e.target.checked
                                  ? { teamRoles: true, lordTalents: false }
                                  : { teamRoles: false }
                              )
                            }
                            className="h-3.5 w-3.5 shrink-0 accent-indigo-600"
                          />
                        </label>
                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-amber-200/90 bg-amber-50/75 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                          <span>⚡ 羁绊能量槽 &amp; 合体技（互助充能满100%放三选一大招）</span>
                          <input
                            type="checkbox"
                            disabled={!isHost}
                            checked={Boolean(room.config.teamBondUltimate)}
                            onChange={(e) =>
                              onUpdateConfig({ teamBondUltimate: e.target.checked })
                            }
                            className="h-3.5 w-3.5 shrink-0 accent-amber-600"
                          />
                        </label>
                      </div>
                    ) : room.config.teamMode === 'boss_hunt' ? (
                      <div className="space-y-1.5 rounded-xl border border-purple-200 bg-gradient-to-br from-purple-50/90 to-fuchsia-50/75 p-2.5 text-[11px] font-bold text-purple-950">
                        <div className="text-purple-900">
                          👹 魔王围猎机制：1号位大魔王自带不占格随身兽王（1140~1250 攻），过起点+50%、路费享25%减免（封顶900），每回合可二选一双骰狂飙或暗影摸牌；勇者红星自动集结 2v1 围殴破甲！
                        </div>
                        <div className="border-t border-purple-200/80 pt-1.5 text-[10.5px] font-extrabold text-purple-800">
                          ✨ 魔王围猎专属设定（仅 1vN 模式生效）：
                        </div>
                        <div className="rounded-lg border border-purple-200/80 bg-white/85 p-2 text-[11px] font-bold text-slate-700">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="font-extrabold text-purple-900">🎨 勇者联盟组队颜色</span>
                            <span className="text-[10px] font-bold text-slate-500">
                              与魔王暗紫色区隔
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {BOSS_ALLIANCE_TEAM_IDS.map((tid) => {
                              const tMeta = TEAM_META[tid];
                              const selected =
                                (room.config.bossAllianceTeamColor ?? 'blue') === tid;
                              return (
                                <button
                                  key={tid}
                                  type="button"
                                  disabled={!isHost}
                                  onClick={() => onUpdateConfig({ bossAllianceTeamColor: tid })}
                                  className={`flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[10.5px] font-black transition ${
                                    selected
                                      ? 'shadow-xs ring-2 ring-amber-300'
                                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                  } disabled:cursor-not-allowed`}
                                  style={selected ? getLobbySolidChipStyle(tMeta.color) : undefined}
                                >
                                  <TeamColorDot color={tMeta.color} onSolidBg={selected} />
                                  <span>{tMeta.shortName}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <div className="rounded-lg border border-purple-200/80 bg-white/85 p-2 text-[11px] font-bold text-slate-700">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="font-extrabold text-purple-900">💸 勇者联盟经济模式（三选一）</span>
                            <span className="text-[10px] font-bold text-purple-700">
                              {TEAM_ECONOMY_MODE_META[room.config.teamEconomyMode ?? 'emergency_aid'].label}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {(['separate', 'emergency_aid', 'shared_wallet'] as TeamEconomyMode[]).map(
                              (mode) => {
                                const meta = TEAM_ECONOMY_MODE_META[mode];
                                const active = (room.config.teamEconomyMode ?? 'emergency_aid') === mode;
                                return (
                                  <button
                                    key={mode}
                                    type="button"
                                    disabled={!isHost}
                                    onClick={() => onUpdateConfig({ teamEconomyMode: mode })}
                                    title={meta.desc}
                                    className={`rounded-lg border px-1.5 py-1.5 text-center transition ${
                                      active
                                        ? 'border-purple-600 bg-purple-600 text-white shadow-2xs'
                                        : 'border-purple-100 bg-purple-50/40 text-slate-700 hover:bg-purple-50'
                                    } disabled:cursor-not-allowed`}
                                  >
                                    <div className="text-[10.5px] font-black">{meta.label}</div>
                                    <div
                                      className={`mt-0.5 text-[9px] font-bold ${
                                        active ? 'text-purple-100' : 'text-slate-400'
                                      }`}
                                    >
                                      {meta.badge}
                                    </div>
                                  </button>
                                );
                              }
                            )}
                          </div>
                          <div className="mt-1.5 text-[10px] font-medium leading-snug text-slate-500">
                            {TEAM_ECONOMY_MODE_META[room.config.teamEconomyMode ?? 'emergency_aid'].desc}
                            {(room.config.teamEconomyMode ?? 'emergency_aid') === 'shared_wallet' && (
                              <span className="ml-1 font-extrabold text-purple-700">
                                （已自动为魔王追加 +0.4x 开局资金补偿以平衡联合金库）
                              </span>
                            )}
                          </div>
                        </div>
                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-purple-200/80 bg-white/85 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                          <span>🛡️ 勇者开局获赠低阶初始坐骑（220~360攻防碾压）</span>
                          <input
                            type="checkbox"
                            disabled={!isHost}
                            checked={room.config.bossStarterMounts !== false}
                            onChange={(e) => onUpdateConfig({ bossStarterMounts: e.target.checked })}
                            className="h-3.5 w-3.5 shrink-0 accent-purple-600"
                          />
                        </label>
                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-purple-200/80 bg-white/85 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                          <span>👻 幽灵助威 &amp; 1v2 付金复活（破产勇者自动每轮祝福队友）</span>
                          <input
                            type="checkbox"
                            disabled={!isHost}
                            checked={room.config.bossGhostSupport !== false}
                            onChange={(e) => onUpdateConfig({ bossGhostSupport: e.target.checked })}
                            className="h-3.5 w-3.5 shrink-0 accent-purple-600"
                          />
                        </label>
                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-purple-200/80 bg-white/85 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                          <span>💠 魔王霸体韧性盾（开局1层，每3轮充能抵挡1次禁足/坐牢）</span>
                          <input
                            type="checkbox"
                            disabled={!isHost}
                            checked={room.config.bossArmorShield !== false}
                            onChange={(e) => onUpdateConfig({ bossArmorShield: e.target.checked })}
                            className="h-3.5 w-3.5 shrink-0 accent-purple-600"
                          />
                        </label>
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

                    <label
                      className={`flex items-center justify-between gap-2 rounded-xl border border-violet-200 bg-violet-50/70 px-3 py-2 text-[11px] font-bold text-slate-700 ${
                        room.config.teamMode === 'boss_hunt'
                          ? 'cursor-not-allowed opacity-85'
                          : 'cursor-pointer'
                      }`}
                    >
                      <span>
                        🃏 策略手牌槽（奇遇可获主动卡，{room.config.teamMode === 'boss_hunt' ? '魔王上限4张 · 默认强制开启' : '上限3张/回合限用1张'}）
                      </span>
                      <input
                        type="checkbox"
                        disabled={!isHost || room.config.teamMode === 'boss_hunt'}
                        checked={room.config.teamMode === 'boss_hunt' ? true : Boolean(room.config.strategyCards)}
                        onChange={(e) => onUpdateConfig({ strategyCards: e.target.checked })}
                        className="h-4 w-4 accent-violet-600"
                      />
                    </label>

                    <label
                      className={`flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50/80 to-yellow-50/70 px-3 py-2 text-[11px] font-bold text-slate-700 ${
                        (room.config.teamMode === 'fixed_2v2' && room.config.teamRoles) ||
                        room.config.teamMode === 'boss_hunt'
                          ? 'cursor-not-allowed opacity-65'
                          : 'cursor-pointer'
                      }`}
                    >
                      <span className="min-w-0">
                        🎯 开局领主天赋三选一（每局开场 3 选 1 强力常驻被动）
                        {room.config.teamMode === 'fixed_2v2' && room.config.teamRoles && (
                          <span className="ml-1 text-[10px] font-extrabold text-indigo-600">
                            · 开启2v2职业分工时自动关闭
                          </span>
                        )}
                        {room.config.teamMode === 'boss_hunt' && (
                          <span className="ml-1 text-[10px] font-extrabold text-purple-700">
                            · 魔王围猎自动关闭以保平衡
                          </span>
                        )}
                      </span>
                      <input
                        type="checkbox"
                        disabled={
                          !isHost ||
                          (room.config.teamMode === 'fixed_2v2' && Boolean(room.config.teamRoles)) ||
                          room.config.teamMode === 'boss_hunt'
                        }
                        checked={
                          !(room.config.teamMode === 'fixed_2v2' && Boolean(room.config.teamRoles)) &&
                          room.config.teamMode !== 'boss_hunt' &&
                          Boolean(room.config.lordTalents)
                        }
                        onChange={(e) => onUpdateConfig({ lordTalents: e.target.checked })}
                        className="h-4 w-4 shrink-0 accent-amber-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-orange-200 bg-gradient-to-r from-orange-50/80 to-rose-50/70 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>🔨 黑市动物拍卖行（放弃购买无主动物进入全场 5 折起拍抢购）</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.animalAuction)}
                        onChange={(e) => onUpdateConfig({ animalAuction: e.target.checked })}
                        className="h-4 w-4 accent-orange-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-teal-200 bg-gradient-to-r from-teal-50/80 to-cyan-50/70 px-3 py-2 text-[11px] font-bold text-slate-700">
                      <span>🌫️ 盲盒迷雾探险（开局隐藏无主动物真容，首位踩中翻牌享 8 折）</span>
                      <input
                        type="checkbox"
                        disabled={!isHost}
                        checked={Boolean(room.config.fogExploration)}
                        onChange={(e) => onUpdateConfig({ fogExploration: e.target.checked })}
                        className="h-4 w-4 accent-teal-600"
                      />
                    </label>

                    <label
                      className={`flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-gradient-to-r from-rose-50/80 to-amber-50/70 px-3 py-2 text-[11px] font-bold text-slate-700 ${
                        room.config.teamMode === 'boss_hunt'
                          ? 'cursor-not-allowed opacity-65'
                          : 'cursor-pointer'
                      }`}
                    >
                      <span className="min-w-0">
                        👑 悬赏通缉模式（决斗/暗箭/≥800高租独吞，轻狙分40%，顶800/1000）
                        {room.config.teamMode === 'boss_hunt' && (
                          <span className="ml-1 text-[10px] font-extrabold text-purple-700">
                            · 魔王围猎自动关闭
                          </span>
                        )}
                      </span>
                      <input
                        type="checkbox"
                        disabled={!isHost || room.config.teamMode === 'boss_hunt'}
                        checked={room.config.teamMode !== 'boss_hunt' && Boolean(room.config.bountyHunt)}
                        onChange={(e) => onUpdateConfig({ bountyHunt: e.target.checked })}
                        className="h-4 w-4 shrink-0 accent-rose-600"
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

              <div className="mt-4 shrink-0 border-t border-slate-100 pt-3">
                {isHost ? (() => {
                  const teamMode = room.config.teamMode ?? 'ffa';
                  const isTeamMode = teamMode === 'fixed_2v2';
                  const isBossHunt = teamMode === 'boss_hunt';
                  const teamCheck = isTeamMode ? validateFixed2v2Roster(room.slots) : null;
                  const bossCheck = isBossHunt ? validateBossHuntRoster(room.slots) : null;
                  const canStart = isTeamMode
                    ? Boolean(teamCheck?.ok)
                    : isBossHunt
                      ? Boolean(bossCheck?.ok)
                      : room.slots.length >= 2;
                  const startTheme = isTeamMode
                    ? {
                        gradient: 'bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 shadow-indigo-500/25',
                        hintColor: 'text-indigo-700',
                        icon: <Users className="h-5 w-5" />,
                        label: teamCheck?.ok
                          ? `🤝 开始 ${teamCheck.teamCount} 队 2v2 对决！`
                          : '🤝 请先凑齐 4/6/8 人且每队 2 人',
                      }
                    : isBossHunt
                      ? {
                          gradient: 'bg-gradient-to-r from-purple-600 via-fuchsia-600 to-rose-600 shadow-purple-500/25',
                          hintColor: 'text-purple-700',
                          icon: <Crown className="h-5 w-5" />,
                          label: bossCheck?.ok
                            ? `👹 开始 1v${bossCheck.allianceCount} 魔王围猎！`
                            : '👹 请先凑齐 3~6 人并指定 1 位魔王',
                        }
                      : {
                          gradient: 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-500/25',
                          hintColor: 'text-amber-700',
                          icon: <Dices className="h-5 w-5" />,
                          label: room.slots.length < 2 ? '🐾 至少需要 2 名玩家才能开始' : '🐾 开始个人混战！',
                        };
                  return (
                    <div className="space-y-1.5">
                      <button
                        onClick={onStartGame}
                        disabled={!canStart}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-black text-white shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 ${startTheme.gradient}`}
                      >
                        {startTheme.icon}
                        {startTheme.label}
                      </button>
                      {!canStart && (
                        <p className={`text-center text-xs font-semibold ${startTheme.hintColor}`}>
                          {isTeamMode && teamCheck && !teamCheck.ok
                            ? teamCheck.reason
                            : isBossHunt && bossCheck && !bossCheck.ok
                              ? bossCheck.reason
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
              {/* 个人混战 vs 固定组队 2v2 vs 魔王围猎规则切换 Tab */}
              <div className="grid grid-cols-3 gap-1 rounded-2xl border border-amber-200 bg-amber-50/70 p-1">
                <button
                  type="button"
                  onClick={() => setScoreRuleModeTab('ffa')}
                  className={`rounded-xl py-1.5 text-[11px] font-black transition ${
                    scoreRuleModeTab === 'ffa'
                      ? 'bg-white text-amber-800 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  👤 个人混战
                </button>
                <button
                  type="button"
                  onClick={() => setScoreRuleModeTab('fixed_2v2')}
                  className={`rounded-xl py-1.5 text-[11px] font-black transition ${
                    scoreRuleModeTab === 'fixed_2v2'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  🤝 固定 2v2
                </button>
                <button
                  type="button"
                  onClick={() => setScoreRuleModeTab('boss_hunt')}
                  className={`rounded-xl py-1.5 text-[11px] font-black transition ${
                    scoreRuleModeTab === 'boss_hunt'
                      ? 'bg-white text-purple-800 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  👹 魔王围猎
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
              ) : scoreRuleModeTab === 'fixed_2v2' ? (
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
              ) : (
                <div className="rounded-2xl bg-purple-50/85 p-3">
                  <div className="mb-2 font-black text-purple-950">
                    👹 魔王围猎 (3~6人 1vN)：按胜负阵营统一计分
                  </div>
                  <div className="space-y-1.5 font-bold text-slate-800">
                    <div className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5">
                      <span>👑 获胜阵营（第 1 名阵营全员）</span>
                      <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-black text-amber-800">
                        +40 ~ +50 分/人（按人数缩放）
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5">
                      <span>⚔️ 落败阵营（非破产余员）</span>
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-black text-slate-700">
                        按总资产与贡献排名记分
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] leading-relaxed text-slate-600">
                    魔王单挑胜利可独占高额胜场积分；勇者联盟破产人员若已由队友扛下胜利或合围成功，仍共同分享阵营胜利记分！
                  </div>
                </div>
              )}

              <div className="space-y-1.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 leading-relaxed">
                <div className="font-black text-slate-800">🔀 模式切换与榜单说明</div>
                <p>
                  • 点击榜单右上角「筛选」可自由切换 <b>全部模式 / 个人混战 / 固定组队 / 魔王围猎</b>，也可切换「总榜（含AI）」与「只看真人」。
                </p>
                <p>
                  • 「个人混战」「固定组队」与「魔王围猎」均会各自独立统计积分、名次与胜场；切至「全部模式」时合并总积分与场次。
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

      {/* 对局参数与全玩法选项详细说明弹框 */}
      {configGuideOpen && room && (() => {
        const cfg = room.config;
        const isTeam = cfg.teamMode === 'fixed_2v2';
        const isBoss = cfg.teamMode === 'boss_hunt';
        const buybackCap = calcBankruptBuybackAnimalCap(cfg.winAnimalCount);
        const guideSections: Array<{
          key: 'base' | 'modules' | 'team' | 'boss';
          heading: string;
          items: Array<{
            title: string;
            status: string;
            active: boolean;
            desc: string;
          }>;
        }> = [
          {
            key: 'base',
            heading: '⚙️ 基础数值与对战赛制',
            items: [
              {
                title: '⚔️ 对战赛制（个人混战 / 固定 2v2 / 魔王围猎）',
                status: isTeam ? '固定 2v2' : isBoss ? '魔王围猎 1vN' : '个人混战',
                active: true,
                desc: '个人混战支持 2~8 人；固定 2v2 支持 4/6/8 偶数局；魔王围猎支持 3~6 人（1 名自带本命兽王的魔王 vs 2~5 名勇者联盟，勇者踩红星自动 2v1 围殴破甲并需兼顾动物总数与破甲次数）。',
              },
              {
                title: '💰 初始资金与过路费倍率',
                status: `${cfg.startingCash} 金 · ${cfg.tollMultiplier ?? 1}x`,
                active: true,
                desc: '开局每位玩家持有的现金（1000~15000）以及踩中他人动物时基础过路费的全局缩放倍率（0.5x ~ 2x）。高倍率会大幅放大雷区压迫感与抵债节奏。',
              },
              {
                title: '🐾 获胜所需动物数 / 阵营目标',
                status: isTeam
                  ? `全队 ${cfg.teamWinAnimalCount ?? TEAM_MODE_DEFAULT_WIN_ANIMALS} 只`
                  : isBoss
                    ? `勇者集齐 ${getBossHuntScaleConfig(Math.max(2, room.slots.length - 1)).allianceAnimalGoal} 只 + 破甲≥${getBossHuntScaleConfig(Math.max(2, room.slots.length - 1)).requiredBossCracks} 次`
                    : `${cfg.winAnimalCount} 只`,
                active: true,
                desc: '个人模式中单人集齐指定数量动物即夺冠（或仅剩 1 人未破产）；固定组队模式下，全队未破产成员名下动物总数达到设定值即全队胜利（或仅剩 1 队幸存）。',
              },
              {
                title: '🗺️ 棋盘投放动物个数',
                status: `${cfg.boardAnimalCount ?? 90} 只`,
                active: true,
                desc: '场上投放的可购买动物格总数（30~90 只）。调低动物数后，空余格会自动转为奇遇卡或小宝箱格，抢地更激烈、奇遇触发更密集。',
              },
              {
                title: '⏱️ 限时回合制（积分赛 / 魔王守擂）',
                status: isBoss
                  ? `限 ${cfg.maxRounds || 20} 轮（魔王守擂）`
                  : (cfg.maxRounds ?? 0) > 0
                    ? `限 ${cfg.maxRounds} 轮`
                    : '不限回合',
                active: isBoss || (cfg.maxRounds ?? 0) > 0,
                desc: '个人混战与固定 2v2 可选不限或 15/20/30 轮积分决胜（总资产 + 生态套装×400 + 拼字×300 + 决斗×200）。魔王围猎强制限时（不可选不限，提供 18/20/22/24/30 轮五档）：勇者未能在限定轮数内打倒魔王或达成动物+破甲双达标，即判魔王守擂胜。',
              },
              {
                title: '⛓️ 坐牢回合 / 回合限时 / AI 倍速 / 抽奖卡模式',
                status: `狱${cfg.jailTurns ?? 3}轮 · ${
                  (cfg.turnTimeoutSeconds ?? 0) > 0 ? `${cfg.turnTimeoutSeconds}s超时` : '不限时'
                } · AI ${cfg.aiSpeed ?? 1}x`,
                active: true,
                desc: '坐牢回合控制入狱默认停赛轮数；回合限时超时后自动切 AI 托管防止卡局；抽奖卡模式分为经典均衡 / 困难炼狱（高惩罚） / 混乱大乱斗（高能互动） / 淘金福利（几乎无恶性惩罚）。',
              },
            ],
          },
          {
            key: 'modules',
            heading: '✨ 通用玩法模组（混战 / 组队均可叠加）',
            items: [
              {
                title: '🎯 开局领主天赋三选一',
                status: isBoss
                  ? '魔王围猎自动关闭'
                  : isTeam && cfg.teamRoles
                    ? '2v2职业分工已替代'
                    : cfg.lordTalents
                      ? '已开启'
                      : '未开启',
                active: Boolean(cfg.lordTalents && !isBoss && !(isTeam && cfg.teamRoles)),
                desc: '选完出发角后，每位玩家依次从随机 3 个领主天赋中选 1 个常驻整局：生态大亨（买兽 9 折，单只顶省 100 金）/ 赌神附体（拼点 1~2 点重掷，未开拼点 +60 攻）/ 越狱惯犯（坐牢减 1 轮最少 1 轮，出狱送卡或 +150 金，滑倒少退 1 格）/ 地产中介（卖兽 80% 折现且收租 +10% 上限 +150）/ 狩猎本能（决斗胜 +150 金且坐骑 +30 攻）/ 顺风旅人（过停起点 +200 金且固定扣款减免 20%）。（注：固定 2v2 开启队内双人职业分工时自动关闭，避免被动叠加膨胀）。',
              },
              {
                title: '🔨 黑市动物拍卖行',
                status: cfg.animalAuction ? '已开启' : '未开启',
                active: Boolean(cfg.animalAuction),
                desc: '玩家踩中无主动物格并放弃购买时，不直接流拍，而是立刻进入全场轮流竞价抢拍（放弃者本人不可参与本次抢拍）：起拍价为原价 50%（按 10 取整，最低 50 金币），每次加价至少 +50 金币，无人跟拍即落锤成交。',
              },
              {
                title: '🌫️ 盲盒迷雾探险',
                status: cfg.fogExploration ? '已开启' : '未开启',
                active: Boolean(cfg.fogExploration),
                desc: '开局所有无主动物格隐藏真实动物头像、名称与攻防，仅展示所在生态区域提示；首位踩中的玩家翻牌揭晓真容并立享 8 折首探购买优惠（可与生态大亨/领地大亨/天气折扣叠加，总折扣保底 6 折）。',
              },
              {
                title: '👑 悬赏通缉模式',
                status: isBoss ? '魔王围猎自动关闭' : cfg.bountyHunt ? '已开启' : '未开启',
                active: Boolean(!isBoss && cfg.bountyHunt),
                desc: '个人局（≥3人存活、领先≥3只且≥4只）挂 200 金赏金（封顶 800）；2v2（领先≥4只且全队≥6只）挂 300 金（封顶 1000），每轮 +100。通过红星决斗击败、断魂暗箭击杀或令其缴纳 ≥800 高额过路费可独吞 100% 赏金并进入 3 轮冷却；禁足/劫富/放逐/换骑等轻狙分走 40% 赏金。（注：魔王围猎赛制下自动关闭）。',
              },
              {
                title: '🃏 策略手牌槽',
                status: isBoss ? '魔王围猎强制开启' : cfg.strategyCards ? '已开启' : '未开启',
                active: Boolean(isBoss || cfg.strategyCards),
                desc: '踩奇遇有概率获得主动/被动策略卡（手牌上限 3 张，每回合投骰前限用 1 张），包含单双数骰、双骰狂飙、遥控命运骰、擂台战帖、无懈可击、断魂暗箭、劫富掠夺、移形换影等 16 种战术卡牌。',
              },
              {
                title: '🌦️ 生态天气 / 季度事件',
                status: cfg.ecoWeather
                  ? cfg.ecoWeatherRandom !== false
                    ? '已开启 (随机换季)'
                    : '已开启 (顺序轮换)'
                  : '未开启',
                active: Boolean(cfg.ecoWeather),
                desc: '每 5 轮换季一次，共【极地暴雪】【沙漠烈日】【金秋丰收】【狂风季风】【暗夜狩猎】5 个季节，联动 15 种生物标签产生加减步数、破冰减租、顺风赏金、暗夜血月红星/黑星棋盘异变等动态生态效果。',
              },
              {
                title: '🌿 生态套装羁绊',
                status: cfg.ecosystemSynergy ? '已开启' : '未开启',
                active: Boolean(cfg.ecosystemSynergy),
                desc: '同一生态区域（如森林、草原、深海等）集齐 3 只及以上动物时，该生态名下所有动物的过路费额外 +20%（基础加成封顶 +200）。',
              },
              {
                title: '🎲 红星决斗拼点波动',
                status: cfg.redStarDuelDice ? '已开启' : '未开启',
                active: Boolean(cfg.redStarDuelDice),
                desc: '红星与擂台战帖决斗时不再纯拼纸面攻击力，双方各投掷 1 颗 D6 骰子并附加「点数 × 50」战力，弱兽也能靠高点数完成逆袭翻盘。',
              },
              {
                title: '🤝 红星双打组队擂台（仅个人混战 >4 人）',
                status:
                  !isTeam && room.slots.length > 4 && cfg.redStarTeamDuel
                    ? cfg.redStarTeamMode === 'random'
                      ? '已开启 (系统随机)'
                      : '已开启 (玩家自选)'
                    : isTeam
                      ? '固定2v2自动替代'
                      : '未开启',
                active: Boolean(!isTeam && room.slots.length > 4 && cfg.redStarTeamDuel),
                desc: '5~8 人个人混战局专属。红星决斗可蛇形点将临时组建 2v2 阵营（同生态/共标签触发 +100~+150 协同羁绊、小老鼠令非洲象战力减半、对子点数暴击 +300）；胜方主将夺兽，副将无损拿赏金并加 100 攻。',
              },
              {
                title: '🔄 破产回购动物',
                status: cfg.bankruptBuyback ? '已开启' : '未开启',
                active: Boolean(cfg.bankruptBuyback),
                desc: `抵债折价卖出的动物保留 8 轮优先回购权（120% 起每 2 轮 +5%，只要尚未被他人买走或夺走），每回合限赎 1 只，且最多通过回购持有 ${buybackCap}/${cfg.winAnimalCount} 只动物（防蹲坑赎回直接绝杀）。`,
              },
              {
                title: '🐎 初始坐骑 / 🏠 自家补贴 / ➕ 十字起点 / 🗺️ 随机地图',
                status: [
                  cfg.startWithFreeAnimal ? '送初始骑' : null,
                  cfg.homeTileBonus ? '自家+100/50攻' : null,
                  cfg.crossStartLoop !== false ? '十字起点' : null,
                  cfg.dynamicMap !== false ? '随机地形' : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || '默认基础',
                active: Boolean(cfg.startWithFreeAnimal || cfg.homeTileBonus),
                desc: '开局自带低阶坐骑可加快前期争夺；自家补贴使踩到自己动物格 +100 金且该兽永久 +50 攻；十字起点会在西南起点前接入 4 格安全小转盘；随机地形会在每局开始打乱生态与飞跃陷阱坐标；随机顺序与四角控制首回合排位与出生点。',
              },
            ],
          },
          {
            key: 'team',
            heading: '🤝 固定组队 2v2 专属趣味模组（仅固定 2v2 生效）',
            items: [
              {
                title: '🌿 共享生态套装羁绊',
                status:
                  cfg.teamSharedSynergy && cfg.ecosystemSynergy
                    ? '已开启'
                    : cfg.teamSharedSynergy
                      ? '需开启生态套装'
                      : '未开启',
                active: Boolean(cfg.teamSharedSynergy && cfg.ecosystemSynergy),
                desc: '固定 2v2 下默认各自计算生态套装；开启后队友两人未破产的动物合并统计，例如你 2 只森林 + 队友 1 只森林即可点亮 +20% 生态过路费加成！',
              },
              {
                title: '💸 组队经济模式（三选一）',
                status:
                  cfg.teamMode === 'fixed_2v2'
                    ? TEAM_ECONOMY_MODE_META[cfg.teamEconomyMode ?? 'separate'].shortLabel
                    : '仅固定2v2',
                active: cfg.teamMode === 'fixed_2v2' && (cfg.teamEconomyMode ?? 'separate') !== 'separate',
                desc: '① 各自核算（默认）：各自管理资金，风险自担。② 紧急输血（推荐）：平时各自管钱，队友现金不足即将卖兽或破产时弹窗询问在场队友，可转出至多 50% 现金救援。③ 联合金库：开局按 2 倍初始资金合并成共用队库，一人消费或踩雷全队同步扣款；比例扣款/劫富按队伍存活人数折算人均，队库耗尽由当前欠债人卖兽抵债或个人破产，存活队友继续使用队库。',
              },
              {
                title: '🏕️ 踩队友地友军补给站',
                status: cfg.teamAllyStation ? '已开启' : '未开启',
                active: Boolean(cfg.teamAllyStation),
                desc: '踩到在场（未坐牢）队友的动物领地除免缴路费外，弹出三选一交互：① 花 150 金帮队友该兽永久 +100 攻；② 若自己光脚无坐骑且队友非主骑闲置兽≥1只，0 金币直接队内借调当坐骑；③ 免费领取 +80 金友军补给。',
              },
              {
                title: '👻 幽灵军师 & ❤️ 付金复活',
                status: cfg.teamReviveOrGhost ? '已开启' : '未开启',
                active: Boolean(cfg.teamReviveOrGhost),
                desc: '只要同队还有队友存活，破产后轮到你不再干等，而是化身为「幽灵军师」每轮三选一辅助队友（下场决斗 +120 攻 / +150 金筹款 / 下次敌方路费 -25% 护盾）；存活队友也可在自己回合花费 1500 金币将破产队友以 800 启动金拉回战场（若开启「联合金库」，则直接实扣 1000 队库资金复活且不另发启动金，复活后共用队库；每名队友单局限复活 1 次）。',
              },
              {
                title: '🛡️ 队内双人职业分工',
                status: cfg.teamRoles ? '已开启' : '未开启',
                active: Boolean(cfg.teamRoles),
                desc: '开局固定 2v2 同队两人依次从总计 9 个职业池中每次随机抽取 6 个（自动剔除队友已选职业）认领专属职业（开启将自动关闭领主天赋三选一）：① 破阵先锋（决斗 +100 攻、胜场 +100 金，买兽贵 10%）；② 领地大亨（买兽 9 折顶省 100、路费 +10% 上限 +120、队友踩自家地 +100 金，决斗 -50 攻）；③ 军师策士（仅开策略卡进池：手牌上限升至 4 张、开局必送【无懈可击】、第 4 轮起每 4 大轮回合开始自动补牌（无无懈必补无懈、已有补随机卡，满 4 张待命至腾出空位立即补发）、无懈挡刀成功反抽 1 张且救队友额外 +80 金）；④ 疾风斥候（过/停起点 +150 金，每 3 轮可发动主动技令自己或队友双骰择优 +1 步）；⑤ 铁壁卫士（自己路费减免 15% 顶减 150，队友实付路费 ≥300 银行补 +100 每轮限 1 次，过/停起点 -100 金）；⑥ 驯兽导师（2v2 协同 +80 战力且绿星/决斗胜顺带给在场队友坐骑 +40 攻或 +80 金，抵债卖兽折现 -10%）；⑦ 锦囊信使（仅开策略卡进池：开局送 1 张随机卡，每 3 轮可发动主动技【锦囊调度】传 1 张给队友并自抽 1 张，或弃 1 张重抽 2 张新卡，超出上限则从全部牌中自选丢弃 1 张）；⑧ 机关巧匠（每 3 轮可干扰敌方：双骰取小或 1 轮内路费 -25% 顶减 150，迟滞结算或队友踩拆台领地获 +50 金赏金）；⑨ 占星祭司（自己踩棋盘五色星格队友 +40 金，每 4 轮可令己方下次普通掷骰后 ±1 步三选一，自身决斗战力 -60）。',
              },
              {
                title: '⚡ 组队羁绊能量槽 & 合体技',
                status: cfg.teamBondUltimate ? '已开启' : '未开启',
                active: Boolean(cfg.teamBondUltimate),
                desc: '固定 2v2 专属团队大招系统（能量 0~100%，单大轮常规充能上限 60%，释放后进入 1 轮冷却期间不接收常规充能，仅返能除外）。详细充能条件：① 日常与轮次：大轮推进时双人自由在场 +10%（仅 1 人自由 +5%），过/停自家起点 +8%/+12%，买兽或拍卖成交 +8%（队友已拥有同生态动物升级为 +14%）；② 五色星格：黑星须实际改骑新坐骑才触发 +8%（维持原坐骑/放弃不触发，每人每轮限 1 次），绿星强化坐骑 +10%，蓝/黄星收服无主 +8%、夺取敌方动物 +12%，红星决斗参战 +10%、胜出再 +10%、2v2 拼点出对子额外 +25%；③ 策略与奇遇：主动策略卡生效（未被无懈挡掉）+8%，奇遇抽单张字牌 +8%、普通奇遇确认 +5%、单人凑齐字牌 +15%、联合拼字 +35%；④ 团队互助：互踩队友领地 +15%（每人每轮限 1 次）+ 补给站任意互动再 +5%（每人每轮限 1 次），职业主动/互助或幽灵应援 +10%，紧急输血（≥200金）+20%，代出无懈/0元保释 +30%，付金复活队友 +40%（突破单轮上限）；⑤ 逆境共振：向敌方实付过路费 ≥150 金 +8%（≥400 金 +15%），遭敌方星格掠夺/单点策略/奇遇狙击命中 +8%。攒满 100% 后任意队员投骰前可三选一释放（真人与 AI 同队时，只要真人存活且未托管，AI 不会抢放，合体技主动权归真人玩家）：① 🔥联合突袭（立刻发起 +200 战力 2v2 决斗，残阵 1v1 +120，败/平返 35% 能量）；② 🛡️绝对防线（1 轮内全队免敌方过路费与单点策略/狙击/干扰/突袭，空防返 30% 能量）；③ 💎领地分红（立刻按 200+50×全队动物+150×合并生态套 领现金，封顶 1000 金）。',
              },
            ],
          },
          {
            key: 'boss',
            heading: '👹 魔王围猎 1vN 专属玩法全解（仅魔王围猎生效）',
            items: [
              {
                title: '⚖️ 1vN 动态平衡与人数缩放（3~6人）',
                status: isBoss
                  ? `当前 1v${Math.max(2, Math.min(5, room.slots.length - 1))}`
                  : '切至魔王围猎生效',
                active: isBoss,
                desc: '支持 3~6 人局（1 名固定先手大魔王 vs 2~5 名勇者联盟，开局可任意指定玩家或 AI 担任魔王）。随勇者人数 N=2/3/4/5 动态缩放：魔王初始资金倍率 1.6x / 2.0x / 2.3x / 2.6x（若勇者选用「联合金库」额外补偿 +0.4x）；2v1 决斗魔王威压 +150 / +250 / +350 / +450；勇者合围目标 12 / 16 / 20 / 24 只动物且须至少破甲魔王 1 / 1 / 2 / 2 次（推荐限时 18 / 20 / 22 / 24 轮，另提供 30 轮加长档）。',
              },
              {
                title: '👑 随身本命兽王 & 霸体防爆护主',
                status: isBoss ? '内置核心机制' : '仅魔王围猎',
                active: isBoss,
                desc: '魔王开局获配 1 只不占棋盘格的 1140~1250 档本命兽王（狮子/河马/犀牛/老虎/北极熊随机，避开非洲象与蓝鲸）：① 不可变卖抵债、免疫【坐骑掉包卡】与红星抢夺；② 受到【断魂暗箭】且仅剩本命兽王时不致死，改为虚弱 -200 攻并赔付 300 金；③ 勇者蓝/黄星锁定魔王 ≥700 攻动物时不夺地，改为赔付 350 金赏金；④ 魔王踩黑星无法换乘普通骑，改为本命兽王永久 +100 攻。',
              },
              {
                title: '😈 魔王回合战术二选一 & 经济特权',
                status: isBoss ? '手牌上限 4 张' : '仅魔王围猎',
                active: isBoss,
                desc: '魔王策略手牌上限升至 4 张（模式强制开启策略卡），每次回合开始二选一：① 🚀 魔步狂飙：本回合投掷 2 颗骰子走 2~12 步；② 🃏 暗影摸牌：本回合改走单骰，但立即额外抽 1 张策略卡（连续摸牌冷却 1 轮）。同时魔王经过起点补贴 +50%、支付勇者过路费享 25% 减免且单次封顶 900 金、入狱刑期固定最多 1 回合、受到【劫富掠夺令】掠夺封顶 300 金。',
              },
              {
                title: '💠 魔王霸体韧性盾（专属开关）',
                status: isBoss
                  ? cfg.bossArmorShield !== false
                    ? '已开启'
                    : '未开启'
                  : '仅魔王围猎',
                active: Boolean(isBoss && cfg.bossArmorShield !== false),
                desc: '开启后魔王开局自带 1 层霸体韧性盾，且每 3 大轮自动充能刷新：自动抵挡勇者打出的【禁足封锁令】/【送回起点】或奇遇坐牢各 1 次；但若勇者同一轮内连环打出第 2 张控制卡即可破盾生效，鼓励联盟集火配合！',
              },
              {
                title: '⚔️ 红星 2v1 围殴 & 破甲重创赏金',
                status: isBoss ? '内置核心机制' : '仅魔王围猎',
                active: isBoss,
                desc: '勇者踩红星或用战帖挑战魔王时，只要联盟有 ≥2 名在场持骑勇者，系统自动拉取最优协同盟友组成 2v1 阵型（勇者双骰各自 ×50 且同点数对子暴击 +300，魔王单骰 ×100 + 固有威压）。勇者胜出触发「破甲重创」：魔王赔付屠魔赏金（350×参战勇者数 均分，同一大轮限触发 1 次）、本命兽王虚弱 -250 攻至魔王下回合结束，参战勇者坐骑全员永久 +100 攻。魔王主动踩红星则为 1v1 猎杀（若勇者只有 1 只动物不夺骑，改为罚 250 金且魔王 +50 攻）。',
              },
              {
                title: '🛡️ 勇者联盟协作、初始坐骑 & 经济模式',
                status: isBoss
                  ? `${TEAM_ECONOMY_MODE_META[cfg.teamEconomyMode ?? 'emergency_aid'].shortLabel} · ${
                      cfg.bossStarterMounts !== false ? '送初始骑' : '无初始骑'
                    }`
                  : '仅魔王围猎',
                active: isBoss,
                desc: '勇者互踩领地免路费、共享拼字进度与奖金、支持代出【无懈可击】与 0 元保释；可选「各自核算 / 紧急输血（默认）/ 联合金库」（选联合金库将自动给魔王追加 +0.4x 初始资金）；开启「初始坐骑」后开局送每位勇者 220~360 攻坐骑；开启「幽灵助威 & 1v2复活」后破产勇者自动每轮为队友随机提供加攻/免租/现金祝福，1v2 局还可付金复活队友 1 次。模式内置棋盘 ≥60 只动物并过滤「劫富济贫」奇遇。',
              },
              {
                title: '🏆 魔王围猎胜负与强制限时守擂',
                status: `强制限时 ${cfg.maxRounds || 20} 轮`,
                active: isBoss,
                desc: '本赛制不可选择「不限轮数」（可选 18 / 20 / 22 / 24 / 30 轮）。勇者联盟满足任一条件即立刻共同获胜：① 讨伐导致魔王现金归零且无资产可卖而破产；② 在限定轮数内存活成员合计集齐目标动物数且累计破甲魔王次数同时达标。魔王将所有勇者淘汰破产则立即独胜；若第 N 轮结束时勇者仍未破产魔王且未完成「动物数 + 破甲」双达标，直接判定大魔王守擂获胜！',
              },
            ],
          },
        ];

        const visibleSections =
          configGuideTab === 'all'
            ? guideSections
            : guideSections.filter((s) => s.key === configGuideTab);

        return (
          <div
            onClick={() => setConfigGuideOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 border-amber-300 bg-[#FAF6ED] shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-amber-200 bg-white px-4 py-3 sm:px-5 sm:py-4">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-5 w-5 text-amber-600" />
                  <div>
                    <h3 className="text-base font-black text-slate-900 sm:text-lg">
                      对局参数与全部玩法说明
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-500">
                      右侧标签实时反映当前房间启用状态与数值
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfigGuideOpen(false)}
                  className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="shrink-0 border-b border-amber-200/70 bg-amber-50/70 px-3 py-2 sm:px-5">
                <div className="grid grid-cols-5 gap-1 rounded-2xl border border-amber-200 bg-white/80 p-1">
                  {[
                    { id: 'all' as const, label: '全部选项' },
                    { id: 'base' as const, label: '⚙️ 基础' },
                    { id: 'modules' as const, label: '✨ 模组' },
                    { id: 'team' as const, label: '🤝 2v2' },
                    { id: 'boss' as const, label: '👹 魔王' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setConfigGuideTab(tab.id)}
                      className={`rounded-xl py-1.5 text-[10.5px] font-black transition sm:text-xs ${
                        configGuideTab === tab.id
                          ? tab.id === 'boss'
                            ? 'bg-purple-600 text-white shadow-xs'
                            : 'bg-amber-500 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-amber-50 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                {visibleSections.map((sec) => (
                  <div key={sec.key} className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-black text-slate-800 sm:text-sm">{sec.heading}</h4>
                      {sec.key === 'team' && !isTeam && (
                        <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          切至「固定组队 2v2」赛制生效
                        </span>
                      )}
                      {sec.key === 'boss' && !isBoss && (
                        <span className="shrink-0 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800">
                          切至「👹 魔王围猎」赛制生效
                        </span>
                      )}
                    </div>
                    <div className="space-y-2">
                      {sec.items.map((item) => (
                        <div
                          key={item.title}
                          className={`rounded-2xl border bg-white p-3 shadow-2xs transition ${
                            item.active
                              ? 'border-amber-300/90'
                              : 'border-slate-200/90 opacity-85'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-black text-slate-900 sm:text-[13px]">
                              {item.title}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                                item.active
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {item.status}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-600">
                            {item.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="shrink-0 border-t border-amber-200 bg-white px-4 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={() => setConfigGuideOpen(false)}
                  className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-sm font-black text-white shadow-sm transition hover:brightness-105"
                >
                  我知道了
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
