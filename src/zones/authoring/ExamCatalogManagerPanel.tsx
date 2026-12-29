import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Copy,
  Edit3,
  FolderOpen,
  Gamepad2,
  Lock,
  Plus,
  Radio,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import { getAppBaseUrl } from '@core/assetUrl';
import { useAuth } from '@core/auth/AuthContext';
import { canModifyOrDeleteResource } from '@core/auth/rbac';
import { parseExTestDocument } from '@core/authoring/exTestParser';
import {
  generateExamCode,
  loadManagedExams,
  saveManagedExams,
  upsertManagedExam,
  type ManagedExamRecord,
} from '@core/authoring/examCatalogStore';

interface ExamCatalogManagerPanelProps {
  docTitle: string;
  tex: string;
  onLoadExamToEditor: (title: string, tex: string) => void;
  onAppendQuestionTex: (snippet: string) => void;
  onDispatchToExamRoom: (code: string, title: string, tex: string) => void;
  onJumpToGames?: () => void;
}

export function ExamCatalogManagerPanel({
  docTitle,
  tex,
  onLoadExamToEditor,
  onAppendQuestionTex,
  onDispatchToExamRoom,
  onJumpToGames,
}: ExamCatalogManagerPanelProps) {
  const [exams, setExams] = useState<ManagedExamRecord[]>([]);
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('ALL');
  const [toast, setToast] = useState<string | null>(null);

  // Publish currently active exam form
  const [pubCode, setPubCode] = useState(() => generateExamCode(12));
  const [pubTitle, setPubTitle] = useState(docTitle.replace(/\.tex$/i, ''));
  const [pubFolder, setPubFolder] = useState('KHỐI 12 · GK1');
  const [pubGrade, setPubGrade] = useState(12);
  const [pubDuration, setPubDuration] = useState(45);
  const [pubMode, setPubMode] = useState<'practice' | 'exam'>('practice');

  // Visual 3-Part Question Builder (v4-unified style — no LaTeX syntax needed!)
  const [qKind, setQKind] = useState<'MC' | 'TF' | 'SA'>('MC');
  const [qLevel, setQLevel] = useState<'NB' | 'TH' | 'VD' | 'VDC'>('NB');
  const [qStem, setQStem] = useState('');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrectMc, setQCorrectMc] = useState(0);
  const [qCorrectTf, setQCorrectTf] = useState<[boolean, boolean, boolean, boolean]>([true, false, true, false]);
  const [qShortAns, setQShortAns] = useState('');
  const [qExplain, setQExplain] = useState('');

  useEffect(() => {
    void loadManagedExams().then(setExams);
  }, []);

  useEffect(() => {
    setPubTitle(docTitle.replace(/\.tex$/i, ''));
  }, [docTitle]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3800);
  };

  const folders = useMemo(() => {
    const s = new Set<string>(exams.map((e) => e.folder.toUpperCase()));
    return ['ALL', ...Array.from(s).sort()];
  }, [exams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exams.filter((e) => {
      if (folderFilter !== 'ALL' && e.folder.toUpperCase() !== folderFilter) return false;
      if (q && !`${e.code} ${e.title} ${e.folder}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [exams, folderFilter, search]);

  const { firebaseUser, profile, isAuthenticated, isAccountActive, effectiveRole } = useAuth();

  const canModifyExam = (ex: ManagedExamRecord) =>
    canModifyOrDeleteResource({
      isAuthenticated,
      role: effectiveRole,
      active: isAccountActive,
      currentUid: firebaseUser?.uid,
      ownerUid: ex.ownerUid,
      isShared: ex.isShared,
    });

  const handlePublishCurrent = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseExTestDocument(tex);
    const code = (pubCode.trim() || generateExamCode(pubGrade)).toUpperCase();
    const existing = exams.find((x) => x.code.toUpperCase() === code);
    if (existing && !canModifyExam(existing)) {
      flash(`🔒 Mã đề [${code}] là sản phẩm chung hoặc của giáo viên khác — không thể ghi đè! Hãy đổi sang Mã đề mới để lưu bản của bạn.`);
      return;
    }
    const next = await upsertManagedExam({
      code,
      title: pubTitle.trim() || 'Đề Toán TBS',
      folder: pubFolder.trim().toUpperCase() || `KHỐI ${pubGrade}`,
      grade: pubGrade,
      durationMin: pubDuration,
      examMode: pubMode,
      status: 'open',
      tex,
      questionCount: parsed.length,
      updatedAt: Date.now(),
      ownerUid: firebaseUser?.uid ?? 'local',
      ownerName: profile?.displayName || firebaseUser?.email || 'Giáo viên',
      isShared: false,
    });
    setExams(next);
    flash(`Đã lưu & phát hành Đề [${code}] (${parsed.length} câu) vào Kho Quản trị Đề!`);
    setPubCode(generateExamCode(pubGrade));
  };

  const handleVisualAddQuestion = (e: FormEvent) => {
    e.preventDefault();
    if (!qStem.trim()) return;
    const tag = `%[T${String(pubGrade).padStart(2, '0')}C01B01-${qLevel}-${qKind}-${String(Date.now()).slice(-3)}]`;
    let block = `\\begin{ex}${tag}\n${qStem.trim()}\n`;
    if (qKind === 'MC') {
      block += '\\choice\n';
      qOpts.forEach((opt, i) => {
        const clean = opt.trim() || `Phương án ${String.fromCharCode(65 + i)}`;
        block += i === qCorrectMc ? `{\\True ${clean}}\n` : `{${clean}}\n`;
      });
    } else if (qKind === 'TF') {
      block += '\\choiceTF\n';
      qOpts.forEach((opt, i) => {
        const clean = opt.trim() || `Mệnh đề ${String.fromCharCode(97 + i)}`;
        block += qCorrectTf[i] ? `{\\True ${clean}}\n` : `{${clean}}\n`;
      });
    } else {
      block += `\\shortans{${qShortAns.trim() || '0'}}\n`;
    }
    if (qExplain.trim()) {
      block += `\\loigiai{${qExplain.trim()}}\n`;
    }
    block += '\\end{ex}';
    onAppendQuestionTex(block);
    setQStem('');
    setQOpts(['', '', '', '']);
    setQShortAns('');
    setQExplain('');
    flash(`Đã tạo trực quan 1 câu ${qKind} (${qLevel}) và chèn ngay vào Đề đang soạn!`);
  };

  const commitExams = async (next: ManagedExamRecord[]) => {
    setExams(next);
    await saveManagedExams(next);
  };

  return (
    <div className="space-y-4 text-xs">
      {toast && (
        <div className="flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-2 font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        {/* A. Visual 3-Part Question Builder (v4-unified style) */}
        <form onSubmit={handleVisualAddQuestion} className="tbs-card space-y-3 p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold">Tạo nhanh Câu hỏi Trực quan 3 Phần (Không cần nhớ mã LaTeX)</h3>
            <div className="flex gap-1">
              {(['MC', 'TF', 'SA'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setQKind(k)}
                  className={`tbs-pill-btn ${qKind === k ? 'is-active' : ''}`}
                >
                  {k === 'MC' ? 'P.I Trắc nghiệm' : k === 'TF' ? 'P.II Đúng/Sai' : 'P.III Trả lời ngắn'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold">Mức độ:</span>
            {(['NB', 'TH', 'VD', 'VDC'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setQLevel(lv)}
                className={`rounded-lg px-2.5 py-1 font-bold ${qLevel === lv ? 'bg-indigo-600 text-white' : ''}`}
                style={qLevel !== lv ? { background: 'var(--bg-surface-2)' } : undefined}
              >
                {lv}
              </button>
            ))}
          </div>

          <textarea
            value={qStem}
            onChange={(e) => setQStem(e.target.value)}
            rows={3}
            required
            placeholder="Nhập nội dung đề bài (bọc công thức trong $...$, vd: Tìm cực trị hàm số $y = x^3 - 3x$)..."
            className="w-full rounded-xl p-3"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          />

          {qKind === 'SA' ? (
            <input
              value={qShortAns}
              onChange={(e) => setQShortAns(e.target.value)}
              placeholder="Đáp án Trả lời ngắn (vd: 12,5 hoặc 3/4)..."
              className="tbs-mono w-full rounded-xl px-3 py-2 font-bold"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                  {qKind === 'MC' ? (
                    <input
                      type="radio"
                      name="visualMcAns"
                      checked={qCorrectMc === i}
                      onChange={() => setQCorrectMc(i)}
                      title="Đánh dấu đáp án đúng"
                    />
                  ) : (
                    <input
                      type="checkbox"
                      checked={qCorrectTf[i]}
                      onChange={(e) =>
                        setQCorrectTf((prev) => prev.map((v, idx) => (idx === i ? e.target.checked : v)) as [boolean, boolean, boolean, boolean])
                      }
                      title="Đánh dấu mệnh đề Đúng"
                    />
                  )}
                  <strong className="text-indigo-600 dark:text-sky-300">{qKind === 'MC' ? String.fromCharCode(65 + i) : String.fromCharCode(97 + i)}.</strong>
                  <input
                    value={qOpts[i]}
                    onChange={(e) =>
                      setQOpts((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)) as [string, string, string, string])
                    }
                    placeholder={qKind === 'MC' ? `Đáp án ${String.fromCharCode(65 + i)}...` : `Mệnh đề ${String.fromCharCode(97 + i)}...`}
                    className="w-full bg-transparent outline-none"
                  />
                </div>
              ))}
            </div>
          )}

          <input
            value={qExplain}
            onChange={(e) => setQExplain(e.target.value)}
            placeholder="Lời giải chi tiết / Gợi ý (tùy chọn)..."
            className="w-full rounded-xl px-3 py-2"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          />

          <button type="submit" className="tbs-btn-primary inline-flex items-center gap-1.5 px-4 py-2">
            <Plus className="h-3.5 w-3.5" /> Thêm câu vào Đề đang soạn
          </button>
        </form>

        {/* B. Publish Active Exam to Managed Catalog */}
        <form onSubmit={(e) => void handlePublishCurrent(e)} className="tbs-card space-y-3 p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <CloudUpload className="h-5 w-5 text-indigo-500" />
            <div>
              <h3 className="text-sm font-extrabold">Xuất bản Đề đang soạn lên Kho Quản trị Đề</h3>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Cấp Mã Đề duy nhất để phát cho Học sinh vào Phòng Thi ngay
              </p>
            </div>
          </div>

          <input value={pubTitle} onChange={(e) => setPubTitle(e.target.value)} placeholder="Tên đề thi..." required className="w-full rounded-xl px-3 py-2 font-semibold" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />

          <div className="grid grid-cols-2 gap-2">
            <input value={pubCode} onChange={(e) => setPubCode(e.target.value.toUpperCase())} placeholder="Mã Đề (vd: T12-GK1)" className="tbs-mono rounded-xl px-3 py-2 font-bold uppercase" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            <input value={pubFolder} onChange={(e) => setPubFolder(e.target.value)} placeholder="Thư mục (vd: KHỐI 12)" className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select value={pubGrade} onChange={(e) => setPubGrade(Number(e.target.value))} className="rounded-xl px-2 py-2 font-bold" style={{ background: 'var(--bg-surface-2)' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g}>Khối {g}</option>)}
            </select>
            <input type="number" min={5} max={180} value={pubDuration} onChange={(e) => setPubDuration(Number(e.target.value))} className="rounded-xl px-2.5 py-2 font-bold" style={{ background: 'var(--bg-surface-2)' }} title="Thời gian (phút)" />
            <select value={pubMode} onChange={(e) => setPubMode(e.target.value as 'practice' | 'exam')} className="rounded-xl px-2 py-2 font-bold" style={{ background: 'var(--bg-surface-2)' }}>
              <option value="practice">Tự Luyện</option>
              <option value="exam">Thi Nghiêm Túc</option>
            </select>
          </div>

          <button type="submit" className="tbs-btn-emerald flex w-full items-center justify-center gap-1.5 py-2.5">
            <CloudUpload className="h-4 w-4" /> Xuất bản &amp; Cấp Mã Đề [{pubCode}]
          </button>
        </form>
      </div>

      {/* C. Managed Exam Catalog Directory */}
      <div className="tbs-card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold">
            <FolderOpen className="h-4 w-4 text-amber-500" /> Kho Quản trị Đề Đã Xuất Bản ({filtered.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm Mã đề, tên đề..." className="w-48 rounded-xl py-1.5 pl-8 pr-3 outline-none" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            </div>
            <select value={folderFilter} onChange={(e) => setFolderFilter(e.target.value)} className="rounded-xl px-2.5 py-1.5 font-bold" style={{ background: 'var(--bg-surface-2)' }}>
              {folders.map((f) => <option key={f} value={f}>{f === 'ALL' ? 'Mọi thư mục' : f}</option>)}
            </select>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((ex) => {
            const modifiable = canModifyExam(ex);
            const isSharedAsset = ex.isShared || !ex.ownerUid || ex.ownerUid === 'system';
            return (
            <div key={ex.code} className="flex flex-col justify-between space-y-3 rounded-2xl p-4" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="tbs-mono rounded-lg bg-indigo-600 px-2 py-0.5 font-black text-white">{ex.code}</span>
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: 'var(--bg-surface)' }}>
                      {ex.folder} · Khối {ex.grade} · {ex.durationMin}p
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${ex.examMode === 'exam' ? 'bg-rose-500/15 text-rose-500' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>
                      {ex.examMode === 'exam' ? 'Thi nghiêm túc' : 'Tự luyện'}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isSharedAsset ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>
                      {isSharedAsset ? '🌐 Sản phẩm chung' : ex.ownerUid === firebaseUser?.uid ? '👤 Đề của tôi' : `👤 ${ex.ownerName || 'GV khác'}`}
                    </span>
                  </div>
                  <span className={`text-[10px] font-extrabold ${ex.status === 'open' ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {ex.status === 'open' ? '● Đang mở' : '🔒 Đã khóa'}
                  </span>
                </div>
                <div className="mt-2 text-sm font-extrabold">{ex.title}</div>
                <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {ex.questionCount} câu hỏi chuẩn CV 7991 {ex.ownerName ? `· Tác giả: ${ex.ownerName}` : ''}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t pt-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <button type="button" onClick={() => onDispatchToExamRoom(ex.code, ex.title, ex.tex)} className="tbs-pill-btn is-active">
                  <Radio className="h-3 w-3" /> Phát Phòng Thi
                </button>
                <button type="button" onClick={() => onLoadExamToEditor(`${ex.title}.tex`, ex.tex)} className="tbs-pill-btn">
                  <Edit3 className="h-3 w-3" /> {modifiable ? 'Sửa LaTeX' : 'Mở bản sao LaTeX'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const link = `${getAppBaseUrl()}?code=${encodeURIComponent(ex.code)}`;
                    void navigator.clipboard?.writeText(link);
                    flash(`Đã copy Link phát Học sinh: ${link}`);
                  }}
                  className="tbs-pill-btn"
                >
                  <Copy className="h-3 w-3" /> Copy Link
                </button>
                {onJumpToGames && (
                  <button type="button" onClick={onJumpToGames} className="tbs-pill-btn is-gold">
                    <Gamepad2 className="h-3 w-3" /> 14 Games
                  </button>
                )}
                <button
                  type="button"
                  disabled={!modifiable}
                  onClick={() => {
                    if (!modifiable) return;
                    void commitExams(exams.map((x) => (x.code === ex.code ? { ...x, status: x.status === 'open' ? 'locked' : 'open' } : x)));
                  }}
                  className="rounded-lg p-1.5 disabled:cursor-not-allowed disabled:opacity-35"
                  style={{ background: 'var(--bg-surface)' }}
                  title={modifiable ? (ex.status === 'open' ? 'Khóa cổng đề' : 'Mở cổng đề') : 'Sản phẩm chung — chỉ Admin hoặc GV tạo ra mới được khóa/mở'}
                >
                  {ex.status === 'open' ? <Lock className="h-3.5 w-3.5 text-amber-500" /> : <Unlock className="h-3.5 w-3.5 text-emerald-500" />}
                </button>
                <button
                  type="button"
                  disabled={!modifiable}
                  onClick={() => {
                    if (!modifiable) return;
                    void commitExams(exams.filter((x) => x.code !== ex.code));
                  }}
                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-35"
                  title={modifiable ? 'Xóa đề tự tạo' : 'Sản phẩm chung — không được xóa (chỉ Admin có quyền xóa)'}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
