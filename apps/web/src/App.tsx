import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import type { GameActionPayload, GameConfig, RoomState, TeamId } from '@animal-monopoly/shared';
import { socketService } from './services/socket';
import { startRoomKeepAlive } from './services/keepAlive';
import { soundService } from './services/sound';
import { LobbyView } from './components/LobbyView';
import { getRoomSession, removeRoomSession, saveRoomSession } from './utils/roomSession';

// 对局主舞台与百科图鉴采用按需懒加载，减轻首屏大厅加载体积
const GameView = lazy(() =>
  import('./components/GameView').then((m) => ({ default: m.GameView }))
);
const AnimalDexModal = lazy(() =>
  import('./components/AnimalDexModal').then((m) => ({ default: m.AnimalDexModal }))
);

export function App() {
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [mySlotId, setMySlotId] = useState<string | null>(null);
  const [isSpectator, setIsSpectator] = useState(false);
  const [spectatorIdentity, setSpectatorIdentity] = useState<{
    id: string;
    name: string;
    avatar: string;
    avatarImage?: string | null;
  } | null>(null);
  const [activePlayerName, setActivePlayerName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dexOpen, setDexOpen] = useState(false);
  const [muted, setMuted] = useState(soundService.muted);
  const lastLogIdRef = useRef<string | null>(null);
  const activeRoomIdRef = useRef<string | null>(null);
  const sessionIdentityRef = useRef<{
    name: string;
    avatar: string;
    avatarImage?: string | null;
    reconnectToken?: string;
  } | null>(null);
  const hadDisconnectedRef = useRef(false);
  const isSpectatorRef = useRef(false);
  const actionPendingRef = useRef(false);
  const errorTimerRef = useRef<number | null>(null);

  const updateIsSpectator = (next: boolean) => {
    isSpectatorRef.current = next;
    setIsSpectator(next);
  };

  const showErrorMsg = (msg: string | null) => {
    if (errorTimerRef.current !== null) {
      window.clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
    setErrorMsg(msg);
    if (msg) {
      errorTimerRef.current = window.setTimeout(() => {
        setErrorMsg(null);
        errorTimerRef.current = null;
      }, 3800);
    }
  };

  useEffect(() => {
    const offConn = socketService.onConnectChange((isConn) => {
      setConnected(isConn);
      if (!isConn) {
        if (activeRoomIdRef.current) hadDisconnectedRef.current = true;
        return;
      }
      // Socket 断线重连后若此前仍在房间内，自动重新绑定槽位（或恢复观战席）恢复连接
      if (hadDisconnectedRef.current && activeRoomIdRef.current && sessionIdentityRef.current) {
        hadDisconnectedRef.current = false;
        const { name, avatar, avatarImage, reconnectToken } = sessionIdentityRef.current;
        const rid = activeRoomIdRef.current;
        if (isSpectatorRef.current) {
          socketService
            .spectateRoom(rid, name, avatar, avatarImage, reconnectToken)
            .then((res) => {
              if (activeRoomIdRef.current !== res.room.roomId) return;
              if (!res.isSpectator && res.mySlotId) {
                if (res.reconnectToken) {
                  sessionIdentityRef.current = {
                    ...sessionIdentityRef.current!,
                    reconnectToken: res.reconnectToken,
                  };
                  const slotName =
                    res.room.slots.find((s) => s.id === res.mySlotId)?.name ?? name;
                  saveRoomSession({
                    roomId: res.room.roomId,
                    slotId: res.mySlotId,
                    playerName: slotName,
                    reconnectToken: res.reconnectToken,
                  });
                }
                updateIsSpectator(false);
                setSpectatorIdentity(null);
                setRoom(res.room);
                setMySlotId(res.mySlotId);
                showErrorMsg(null);
                return;
              }
              updateIsSpectator(res.isSpectator);
              setSpectatorIdentity(
                res.isSpectator ? { id: res.spectatorId, name, avatar, avatarImage } : null
              );
              setRoom(res.room);
              setMySlotId(res.mySlotId);
              showErrorMsg(null);
            })
            .catch(() => {
              activeRoomIdRef.current = null;
              updateIsSpectator(false);
              setSpectatorIdentity(null);
              setRoom(null);
              setMySlotId(null);
              showErrorMsg('房间已失效（服务重启过），已返回大厅');
            });
          return;
        }
        socketService
          .joinRoom(rid, name, avatar, avatarImage, reconnectToken)
          .then((res) => {
            if (activeRoomIdRef.current === res.room.roomId) {
              if (res.reconnectToken) {
                sessionIdentityRef.current = {
                  ...sessionIdentityRef.current!,
                  reconnectToken: res.reconnectToken,
                };
                const slotName =
                  res.room.slots.find((s) => s.id === res.mySlotId)?.name ?? name;
                saveRoomSession({
                  roomId: res.room.roomId,
                  slotId: res.mySlotId,
                  playerName: slotName,
                  reconnectToken: res.reconnectToken,
                });
              }
              setRoom(res.room);
              setMySlotId(res.mySlotId);
              showErrorMsg(null);
            }
          })
          .catch(() => {
            activeRoomIdRef.current = null;
            updateIsSpectator(false);
            setSpectatorIdentity(null);
            setRoom(null);
            setMySlotId(null);
            showErrorMsg('房间已失效（服务重启过），已返回大厅');
          });
      }
    });
    const offRoom = socketService.onRoomState((nextRoom) => {
      // 忽略已主动退房/解散后的残留房间广播，防止在大厅被拉回旧房
      if (activeRoomIdRef.current !== nextRoom.roomId) return;
      setRoom(nextRoom);
      const topLog = nextRoom.game?.logs[0];
      if (topLog && topLog.id !== lastLogIdRef.current) {
        lastLogIdRef.current = topLog.id;
        if (topLog.type === 'win') soundService.playWin();
        else if (topLog.type === 'battle' || topLog.type === 'star') soundService.playStar();
        else if (topLog.type === 'buy') soundService.playCoin();
        else if (topLog.type === 'toll' || topLog.type === 'debt') soundService.playAlert();
        else if (topLog.type === 'move') soundService.playDice();
      }
    });
    const offDisband = socketService.onRoomDisbanded((payload) => {
      if (activeRoomIdRef.current !== payload.roomId) return;
      removeRoomSession(payload.roomId);
      activeRoomIdRef.current = null;
      setRoom(null);
      setMySlotId(null);
      updateIsSpectator(false);
      setSpectatorIdentity(null);
      showErrorMsg(payload.reason || '房主已解散房间');
    });
    const offReplaced = socketService.onRoomReplaced((payload) => {
      if (activeRoomIdRef.current !== payload.roomId) return;
      // 被新标签/刷新页面接管座位后，只退出当前旧页视图，不清除本地最新的 roomSession
      activeRoomIdRef.current = null;
      setRoom(null);
      setMySlotId(null);
      updateIsSpectator(false);
      setSpectatorIdentity(null);
      showErrorMsg(payload.reason || '已在新的页面重连该对局');
    });
    return () => {
      offConn();
      offRoom();
      offDisband();
      offReplaced();
      if (errorTimerRef.current !== null) {
        window.clearTimeout(errorTimerRef.current);
      }
    };
  }, []);

  // 在房间内保持容器活跃：平台按「1 小时无 HTTP 流量」休眠，休眠会清空内存里的牌局
  useEffect(() => {
    const roomId = room?.roomId;
    if (!roomId) return;
    return startRoomKeepAlive();
  }, [room?.roomId]);

  const toggleMute = () => {
    soundService.muted = !muted;
    setMuted(soundService.muted);
  };

  const runSafe = async <T,>(fn: () => Promise<T>) => {
    showErrorMsg(null);
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '操作失败';
      showErrorMsg(msg);
      return undefined;
    }
  };

  const resolveReconnectToken = (roomId: string, name: string): string | undefined => {
    const saved = getRoomSession(roomId);
    if (!saved) return undefined;
    const clean = name.trim();
    if (!clean || clean === '森林探险家' || saved.playerName === clean) {
      return saved.reconnectToken;
    }
    return undefined;
  };

  const applyPlayerJoinResult = (
    res: { room: RoomState; mySlotId: string; reconnectToken?: string },
    name: string,
    avatar: string,
    avatarImage?: string | null
  ) => {
    const slotName = res.room.slots.find((s) => s.id === res.mySlotId)?.name ?? name;
    activeRoomIdRef.current = res.room.roomId;
    sessionIdentityRef.current = {
      name: slotName,
      avatar,
      avatarImage,
      reconnectToken: res.reconnectToken,
    };
    hadDisconnectedRef.current = false;
    if (res.reconnectToken) {
      saveRoomSession({
        roomId: res.room.roomId,
        slotId: res.mySlotId,
        playerName: slotName,
        reconnectToken: res.reconnectToken,
      });
    }
    setActivePlayerName(slotName);
    updateIsSpectator(false);
    setSpectatorIdentity(null);
    setRoom(res.room);
    setMySlotId(res.mySlotId);
  };

  const handleCreateRoom = async (name: string, avatar: string, avatarImage?: string | null) => {
    const res = await runSafe(() => socketService.createRoom(name, avatar, avatarImage));
    if (res) {
      applyPlayerJoinResult(res, name, avatar, avatarImage);
    }
  };

  const handleJoinRoom = async (
    roomId: string,
    name: string,
    avatar: string,
    avatarImage?: string | null
  ) => {
    setActivePlayerName(name);
    showErrorMsg(null);
    const reconnectToken = resolveReconnectToken(roomId, name);
    try {
      const res = await socketService.joinRoom(roomId, name, avatar, avatarImage, reconnectToken);
      applyPlayerJoinResult(res, name, avatar, avatarImage);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '操作失败';
      // 若该房间已开局，无缝自动切换为「观战模式」进入
      if (msg.includes('已经开始对局')) {
        const specRes = await runSafe(() =>
          socketService.spectateRoom(roomId, name, avatar, avatarImage, reconnectToken)
        );
        if (specRes) {
          if (!specRes.isSpectator && specRes.mySlotId) {
            applyPlayerJoinResult(
              {
                room: specRes.room,
                mySlotId: specRes.mySlotId,
                reconnectToken: specRes.reconnectToken,
              },
              name,
              avatar,
              avatarImage
            );
            return;
          }
          activeRoomIdRef.current = specRes.room.roomId;
          sessionIdentityRef.current = { name, avatar, avatarImage };
          hadDisconnectedRef.current = false;
          updateIsSpectator(specRes.isSpectator);
          setSpectatorIdentity(
            specRes.isSpectator
              ? { id: specRes.spectatorId, name, avatar, avatarImage }
              : null
          );
          setRoom(specRes.room);
          setMySlotId(specRes.mySlotId);
        }
        return;
      }
      showErrorMsg(msg);
    }
  };

  const handleSpectateRoom = async (
    roomId: string,
    name: string,
    avatar: string,
    avatarImage?: string | null
  ) => {
    setActivePlayerName(name);
    const reconnectToken = resolveReconnectToken(roomId, name);
    const res = await runSafe(() =>
      socketService.spectateRoom(roomId, name, avatar, avatarImage, reconnectToken)
    );
    if (res) {
      if (!res.isSpectator && res.mySlotId) {
        applyPlayerJoinResult(
          {
            room: res.room,
            mySlotId: res.mySlotId,
            reconnectToken: res.reconnectToken,
          },
          name,
          avatar,
          avatarImage
        );
        return;
      }
      activeRoomIdRef.current = res.room.roomId;
      sessionIdentityRef.current = { name, avatar, avatarImage };
      hadDisconnectedRef.current = false;
      updateIsSpectator(res.isSpectator);
      setSpectatorIdentity(
        res.isSpectator ? { id: res.spectatorId, name, avatar, avatarImage } : null
      );
      setRoom(res.room);
      setMySlotId(res.mySlotId);
    }
  };

  const handleCycleAIPersonality = async (slotId: string) => {
    const next = await runSafe(() => socketService.cycleAIPersonality(slotId));
    if (next) setRoom(next);
  };

  const handleAssignTeam = async (slotId: string, teamId: TeamId) => {
    const next = await runSafe(() => socketService.assignTeam(slotId, teamId));
    if (next) setRoom(next);
  };

  const handleAssignColor = async (slotId: string, color: string) => {
    const next = await runSafe(() => socketService.assignColor(slotId, color));
    if (next) setRoom(next);
  };

  const handleRespondColorSwap = async (requestId: string, accept: boolean) => {
    const next = await runSafe(() => socketService.respondColorSwap(requestId, accept));
    if (next) setRoom(next);
  };

  const handleCancelColorSwap = async (requestId: string) => {
    const next = await runSafe(() => socketService.cancelColorSwap(requestId));
    if (next) setRoom(next);
  };

  const handleChangeTeamColor = async (oldTeamId: TeamId, newTeamId: TeamId) => {
    const next = await runSafe(() => socketService.changeTeamColor(oldTeamId, newTeamId));
    if (next) setRoom(next);
  };

  const handleRandomizeTeams = async () => {
    const next = await runSafe(() => socketService.randomizeTeams());
    if (next) setRoom(next);
  };

  const handleSetBossSlot = async (slotId: string) => {
    const next = await runSafe(() => socketService.setBossSlot(slotId));
    if (next) setRoom(next);
  };

  const handleAddSlot = async (kind: 'ai' | 'local', name?: string) => {
    const next = await runSafe(() => socketService.addSlot(kind, name));
    if (next) setRoom(next);
  };

  const handleRemoveSlot = async (slotId: string) => {
    const next = await runSafe(() => socketService.removeSlot(slotId));
    if (next) setRoom(next);
  };

  const handleUpdateConfig = async (patch: Partial<GameConfig>) => {
    const next = await runSafe(() => socketService.updateConfig(patch));
    if (next) setRoom(next);
  };

  const handleStartGame = async () => {
    const next = await runSafe(() => socketService.startGame());
    if (next) setRoom(next);
  };

  const handleRestartToLobby = async () => {
    const next = await runSafe(() => socketService.restartToLobby());
    if (next) setRoom(next);
  };

  const handleLeaveRoom = async () => {
    const leavingRoomId = room?.roomId;
    const leavingFromLobby = !isSpectator && room?.status === 'lobby';
    activeRoomIdRef.current = null;
    await runSafe(() => socketService.leaveRoom());
    // 大厅阶段主动退出会移除席位，清理对应会话；对局中退出则保留凭证方便回大厅重连
    if (leavingRoomId && (leavingFromLobby || isSpectator)) {
      removeRoomSession(leavingRoomId);
    }
    setRoom(null);
    setMySlotId(null);
    updateIsSpectator(false);
    setSpectatorIdentity(null);
  };

  const handleDisbandRoom = async () => {
    const disbandingRoomId = room?.roomId;
    showErrorMsg(null);
    try {
      await socketService.disbandRoom();
      if (disbandingRoomId) removeRoomSession(disbandingRoomId);
      activeRoomIdRef.current = null;
      setRoom(null);
      setMySlotId(null);
      updateIsSpectator(false);
      setSpectatorIdentity(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '操作失败';
      if (msg.includes('不在任何房间') || msg.includes('房间已关闭')) {
        if (disbandingRoomId) removeRoomSession(disbandingRoomId);
        activeRoomIdRef.current = null;
        setRoom(null);
        setMySlotId(null);
      }
      showErrorMsg(msg);
    }
  };

  const handleAction = async (actorId: string, action: GameActionPayload): Promise<boolean> => {
    // 防止同帧双击、空格连击或网络延迟期间重复发送相同回合指令
    if (actionPendingRef.current) return false;
    actionPendingRef.current = true;
    try {
      const next = await runSafe(() => socketService.sendAction(actorId, action));
      if (next) {
        setRoom(next);
        return true;
      }
      return false;
    } finally {
      actionPendingRef.current = false;
    }
  };

  const handleSetAISpeed = async (aiSpeed: 1 | 1.5 | 2 | 3) => {
    const next = await runSafe(() => socketService.setAISpeed(aiSpeed));
    if (next) setRoom(next);
  };

  const handleToggleAuto = async (playerId?: string, enabled?: boolean) => {
    const next = await runSafe(() => socketService.toggleAutoManaged(playerId, enabled));
    if (next) setRoom(next);
  };

  return (
    <>
      {room && room.status !== 'lobby' && room.game ? (
        <div className="relative">
          {errorMsg && (
            <div className="fixed top-14 left-1/2 z-50 -translate-x-1/2 rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg">
              {errorMsg}
            </div>
          )}
          <Suspense
            fallback={
              <div className="flex h-[100dvh] w-screen items-center justify-center bg-[#F6F1E6] text-sm font-extrabold text-amber-900">
                🐾 正在加载棋盘舞台...
              </div>
            }
          >
            <GameView
              room={room}
              game={room.game}
              mySlotId={mySlotId}
              isSpectator={isSpectator}
              spectatorIdentity={spectatorIdentity}
              muted={muted}
              onToggleMute={toggleMute}
              onAction={handleAction}
              onSetAISpeed={handleSetAISpeed}
              onToggleAuto={handleToggleAuto}
              onRestartToLobby={handleRestartToLobby}
              onLeaveRoom={handleLeaveRoom}
              onDisbandRoom={handleDisbandRoom}
              onOpenDex={() => setDexOpen(true)}
            />
          </Suspense>
        </div>
      ) : (
        <LobbyView
          connected={connected}
          room={room}
          mySlotId={mySlotId}
          errorMsg={errorMsg}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onSpectateRoom={handleSpectateRoom}
          onCycleAIPersonality={handleCycleAIPersonality}
          onAssignTeam={handleAssignTeam}
          onAssignColor={handleAssignColor}
          onRespondColorSwap={handleRespondColorSwap}
          onCancelColorSwap={handleCancelColorSwap}
          onChangeTeamColor={handleChangeTeamColor}
          onRandomizeTeams={handleRandomizeTeams}
          onSetBossSlot={handleSetBossSlot}
          onAddSlot={handleAddSlot}
          onRemoveSlot={handleRemoveSlot}
          onUpdateConfig={handleUpdateConfig}
          onStartGame={handleStartGame}
          onLeaveRoom={handleLeaveRoom}
          onDisbandRoom={handleDisbandRoom}
          onOpenDex={() => setDexOpen(true)}
          onPlayerNameSync={setActivePlayerName}
        />
      )}

      {dexOpen && (
        <Suspense fallback={null}>
          <AnimalDexModal
            open={dexOpen}
            onClose={() => setDexOpen(false)}
            playerName={
              activePlayerName ||
              (mySlotId ? room?.slots.find((s) => s.id === mySlotId)?.name : undefined) ||
              ''
            }
          />
        </Suspense>
      )}
    </>
  );
}

export default App;
