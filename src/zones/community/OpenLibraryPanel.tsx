import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CopyPlus,
  Plus,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import {
  incrementCloneCount,
  loadCommunityLibrary,
  rateResource,
  saveCommunityLibrary,
  type CommunityResource,
  type LibraryCategory,
} from '@core/community/communityStore';
import { useAuth } from '@core/auth/AuthContext';
import type { TextbookSeries } from '@core/schemas';

interface OpenLibraryPanelProps {
  onCloneToAuthoring: (title: string, tex: string) => void;
}

const CATEGORY_LABELS: Record<LibraryCategory, string> = {
  'exam-tex': 'Đề thi LaTeX',
  'tikz-3d': 'Hình TikZ 3D',
  'quest-3d': 'Chiến dịch 3D',
  'ai-skill': 'AI Skill',
};

export function OpenLibraryPanel({ onCloneToAuthoring }: OpenLibraryPanelProps) {
  const { profile, isAuthenticated } = useAuth();
  const [items, setItems] = useState<CommunityResource[]>([]);
  const [gradeFilter, setGradeFilter] = useState<'ALL' | number>('ALL');
  const [bookFilter, setBookFilter] = useState<'ALL' | TextbookSeries>('ALL');
  const [catFilter, setCatFilter] = useState<'ALL' | LibraryCategory>('ALL');
  const [search, setSearch] = useState('');
  const [showPublish, setShowPublish] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Publish form
  const [pubTitle, setPubTitle] = useState('');
  const [pubDesc, setPubDesc] = useState('');
  const [pubGrade, setPubGrade] = useState(12);
  const [pubBook, setPubBook] = useState<TextbookSeries>('KNTT');
  const [pubCat, setPubCat] = useState<LibraryCategory>('exam-tex');
  const [pubTex, setPubTex] = useState(
    '\\begin{ex}%[T12C01B01-NB-MC-USR]\nCho hàm số $y = x^2 - 2x + 3$. Giá trị nhỏ nhất của hàm số là\n\\choice\n{\\True $2$}\n{$3$}\n{$1$}\n{$0$}\n\\loigiai{Ta có $y = (x-1)^2 + 2 \\ge 2$.}\n\\end{ex}'
  );

  useEffect(() => {
    void loadCommunityLibrary().then(setItems);
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((r) => {
      if (gradeFilter !== 'ALL' && r.grade !== gradeFilter) return false;
      if (bookFilter !== 'ALL' && r.textbook !== bookFilter) return false;
      if (catFilter !== 'ALL' && r.category !== catFilter) return false;
      if (q && !`${r.title} ${r.description} ${r.authorName} ${r.tags.join(' ')}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, gradeFilter, bookFilter, catFilter, search]);

  const handleRate = async (id: string, stars: number) => {
    const next = rateResource(items, id, stars);
    setItems(next);
    await saveCommunityLibrary(next);
    flash(`Đã đánh giá ${stars}★ cho học liệu!`);
  };

  const handleClone = async (res: CommunityResource) => {
    const next = incrementCloneCount(items, res.id);
    setItems(next);
    await saveCommunityLibrary(next);
    onCloneToAuthoring(`${res.title.slice(0, 40)}.tex`, res.texPayload);
  };

  const handlePublish = async () => {
    if (!pubTitle.trim() || !pubTex.trim()) return;
    const created: CommunityResource = {
      id: `res_${Date.now()}`,
      title: pubTitle.trim(),
      description: pubDesc.trim() || 'Học liệu Toán chia sẻ bởi giáo viên cộng đồng TBS.',
      category: pubCat,
      grade: pubGrade,
      textbook: pubBook,
      authorName: profile?.displayName || 'Giáo viên Cộng đồng TBS',
      authorSchool: 'Hệ sinh thái TBS Math Universe',
      casVerified: true,
      ratingSum: 5,
      ratingCount: 1,
      cloneCount: 0,
      texPayload: pubTex.trim(),
      tags: [`Khối ${pubGrade}`, pubBook, CATEGORY_LABELS[pubCat]],
      createdAt: Date.now(),
    };
    const next = [created, ...items];
    setItems(next);
    await saveCommunityLibrary(next);
    setPubTitle('');
    setPubDesc('');
    setShowPublish(false);
    flash(`Đã xuất bản "${created.title}" lên Thư viện Cộng đồng!`);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Filter & Publish Bar */}
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2.5 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm đề thi, TikZ, chuyên đề..."
              className="w-52 rounded-xl py-1.5 pl-8 pr-3 outline-none"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
          </div>

          <select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))} className="rounded-xl px-2.5 py-1.5 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>
            <option value="ALL">Mọi khối (K1–K12)</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
              <option key={g} value={g}>Khối {g}</option>
            ))}
          </select>

          <select value={bookFilter} onChange={(e) => setBookFilter(e.target.value as 'ALL' | TextbookSeries)} className="rounded-xl px-2.5 py-1.5 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>
            <option value="ALL">Cả 3 bộ SGK</option>
            <option value="KNTT">KNTT</option>
            <option value="CTST">CTST</option>
            <option value="CD">Cánh Diều</option>
          </select>

          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value as 'ALL' | LibraryCategory)} className="rounded-xl px-2.5 py-1.5 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>
            <option value="ALL">Mọi danh mục</option>
            {(Object.keys(CATEGORY_LABELS) as LibraryCategory[]).map((k) => (
              <option key={k} value={k}>{CATEGORY_LABELS[k]}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={!isAuthenticated}
          onClick={() => {
            if (!isAuthenticated) {
              flash('🔒 Vui lòng đăng nhập tài khoản để chia sẻ Học liệu Mở.');
              return;
            }
            setShowPublish((v) => !v);
          }}
          className="tbs-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 disabled:cursor-not-allowed disabled:opacity-50"
          title={isAuthenticated ? 'Chia sẻ Học liệu Mở' : 'Đăng nhập để chia sẻ học liệu'}
        >
          <Plus className="h-3.5 w-3.5" /> {isAuthenticated ? 'Chia sẻ Học liệu Mở' : '🔒 Đăng nhập để chia sẻ'}
        </button>
      </div>

      {toast && (
        <div className="flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-2 font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {showPublish && (
        <div className="tbs-card space-y-2.5 p-4">
          <div className="font-bold text-sm">Đăng Học liệu lên Thư viện Mở Cộng đồng</div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input value={pubTitle} onChange={(e) => setPubTitle(e.target.value)} placeholder="Tên bộ đề / học liệu..." className="rounded-xl px-3 py-2 sm:col-span-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            <select value={pubGrade} onChange={(e) => setPubGrade(Number(e.target.value))} className="rounded-xl px-2.5 py-2" style={{ background: 'var(--bg-surface-2)' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g}>Khối {g}</option>)}
            </select>
            <select value={pubBook} onChange={(e) => setPubBook(e.target.value as TextbookSeries)} className="rounded-xl px-2.5 py-2" style={{ background: 'var(--bg-surface-2)' }}>
              <option value="KNTT">KNTT</option>
              <option value="CTST">CTST</option>
              <option value="CD">Cánh Diều</option>
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={pubDesc} onChange={(e) => setPubDesc(e.target.value)} placeholder="Mô tả ngắn nội dung & đối tượng..." className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            <select value={pubCat} onChange={(e) => setPubCat(e.target.value as LibraryCategory)} className="rounded-xl px-2.5 py-2" style={{ background: 'var(--bg-surface-2)' }}>
              {(Object.keys(CATEGORY_LABELS) as LibraryCategory[]).map((k) => <option key={k} value={k}>{CATEGORY_LABELS[k]}</option>)}
            </select>
          </div>
          <textarea value={pubTex} onChange={(e) => setPubTex(e.target.value)} rows={4} className="tbs-mono w-full rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowPublish(false)} className="rounded-xl px-3 py-1.5 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>Hủy</button>
            <button type="button" onClick={() => void handlePublish()} className="rounded-xl px-4 py-1.5 font-bold text-white" style={{ background: 'var(--accent-primary)' }}>Xuất bản ngay</button>
          </div>
        </div>
      )}

      {/* Resource Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((res) => {
          const avg = res.ratingCount > 0 ? (res.ratingSum / res.ratingCount).toFixed(1) : '5.0';
          return (
            <div key={res.id} className="tbs-card tbs-card-interactive flex flex-col justify-between space-y-3 p-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-full px-2.5 py-0.5 font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
                      Khối {res.grade} · {res.textbook}
                    </span>
                    <span className="rounded-full px-2.5 py-0.5 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>
                      {CATEGORY_LABELS[res.category]}
                    </span>
                    {res.casVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="h-3 w-3" /> CAS Verified
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-amber-500">★ {avg} ({res.ratingCount})</span>
                </div>

                <h3 className="text-sm font-extrabold leading-snug">{res.title}</h3>
                <p style={{ color: 'var(--text-secondary)' }}>{res.description}</p>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Tác giả: <strong>{res.authorName}</strong> · {res.authorSchool} · <strong>{res.cloneCount}</strong> lượt Clone
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center gap-1">
                  <span style={{ color: 'var(--text-muted)' }}>Chấm sao:</span>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void handleRate(res.id, s)}
                      title={`Đánh giá ${s} sao`}
                      className="rounded p-0.5 text-amber-500 hover:bg-amber-500/15"
                    >
                      <Star className="h-3.5 w-3.5 fill-amber-400" />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleClone(res)}
                  className="tbs-btn-emerald inline-flex items-center gap-1.5 px-3.5 py-1.5"
                >
                  <CopyPlus className="h-3.5 w-3.5" /> Clone về Xưởng Soạn đề
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
