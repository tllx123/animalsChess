import type { ReactNode } from 'react';
import type { GameLogEntry } from '@animal-monopoly/shared';
import { PlayerAvatar } from '../components/PlayerAvatar';

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 获取按当前观看者视角显示的玩家名：本人显示为“我”，其余显示原昵称 */
export function getDisplayPlayerName(
  playerId: string | null | undefined,
  playerName: string | null | undefined,
  mySlotId: string | null | undefined
): string {
  if (mySlotId && playerId && playerId === mySlotId) {
    return '我';
  }
  return playerName ?? '';
}

interface PlayerNameTagProps {
  playerId?: string | null;
  playerName?: string | null;
  mySlotId?: string | null;
  className?: string;
  /** 深底舞台（如 3D 播报）使用亮蓝白字，浅底使用深蓝高亮胶囊 */
  variant?: 'badge' | 'inline' | 'dark';
}

/** 统一昵称渲染：本人统一显示第一人称「我」并以深蓝色加粗突出显示 */
export function PlayerNameTag({
  playerId,
  playerName,
  mySlotId,
  className = '',
  variant = 'badge',
}: PlayerNameTagProps) {
  const isMe = Boolean(mySlotId && playerId && playerId === mySlotId);
  if (!isMe) {
    return <span className={className}>{playerName ?? ''}</span>;
  }

  const meClass =
    variant === 'inline'
      ? 'inline font-black text-blue-700 bg-blue-100/90 px-1 rounded'
      : variant === 'dark'
        ? 'inline-flex items-center rounded bg-blue-500 px-1.5 py-0.2 text-[0.9em] font-black text-white ring-1 ring-blue-300'
        : 'inline-flex items-center rounded bg-blue-700 px-1.5 py-0.2 text-[0.9em] font-black text-white shadow-2xs';

  return <span className={`${meClass} ${className}`}>我</span>;
}

/** 将一段纯文本中的当前玩家昵称替换并深蓝高亮为第一人称「我」 */
export function HighlightSelfText({
  text,
  players,
  mySlotId,
  dark = false,
}: {
  text: string;
  players: LogActorSource[];
  mySlotId: string | null | undefined;
  dark?: boolean;
}): ReactNode {
  if (!mySlotId || !text) return text;
  const me = players.find((p) => p.id === mySlotId);
  const myName = me?.name?.trim();
  if (!myName) return text;

  const pattern = new RegExp(`(${escapeRegExp(myName)})`, 'g');
  const parts = text.split(pattern);
  if (parts.length <= 1) return text;

  const badgeCls = dark
    ? 'mx-0.5 inline rounded bg-blue-500/90 px-1 font-black text-white'
    : 'mx-0.5 inline rounded bg-blue-100 px-1 font-black text-blue-700 ring-1 ring-blue-300/80';

  return parts.map((part, idx) =>
    part === myName ? (
      <span key={idx} className={badgeCls}>
        我
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

/** 战报渲染所需的最小玩家画像：局内 PlayerState 与历史归档 MatchPlayerDetail 均可结构适配 */
export interface LogActorSource {
  id: string;
  name: string;
  avatarEmoji: string;
  avatarImage?: string | null;
}

/** 从战况日志条目解析主角玩家，并剥离句中紧随在玩家昵称前的重复动物 Emoji 前缀 */
export function resolveLogRenderInfo(
  log: Pick<GameLogEntry, 'message' | 'actorId'>,
  players: LogActorSource[]
): { actor: LogActorSource | null; cleanText: string } {
  const rawText = log.message ?? '';

  // 优先按 actorId 定位，否则按文本中最早出现的玩家名定位
  let actor: LogActorSource | null = log.actorId
    ? (players.find((p) => p.id === log.actorId) ?? null)
    : null;

  if (!actor && players.length > 0) {
    let bestIdx = Number.POSITIVE_INFINITY;
    let bestLen = -1;
    for (const p of players) {
      const pName = p.name.trim();
      if (!pName) continue;
      const withEmojiIdx = rawText.indexOf(`${p.avatarEmoji} ${pName}`);
      const nameOnlyIdx = rawText.indexOf(pName);
      const hitIdx =
        withEmojiIdx !== -1 ? withEmojiIdx : nameOnlyIdx !== -1 ? nameOnlyIdx : -1;
      // 文本中完全没出现的玩家不参与兜底，避免纯系统播报被随机挂上某位玩家的头像
      if (hitIdx < 0) continue;
      if (hitIdx < bestIdx || (hitIdx === bestIdx && pName.length > bestLen)) {
        bestIdx = hitIdx;
        bestLen = pName.length;
        actor = p;
      }
    }
  }

  let cleanText = rawText;
  // 去掉各个玩家名字前面拼接的纯文本 avatarEmoji（因为左侧已展示自定义/动物圆头像）
  const sortedByNameLen = [...players].sort((a, b) => b.name.length - a.name.length);
  for (const p of sortedByNameLen) {
    if (!p.avatarEmoji || !p.name.trim()) continue;
    const escapedEmoji = escapeRegExp(p.avatarEmoji);
    const escapedName = escapeRegExp(p.name.trim());
    cleanText = cleanText.replace(new RegExp(`${escapedEmoji}\\s*(?=${escapedName})`, 'g'), '');
  }

  return { actor, cleanText };
}

/**
 * 将历史归档战报的「[第N轮] 文案」还原为可复用 RichGameLogRow 的日志条目。
 * 归档只保留了拼好轮次前缀的纯文本，这里解析出轮次并按文中出现的玩家名反推当事人。
 */
export function parseHighlightLogEntry(line: string, index = 0): GameLogEntry {
  const matched = /^\s*\[第\s*(\d+)\s*轮\]\s*/.exec(line ?? '');
  return {
    id: `highlight-${index}`,
    round: matched ? Number(matched[1]) : 0,
    timestamp: 0,
    type: 'system',
    message: matched ? (line ?? '').slice(matched[0].length) : (line ?? ''),
  };
}

/** 渲染单条「战况」消息：自动携带主角自定义头像，并将本人名字替换为蓝色加粗「我」 */
export function RichGameLogRow({
  log,
  players,
  mySlotId,
}: {
  log: GameLogEntry;
  players: LogActorSource[];
  mySlotId: string | null | undefined;
}) {
  const effectiveText =
    log.actorId && log.actorId === mySlotId && log.selfMessage ? log.selfMessage : log.message;
  const { actor, cleanText } = resolveLogRenderInfo({ ...log, message: effectiveText }, players);
  const isMyLog = Boolean(mySlotId && actor?.id === mySlotId);

  return (
    <div
      className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] leading-snug transition sm:gap-2 sm:px-2.5 sm:py-2 sm:text-xs sm:leading-relaxed ${
        isMyLog
          ? 'border-blue-200 bg-blue-50/70 text-slate-800'
          : 'border-slate-100 bg-slate-50/75 text-slate-700'
      }`}
    >
      {log.round > 0 && (
        <span className="shrink-0 self-center rounded bg-slate-200/80 px-1 py-0.5 text-[9px] font-bold text-slate-600 sm:text-[10px]">
          R{log.round}
        </span>
      )}
      {actor && (
        <PlayerAvatar
          avatarEmoji={actor.avatarEmoji}
          avatarImage={actor.avatarImage}
          alt={actor.name}
          className="h-5 w-5 shrink-0 self-center border bg-white shadow-2xs"
          emojiClassName="text-xs"
        />
      )}
      <div className="min-w-0 flex-1 break-words">
        <HighlightSelfText text={cleanText} players={players} mySlotId={mySlotId} />
      </div>
    </div>
  );
}
