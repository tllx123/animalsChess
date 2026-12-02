import type { ReactNode } from 'react';
import type { GameLogEntry, PlayerState } from '@animal-monopoly/shared';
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
      ? 'inline-block font-black text-blue-700 underline decoration-blue-400/70 decoration-2 underline-offset-2'
      : variant === 'dark'
        ? 'inline-flex items-center rounded-md bg-blue-500 px-1.5 py-0.5 text-[0.92em] font-black text-white ring-1 ring-blue-300 shadow-xs'
        : 'inline-flex items-center rounded-md bg-blue-700 px-1.5 py-0.2 text-[0.94em] font-black text-white shadow-2xs';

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
  players: PlayerState[];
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
    ? 'mx-0.5 inline-flex items-center rounded bg-blue-500 px-1 py-0.2 font-black text-white ring-1 ring-blue-300'
    : 'mx-0.5 inline-flex items-center rounded bg-blue-700 px-1.5 py-0.2 font-black text-white';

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

/** 从战况日志条目解析主角玩家，并剥离句中紧随在玩家昵称前的重复动物 Emoji 前缀 */
export function resolveLogRenderInfo(
  log: GameLogEntry,
  players: PlayerState[]
): { actor: PlayerState | null; cleanText: string } {
  const rawText = log.message ?? '';

  // 优先按 actorId 定位，否则按文本中最早出现的玩家名定位
  let actor: PlayerState | null = log.actorId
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
        withEmojiIdx !== -1 ? withEmojiIdx : nameOnlyIdx !== -1 ? nameOnlyIdx : Number.POSITIVE_INFINITY;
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

/** 渲染单条「战况」消息：自动携带主角自定义头像，并将本人名字替换为蓝色加粗「我」 */
export function RichGameLogRow({
  log,
  players,
  mySlotId,
}: {
  log: GameLogEntry;
  players: PlayerState[];
  mySlotId: string | null | undefined;
}) {
  const effectiveText =
    log.actorId && log.actorId === mySlotId && log.selfMessage ? log.selfMessage : log.message;
  const { actor, cleanText } = resolveLogRenderInfo({ ...log, message: effectiveText }, players);
  const isMyLog = Boolean(mySlotId && actor?.id === mySlotId);

  return (
    <div
      className={`flex items-start gap-2 rounded-xl border px-2.5 py-2 text-xs leading-relaxed transition ${
        isMyLog
          ? 'border-blue-200 bg-blue-50/70 text-slate-800'
          : 'border-slate-100 bg-slate-50/75 text-slate-700'
      }`}
    >
      <span className="mt-0.5 shrink-0 rounded bg-slate-200/80 px-1 py-0.5 text-[10px] font-bold text-slate-600">
        R{log.round}
      </span>
      {actor && (
        <PlayerAvatar
          avatarEmoji={actor.avatarEmoji}
          avatarImage={actor.avatarImage}
          alt={actor.name}
          className="mt-0.5 h-5 w-5 shrink-0 border bg-white shadow-2xs"
          emojiClassName="text-xs"
        />
      )}
      <div className="min-w-0 flex-1 break-words">
        <HighlightSelfText text={cleanText} players={players} mySlotId={mySlotId} />
      </div>
    </div>
  );
}
