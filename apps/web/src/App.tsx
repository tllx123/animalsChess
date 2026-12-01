import { useEffect, useRef, useState } from 'react';
import type { GameActionPayload, GameConfig, RoomState } from '@animal-monopoly/shared';
import { socketService } from './services/socket';
import { soundService } from './services/sound';
import { LobbyView } from './components/LobbyView';
import { GameView } from './components/GameView';
import { AnimalDexModal } from './components/AnimalDexModal';

export function App() {
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [mySlotId, setMySlotId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dexOpen, setDexOpen] = useState(false);
  const [muted, setMuted] = useState(soundService.muted);
  const lastLogIdRef = useRef<string | null>(null);
  const activeRoomIdRef = useRef<string | null>(null);
  const sessionIdentityRef = useRef<{ name: string; avatar: string } | null>(null);
  const hadDisconnectedRef = useRef(false);
  const actionPendingRef = useRef(false);
  const errorTimerRef = useRef<number | null>(null);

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
      // Socket 断线重连后若此前仍在房间内，自动重新绑定槽位恢复连接
      if (hadDisconnectedRef.current && activeRoomIdRef.current && sessionIdentityRef.current) {
        hadDisconnectedRef.current = false;
        const { name, avatar } = sessionIdentityRef.current;
        const rid = activeRoomIdRef.current;
        socketService
          .joinRoom(rid, name, avatar)
          .then((res) => {
            if (activeRoomIdRef.current === res.room.roomId) {
              setRoom(res.room);
              setMySlotId(res.mySlotId);
              showErrorMsg(null);
            }
          })
          .catch(() => {
            activeRoomIdRef.current = null;
            setRoom(null);
            setMySlotId(null);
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
      activeRoomIdRef.current = null;
      setRoom(null);
      setMySlotId(null);
      showErrorMsg(payload.reason || '房主已解散房间');
    });
    return () => {
      offConn();
      offRoom();
      offDisband();
      if (errorTimerRef.current !== null) {
        window.clearTimeout(errorTimerRef.current);
      }
    };
  }, []);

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

  const handleCreateRoom = async (name: string, avatar: string) => {
    const res = await runSafe(() => socketService.createRoom(name, avatar));
    if (res) {
      activeRoomIdRef.current = res.room.roomId;
      sessionIdentityRef.current = { name, avatar };
      hadDisconnectedRef.current = false;
      setRoom(res.room);
      setMySlotId(res.mySlotId);
    }
  };

  const handleJoinRoom = async (roomId: string, name: string, avatar: string) => {
    const res = await runSafe(() => socketService.joinRoom(roomId, name, avatar));
    if (res) {
      activeRoomIdRef.current = res.room.roomId;
      sessionIdentityRef.current = { name, avatar };
      hadDisconnectedRef.current = false;
      setRoom(res.room);
      setMySlotId(res.mySlotId);
    }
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
    activeRoomIdRef.current = null;
    await runSafe(() => socketService.leaveRoom());
    setRoom(null);
    setMySlotId(null);
  };

  const handleDisbandRoom = async () => {
    showErrorMsg(null);
    try {
      await socketService.disbandRoom();
      activeRoomIdRef.current = null;
      setRoom(null);
      setMySlotId(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '操作失败';
      if (msg.includes('不在任何房间') || msg.includes('房间已关闭')) {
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
          <GameView
            room={room}
            game={room.game}
            mySlotId={mySlotId}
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
        </div>
      ) : (
        <LobbyView
          connected={connected}
          room={room}
          mySlotId={mySlotId}
          errorMsg={errorMsg}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onAddSlot={handleAddSlot}
          onRemoveSlot={handleRemoveSlot}
          onUpdateConfig={handleUpdateConfig}
          onStartGame={handleStartGame}
          onLeaveRoom={handleLeaveRoom}
          onDisbandRoom={handleDisbandRoom}
          onOpenDex={() => setDexOpen(true)}
        />
      )}

      <AnimalDexModal open={dexOpen} onClose={() => setDexOpen(false)} />
    </>
  );
}

export default App;
