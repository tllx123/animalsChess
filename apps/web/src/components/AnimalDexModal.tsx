import { useMemo, useState } from 'react';
import {
  ANIMALS,
  BIOME_LABELS,
  CATEGORY_LABELS,
  TAG_LABELS,
  type AnimalCategory,
  type AnimalTag,
  type BiomeType,
} from '@animal-monopoly/shared';
import { BookOpen, Search, X } from 'lucide-react';
import { AnimalCard } from './AnimalCard';

interface AnimalDexModalProps {
  open: boolean;
  onClose: () => void;
}

export function AnimalDexModal({ open, onClose }: AnimalDexModalProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<AnimalCategory | 'all'>('all');
  const [biome, setBiome] = useState<BiomeType | 'all'>('all');
  const [tag, setTag] = useState<AnimalTag | 'all'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ANIMALS.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (biome !== 'all' && a.biome !== biome) return false;
      if (tag !== 'all' && !a.tags.includes(tag)) return false;
      if (q) {
        const hit =
          a.name.toLowerCase().includes(q) ||
          a.englishName.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [search, category, biome, tag]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-amber-200 bg-[#FAF6ED] shadow-2xl">
        {/* 头部 */}
        <div className="flex items-center justify-between border-b border-amber-200/80 bg-white/80 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white shadow">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                百兽大百科图鉴（共 {ANIMALS.length} 种动物）
              </h2>
              <p className="text-xs text-slate-500">
                每局从 {ANIMALS.length} 种动物中按生态不重复铺设 76 个动物栖息地，支持攻防双价与标签抽奖联动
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

        {/* 筛选栏 */}
        <div className="grid grid-cols-1 gap-3 border-b border-amber-200/70 bg-amber-50/50 px-6 py-3 md:grid-cols-4">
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
        </div>

        {/* 统计栏 */}
        <div className="flex items-center justify-between bg-white/60 px-6 py-2 text-xs text-slate-600">
          <span>当前筛选共 {filtered.length} 种动物</span>
          {(search || category !== 'all' || biome !== 'all' || tag !== 'all') && (
            <button
              onClick={() => {
                setSearch('');
                setCategory('all');
                setBiome('all');
                setTag('all');
              }}
              className="font-semibold text-amber-700 hover:underline"
            >
              清空筛选
            </button>
          )}
        </div>

        {/* 卡牌列表 */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((a) => (
              <AnimalCard key={a.id} animalId={a.id} />
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="py-16 text-center text-slate-500">没有找到符合条件的动物，试试切换筛选条件~</div>
          )}
        </div>
      </div>
    </div>
  );
}
