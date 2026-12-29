import { useEffect, useState } from 'react';
import { ExternalLink, Image as ImageIcon, Plus, Search, Sparkles, X } from 'lucide-react';
import { assetUrl } from '@core/assetUrl';
import { useAuth } from '@core/auth/AuthContext';
import { kvGet, kvSet } from '@core/storage/unifiedIdb';
import { MathText } from '@ui/MathText';

/**
 * TBS Math Universe — Kho Infographic Lý thuyết A4 K6–K12
 * Integrated cleanly from EDUMATH v4-unified (Zero duplication).
 */

export interface InfographicCard {
  id: string;
  grade: number;
  title: string;
  chapter: string;
  summary: string;
  imageRef: string;
  keyFormulas: string;
}

const INFO_KV_KEY = 'tbs_infographics_v4';

const SEED_INFOGRAPHICS: InfographicCard[] = [
  {
    id: 'info_k12_hamso',
    grade: 12,
    title: 'Sơ đồ Tư duy Khảo sát & Cực trị Hàm số (Toán 12 KNTT)',
    chapter: 'Chương 1: Ứng dụng đạo hàm',
    summary: 'Tóm tắt 1 trang A4 quy tắc xét đơn điệu, 2 dấu hiệu cực trị, tiệm cận đứng/ngang/xiên và mẹo đọc đồ thị.',
    imageRef: '',
    keyFormulas: "y' > 0 \\Rightarrow \\text{Đồng biến};\\; y' = 0 \\text{ đổi dấu} \\Rightarrow \\text{Cực trị};\\; \\lim_{x\\to\\pm\\infty} y = y_0 \\Rightarrow \\text{TCN}",
  },
  {
    id: 'info_k12_oxyz',
    grade: 12,
    title: 'Infographic A4 — Trọn bộ Công thức Hình học Không gian Oxyz',
    chapter: 'Chương 5: Phương trình mặt phẳng, đường thẳng, mặt cầu',
    summary: 'Tích có hướng, khoảng cách từ điểm đến mặt phẳng, phương trình mặt cầu và đường tròn giao tuyến.',
    imageRef: '',
    keyFormulas: 'd(M,(P)) = \\dfrac{|ax_0+by_0+cz_0+d|}{\\sqrt{a^2+b^2+c^2}};\\quad r = \\sqrt{R^2 - d^2}',
  },
  {
    id: 'info_k10_tohop',
    grade: 10,
    title: 'Phân biệt Nhanh Hoán vị · Chỉnh hợp · Tổ hợp (Toán 10)',
    chapter: 'Chương 8: Đại số tổ hợp',
    summary: 'Sơ đồ nhánh 3 giây giúp học sinh chọn đúng $P_n$, $A_n^k$ hay $C_n^k$ và công thức Nhị thức Newton.',
    imageRef: '',
    keyFormulas: 'P_n = n!;\\quad A_n^k = \\dfrac{n!}{(n-k)!};\\quad C_n^k = \\dfrac{n!}{k!(n-k)!}',
  },
  {
    id: 'info_k9_viet',
    grade: 9,
    title: 'Bí kíp Phương trình bậc hai & Hệ thức Vi-ét Ôn thi vào 10',
    chapter: 'Chương 6: Hàm số y = ax² và PT bậc hai',
    summary: 'Điều kiện có nghiệm, tổng-tích Vi-ét và 6 biểu thức đối xứng hay ra đề tuyển sinh lớp 10.',
    imageRef: '',
    keyFormulas: '\\Delta = b^2 - 4ac;\\quad x_1 + x_2 = -\\dfrac{b}{a};\\quad x_1 x_2 = \\dfrac{c}{a}',
  },
];

