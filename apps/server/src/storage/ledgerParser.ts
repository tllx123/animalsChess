import {
  ANIMALS,
  type AnimalDef,
  type LedgerFactor,
  type LedgerSource,
  type MatchPlayerLedger,
} from '@animal-monopoly/shared';

const ANIMAL_BY_NAME = new Map<string, AnimalDef>(ANIMALS.map((a) => [a.name, a]));

const ROUND_PREFIX_RE = /^\s*\[第\s*(\d+)\s*轮\]\s*/;
const NORMAL_TOLL_RE = /^(.+?)\s+踏入\s+(.+?)\s+的【(.+?)】，支付防守费\s+(\d+)\s+金币/;
const FATE_BOND_TOLL_RE =
  /^🤝?\s*(.+?)\s+踏入\s+(.+?)\s+的【(.+?)】（过路费\s+\d+），与契约搭档\s+(.+?)\s+一人一半（(\d+)\s*\/\s*(\d+)）/;
const BUY_ANIMAL_RE = /^(.+?)\s+花费\s+(\d+)\s+金币.*?购得【(.+?)】/;
const SWAP_MOUNT_RE = /用【(.+?)】强行掉包换走了\s+(.+?)\s+的骑行神兽【(.+?)】/;
const SELL_ANIMAL_RE = /^(.+?)\s+折价变卖了.*收回\s+\d+\s+金币/;
const YELLOW_STEAL_RE = /^⭐\s*(.+?)\s+触发黄星契约！支付半价\s+\d+\s+金币给\s+(.+?)\s+并强行夺取了/;
const BLUE_STEAL_RE = /^🔷\s*(.+?)\s+触发蓝星疾风！从\s+(.+?)\s+手中免费夺取了/;
const CULL_ANIMAL_RE = /射出【.+?】！(.+?)\s+的(?:骑行战兽|领地动物)【.+?】不幸阵亡/;
const DUEL_LINE_RE = /^(?:⚔️|🤝|👑|👹|🎭)?\s*(?:红星决斗|2v2 双打红星擂台|组队红星擂台|魔王围猎)/;

/** 构建零值结构化账本 */
export function createEmptyLedger(source: LedgerSource = 'parsed'): MatchPlayerLedger {
  return {
    source,
    tollPaidOut: 0,
    tollReceived: 0,
    duelWin: 0,
    duelLoss: 0,
    animalSpend: 0,
    animalIncome: 0,
    animalLostPower: 0,
    ecoSetHits: 0,
    wordBonus: 0,
    otherCashNet: 0,
  };
}

/** 剥离战报前导玩家头像 Emoji，还原真实玩家名 */
function resolveMatchedPlayerName(rawSegment: string, sortedNames: string[]): string | null {
  const cleaned = rawSegment.trim();
  if (!cleaned) return null;
  for (const name of sortedNames) {
    if (cleaned === name || cleaned.endsWith(` ${name}`) || cleaned.endsWith(name)) {
      return name;
    }
  }
  return null;
}

function findMentionedPlayerNames(text: string, sortedNames: string[]): string[] {
  const hits: string[] = [];
  for (const name of sortedNames) {
    if (text.includes(name) && !hits.includes(name)) {
      hits.push(name);
    }
  }
  return hits;
}

function appendEvidence(
  evidenceIndex: Map<string, string[]>,
  playerName: string,
  factor: LedgerFactor,
  rawLine: string
): void {
  const key = `${playerName}::${factor}`;
  const list = evidenceIndex.get(key) ?? [];
  if (!list.includes(rawLine)) {
    list.push(rawLine);
    evidenceIndex.set(key, list);
  }
}

export interface ParsedMatchHighlightsResult {
  ledgerByPlayer: Record<string, MatchPlayerLedger>;
  evidenceIndex: Map<string, string[]>;
}

/**
 * 从战报文本摘要中解析历史对局账本估算值及因子证据索引。
 * 对任意异常或未知文案安全降级，永不抛错。
 */
