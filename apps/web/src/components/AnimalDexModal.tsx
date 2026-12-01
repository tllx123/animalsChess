import { useEffect, useMemo, useState } from 'react';
import {
  ACHIEVEMENT_DEFS,
  ANIMALS,
  BIOME_LABELS,
  CATEGORY_LABELS,
  TAG_LABELS,
  type AnimalCategory,
  type AnimalTag,
  type BiomeType,
  type PlayerDexProgress,
} from '@animal-monopoly/shared';
import { Award, BookOpen, Crown, Lock, Search, Sparkles, X } from 'lucide-react';
import { AnimalCard } from './AnimalCard';

interface AnimalDexModalProps {
  open: boolean;
  playerName?: string;
  onClose: () => void;
}

export function AnimalDexModal({ open, playerName, onClose }: AnimalDexModalProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<AnimalCategory | 'all'>('all');
  const [biome, setBiome] = useState<BiomeType | 'all'>('all');
  const [tag, setTag] = useState<AnimalTag | 'all'>('all');
  const [collectFilter, setCollectFilter] = useState<'all' | 'collected' | 'won' | 'missing'>('all');
  const [dex, setDex] = useState<PlayerDexProgress | null>(null);

  useEffect(() => {
    if (!open) return;
    const clean = (playerName ?? '').trim();
    if (!clean) {
      setDex(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/players/${encodeURIComponent(clean)}/dex`)
      .then(async (res) => (res.ok ? ((await res.json()) as { dex?: PlayerDexProgress }) : null))
      .then((data) => {
        if (!cancelled && data?.dex) setDex(data.dex);
      })
      .catch(() => {
        // 忽略网络错误，保留百科基础展示
      });
    return () => {
      cancelled = true;
    };
  }, [open, playerName]);

  const collectedSet = useMemo(() => new Set(dex?.collectedAnimalIds ?? []), [dex]);
  const wonSet = useMemo(() => new Set(dex?.wonRidingAnimalIds ?? []), [dex]);
  const unlockedAchSet = useMemo(() => new Set(dex?.achievements ?? []), [dex]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ANIMALS.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (biome !== 'all' && a.biome !== biome) return false;
      if (tag !== 'all' && !a.tags.includes(tag)) return false;
      if (collectFilter === 'collected' && !collectedSet.has(a.id)) return false;
      if (collectFilter === 'won' && !wonSet.has(a.id)) return false;
      if (collectFilter === 'missing' && collectedSet.has(a.id)) return false;
      if (q) {
        const hit =
          a.name.toLowerCase().includes(q) ||
          a.englishName.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [search, category, biome, tag, collectFilter, collectedSet, wonSet]);

  if (!open) return null;

  const collectedCount = collectedSet.size;
  const pct = Math.round((collectedCount / Math.max(1, ANIMALS.length)) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-amber-200 bg-[#FAF6ED] shadow-2xl">
        {/* 头部 */}
        <div className="flex items-center justify-between border-b border-amber-200/80 bg-white/85 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-extrabold text-slate-900 sm:text-xl">
                百兽大百科图鉴（共 {ANIMALS.length} 种动物）
              </h2>
              <p className="truncate text-xs text-slate-500">
                {playerName?.trim()
                  ? `${playerName} 的图鉴点亮档案 · 对局完赛后自动累计收集并解锁荣誉勋章`
                  : `每局从 ${ANIMALS.length} 种动物中动态铺设栖息地，支持攻防双价与标签联动`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 个人图鉴收集度 + 荣誉勋章栏 */}
        {playerName?.trim() && (
          <div className="border-b border-amber-200/80 bg-gradient-to-r from-amber-50 via-white to-orange-50/70 px-4 py-3 sm:px-6">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-xs font-black text-slate-800">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    个人图鉴点亮进度：
                    <span className="text-amber-700">
                      {collectedCount} / {ANIMALS.length}
                    </span>
                    {wonSet.size > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">
                        👑 骑行夺冠 {wonSet.size} 只
                      </span>
                    )}
                  </span>
                  <span className="text-amber-700">{pct}%</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-amber-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* 荣誉勋章缩略墙 */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-900">
                  <Award className="h-3.5 w-3.5 text-amber-600" />
                  勋章 ({unlockedAchSet.size}/{ACHIEVEMENT_DEFS.length})：
                </span>
                {ACHIEVEMENT_DEFS.map((ach) => {
                  const unlocked = unlockedAchSet.has(ach.id);
                  return (
                    <span
                      key={ach.id}
                      title={`${ach.title}：${ach.desc}${unlocked ? '（已解锁）' : '（未解锁）'}`}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold transition ${
                        unlocked
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-white shadow-2xs'
                          : 'border border-slate-200 bg-white/80 text-slate-400 opacity-70'
                      }`}
                    >
                      <span>{ach.emoji}</span>
                      <span>{ach.title}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 筛选栏 */}
        <div className="grid grid-cols-1 gap-2.5 border-b border-amber-200/70 bg-amber-50/50 px-4 py-3 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索动物名称 / 英文 / 特征..."
              className="w-full rounded-xl border border-amber-200 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-amber-500"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AnimalCategory | 'all')}
            className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
          >
            <option value="all">全部分类</option>
            {(Object.keys(CATEGORY_LABELS) as AnimalCategory[]).map((k) => (
              <option key={k} value={k}>
                {CATEGORY_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            value={biome}
            onChange={(e) => setBiome(e.target.value as BiomeType | 'all')}
            className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
          >
            <option value="all">全部生态区域</option>
            {(Object.keys(BIOME_LABELS) as BiomeType[]).map((k) => (
              <option key={k} value={k}>
                {BIOME_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            value={tag}
            onChange={(e) => setTag(e.target.value as AnimalTag | 'all')}
            className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
          >
            <option value="all">全部生态能力标签</option>
            {(Object.keys(TAG_LABELS) as AnimalTag[]).map((k) => (
              <option key={k} value={k}>
                {TAG_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            value={collectFilter}
            onChange={(e) =>
              setCollectFilter(e.target.value as 'all' | 'collected' | 'won' | 'missing')
            }
            className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
          >
            <option value="all">全部收集状态</option>
            <option value="collected">✨ 已点亮收集 ({collectedCount})</option>
            <option value="won">👑 曾骑行夺冠 ({wonSet.size})</option>
            <option value="missing">🔒 尚未收集 ({ANIMALS.length - collectedCount})</option>
          </select>
        </div>

        {/* 统计栏 */}
        <div className="flex items-center justify-between bg-white/60 px-4 py-2 text-xs text-slate-600 sm:px-6">
          <span>当前筛选共 {filtered.length} 种动物</span>
          {(search ||
            category !== 'all' ||
            biome !== 'all' ||
            tag !== 'all' ||
            collectFilter !== 'all') && (
            <button
              onClick={() => {
                setSearch('');
                setCategory('all');
                setBiome('all');
                setTag('all');
                setCollectFilter('all');
              }}
              className="font-semibold text-amber-700 hover:underline"
            >
              清空筛选
            </button>
          )}
        </div>

        {/* 卡牌列表 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((a) => {
              const isCollected = collectedSet.has(a.id);
              const isWon = wonSet.has(a.id);
              const showLockVisual = Boolean(playerName?.trim()) && !isCollected;
              return (
                <div key={a.id} className="relative">
                  {playerName?.trim() && (
                    <div className="pointer-events-none absolute -top-2 right-2 z-10 flex items-center gap-1">
                      {isWon ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-2 py-0.5 text-[10px] font-black text-white shadow">
                          <Crown className="h-3 w-3" /> 骑行夺冠
                        </span>
                      ) : isCollected ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white shadow">
                          <Sparkles className="h-3 w-3" /> 已点亮
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-500/85 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                          <Lock className="h-2.5 w-2.5" /> 未收集
                        </span>
                      )}
                    </div>
                  )}
                  <div className={showLockVisual ? 'opacity-65 grayscale-[35%] transition hover:opacity-95 hover:grayscale-0' : ''}>
                    <AnimalCard animalId={a.id} />
                  </div>
                </div>
              );
            })}
          </div>
          {filtered.length === 0 && (
            <div className="py-16 text-center text-slate-500">没有找到符合条件的动物，试试切换筛选条件~</div>
          )}
        </div>
      </div>
    </div>
  );
}