export function InfographicStudioPanel() {
  const { isStaff } = useAuth();
  const [items, setItems] = useState<InfographicCard[]>(SEED_INFOGRAPHICS);
  const [gradeFilter, setGradeFilter] = useState<'ALL' | number>('ALL');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [viewer, setViewer] = useState<InfographicCard | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newGrade, setNewGrade] = useState(12);
  const [newChapter, setNewChapter] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newFormulas, setNewFormulas] = useState('');
  const [newImg, setNewImg] = useState('');

  useEffect(() => {
    void kvGet<InfographicCard[]>(INFO_KV_KEY).then((saved) => {
      if (saved && saved.length > 0) setItems(saved);
    });
  }, []);

  const filtered = items.filter((it) => {
    if (gradeFilter !== 'ALL' && it.grade !== gradeFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && !`${it.title} ${it.chapter} ${it.summary}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    const created: InfographicCard = {
      id: `info_${Date.now()}`,
      grade: newGrade,
      title: newTitle.trim(),
      chapter: newChapter.trim() || `Toán ${newGrade}`,
      summary: newSummary.trim() || 'Tóm tắt lý thuyết chuẩn A4 CLB Vui Học Toán TBS.',
      keyFormulas: newFormulas.trim(),
      imageRef: newImg.trim(),
    };
    const next = [created, ...items];
    setItems(next);
    await kvSet(INFO_KV_KEY, next);
    setNewTitle('');
    setNewChapter('');
    setNewSummary('');
    setNewFormulas('');
    setNewImg('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="tbs-card flex flex-wrap items-center justify-between gap-2.5 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm Infographic lý thuyết A4..."
              className="w-56 rounded-xl py-1.5 pl-8 pr-3 outline-none"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
            className="rounded-xl px-2.5 py-1.5 font-semibold"
            style={{ background: 'var(--bg-surface-2)' }}
          >
            <option value="ALL">Tất cả khối (K6–K12)</option>
            {[6, 7, 8, 9, 10, 11, 12].map((g) => (
              <option key={g} value={g}>Khối {g}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={assetUrl('skills/infographic-a4-mau-kntt.html')}
            target="_blank"
            rel="noreferrer"
            className="tbs-pill-btn is-gold"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Mở Mẫu Infographic A4 KNTT
          </a>
          {isStaff && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="tbs-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> Thêm Infographic A4
            </button>
          )}
        </div>
      </div>

      {showAdd && (
        <div className="tbs-card space-y-2.5 p-4">
          <div className="font-bold text-sm">Thêm Thẻ Infographic Lý thuyết A4</div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Tiêu đề Infographic..." className="rounded-xl px-3 py-2 sm:col-span-2" style={{ background: 'var(--bg-surface-2)' }} />
            <select value={newGrade} onChange={(e) => setNewGrade(Number(e.target.value))} className="rounded-xl px-2.5 py-2" style={{ background: 'var(--bg-surface-2)' }}>
              {[6, 7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g}>Khối {g}</option>)}
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={newChapter} onChange={(e) => setNewChapter(e.target.value)} placeholder="Chương / Bài học..." className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)' }} />
            <input value={newImg} onChange={(e) => setNewImg(e.target.value)} placeholder="Link ảnh Google Drive / R2 (tùy chọn)..." className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)' }} />
          </div>
          <input value={newSummary} onChange={(e) => setNewSummary(e.target.value)} placeholder="Tóm tắt trọng tâm bài học..." className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)' }} />
          <input value={newFormulas} onChange={(e) => setNewFormulas(e.target.value)} placeholder="Công thức cốt lõi LaTeX (vd: \Delta = b^2 - 4ac)..." className="tbs-mono w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)' }} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="tbs-pill-btn">Hủy</button>
            <button type="button" onClick={() => void handleAdd()} className="tbs-btn-primary px-4 py-1.5">Lưu vào Kho</button>
          </div>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((card) => (
          <div key={card.id} className="tbs-card tbs-card-interactive flex flex-col justify-between space-y-3 p-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-blue-600/15 px-2.5 py-0.5 font-extrabold text-blue-600 dark:text-sky-300">
                  Toán {card.grade} · Infographic A4
                </span>
                <Sparkles className="h-4 w-4 text-amber-500" />
              </div>
              <h3 className="text-sm font-extrabold">{card.title}</h3>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{card.chapter}</div>
              <p style={{ color: 'var(--text-secondary)' }}>
                <MathText text={card.summary} />
              </p>
              {card.keyFormulas && (
                <div className="rounded-xl p-2.5 text-center" style={{ background: 'var(--bg-surface-2)' }}>
                  <MathText text={`$$${card.keyFormulas}$$`} />
                </div>
              )}
              {card.imageRef && <MathText text={`[Hình: ${card.imageRef}]`} />}
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={() => setViewer(card)} className="tbs-pill-btn is-active">
                <ImageIcon className="h-3.5 w-3.5" /> Xem bản A4 sắc nét
              </button>
            </div>
          </div>
        ))}
      </div>

      {viewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs" onClick={() => setViewer(null)}>
          <div className="tbs-card max-w-2xl w-full space-y-3 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-base">{viewer.title}</span>
              <button type="button" onClick={() => setViewer(null)} className="rounded-lg p-1.5" style={{ background: 'var(--bg-surface-2)' }}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Toán {viewer.grade} · {viewer.chapter}</div>
            <div className="text-sm"><MathText text={viewer.summary} /></div>
            {viewer.keyFormulas && (
              <div className="rounded-xl p-4 text-center" style={{ background: 'var(--bg-surface-2)' }}>
                <MathText text={`$$${viewer.keyFormulas}$$`} />
              </div>
            )}
            {viewer.imageRef && <MathText text={`[Hình: ${viewer.imageRef}]`} />}
          </div>
        </div>
      )}
    </div>
  );
}