export function parseMatchHighlightsToLedger(
  highlights: string[],
  playerNames: string[]
): ParsedMatchHighlightsResult {
  const sortedNames = Array.from(
    new Set(playerNames.map((n) => n.trim()).filter(Boolean))
  ).sort((a, b) => b.length - a.length);

  const ledgerByPlayer: Record<string, MatchPlayerLedger> = {};
  for (const name of sortedNames) {
    ledgerByPlayer[name] = createEmptyLedger('parsed');
  }
  const evidenceIndex = new Map<string, string[]>();

  if (!Array.isArray(highlights) || sortedNames.length === 0) {
    return { ledgerByPlayer, evidenceIndex };
  }

  for (const rawLine of highlights) {
    if (typeof rawLine !== 'string' || !rawLine.trim()) continue;
    try {
      const body = rawLine.replace(ROUND_PREFIX_RE, '').trim();
      if (!body) continue;

      // 1. 常规踩动物格支付防守费
      const normalTollMatch = body.match(NORMAL_TOLL_RE);
      if (normalTollMatch) {
        const payer = resolveMatchedPlayerName(normalTollMatch[1], sortedNames);
        const owner = resolveMatchedPlayerName(normalTollMatch[2], sortedNames);
        const amount = Number(normalTollMatch[4]);
        if (Number.isFinite(amount) && amount > 0) {
          if (payer && ledgerByPlayer[payer]) {
            ledgerByPlayer[payer].tollPaidOut += amount;
            appendEvidence(evidenceIndex, payer, 'tollPaidOut', rawLine);
          }
          if (owner && ledgerByPlayer[owner]) {
            ledgerByPlayer[owner].tollReceived += amount;
            appendEvidence(evidenceIndex, owner, 'tollReceived', rawLine);
            if (body.includes('套装+')) {
              appendEvidence(evidenceIndex, owner, 'ecoSetHits', rawLine);
            }
          }
        }
        continue;
      }

      // 2. 福祸相依分摊过路费（仅匹配未进入抵债的已付行，避免破产/未清偿虚增）
      if (!body.includes('进入抵债')) {
        const bondTollMatch = body.match(FATE_BOND_TOLL_RE);
        if (bondTollMatch) {
          const payer = resolveMatchedPlayerName(bondTollMatch[1], sortedNames);
          const owner = resolveMatchedPlayerName(bondTollMatch[2], sortedNames);
          const partner = resolveMatchedPlayerName(bondTollMatch[4], sortedNames);
          const myShare = Number(bondTollMatch[5]);
          const partnerShare = Number(bondTollMatch[6]);
          const validMy = Number.isFinite(myShare) && myShare > 0 ? myShare : 0;
          const validPartner = Number.isFinite(partnerShare) && partnerShare > 0 ? partnerShare : 0;
          const totalPaid = validMy + validPartner;
          if (totalPaid > 0) {
            if (payer && validMy > 0 && ledgerByPlayer[payer]) {
              ledgerByPlayer[payer].tollPaidOut += validMy;
              appendEvidence(evidenceIndex, payer, 'tollPaidOut', rawLine);
            }
            if (partner && validPartner > 0 && ledgerByPlayer[partner]) {
              ledgerByPlayer[partner].tollPaidOut += validPartner;
              appendEvidence(evidenceIndex, partner, 'tollPaidOut', rawLine);
            }
            if (owner && ledgerByPlayer[owner]) {
              ledgerByPlayer[owner].tollReceived += totalPaid;
              appendEvidence(evidenceIndex, owner, 'tollReceived', rawLine);
              if (body.includes('套装+')) {
                appendEvidence(evidenceIndex, owner, 'ecoSetHits', rawLine);
              }
            }
          }
          continue;
        }
      }

      // 3. 购买动物支出（严格排除【出狱券】，并校验属于已知动物图鉴）
      const buyMatch = body.match(BUY_ANIMAL_RE);
      if (buyMatch) {
        const buyer = resolveMatchedPlayerName(buyMatch[1], sortedNames);
        const amount = Number(buyMatch[2]);
        const targetName = buyMatch[3].trim();
        if (
          buyer &&
          ledgerByPlayer[buyer] &&
          targetName !== '出狱券' &&
          ANIMAL_BY_NAME.has(targetName) &&
          Number.isFinite(amount) &&
          amount > 0
        ) {
          ledgerByPlayer[buyer].animalSpend += amount;
          appendEvidence(evidenceIndex, buyer, 'animalSpend', rawLine);
        }
        continue;
      }

      // 4. 坐骑掉包卡失去的高战力差
      const swapMatch = body.match(SWAP_MOUNT_RE);
      if (swapMatch) {
        const gainedAnimal = ANIMAL_BY_NAME.get(swapMatch[1].trim());
        const victim = resolveMatchedPlayerName(swapMatch[2], sortedNames);
        const lostAnimal = ANIMAL_BY_NAME.get(swapMatch[3].trim());
        if (victim && ledgerByPlayer[victim] && gainedAnimal && lostAnimal) {
          const netLoss = Math.max(0, lostAnimal.attack - gainedAnimal.attack);
          if (netLoss > 0) {
            ledgerByPlayer[victim].animalLostPower += netLoss;
            appendEvidence(evidenceIndex, victim, 'animalLostPower', rawLine);
          }
        }
        continue;
      }

      // 5. 以下仅做 P3 证据行索引（不改写 parsed 账本估算数字）
      const sellMatch = body.match(SELL_ANIMAL_RE);
      if (sellMatch) {
        const seller = resolveMatchedPlayerName(sellMatch[1], sortedNames);
        if (seller) appendEvidence(evidenceIndex, seller, 'animalIncome', rawLine);
        continue;
      }

      const yellowSteal = body.match(YELLOW_STEAL_RE);
      if (yellowSteal) {
        const buyer = resolveMatchedPlayerName(yellowSteal[1], sortedNames);
        const victim = resolveMatchedPlayerName(yellowSteal[2], sortedNames);
        if (buyer) appendEvidence(evidenceIndex, buyer, 'animalSpend', rawLine);
        if (victim) {
          appendEvidence(evidenceIndex, victim, 'animalIncome', rawLine);
          appendEvidence(evidenceIndex, victim, 'animalLostPower', rawLine);
        }
        continue;
      }

      const blueSteal = body.match(BLUE_STEAL_RE);
      if (blueSteal) {
        const victim = resolveMatchedPlayerName(blueSteal[2], sortedNames);
        if (victim) appendEvidence(evidenceIndex, victim, 'animalLostPower', rawLine);
        continue;
      }

      const cullMatch = body.match(CULL_ANIMAL_RE);
      if (cullMatch) {
        const victim = resolveMatchedPlayerName(cullMatch[1], sortedNames);
        if (victim) appendEvidence(evidenceIndex, victim, 'animalLostPower', rawLine);
        continue;
      }

      if (
        (body.includes('字牌') || body.includes('拼齐【')) &&
        (body.includes('金币') || body.includes('进账') || body.includes('分红'))
      ) {
        for (const playerName of findMentionedPlayerNames(body, sortedNames)) {
          appendEvidence(evidenceIndex, playerName, 'wordBonus', rawLine);
        }
        continue;
      }

      if (DUEL_LINE_RE.test(body) && !body.includes('平手') && !body.includes('平局')) {
        // 先取对阵结果段（通常位于 "——" 或冒号之后），避免把前半句 VS 双方都当成胜者
        const resultPart = body.includes('——')
          ? body.slice(body.lastIndexOf('——') + 2)
          : body.includes('：')
            ? body.slice(body.indexOf('：') + 1)
            : body;
        const splitIdx = resultPart.search(/击败|夺走|顶住围攻|赔付/);
        if (splitIdx !== -1) {
          const left = resultPart.slice(0, splitIdx);
          const right = resultPart.slice(splitIdx);
          const winners = findMentionedPlayerNames(left, sortedNames);
          const losers = findMentionedPlayerNames(right, sortedNames).filter(
            (n) => !winners.includes(n)
          );
          for (const w of winners) appendEvidence(evidenceIndex, w, 'duelWin', rawLine);
          for (const l of losers) {
            appendEvidence(evidenceIndex, l, 'duelLoss', rawLine);
            if (resultPart.includes('夺走')) {
              appendEvidence(evidenceIndex, l, 'animalLostPower', rawLine);
            }
          }
        }
      }
    } catch {
      // 单行战报解析异常时安全跳过，不影响其余统计
    }
  }

  return { ledgerByPlayer, evidenceIndex };
}
