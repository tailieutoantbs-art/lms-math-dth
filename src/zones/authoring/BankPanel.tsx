import { useEffect, useMemo, useState, type ChangeEvent, type ClipboardEvent } from 'react';
import { assetUrl } from '@core/assetUrl';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Clipboard,
  Copy,
  Edit3,
  Eye,
  FilePlus2,
  Filter,
  ImagePlus,
  Layers,
  Link2,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShoppingBasket,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  MATRIX_PRESETS,
  findDuplicateGroups,
  pickQuestionsByMatrix,
  type MatrixRowSpec,
} from '@core/authoring/bankMatrix';
import { buildChapterLessonTree } from '@core/authoring/bankTaxonomyFilter';
import { parseExTestDocument, plainTextToExTest } from '@core/authoring/exTestParser';
import { analyzeFunctionForBbt, render3DGeometryFigure } from '@core/authoring/figuresEngine';
import {
  createSharedDepartmentBank,
  joinSharedDepartmentBank,
} from '@core/authoring/sharedBankService';
import { legacyBankQToUnifiedV4, unifiedV4ToExTest } from '@core/adapters/legacyMigration';
import { useAuth } from '@core/auth/AuthContext';
import { canModifyOrDeleteResource } from '@core/auth/rbac';
import type {
  CognitiveLevel,
  QuestionType,
  TaxonomyGrade,
  TextbookSeries,
  UnifiedQuestion,
} from '@core/schemas';
import { uploadMathImageOrLocal } from '@core/storage/imageTools';
import { recordQuotaEvent } from '@core/storage/quotaTelemetry';
import { computeCanonicalQuestionHash } from '@core/storage/storageArchitecture';
import {
  deleteQuestionIncremental,
  listLocalQuestions,
  putQuestionIncremental,
} from '@core/storage/unifiedIdb';
import { MathText } from '@ui/MathText';

interface BankPanelProps {
  onSendToCompose: (title: string, tex: string) => void;
  onCreateVideoFromQuestion?: (q: UnifiedQuestion) => void;
}

const MATH_QUICK_TOKENS = [
  { label: 'Phân số', snippet: '$\\dfrac{a}{b}$' },
  { label: 'Căn bậc 2', snippet: '$\\sqrt{x}$' },
  { label: 'Tích phân', snippet: '$\\int_{a}^{b} f(x)\\,\\mathrm{d}x$' },
  { label: 'Hệ PT', snippet: '$\\heva{x+y=1 \\\\ x-y=3}$' },
  { label: 'Vectơ', snippet: '$\\vect{AB}$' },
  { label: 'Vô cực', snippet: '$+\\infty$' },
];

