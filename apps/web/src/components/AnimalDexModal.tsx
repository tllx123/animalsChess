import { useEffect, useMemo, useState } from 'react';
import {
  ACHIEVEMENT_DEFS,
  ANIMALS,
  BIOME_ICONS,
  BIOME_LABELS,
  BIOME_SHORT_LABELS,
  CATEGORY_LABELS,
  RARITY_LABELS,
  TAG_LABELS,
  type AnimalCategory,
  type AnimalTag,
  type BiomeType,
  type PlayerDexProgress,
  type RarityType,
} from '@animal-monopoly/shared';
import { Award, BookOpen, ChevronDown, ChevronUp, Crown, Lock, Search, Shield, SlidersHorizontal, Sparkles, Swords, X } from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';
import { AnimalCard } from './AnimalCard';

const MINI_RARITY_BORDER: Record<RarityType, string> = {
  common: 'border-slate-200 bg-white',
  rare: 'border-sky-300 bg-gradient-to-b from-white to-sky-50/80',
  epic: 'border-purple-300 bg-gradient-to-b from-white to-purple-50/80',
  legendary: 'border-amber-400 bg-gradient-to-b from-amber-50/90 to-orange-50/70',
};

const MINI_RARITY_TAG: Record<RarityType, string> = {
  common: 'bg-slate-100 text-slate-600',
  rare: 'bg-sky-100 text-sky-700',
  epic: 'bg-purple-100 text-purple-700',
  legendary: 'bg-amber-100 text-amber-800',
};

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
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileBadgesExpanded, setMobileBadgesExpanded] = useState(false);
  const [detailAnimalId, setDetailAnimalId] = useState<string | null>(null);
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
  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    (biome !== 'all' ? 1 : 0) +
    (tag !== 'all' ? 1 : 0) +
    (collectFilter !== 'all' ? 1 : 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-1.5 backdrop-blur-sm sm:p-4">
      <div className="flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-amber-200 bg-[#FAF6ED] shadow-2xl sm:h-[90vh] sm:rounded-3xl">
        {/* 头部（紧凑保留核心信息） */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-200/80 bg-white/90 px-3 py-2.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow sm:h-10 sm:w-10">
              <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-xl">
                <span className="sm:hidden">百兽图鉴 · 共 {ANIMALS.length} 种</span>
                <span className="hidden sm:inline">百兽大百科图鉴（共 {ANIMALS.length} 种动物）</span>
              </h2>
              <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                {playerName?.trim()
                  ? `${playerName} 的点亮档案 · 完赛自动累计`
                  : `每局动态铺设栖息地 · 攻防双价与标签联动`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="关闭图鉴"
            className="shrink-0 rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 sm:p-2"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 搜索与筛选栏（手机端单行搜索 + 折叠筛选开关；桌面端全部展开平铺） */}
        <div className="shrink-0 border-b border-amber-200/70 bg-amber-50/70 px-3 py-2 sm:px-6 sm:py-3">
          <div className="flex items-center gap-2 sm:hidden">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜动物名 / 英文 / 特征..."
                className="w-full rounded-xl border border-amber-200 bg-white py-1.5 pr-2.5 pl-8 text-xs outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${
                mobileFilterOpen || activeFilterCount > 0
                  ? 'border-amber-400 bg-amber-500 text-white shadow-2xs'
                  : 'border-amber-200 bg-white text-slate-700'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>筛选{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
              {mobileFilterOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div
            className={`${
              mobileFilterOpen ? 'mt-2 grid' : 'hidden'
            } grid-cols-2 gap-2 sm:mt-0 sm:grid sm:grid-cols-2 sm:gap-2.5 lg:grid-cols-5`}
          >
            <div className="relative hidden sm:block">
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
              className="rounded-xl border border-amber-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-amber-500 sm:px-3 sm:py-2 sm:text-sm"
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
              className="rounded-xl border border-amber-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-amber-500 sm:px-3 sm:py-2 sm:text-sm"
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
              className="rounded-xl border border-amber-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-amber-500 sm:px-3 sm:py-2 sm:text-sm"
            >
              <option value="all">全部能力标签</option>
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
              className="rounded-xl border border-amber-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-amber-500 sm:px-3 sm:py-2 sm:text-sm"
            >
              <option value="all">全部收集状态</option>
              <option value="collected">✨ 已点亮 ({collectedCount})</option>
              <option value="won">👑 骑行夺冠 ({wonSet.size})</option>
              <option value="missing">🔒 未收集 ({ANIMALS.length - collectedCount})</option>
            </select>
          </div>
        </div>

        {/* 统计栏 */}
        <div className="flex shrink-0 items-center justify-between border-b border-amber-100 bg-white/75 px-3 py-1.5 text-[11px] text-slate-600 sm:px-6 sm:py-2 sm:text-xs">
          <span>
            当前筛选共 <b className="text-slate-900">{filtered.length}</b> 种动物
          </span>
          {(search || activeFilterCount > 0) && (
            <button
              onClick={() => {
                setSearch('');
                setCategory('all');
                setBiome('all');
                setTag('all');
                setCollectFilter('all');
              }}
              className="font-bold text-amber-700 hover:underline"
            >
              清空筛选
            </button>
          )}
        </div>

        {/* 主体滚动区：个人进度 + 勋章栏随列表一起顺畅滚动，确保手机端动物卡片视野充足 */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {playerName?.trim() && (
            <div className="border-b border-amber-200/80 bg-gradient-to-r from-amber-50 via-white to-orange-50/70 px-3 py-2.5 sm:px-6 sm:py-3">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-black text-slate-800 sm:text-xs">
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      <span>点亮进度：</span>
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
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-amber-100 sm:h-2.5">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* 荣誉勋章墙：手机端默认可横向单行滑动并支持一键展开全部，桌面端平铺 */}
                <div className="min-w-0">
                  <div className="mb-1 flex items-center justify-between sm:hidden">
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-900">
                      <Award className="h-3.5 w-3.5 text-amber-600" />
                      荣誉勋章 ({unlockedAchSet.size}/{ACHIEVEMENT_DEFS.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileBadgesExpanded((v) => !v)}
                      className="text-[10px] font-bold text-amber-700 hover:underline"
                    >
                      {mobileBadgesExpanded ? '收起 ▲' : '展开全部 ▼'}
                    </button>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 ${
                      mobileBadgesExpanded
                        ? 'flex-wrap'
                        : 'flex-nowrap overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0'
                    }`}
                  >
                    <span className="hidden items-center gap-1 text-[11px] font-black text-amber-900 sm:inline-flex">
                      <Award className="h-3.5 w-3.5 text-amber-600" />
                      勋章 ({unlockedAchSet.size}/{ACHIEVEMENT_DEFS.length})：
                    </span>
                    {ACHIEVEMENT_DEFS.map((ach) => {
                      const unlocked = unlockedAchSet.has(ach.id);
                      return (
                        <span
                          key={ach.id}
                          title={`${ach.title}：${ach.desc}${unlocked ? '（已解锁）' : '（未解锁）'}`}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold transition ${
                            unlocked
                              ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-white shadow-2xs'
                              : 'border border-slate-200 bg-white/80 text-slate-400 opacity-75'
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
            </div>
          )}

          {/* 卡牌列表：手机端 3 列紧凑图鉴宫格（点击查看完整大图卡片），桌面端直接平铺完整大卡 */}
          <div className="p-2.5 sm:p-6">
            {/* 手机端 3 列高密度宫格：一屏可同时看 9~12 只动物 */}
            <div className="grid grid-cols-3 gap-2 sm:hidden">
              {filtered.map((a) => {
                const isCollected = collectedSet.has(a.id);
                const isWon = wonSet.has(a.id);
                const showLockVisual = Boolean(playerName?.trim()) && !isCollected;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setDetailAnimalId(a.id)}
                    className={`relative flex flex-col items-center rounded-xl border-[1.5px] p-1.5 text-center shadow-2xs transition active:scale-96 ${
                      MINI_RARITY_BORDER[a.rarity]
                    } ${showLockVisual ? 'opacity-65 grayscale-[35%]' : ''}`}
                  >
                    {/* 顶部状态与稀有度小角标 */}
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={`rounded px-1 py-0.2 text-[9px] font-bold ${MINI_RARITY_TAG[a.rarity]}`}
                      >
                        {RARITY_LABELS[a.rarity]}
                      </span>
                      {playerName?.trim() && (
                        <span>
                          {isWon ? (
                            <span
                              title="骑行夺冠"
                              className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-2xs"
                            >
                              <Crown className="h-2.5 w-2.5" />
                            </span>
                          ) : isCollected ? (
                            <span
                              title="已点亮"
                              className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white shadow-2xs"
                            >
                              <Sparkles className="h-2.5 w-2.5" />
                            </span>
                          ) : (
                            <span
                              title="未收集"
                              className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-400 text-white"
                            >
                              <Lock className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </span>
                      )}
                    </div>

                    {/* 动物图标 */}
                    <div className="mt-1 flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 shadow-inner">
                      <AnimalAvatar animalId={a.id} className="h-9 w-9" emojiClassName="text-2xl" />
                    </div>

                    {/* 中文名 + 生态小标 */}
                    <div className="mt-1 w-full truncate text-[11px] font-black text-slate-900">
                      {a.name}
                    </div>
                    <div className="text-[9px] font-semibold text-slate-400">
                      {BIOME_ICONS[a.biome]} {BIOME_SHORT_LABELS[a.biome]}
                    </div>

                    {/* 紧凑攻防数值 */}
                    <div className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-md bg-slate-50 px-1 py-0.5 text-[9px] font-extrabold">
                      <span className="inline-flex items-center gap-0.5 text-rose-600">
                        <Swords className="h-2.5 w-2.5" />
                        {a.attack}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-sky-700">
                        <Shield className="h-2.5 w-2.5" />
                        {a.defense}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 桌面端完整大卡网格 */}
            <div className="hidden grid-cols-2 gap-4 sm:grid lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((a) => {
                const isCollected = collectedSet.has(a.id);
                const isWon = wonSet.has(a.id);
                const showLockVisual = Boolean(playerName?.trim()) && !isCollected;
                return (
                  <div key={a.id} className="relative pt-1">
                    {playerName?.trim() && (
                      <div className="pointer-events-none absolute top-0 right-2 z-10 flex items-center gap-1">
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
                    <div
                      className={
                        showLockVisual
                          ? 'opacity-65 grayscale-[35%] transition hover:opacity-95 hover:grayscale-0'
                          : ''
                      }
                    >
                      <AnimalCard animalId={a.id} />
                    </div>
                  </div>
                );
              })}
            </div>
            {filtered.length === 0 && (
              <div className="py-12 text-center text-sm text-slate-500">
                没有找到符合条件的动物，试试切换筛选条件~
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 手机端点击宫格小卡弹出的完整详情弹窗 */}
      {detailAnimalId && (
        <div
          onClick={() => setDetailAnimalId(null)}
          className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs sm:hidden"
        >
          <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-sm">
            {playerName?.trim() && (
              <div className="mb-2 flex items-center justify-between px-1">
                {wonSet.has(detailAnimalId) ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-2.5 py-1 text-xs font-black text-white shadow">
                    <Crown className="h-3.5 w-3.5" /> 曾骑行夺冠
                  </span>
                ) : collectedSet.has(detailAnimalId) ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-black text-white shadow">
                    <Sparkles className="h-3.5 w-3.5" /> 已点亮收藏
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-600 px-2.5 py-1 text-xs font-bold text-white shadow">
                    <Lock className="h-3.5 w-3.5" /> 尚未收集
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setDetailAnimalId(null)}
                  className="rounded-full bg-white/90 p-1.5 text-slate-700 shadow"
                  aria-label="关闭详情"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <AnimalCard animalId={detailAnimalId} showBiomeBadge />
            {!playerName?.trim() && (
              <button
                type="button"
                onClick={() => setDetailAnimalId(null)}
                className="mt-2.5 w-full rounded-xl bg-white/95 py-2 text-xs font-black text-slate-700 shadow"
              >
                关闭详情
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