export function BankPanel({ onSendToCompose, onCreateVideoFromQuestion }: BankPanelProps) {
  const { firebaseUser, profile, isAuthenticated, isAccountActive, effectiveRole, isSuperAdmin } = useAuth();

  const canModifyBankQuestion = (q: UnifiedQuestion) =>
    canModifyOrDeleteResource({
      isAuthenticated,
      role: effectiveRole,
      active: isAccountActive,
      currentUid: firebaseUser?.uid,
      ownerUid: q.authorUid,
      isShared: cdnIdSet.has(q.id) && !localIdSet.has(q.id),
    });
  const [grade, setGrade] = useState<number>(12);
  const [textbook, setTextbook] = useState<TextbookSeries>('KNTT');
  const [typeFilter, setTypeFilter] = useState<'ALL' | QuestionType>('ALL');
  const [levelFilter, setLevelFilter] = useState<'ALL' | CognitiveLevel>('ALL');
  const [chapterFilter, setChapterFilter] = useState<string>('ALL');
  const [lessonFilter, setLessonFilter] = useState<string>('ALL');
  const [hasMediaOnly, setHasMediaOnly] = useState(false);
  const [search, setSearch] = useState('');

  const [cdnQuestions, setCdnQuestions] = useState<UnifiedQuestion[]>([]);
  const [localQuestions, setLocalQuestions] = useState<UnifiedQuestion[]>([]);
  const [taxonomy, setTaxonomy] = useState<TaxonomyGrade[]>([]);
  const [loading, setLoading] = useState(false);

  const [basketIds, setBasketIds] = useState<string[]>([]);
  const [subModal, setSubModal] = useState<'none' | 'detail' | 'editor' | 'import' | 'matrix' | 'shared'>('none');
  const [detailQuestion, setDetailQuestion] = useState<UnifiedQuestion | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Create / Edit question modal state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorFocusMedia, setEditorFocusMedia] = useState(false);
  const [formStem, setFormStem] = useState('');
  const [formType, setFormType] = useState<QuestionType>('MC');
  const [formLevel, setFormLevel] = useState<CognitiveLevel>('NB');
  const [formChapter, setFormChapter] = useState('');
  const [formTopic, setFormTopic] = useState('');
  const [formTextbook, setFormTextbook] = useState<TextbookSeries>('KNTT');
  const [formOpts, setFormOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [formAnswer, setFormAnswer] = useState('A');
  const [formExplain, setFormExplain] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  // Batch import state
  const [importRaw, setImportRaw] = useState('');
  const [importMode, setImportMode] = useState<'extest' | 'word'>('extest');

  // Matrix state
  const [matrixPresetKey, setMatrixPresetKey] = useState<string>('thpt_12_4_6');
  const [matrixRows, setMatrixRows] = useState<MatrixRowSpec[]>(MATRIX_PRESETS.thpt_12_4_6!.rows);

  // Shared Department Bank state
  const [teamId, setTeamId] = useState('to-toan-tbs');
  const [teamName, setTeamName] = useState('Tổ Toán — Trường TBS');
  const [joinCode, setJoinCode] = useState('');
  const [sharedStatus, setSharedStatus] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    fetch(assetUrl('data/taxonomy-k1-12.json'))
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { grades?: TaxonomyGrade[] } | null) => {
        if (d?.grades) setTaxonomy(d.grades);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setChapterFilter('ALL');
    setLessonFilter('ALL');
    Promise.all([
      fetch(assetUrl(`data/bankq-k${grade}.json`))
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { questions?: UnifiedQuestion[] } | null) => {
          if (d) recordQuotaEvent('staticCdnHits', 1);
          return d?.questions ?? [];
        })
        .catch(() => [] as UnifiedQuestion[]),
      listLocalQuestions(),
    ])
      .then(([cdn, loc]) => {
        setCdnQuestions(cdn);
        setLocalQuestions(loc);
      })
      .finally(() => setLoading(false));
  }, [grade]);

  const cdnIdSet = useMemo(() => new Set(cdnQuestions.map((q) => q.id)), [cdnQuestions]);
  const localIdSet = useMemo(() => new Set(localQuestions.map((q) => q.id)), [localQuestions]);

  const combinedPool = useMemo(() => {
    const map = new Map<string, UnifiedQuestion>();
    for (const q of cdnQuestions) map.set(q.id, q);
    for (const q of localQuestions) {
      if (q.grade === grade) map.set(q.id, q);
    }
    return Array.from(map.values());
  }, [cdnQuestions, localQuestions, grade]);

  const allGradesPool = useMemo(() => {
    const map = new Map<string, UnifiedQuestion>();
    for (const q of cdnQuestions) map.set(q.id, q);
    for (const q of localQuestions) map.set(q.id, q);
    return Array.from(map.values());
  }, [cdnQuestions, localQuestions]);

  const currentGradeTax = useMemo(
    () => taxonomy.find((t) => t.grade === grade),
    [taxonomy, grade]
  );

  const taxonomyTree = useMemo(
    () => buildChapterLessonTree(combinedPool, currentGradeTax),
    [combinedPool, currentGradeTax]
  );

  const gradeChapters = useMemo(
    () => taxonomyTree.chapters.map((c) => c.label),
    [taxonomyTree]
  );

  const availableLessons = useMemo(() => {
    if (chapterFilter !== 'ALL') {
      return taxonomyTree.chapters.find((c) => c.key === chapterFilter)?.lessons ?? [];
    }
    return taxonomyTree.chapters.flatMap((c) => c.lessons);
  }, [taxonomyTree, chapterFilter]);

  const activeChapterObj = useMemo(
    () => (chapterFilter !== 'ALL' ? taxonomyTree.chapters.find((c) => c.key === chapterFilter) ?? null : null),
    [taxonomyTree, chapterFilter]
  );

  const activeLessonObj = useMemo(
    () => (lessonFilter !== 'ALL' ? availableLessons.find((l) => l.key === lessonFilter) ?? null : null),
    [availableLessons, lessonFilter]
  );

  const hasActiveFilters =
    chapterFilter !== 'ALL' ||
    lessonFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    levelFilter !== 'ALL' ||
    hasMediaOnly ||
    search.trim().length > 0;

  const resetAllFilters = () => {
    setChapterFilter('ALL');
    setLessonFilter('ALL');
    setTypeFilter('ALL');
    setLevelFilter('ALL');
    setHasMediaOnly(false);
    setSearch('');
  };

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return combinedPool.filter((q) => {
      if (typeFilter !== 'ALL' && q.type !== typeFilter) return false;
      if (levelFilter !== 'ALL' && q.level !== levelFilter) return false;
      const resolved = taxonomyTree.resolvedById.get(q.id);
      if (chapterFilter !== 'ALL' && resolved?.chapterKey !== chapterFilter) return false;
      if (lessonFilter !== 'ALL' && resolved?.lessonKey !== lessonFilter) return false;
      if (hasMediaOnly && !/\[(Hình|SVG|Video|YouTube):/i.test(`${q.stem} ${q.explain}`)) return false;
      if (
        kw &&
        !`${q.id} ${q.stem} ${q.chapter} ${q.topic} ${resolved?.chapterLabel ?? ''} ${resolved?.lessonLabel ?? ''}`
          .toLowerCase()
          .includes(kw)
      ) {
        return false;
      }
      return true;
    });
  }, [combinedPool, taxonomyTree, typeFilter, levelFilter, chapterFilter, lessonFilter, hasMediaOnly, search]);

  const dupGroups = useMemo(() => findDuplicateGroups(combinedPool), [combinedPool]);

  const basketQuestions = useMemo(
    () => allGradesPool.filter((q) => basketIds.includes(q.id)),
    [allGradesPool, basketIds]
  );

  const toggleBasket = (id: string) => {
    setBasketIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const openCreateModal = () => {
    setEditingId(null);
    setEditorFocusMedia(false);
    setFormStem('');
    setFormType('MC');
    setFormLevel('NB');
    setFormChapter(gradeChapters[0] || `Khối ${grade}`);
    setFormTopic('');
    setFormTextbook(textbook);
    setFormOpts(['', '', '', '']);
    setFormAnswer('A');
    setFormExplain('');
    setImageUrlInput('');
    setVideoUrlInput('');
    setMediaNotice(null);
    setSubModal('editor');
  };

  const openEditModal = (q: UnifiedQuestion, focusMedia = false) => {
    setEditingId(q.id);
    setEditorFocusMedia(focusMedia);
    setFormStem(q.stem);
    setFormType(q.type);
    setFormLevel(q.level);
    setFormChapter(q.chapter);
    setFormTopic(q.topic);
    setFormTextbook(q.textbook);
    setFormOpts([q.options[0] ?? '', q.options[1] ?? '', q.options[2] ?? '', q.options[3] ?? '']);
    setFormAnswer(q.answer);
    setFormExplain(q.explain);
    setImageUrlInput('');
    setVideoUrlInput('');
    setMediaNotice(null);
    setSubModal('editor');
  };

  const openDetailModal = (q: UnifiedQuestion) => {
    setDetailQuestion(q);
    setSubModal('detail');
  };

  const appendImageTagToStem = (ref: string) => {
    setFormStem((prev) => `${prev.trimEnd()}\n[Hình: ${ref}]`.trim());
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setMediaNotice(null);
    try {
      const res = await uploadMathImageOrLocal(file, file.name);
      appendImageTagToStem(res.ref);
      setMediaNotice(res.note);
    } catch (err) {
      setMediaNotice(err instanceof Error ? err.message : 'Lỗi xử lý ảnh.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handlePasteImage = async (e: ClipboardEvent<HTMLTextAreaElement | HTMLDivElement>) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imgItem = items.find((it) => it.type.startsWith('image/'));
    if (!imgItem) return;
    const blob = imgItem.getAsFile();
    if (!blob) return;
    e.preventDefault();
    setUploadingImg(true);
    setMediaNotice(null);
    try {
      const res = await uploadMathImageOrLocal(blob, `pasted-${Date.now()}.png`);
      appendImageTagToStem(res.ref);
      setMediaNotice(`Đã dán ảnh từ Clipboard! ${res.note}`);
    } catch (err) {
      setMediaNotice(err instanceof Error ? err.message : 'Không thể dán ảnh.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleInsertImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    appendImageTagToStem(clean);
    setImageUrlInput('');
    setMediaNotice('Đã chèn liên kết ảnh Drive / Cloudflare R2 vào đề bài.');
  };

  const handleInsertVideoUrl = () => {
    const clean = videoUrlInput.trim();
    if (!clean) return;
    setFormExplain((prev) => `${prev.trimEnd()}\n[Video: ${clean}]`.trim());
    setVideoUrlInput('');
    setMediaNotice('Đã nhúng Video bài giảng YouTube Unlisted vào phần Lời giải.');
  };

  const handleInsertQuickSvg = (kind: 'bbt' | 'pyramid' | 'oxyz') => {
    const svg =
      kind === 'bbt'
        ? analyzeFunctionForBbt('x^3 - 3*x').svgTable
        : kind === 'pyramid'
          ? render3DGeometryFigure('pyramid-quad', 28, 20).svg
          : render3DGeometryFigure('oxyz', 32, 22).svg;
    const compact = svg.replace(/\s+/g, ' ').trim();
    setFormStem((prev) => `${prev.trimEnd()}\n[SVG: ${compact}]`.trim());
    setMediaNotice('Đã chèn hình vẽ SVG chuẩn sách giáo khoa trực tiếp vào đề bài!');
  };

  const handleSaveQuestion = async () => {
    if (!formStem.trim()) return;
    const cleanOpts = formType === 'MC' || formType === 'TF' ? formOpts.filter((o) => o.trim()) : [];
    const now = Date.now();

    if (editingId) {
      const existing = combinedPool.find((q) => q.id === editingId);
      const isSharedCdn = cdnIdSet.has(editingId);
      const canOverwriteExisting = existing ? canModifyBankQuestion(existing) : isSuperAdmin;

      // Giáo viên không ghi đè câu hỏi chung BankQ hoặc câu của GV khác -> tự động lưu thành bản sao riêng của GV
      if ((isSharedCdn && !isSuperAdmin) || !canOverwriteExisting) {
        const cloneId = `${editingId}-GV-${String(now).slice(-4)}`;
        const cloned: UnifiedQuestion = {
          ...(existing ??
            legacyBankQToUnifiedV4({
              id: cloneId,
              grade,
              type: formType,
              level: formLevel,
              question: formStem.trim(),
            })),
          id: cloneId,
          grade,
          textbook: formTextbook,
          type: formType,
          level: formLevel,
          chapter: formChapter.trim(),
          topic: formTopic.trim(),
          stem: formStem.trim(),
          options: cleanOpts,
          answer: formAnswer.trim(),
          explain: formExplain.trim(),
          authorUid: firebaseUser?.uid,
          contentHash: computeCanonicalQuestionHash(formStem.trim(), cleanOpts),
          createdAt: now,
          updatedAt: now,
        };
        await putQuestionIncremental(cloned);
        setLocalQuestions(await listLocalQuestions());
        setSubModal('none');
        showToast(`Câu gốc thuộc Kho chung — đã lưu thành bản sao riêng của bạn (${cloned.id})!`);
        return;
      }

      const updated: UnifiedQuestion = {
        ...(existing ??
          legacyBankQToUnifiedV4({
            id: editingId,
            grade,
            type: formType,
            level: formLevel,
            question: formStem.trim(),
          })),
        id: editingId,
        grade,
        textbook: formTextbook,
        type: formType,
        level: formLevel,
        chapter: formChapter.trim(),
        topic: formTopic.trim(),
        stem: formStem.trim(),
        options: cleanOpts,
        answer: formAnswer.trim(),
        explain: formExplain.trim(),
        authorUid: existing?.authorUid ?? firebaseUser?.uid,
        contentHash: computeCanonicalQuestionHash(formStem.trim(), cleanOpts),
        updatedAt: now,
      };
      await putQuestionIncremental(updated);
      setLocalQuestions(await listLocalQuestions());
      setSubModal('none');
      showToast(`Đã lưu chỉnh sửa câu ${updated.id} (IndexedDB cục bộ)!`);
      return;
    }

    const q = legacyBankQToUnifiedV4({
      id: `T${String(grade).padStart(2, '0')}C01B01-${formLevel}-${formType}-${String(now).slice(-4)}`,
      grade,
      type: formType,
      level: formLevel,
      chapter: formChapter || gradeChapters[0] || `Khối ${grade}`,
      topic: formTopic,
      question: formStem.trim(),
      options: cleanOpts,
      answer: formAnswer.trim(),
      explain: formExplain.trim(),
    });
    q.textbook = formTextbook;
    q.authorUid = firebaseUser?.uid;
    await putQuestionIncremental(q);
    setLocalQuestions(await listLocalQuestions());
    setSubModal('none');
    showToast(`Đã thêm câu mới ${q.id} vào Ngân hàng cục bộ!`);
  };

  const handleBatchImport = async () => {
    const texSource = importMode === 'word' ? plainTextToExTest(importRaw) : importRaw;
    const parsed = parseExTestDocument(texSource);
    if (parsed.length === 0) {
      showToast('Không tìm thấy câu hỏi hợp lệ để nạp.');
      return;
    }
    const existingHashes = new Set(combinedPool.map((q) => q.contentHash));
    let added = 0;
    let skipped = 0;

    for (const p of parsed) {
      const answer =
        p.kind === 'MC'
          ? p.choices.find((c) => c.isTrue)?.label ?? 'A'
          : p.kind === 'TF'
            ? p.choices.map((c) => (c.isTrue ? 'Đ' : 'S')).join('-')
            : p.shortAns;
      const q = legacyBankQToUnifiedV4({
        id: p.idCode || `T${String(grade).padStart(2, '0')}-IMP-${Date.now().toString().slice(-4)}-${p.index}`,
        grade: p.grade ?? grade,
        type: p.kind,
        level: p.level,
        chapter: gradeChapters[0] || `Khối ${grade}`,
        question: p.stem,
        options: p.choices.map((c) => c.text),
        answer,
        explain: p.solution,
      });
      if (existingHashes.has(q.contentHash)) {
        skipped++;
        continue;
      }
      existingHashes.add(q.contentHash);
      q.authorUid = firebaseUser?.uid;
      await putQuestionIncremental(q);
      added++;
    }
    setLocalQuestions(await listLocalQuestions());
    setImportRaw('');
    setSubModal('none');
    showToast(`Đã nạp ${added} câu mới (bỏ qua ${skipped} câu trùng 64-bit).`);
  };

  const handleRunMatrix = () => {
    const adjustedRows = matrixRows.map((r) => ({ ...r, grade }));
    const res = pickQuestionsByMatrix(combinedPool, adjustedRows);
    if (res.picked.length === 0) {
      showToast('Không có đủ câu khớp ma trận ở Khối đang chọn.');
      return;
    }
    setBasketIds(Array.from(new Set([...basketIds, ...res.picked.map((q) => q.id)])));
    const missMsg =
      res.shortfalls.length > 0
        ? ` (Thiếu ${res.shortfalls.reduce((s, x) => s + x.missing, 0)} câu ở ${res.shortfalls.length} dòng ma trận)`
        : ' (Đủ 100% ma trận!)';
    showToast(`Đã bốc ${res.picked.length} câu vào Giỏ Rút đề${missMsg}`);
    setSubModal('none');
  };

  const handleSendBasketToCompose = () => {
    if (basketQuestions.length === 0) return;
    const tex = basketQuestions.map((q) => unifiedV4ToExTest(q)).join('\n\n');
    onSendToCompose(`De_BankQ_K${grade}_${basketQuestions.length}cau.tex`, tex);
  };

  const handleDeleteOrRevert = async (q: UnifiedQuestion) => {
    if (!canModifyBankQuestion(q)) {
      showToast('🔒 Câu hỏi thuộc Kho chung hoặc của giáo viên khác — chỉ Admin hoặc người tạo mới được xóa.');
      return;
    }
    await deleteQuestionIncremental(q.id);
    setLocalQuestions(await listLocalQuestions());
    if (!cdnIdSet.has(q.id)) {
      setBasketIds((prev) => prev.filter((x) => x !== q.id));
      showToast(`Đã xóa câu ${q.id} do bạn tạo khỏi kho cục bộ.`);
    } else {
      showToast(`Đã khôi phục câu ${q.id} về bản gốc BankQ.`);
    }
  };

  const handleCreateTeam = async () => {
    if (!firebaseUser) {
      setSharedStatus('Cần đăng nhập SSO Firebase để tạo Kho chung Tổ Toán.');
      return;
    }
    try {
      const { workspace, secretInviteCode } = await createSharedDepartmentBank({
        teamId,
        name: teamName,
        school: 'Trường TH–THCS–THPT Thanh Bình (TBS)',
        ownerUid: firebaseUser.uid,
        ownerName: profile?.displayName || firebaseUser.email || 'Tổ trưởng',
      });
      setSharedStatus(
        `Đã tạo Kho chung "${workspace.name}" (ID: ${workspace.id}). Mã mời bí mật (lưu riêng trong /invites): ${secretInviteCode}`
      );
    } catch (err) {
      setSharedStatus(err instanceof Error ? err.message : 'Lỗi tạo Kho chung.');
    }
  };

  const handleJoinTeam = async () => {
    if (!firebaseUser) {
      setSharedStatus('Cần đăng nhập SSO Firebase để tham gia Kho chung Tổ Toán.');
      return;
    }
    try {
      const ws = await joinSharedDepartmentBank({
        teamId,
        inviteCode: joinCode,
        uid: firebaseUser.uid,
        displayName: profile?.displayName || firebaseUser.email || 'Giáo viên',
      });
      setSharedStatus(`Tham gia thành công Kho chung "${ws.name}" với vai trò Editor!`);
    } catch (err) {
      setSharedStatus(err instanceof Error ? err.message : 'Mã mời không hợp lệ hoặc đã hết hạn.');
    }
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Action & Filter Bar */}
      <div className="tbs-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGrade(g)}
                className="rounded-lg px-2.5 py-1 text-xs font-bold transition"
                style={{
                  background: grade === g ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                  color: grade === g ? '#ffffff' : 'var(--text-secondary)',
                }}
              >
                K{g}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
              style={{ background: 'var(--accent-primary)' }}
            >
              <Plus className="h-3.5 w-3.5" /> Thêm câu &amp; Ảnh
            </button>
            <button
              type="button"
              onClick={() => setSubModal('import')}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              <Upload className="h-3.5 w-3.5" /> Nạp LaTeX / Word
            </button>
            <button
              type="button"
              onClick={() => setSubModal('matrix')}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              <Sparkles className="h-3.5 w-3.5" /> Rút đề Ma trận CV 7991
            </button>
            <button
              type="button"
              onClick={() => setSubModal('shared')}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              <Users className="h-3.5 w-3.5" /> Kho Tổ Toán
            </button>
          </div>
        </div>

        {/* Structured 2-Row Scientific Filter Panel: Row 1 (Curriculum: Book → Chapter → Lesson) + Row 2 (CV 7991 Specs) */}
        <div className="space-y-2 text-xs">
          {/* Row 1: Search + Textbook + Canonical Chapter + Cascading Lesson */}
          <div className="grid gap-2 md:grid-cols-12">
            <div className="md:col-span-3">
              <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                Tìm kiếm nhanh
              </label>
              <div
                className="flex items-center gap-2 rounded-xl px-3 py-2"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm mã ID, nội dung, bài học..."
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                Bộ sách SGK
              </label>
              <select
                value={textbook}
                onChange={(e) => setTextbook(e.target.value as TextbookSeries)}
                className="w-full rounded-xl px-3 py-2 font-semibold outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <option value="KNTT">KNTT (Kết nối tri thức)</option>
                <option value="CTST">CTST (Chân trời sáng tạo)</option>
                <option value="CD">Cánh Diều</option>
              </select>
            </div>

            <div className="md:col-span-4">
              <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide" style={{ color: 'var(--accent-primary)' }}>
                Chọn Chương ({taxonomyTree.chapters.length} chương)
              </label>
              <select
                value={chapterFilter}
                onChange={(e) => {
                  setChapterFilter(e.target.value);
                  setLessonFilter('ALL');
                }}
                aria-label="Chọn Chương"
                className="w-full rounded-xl px-3 py-2 font-semibold outline-none"
                style={{
                  background: chapterFilter !== 'ALL' ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                  border: chapterFilter !== 'ALL' ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                }}
              >
                <option value="ALL">Tất cả chương ({taxonomyTree.chapters.length} chương · {combinedPool.length} câu)</option>
                {taxonomyTree.chapters.map((ch) => (
                  <option key={ch.key} value={ch.key}>
                    {ch.label} ({ch.count} câu)
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide" style={{ color: '#059669' }}>
                Chọn Bài học ({availableLessons.length} bài)
              </label>
              <select
                value={lessonFilter}
                onChange={(e) => setLessonFilter(e.target.value)}
                aria-label="Chọn Bài học"
                className="w-full rounded-xl px-3 py-2 font-semibold outline-none"
                style={{
                  background: lessonFilter !== 'ALL' ? 'rgba(16,185,129,0.14)' : 'var(--bg-surface-2)',
                  border: lessonFilter !== 'ALL' ? '1.5px solid #10b981' : '1px solid var(--border-subtle)',
                }}
              >
                <option value="ALL">
                  {activeChapterObj
                    ? `Tất cả bài của chương này (${availableLessons.length} bài)`
                    : `Tất cả bài Khối ${grade} (${availableLessons.length} bài)`}
                </option>
                {availableLessons.map((ls) => (
                  <option key={ls.key} value={ls.key}>
                    {ls.label} ({ls.count} câu)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Question Format + Cognitive Level + Media Only + Clear Filters */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'ALL' | QuestionType)}
                aria-label="Lọc theo dạng câu hỏi"
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <option value="ALL">Mọi dạng câu hỏi (MC / TF / SA / ES)</option>
                <option value="MC">Phần I · Trắc nghiệm 4 lựa chọn (MC)</option>
                <option value="TF">Phần II · Trắc nghiệm Đúng/Sai (TF)</option>
                <option value="SA">Phần III · Trả lời ngắn (SA)</option>
                <option value="ES">Phần IV · Tự luận (ES)</option>
              </select>
            </div>

            <div className="lg:col-span-3">
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as 'ALL' | CognitiveLevel)}
                aria-label="Lọc theo mức độ nhận thức"
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <option value="ALL">Mọi mức độ nhận thức</option>
                <option value="NB">Nhận biết (NB)</option>
                <option value="TH">Thông hiểu (TH)</option>
                <option value="VD">Vận dụng (VD)</option>
                <option value="VDC">Vận dụng cao (VDC)</option>
              </select>
            </div>

            <label
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-semibold lg:col-span-3"
              style={{
                background: hasMediaOnly ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                color: hasMediaOnly ? 'var(--accent-primary)' : 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <input
                type="checkbox"
                checked={hasMediaOnly}
                onChange={(e) => setHasMediaOnly(e.target.checked)}
              />
              <span>Chỉ câu có hình / video</span>
            </label>

            <button
              type="button"
              disabled={!hasActiveFilters}
              onClick={resetAllFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-bold transition disabled:opacity-40 lg:col-span-2"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Xóa bộ lọc
            </button>
          </div>

          {/* Active Breadcrumb Chips */}
          {(activeChapterObj || activeLessonObj) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
              <span className="font-bold" style={{ color: 'var(--text-muted)' }}>Phân cấp đang lọc:</span>
              <span className="rounded-full px-2.5 py-0.5 font-bold" style={{ background: 'var(--bg-surface-2)' }}>
                Khối {grade} ({textbook})
              </span>
              {activeChapterObj && (
                <>
                  <span style={{ color: 'var(--text-muted)' }}>›</span>
                  <button
                    type="button"
                    onClick={() => {
                      setChapterFilter('ALL');
                      setLessonFilter('ALL');
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold"
                    style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                    title="Bỏ lọc chương"
                  >
                    {activeChapterObj.label} <X className="h-3 w-3" />
                  </button>
                </>
              )}
              {activeLessonObj && (
                <>
                  <span style={{ color: 'var(--text-muted)' }}>›</span>
                  <button
                    type="button"
                    onClick={() => setLessonFilter('ALL')}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300"
                    title="Bỏ lọc bài học"
                  >
                    {activeLessonObj.label} <X className="h-3 w-3" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Status & Basket Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-3" style={{ color: 'var(--text-muted)' }}>
            <span className="inline-flex items-center gap-1">
              <Filter className="h-3.5 w-3.5" />
              Đang hiển thị <strong>{filtered.length}</strong> / {combinedPool.length} câu (Khối {grade})
            </span>
            {dupGroups.length > 0 && (
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5" />
                {dupGroups.length} nhóm trùng 64-bit
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              <ShoppingBasket className="h-3.5 w-3.5" />
              Giỏ Rút đề: {basketIds.length} câu
            </span>
            {basketIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleSendBasketToCompose}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-700"
                >
                  <Send className="h-3.5 w-3.5" />
                  Mở sang Soạn đề LaTeX
                </button>
                <button
                  type="button"
                  onClick={() => setBasketIds([])}
                  className="rounded-lg px-2 py-1"
                  style={{ background: 'var(--bg-surface-2)', color: 'var(--text-muted)' }}
                >
                  Xóa giỏ
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Question Cards List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="tbs-card py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Đang tải Ngân hàng Khối {grade} từ Layer-2 Static CDN &amp; IndexedDB...
          </div>
        ) : filtered.length === 0 ? (
          <div className="tbs-card py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Không có câu hỏi nào khớp bộ lọc tại Khối {grade}. Hãy bấm <strong>Thêm câu &amp; Ảnh</strong> hoặc <strong>Nạp LaTeX / Word</strong>.
          </div>
        ) : (
          filtered.slice(0, 40).map((q) => {
            const inBasket = basketIds.includes(q.id);
            const isLocal = localIdSet.has(q.id);
            const isOverride = isLocal && cdnIdSet.has(q.id);
            return (
              <div
                key={q.id}
                className="tbs-card p-4 transition"
                style={{
                  borderColor: inBasket ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="tbs-mono rounded px-2 py-0.5 font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
                      {q.id}
                    </span>
                    <span className="rounded px-2 py-0.5 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>
                      {q.type} · {q.level}
                    </span>
                    {isOverride ? (
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-600 dark:text-amber-400">
                        Đã chỉnh sửa
                      </span>
                    ) : isLocal ? (
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                        Câu mới cục bộ
                      </span>
                    ) : null}
                    <span style={{ color: 'var(--text-muted)' }}>{q.chapter}</span>
                  </div>

                  {/* Full CRUD + Media Action Buttons on EVERY card */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openDetailModal(q)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition hover:opacity-90"
                      style={{ background: 'var(--bg-surface-2)', color: 'var(--text-primary)' }}
                      title="Xem chi tiết đề, hình ảnh và lời giải"
                    >
                      <Eye className="h-3.5 w-3.5 text-sky-500" /> Xem
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(q, false)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition hover:opacity-90"
                      style={{ background: 'var(--bg-surface-2)', color: 'var(--text-primary)' }}
                      title="Chỉnh sửa nội dung, đáp án và lời giải"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-amber-500" /> Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(q, true)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition hover:opacity-90"
                      style={{ background: 'var(--bg-surface-2)', color: 'var(--text-primary)' }}
                      title="Thêm ảnh từ máy, dán Ctrl+V, link Drive hoặc chèn hình SVG"
                    >
                      <ImagePlus className="h-3.5 w-3.5 text-emerald-500" /> Ảnh
                    </button>
                    {onCreateVideoFromQuestion && (
                      <button
                        type="button"
                        onClick={() => onCreateVideoFromQuestion(q)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition hover:opacity-90"
                        style={{ background: 'rgba(236,72,153,0.14)', color: '#db2777' }}
                        title="Tạo Video Chữa bài 1 chạm trên Xưởng Video STEM"
                      >
                        <PlayCircle className="h-3.5 w-3.5" /> Video
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleBasket(q.id)}
                      className="rounded-lg px-2.5 py-1 text-xs font-semibold transition"
                      style={{
                        background: inBasket ? 'var(--accent-primary)' : 'var(--accent-soft)',
                        color: inBasket ? '#ffffff' : 'var(--accent-primary)',
                      }}
                    >
                      {inBasket ? '✓ Trong giỏ' : '+ Rút đề'}
                    </button>
                    {isLocal && canModifyBankQuestion(q) && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteOrRevert(q)}
                        className="inline-flex items-center gap-1 rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                        title={isOverride ? 'Khôi phục về bản gốc BankQ' : 'Xóa câu do bạn tạo'}
                        aria-label={isOverride ? 'Khôi phục bản gốc' : 'Xóa câu'}
                      >
                        {isOverride ? <RotateCcw className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 text-sm leading-relaxed">
                  <MathText text={q.stem} />
                </div>

                {q.options.length > 0 && (
                  <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
                    {q.options.slice(0, 4).map((opt, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg px-2.5 py-1.5 text-xs"
                        style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                      >
                        <strong className="mr-1">{q.type === 'TF' ? `${String.fromCharCode(97 + idx)})` : `${String.fromCharCode(65 + idx)}.`}</strong>
                        <MathText text={opt} />
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span>
                    Đáp án: <strong style={{ color: 'var(--text-primary)' }}>{q.answer || '—'}</strong>
                    {q.skillIds.length > 0 && ` · Kỹ năng: ${q.skillIds.join(', ')}`}
                  </span>
                  <span className="tbs-mono text-[10px]">Hash: {q.contentHash.slice(0, 10)}</span>
                </div>
              </div>
            );
          })
        )}
        {filtered.length > 40 && (
          <div className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Đang hiển thị 40 câu đầu trong {filtered.length} câu khớp bộ lọc — dùng ô tìm kiếm hoặc lọc theo Chương để thu hẹp.
          </div>
        )}
      </div>

      {/* MODAL: View Question Detail */}
      {subModal === 'detail' && detailQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={() => setSubModal('none')}>
          <div className="tbs-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-5 space-y-4" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Chi tiết câu hỏi">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="tbs-mono rounded px-2 py-0.5 font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
                    {detailQuestion.id}
                  </span>
                  <span className="rounded px-2 py-0.5 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>
                    Khối {detailQuestion.grade} · {detailQuestion.textbook} · {detailQuestion.type} · {detailQuestion.level}
                  </span>
                </div>
                <div className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {detailQuestion.chapter}{detailQuestion.topic ? ` · ${detailQuestion.topic}` : ''}
                </div>
              </div>
              <button type="button" onClick={() => setSubModal('none')} aria-label="Đóng"><X className="h-4 w-4" /></button>
            </div>

            <div className="rounded-xl p-4 text-sm leading-relaxed" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
              <div className="mb-1.5 text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Đề bài</div>
              <MathText text={detailQuestion.stem} />
            </div>

            {detailQuestion.options.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2 text-xs">
                {detailQuestion.options.map((opt, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const isCorrect =
                    detailQuestion.type === 'MC' && detailQuestion.answer.trim().toUpperCase() === letter;
                  return (
                    <div
                      key={idx}
                      className="rounded-xl p-3"
                      style={{
                        background: isCorrect ? 'rgba(16,185,129,0.14)' : 'var(--bg-surface-2)',
                        border: isCorrect ? '1px solid #10b981' : '1px solid var(--border-subtle)',
                      }}
                    >
                      <strong className="mr-1.5">{detailQuestion.type === 'TF' ? `${String.fromCharCode(97 + idx)})` : `${letter}.`}</strong>
                      <MathText text={opt} />
                    </div>
                  );
                })}
              </div>
            )}

            <div className="rounded-xl p-4 text-sm leading-relaxed" style={{ background: 'var(--bg-surface-2)', borderLeft: '3px solid var(--accent-primary)' }}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-bold" style={{ color: 'var(--accent-primary)' }}>
                  Đáp án: {detailQuestion.answer || '—'}
                </span>
                {detailQuestion.skillIds.length > 0 && (
                  <span style={{ color: 'var(--text-muted)' }}>Kỹ năng vá gốc: {detailQuestion.skillIds.join(', ')}</span>
                )}
              </div>
              <div className="mt-1.5 text-xs leading-relaxed">
                {detailQuestion.explain ? <MathText text={detailQuestion.explain} /> : <span style={{ color: 'var(--text-muted)' }}>Chưa có lời giải chi tiết.</span>}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(unifiedV4ToExTest(detailQuestion));
                  showToast(`Đã sao chép mã LaTeX ex_test của câu ${detailQuestion.id}!`);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                style={{ background: 'var(--bg-surface-2)' }}
              >
                <Copy className="h-3.5 w-3.5" /> Sao chép LaTeX ex_test
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(detailQuestion, true)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                >
                  <ImagePlus className="h-3.5 w-3.5" /> Thêm / Sửa ảnh
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(detailQuestion, false)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ background: 'var(--accent-primary)' }}
                >
                  <Edit3 className="h-3.5 w-3.5" /> Chỉnh sửa câu này
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Create / Edit Question + Full Image / SVG / Video Manager */}
      {subModal === 'editor' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={() => setSubModal('none')}>
          <div
            className="tbs-card max-h-[92vh] w-full max-w-3xl overflow-y-auto p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
            onPaste={(e) => void handlePasteImage(e)}
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold">
                {editingId ? <Edit3 className="h-4 w-4 text-amber-500" /> : <FilePlus2 className="h-4 w-4 text-sky-500" />}
                {editingId ? `Chỉnh sửa câu hỏi ${editingId}` : `Thêm câu hỏi mới vào Ngân hàng Khối ${grade}`}
              </h3>
              <button type="button" onClick={() => setSubModal('none')} aria-label="Đóng"><X className="h-4 w-4" /></button>
            </div>

            {/* Metadata row */}
            <div className="grid gap-2 sm:grid-cols-4 text-xs">
              <select value={formType} onChange={(e) => setFormType(e.target.value as QuestionType)} className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <option value="MC">Trắc nghiệm (MC)</option>
                <option value="TF">Đúng/Sai (TF)</option>
                <option value="SA">Trả lời ngắn (SA)</option>
                <option value="ES">Tự luận (ES)</option>
              </select>
              <select value={formLevel} onChange={(e) => setFormLevel(e.target.value as CognitiveLevel)} className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <option value="NB">Nhận biết (NB)</option>
                <option value="TH">Thông hiểu (TH)</option>
                <option value="VD">Vận dụng (VD)</option>
                <option value="VDC">Vận dụng cao (VDC)</option>
              </select>
              <select value={formTextbook} onChange={(e) => setFormTextbook(e.target.value as TextbookSeries)} className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <option value="KNTT">KNTT</option>
                <option value="CTST">CTST</option>
                <option value="CD">Cánh Diều</option>
              </select>
              <input value={formChapter} onChange={(e) => setFormChapter(e.target.value)} placeholder="Chương / Chủ đề" className="rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            </div>

            {/* Dedicated Media & Image Manager Box */}
            <div
              className="space-y-2.5 rounded-2xl p-3.5 text-xs"
              style={{
                background: editorFocusMedia ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                border: editorFocusMedia ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-bold">
                  <ImagePlus className="h-4 w-4 text-emerald-500" />
                  Thêm Ảnh · Hình vẽ SVG · Video bài giảng (hỗ trợ dán ảnh Ctrl+V trực tiếp!)
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingImg ? 'Đang xử lý...' : 'Chọn ảnh từ máy'}
                  <input type="file" accept="image/*" onChange={(e) => void handleImageFileChange(e)} className="hidden" />
                </label>
              </div>

              <div className="grid gap-2 md:grid-cols-2">
                <div className="flex gap-1.5">
                  <input
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Dán link ảnh Google Drive / R2 / URL..."
                    className="w-full rounded-xl px-3 py-1.5 outline-none"
                    style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                  />
                  <button
                    type="button"
                    onClick={handleInsertImageUrl}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 font-semibold text-white"
                    style={{ background: 'var(--accent-primary)' }}
                  >
                    <Link2 className="h-3.5 w-3.5" /> Chèn ảnh
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <input
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="Dán link YouTube bài giảng (Unlisted)..."
                    className="w-full rounded-xl px-3 py-1.5 outline-none"
                    style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                  />
                  <button
                    type="button"
                    onClick={handleInsertVideoUrl}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 font-semibold"
                    style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                  >
                    <PlayCircle className="h-3.5 w-3.5 text-rose-500" /> Nhúng Video
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <Clipboard className="h-3 w-3" /> Chèn nhanh hình SVG:
                </span>
                <button type="button" onClick={() => handleInsertQuickSvg('bbt')} className="rounded-lg px-2 py-1 text-[11px] font-semibold" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                  + Bảng biến thiên SVG
                </button>
                <button type="button" onClick={() => handleInsertQuickSvg('pyramid')} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                  <Box className="h-3 w-3" /> + Hình chóp S.ABCD
                </button>
                <button type="button" onClick={() => handleInsertQuickSvg('oxyz')} className="rounded-lg px-2 py-1 text-[11px] font-semibold" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                  + Hệ trục Oxyz
                </button>
              </div>

              {mediaNotice && (
                <div className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  {mediaNotice}
                </div>
              )}
            </div>

            {/* Visual Math Quick Bar */}
            <div className="flex flex-wrap gap-1.5">
              {MATH_QUICK_TOKENS.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => setFormStem((s) => `${s} ${t.snippet}`.trim())}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                >
                  + {t.label}
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={formStem}
              onChange={(e) => setFormStem(e.target.value)}
              placeholder="Nội dung câu hỏi (dùng $...$ cho công thức Toán; có thể bấm Ctrl+V để dán ảnh chụp màn hình trực tiếp vào đây)..."
              className="w-full rounded-xl p-3 text-sm outline-none"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />

            {formStem.trim() && (
              <div className="rounded-xl p-3.5 text-sm" style={{ background: 'var(--bg-surface-2)', border: '1px dashed var(--border-strong)' }}>
                <div className="mb-1 text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Xem trước trực tiếp (KaTeX + Hình vẽ + SVG)
                </div>
                <MathText text={formStem} />
              </div>
            )}

            {(formType === 'MC' || formType === 'TF') && (
              <div className="grid gap-2 sm:grid-cols-2 text-xs">
                {formOpts.map((val, idx) => (
                  <input
                    key={idx}
                    value={val}
                    onChange={(e) => {
                      const next: [string, string, string, string] = [...formOpts];
                      next[idx] = e.target.value;
                      setFormOpts(next);
                    }}
                    placeholder={`Phương án ${formType === 'TF' ? String.fromCharCode(97 + idx) : String.fromCharCode(65 + idx)}`}
                    className="rounded-xl px-3 py-2 outline-none"
                    style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                  />
                ))}
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-3 text-xs">
              <input value={formAnswer} onChange={(e) => setFormAnswer(e.target.value)} placeholder="Đáp án (vd: A, Đ-S-Đ-S, 12,5)" className="rounded-xl px-3 py-2 outline-none" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <input value={formTopic} onChange={(e) => setFormTopic(e.target.value)} placeholder="Bài / Dạng toán" className="sm:col-span-2 rounded-xl px-3 py-2 outline-none" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            </div>

            <textarea
              rows={3}
              value={formExplain}
              onChange={(e) => setFormExplain(e.target.value)}
              placeholder="Lời giải chi tiết (hỗ trợ KaTeX và [Video: link YouTube])..."
              className="w-full rounded-xl p-3 text-xs outline-none"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSubModal('none')} className="rounded-xl px-4 py-2 text-xs font-semibold" style={{ background: 'var(--bg-surface-2)' }}>Hủy</button>
              <button type="button" onClick={() => void handleSaveQuestion()} className="rounded-xl px-5 py-2 text-xs font-bold text-white" style={{ background: 'var(--accent-primary)' }}>
                {editingId ? 'Lưu chỉnh sửa' : 'Lưu câu hỏi mới'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Batch Import */}
      {subModal === 'import' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={() => setSubModal('none')}>
          <div className="tbs-card w-full max-w-2xl space-y-3.5 p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Nạp hàng loạt vào Ngân hàng (Chống trùng 64-bit)</h3>
              <button type="button" onClick={() => setSubModal('none')}><X className="h-4 w-4" /></button>
            </div>
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={() => setImportMode('extest')} className="rounded-lg px-3 py-1.5 font-semibold" style={{ background: importMode === 'extest' ? 'var(--accent-primary)' : 'var(--bg-surface-2)', color: importMode === 'extest' ? '#fff' : 'var(--text-secondary)' }}>LaTeX ex_test</button>
              <button type="button" onClick={() => setImportMode('word')} className="rounded-lg px-3 py-1.5 font-semibold" style={{ background: importMode === 'word' ? 'var(--accent-primary)' : 'var(--bg-surface-2)', color: importMode === 'word' ? '#fff' : 'var(--text-secondary)' }}>Văn bản Word (Câu 1... A. B. C. D.)</button>
            </div>
            <textarea
              rows={9}
              value={importRaw}
              onChange={(e) => setImportRaw(e.target.value)}
              placeholder={importMode === 'extest' ? 'Dán các khối \\begin{ex}...\\end{ex} vào đây...' : 'Dán đề từ Word: Câu 1: Tính 2+3? A. 4 B. *5 C. 6 D. 7'}
              className="tbs-mono w-full rounded-xl p-3 text-xs outline-none"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSubModal('none')} className="rounded-xl px-4 py-2 text-xs font-semibold" style={{ background: 'var(--bg-surface-2)' }}>Đóng</button>
              <button type="button" onClick={() => void handleBatchImport()} className="rounded-xl px-4 py-2 text-xs font-semibold text-white" style={{ background: 'var(--accent-primary)' }}>Phân tích &amp; Nạp ngay</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Smart Matrix Picker */}
      {subModal === 'matrix' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={() => setSubModal('none')}>
          <div className="tbs-card max-h-[85vh] w-full max-w-2xl overflow-y-auto space-y-4 p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold">
                <Layers className="h-4 w-4 text-sky-500" /> Bốc đề Thông minh theo Ma trận (Khối {grade})
              </h3>
              <button type="button" onClick={() => setSubModal('none')}><X className="h-4 w-4" /></button>
            </div>

            <div className="flex flex-wrap gap-2">
              {Object.entries(MATRIX_PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setMatrixPresetKey(key);
                    setMatrixRows(preset.rows);
                  }}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold"
                  style={{
                    background: matrixPresetKey === key ? 'var(--accent-primary)' : 'var(--bg-surface-2)',
                    color: matrixPresetKey === key ? '#fff' : 'var(--text-secondary)',
                  }}
                >
                  {preset.name}
                </button>
              ))}
            </div>

            <div className="space-y-2 text-xs">
              {matrixRows.map((row, idx) => (
                <div key={row.id} className="grid grid-cols-4 gap-2 rounded-xl p-2" style={{ background: 'var(--bg-surface-2)' }}>
                  <select
                    value={row.type}
                    onChange={(e) => setMatrixRows((prev) => prev.map((r, i) => (i === idx ? { ...r, type: e.target.value as QuestionType } : r)))}
                    className="rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface)' }}
                  >
                    <option value="MC">MC (TN)</option>
                    <option value="TF">TF (Đ/S)</option>
                    <option value="SA">SA (TLN)</option>
                    <option value="ES">ES (TL)</option>
                  </select>
                  <select
                    value={row.level}
                    onChange={(e) => setMatrixRows((prev) => prev.map((r, i) => (i === idx ? { ...r, level: e.target.value as CognitiveLevel } : r)))}
                    className="rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface)' }}
                  >
                    <option value="NB">NB</option>
                    <option value="TH">TH</option>
                    <option value="VD">VD</option>
                    <option value="VDC">VDC</option>
                  </select>
                  <input
                    value={row.chapterKeyword}
                    onChange={(e) => setMatrixRows((prev) => prev.map((r, i) => (i === idx ? { ...r, chapterKeyword: e.target.value } : r)))}
                    placeholder="Từ khóa chương..."
                    className="rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={row.count}
                    onChange={(e) => setMatrixRows((prev) => prev.map((r, i) => (i === idx ? { ...r, count: Number(e.target.value) || 0 } : r)))}
                    className="rounded-lg px-2 py-1 text-center font-bold"
                    style={{ background: 'var(--bg-surface)' }}
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSubModal('none')} className="rounded-xl px-4 py-2 text-xs font-semibold" style={{ background: 'var(--bg-surface-2)' }}>Đóng</button>
              <button type="button" onClick={handleRunMatrix} className="rounded-xl px-4 py-2 text-xs font-semibold text-white" style={{ background: 'var(--accent-primary)' }}>Bốc câu vào Giỏ Rút đề</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Shared Department Bank */}
      {subModal === 'shared' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={() => setSubModal('none')}>
          <div className="tbs-card w-full max-w-lg space-y-4 p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Kho chung Tổ Toán (Firestore /shared_banks)</h3>
              <button type="button" onClick={() => setSubModal('none')}><X className="h-4 w-4" /></button>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Mã mời được bảo mật tuyệt đối trong subcollection riêng <code className="tbs-mono">/invites/{'{code}'}</code>, không lộ ra ngoài ngay cả khi biết ID tổ.
            </p>
            <div className="space-y-2.5 text-xs">
              <input value={teamId} onChange={(e) => setTeamId(e.target.value)} placeholder="Mã Tổ chuyên môn (vd: to-toan-tbs)" className="tbs-mono w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <input value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Tên Tổ chuyên môn" className="w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <button type="button" disabled={!isAuthenticated} onClick={() => void handleCreateTeam()} className="w-full rounded-xl py-2 font-semibold text-white disabled:opacity-50" style={{ background: 'var(--accent-primary)' }}>
                Tạo Kho chung &amp; Sinh Mã mời Bí mật
              </button>
            </div>
            <div className="space-y-2 pt-2 text-xs" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Nhập mã mời bí mật (vd: TBS-XXXXXXXXXX)" className="tbs-mono w-full rounded-xl px-3 py-2" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
              <button type="button" disabled={!isAuthenticated || !joinCode.trim()} onClick={() => void handleJoinTeam()} className="w-full rounded-xl py-2 font-semibold disabled:opacity-50" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
                Tham gia Tổ chuyên môn
              </button>
            </div>
            {sharedStatus && (
              <div className="rounded-xl p-3 text-xs font-medium" style={{ background: 'var(--bg-surface-2)' }}>
                {sharedStatus}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
