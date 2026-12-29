import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  CloudUpload,
  Columns2,
  Download,
  Flag,
  ImagePlus,
  Lightbulb,
  Play,
  Printer,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { getAppBaseUrl } from '@core/assetUrl';
import { expandVietnameseMathMacros, type ParsedExQuestion } from '@core/authoring/exTestParser';
import { loadManagedExams, type ManagedExamRecord } from '@core/authoring/examCatalogStore';
import { useAuth } from '@core/auth/AuthContext';
import {
  generateRealQrDataUrl,
  publishUnifiedExamRoom,
  pullRoomSubmissionsFromRtdb,
  purgeExamRoomFromRtdb,
  stripAnswersForPublicExam,
} from '@core/exam/examRoomService';
import {
  SCORECARD_TEMPLATE_META,
  buildPrintableScorecardHtml,
  type ScorecardTemplateId,
} from '@core/exam/scorecardTemplates';
import {
  gradeObjectiveAnswers,
  round2,
  type ExamCodeAnswerKey,
  type GradedStudentRecord,
  type ScoringConfig,
} from '@core/exam/scoringEngine';
import { uploadMathImageOrLocal } from '@core/storage/imageTools';
import { MathText } from '@ui/MathText';

interface ExamRoomPanelProps {
  examTitle: string;
  initialRoomCode?: string;
  questions: ParsedExQuestion[];
  answerKey: ExamCodeAnswerKey;
  scoringConfig: ScoringConfig;
  onAddSubmissions: (records: GradedStudentRecord[]) => void;
  onSelectManagedExam?: (code: string, title: string, tex: string) => void;
}

type ReviewMode = 'combined' | 'side-by-side' | 'student-only' | 'key-only';

const QUICK_MATH_KEYS = ['−', ',', '/', '√', 'π', '^2'] as const;

export function ExamRoomPanel({
  examTitle,
  initialRoomCode,
  questions,
  answerKey,
  scoringConfig,
  onAddSubmissions,
  onSelectManagedExam,
}: ExamRoomPanelProps) {
  const { firebaseUser, profile, isAuthenticated, isFreeCandidate, isStaff } = useAuth();
  const [roomCode, setRoomCode] = useState(
    initialRoomCode?.trim() ? initialRoomCode.trim().toUpperCase() : 'T12-GK1'
  );
  const [managedExams, setManagedExams] = useState<ManagedExamRecord[]>([]);
  const [selectedCatalogCode, setSelectedCatalogCode] = useState<string>('');

  const [durationMinutes, setDurationMinutes] = useState(45);
  const [maxTabSwitches, setMaxTabSwitches] = useState(3);
  const [autoSubmitOnViolation, setAutoSubmitOnViolation] = useState(true);
  const [examMode, setExamMode] = useState<'practice' | 'exam'>('practice');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [roomUrl, setRoomUrl] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Interactive Student Exam Runner State
  const [runnerMode, setRunnerMode] = useState<'host' | 'taking' | 'result'>('host');
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('12A1');
  const [studentSbd, setStudentSbd] = useState('015');
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [flaggedQs, setFlaggedQs] = useState<number[]>([]);
  const [mcAns, setMcAns] = useState<Record<number, string>>({});
  const [tfAns, setTfAns] = useState<Record<number, [string, string, string, string]>>({});
  const [saAns, setSaAns] = useState<Record<number, string>>({});
  const [essayText, setEssayText] = useState('');
  const [essayPhotoRef, setEssayPhotoRef] = useState<string | undefined>(undefined);
  const [lastResult, setLastResult] = useState<GradedStudentRecord | null>(null);

  // v4-unified Practice Power-ups (50:50, Freeze +60s, Step Hints)
  const [fiftyFiftyUsed, setFiftyFiftyUsed] = useState(false);
  const [eliminatedChoices, setEliminatedChoices] = useState<Record<number, string[]>>({});
  const [freezeUsed, setFreezeUsed] = useState(false);
  const [freezeBannerSeconds, setFreezeBannerSeconds] = useState(0);
  const [revealedHints, setRevealedHints] = useState<number[]>([]);

  // Post-submission 4-mode review & 4-template A4 scorecard
  const [reviewMode, setReviewMode] = useState<ReviewMode>('combined');
  const [scorecardTpl, setScorecardTpl] = useState<ScorecardTemplateId>('school');

  // Load Managed Exam Catalog (v4-unified)
  useEffect(() => {
    void loadManagedExams().then((list) => {
      setManagedExams(list);
      if (initialRoomCode?.trim()) {
        const hit = list.find(
          (ex) => ex.code.toUpperCase() === initialRoomCode.trim().toUpperCase() && ex.status === 'open'
        );
        if (hit) {
          setSelectedCatalogCode(hit.code);
          setDurationMinutes(hit.durationMin);
          setExamMode(hit.examMode);
        }
      }
    });
  }, [initialRoomCode]);

  useEffect(() => {
    if (profile?.displayName && !studentName.trim()) {
      setStudentName(profile.displayName);
    }
  }, [profile?.displayName, studentName]);

  useEffect(() => {
    if (initialRoomCode && initialRoomCode.trim()) {
      setRoomCode(initialRoomCode.trim().toUpperCase());
    }
  }, [initialRoomCode]);

  // Build real QR whenever roomCode changes
  useEffect(() => {
    const url = `${getAppBaseUrl()}?room=${encodeURIComponent(roomCode.trim().toUpperCase())}`;
    setRoomUrl(url);
    generateRealQrDataUrl(url)
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [roomCode]);

  // Countdown timer during active student exam (paused briefly during Freeze effect)
  useEffect(() => {
    if (runnerMode !== 'taking') return;
    const id = window.setInterval(() => {
      setFreezeBannerSeconds((f) => {
        if (f > 0) return f - 1;
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            handleSubmitStudentExam('Hết giờ tự động nộp bài');
            return 0;
          }
          return prev - 1;
        });
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runnerMode]);

  // Real Anti-Cheat visibilitychange enforcement (strict exam mode)
  useEffect(() => {
    if (runnerMode !== 'taking' || examMode !== 'exam') return;
    const onVis = () => {
      if (document.hidden) {
        setTabSwitches((prev) => {
          const next = prev + 1;
          if (autoSubmitOnViolation && maxTabSwitches > 0 && next >= maxTabSwitches) {
            handleSubmitStudentExam(`Tự động nộp bài do chuyển tab ${next}/${maxTabSwitches} lần`);
          }
          return next;
        });
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runnerMode, examMode, autoSubmitOnViolation, maxTabSwitches]);

  const indexedByPart = useMemo(() => {
    let mcIdx = 0;
    let tfIdx = 0;
    let saIdx = 0;
    return questions.map((q) => {
      const partNum =
        q.kind === 'MC' ? ++mcIdx : q.kind === 'TF' ? ++tfIdx : q.kind === 'SA' ? ++saIdx : 0;
      return { q, partNum };
    });
  }, [questions]);

  const answeredCount = useMemo(() => {
    return indexedByPart.filter(({ q, partNum }) => {
      if (q.kind === 'MC') return Boolean(mcAns[partNum]);
      if (q.kind === 'TF') return (tfAns[partNum] ?? ['', '', '', '']).some(Boolean);
      if (q.kind === 'SA') return Boolean((saAns[partNum] ?? '').trim());
      return false;
    }).length;
  }, [indexedByPart, mcAns, tfAns, saAns]);

  const handlePickCatalogExam = (code: string) => {
    setSelectedCatalogCode(code);
    const chosen = managedExams.find((ex) => ex.code === code);
    if (!chosen) return;
    setRoomCode(chosen.code);
    setDurationMinutes(chosen.durationMin);
    setExamMode(chosen.examMode);
    onSelectManagedExam?.(chosen.code, chosen.title, chosen.tex);
    setStatusMsg({
      kind: 'ok',
      text: `Đã nạp đề "${chosen.title}" (Mã ${chosen.code} · ${chosen.questionCount} câu · ${chosen.durationMin} phút · ${chosen.examMode === 'exam' ? 'Thi Nghiêm Túc' : 'Tự Luyện'}).`,
    });
  };

  const handlePublishRtdb = async () => {
    if (!firebaseUser) {
      setStatusMsg({
        kind: 'err',
        text: 'Cần đăng nhập SSO Firebase để đăng phòng thi trực tuyến lên /exam_rooms (bảo mật). Bạn vẫn có thể xuất gói Offline .tbsexam.json hoặc Thi thử ngay bên dưới.',
      });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const { roomUrl: liveUrl } = await publishUnifiedExamRoom({
        roomCode,
        ownerUid: firebaseUser.uid,
        title: examTitle,
        durationMinutes,
        maxTabSwitches,
        autoSubmitOnViolation,
        questions,
        extraCodeKeys: [answerKey],
      });
      setRoomUrl(liveUrl);
      setStatusMsg({
        kind: 'ok',
        text: `Đã mở phòng thi ${roomCode.toUpperCase()} trên Firebase RTDB! Đáp án được khóa riêng tại /answer_key, không lộ ra thiết bị học sinh.`,
      });
    } catch (err) {
      setStatusMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Lỗi đăng phòng thi.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePullSubmissions = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const subs = await pullRoomSubmissionsFromRtdb(roomCode);
      if (subs.length === 0) {
        setStatusMsg({ kind: 'ok', text: `Chưa có bài nộp trực tuyến mới trong phòng ${roomCode}.` });
      } else {
        onAddSubmissions(subs);
        setStatusMsg({ kind: 'ok', text: `Đã đồng bộ ${subs.length} bài nộp từ phòng ${roomCode} vào Sổ điểm!` });
      }
    } catch (err) {
      setStatusMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Không thể kéo bài nộp.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePurgeRoom = async () => {
    setBusy(true);
    try {
      await purgeExamRoomFromRtdb(roomCode);
      setStatusMsg({ kind: 'ok', text: `Đã đóng và dọn sạch phòng ${roomCode} khỏi RTDB để tiết kiệm dung lượng.` });
    } catch (err) {
      setStatusMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Không thể dọn phòng thi.' });
    } finally {
      setBusy(false);
    }
  };

  const handleExportOfflineExam = () => {
    const pkg = stripAnswersForPublicExam(questions, {
      roomCode: roomCode.trim().toUpperCase(),
      title: examTitle,
      durationMinutes,
      maxTabSwitches,
      autoSubmitOnViolation,
    });
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${roomCode.trim().toUpperCase()}.tbsexam.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ kind: 'ok', text: 'Đã xuất gói đề Offline (.tbsexam.json) đã lược sạch đáp án!' });
  };

  const handleImportOfflineReceipts = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const imported: GradedStudentRecord[] = [];
    for (const f of files) {
      try {
        const parsed = JSON.parse(await f.text()) as GradedStudentRecord;
        if (parsed && parsed.name && typeof parsed.total === 'number') {
          imported.push({ ...parsed, source: 'offline-json' });
        }
      } catch {
        // skip invalid
      }
    }
    if (imported.length > 0) {
      onAddSubmissions(imported);
      setStatusMsg({ kind: 'ok', text: `Đã nạp ${imported.length} biên lai nộp bài (.tbsres.json) vào Sổ điểm!` });
    }
    e.target.value = '';
  };

  const handleStartStudentExam = () => {
    if (!studentName.trim()) {
      setStatusMsg({ kind: 'err', text: 'Vui lòng nhập Họ và tên học sinh trước khi vào thi.' });
      return;
    }
    setStatusMsg(null);
    setMcAns({});
    setTfAns({});
    setSaAns({});
    setEssayText('');
    setEssayPhotoRef(undefined);
    setFlaggedQs([]);
    setTabSwitches(0);
    setFiftyFiftyUsed(false);
    setEliminatedChoices({});
    setFreezeUsed(false);
    setFreezeBannerSeconds(0);
    setRevealedHints([]);
    setReviewMode('combined');
    setSecondsLeft(durationMinutes * 60);
    setRunnerMode('taking');
  };

  const handleUseFiftyFifty = (q: ParsedExQuestion) => {
    if (fiftyFiftyUsed || q.kind !== 'MC') return;
    const wrongLabels = q.choices.filter((c) => !c.isTrue).map((c) => c.label);
    const toEliminate = wrongLabels.slice(0, 2);
    setEliminatedChoices((prev) => ({ ...prev, [q.index]: toEliminate }));
    setFiftyFiftyUsed(true);
  };

  const handleUseFreeze = () => {
    if (freezeUsed) return;
    setFreezeUsed(true);
    setSecondsLeft((prev) => prev + 60);
    setFreezeBannerSeconds(10);
  };

  const handleUploadEssayPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await uploadMathImageOrLocal(file, `essay-${studentSbd}-${Date.now()}.jpg`);
    setEssayPhotoRef(res.ref);
    e.target.value = '';
  };

  const handleSubmitStudentExam = (autoReason?: string) => {
    const tfJoined: Record<number, string> = {};
    Object.entries(tfAns).forEach(([k, arr]) => {
      tfJoined[Number(k)] = arr.map((x) => x || '-').join('');
    });

    const graded = gradeObjectiveAnswers({
      mcAnswers: mcAns,
      tfAnswers: tfJoined,
      saAnswers: saAns,
      key: answerKey,
      config: scoringConfig,
    });

    const hasEssay = Boolean(essayText.trim() || essayPhotoRef);
    const maxPts = Math.max(graded.maxObjectivePoints, 0.25);
    const total = round2(graded.p1 + graded.p2 + graded.p3);
    const flags: string[] = [];
    if (examMode === 'practice') flags.push('Chế độ Tự Luyện');
    if (tabSwitches > 0) flags.push(`Chuyển tab ${tabSwitches} lần`);
    if (autoReason) flags.push(autoReason);
    if (hasEssay) flags.push('Có bài tự luận chờ GV chấm');

    const record: GradedStudentRecord = {
      id: `online_${Date.now()}`,
      sbd: studentSbd.trim() || '000',
      name: studentName.trim() || 'Học sinh',
      className: studentClass.trim() || '12A1',
      examCode: roomCode || answerKey.code,
      status: 'graded',
      source: 'online',
      p1: graded.p1,
      p2: graded.p2,
      p3: graded.p3,
      p4: 0,
      total,
      maxPoints: maxPts,
      confidence: 1,
      flags,
      wrongP1: graded.wrongP1,
      wrongP2: graded.wrongP2,
      wrongP3: graded.wrongP3,
      essayVerdicts: [],
      tabSwitchCount: tabSwitches,
      imageRef: essayPhotoRef,
      note: essayText.trim() ? `Tự luận: ${essayText.trim().slice(0, 120)}` : autoReason || 'Nộp trực tuyến',
      submittedAt: Date.now(),
    };

    setLastResult(record);
    // Thí sinh tự do (chưa đăng nhập) chỉ xem điểm & lời giải tại chỗ, KHÔNG lưu vào Sổ điểm / Cloud
    if (isAuthenticated) {
      onAddSubmissions([record]);
    }
    setRunnerMode('result');
  };

  const handlePrintScorecard = () => {
    if (!lastResult) return;
    const html = buildPrintableScorecardHtml(lastResult, examTitle, scorecardTpl);
    const win = window.open('', '_blank', 'width=860,height=920');
    if (win) {
      win.document.write(html);
      win.document.close();
      win.focus();
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ===================== ACTIVE STUDENT EXAM RUNNER =====================
  if (runnerMode === 'taking') {
    const isStrict = examMode === 'exam';
    const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

    return (
      <div
        className="space-y-4"
        onContextMenu={(e) => {
          if (isStrict) e.preventDefault();
        }}
        onCopy={(e) => {
          if (isStrict) e.preventDefault();
        }}
      >
        {/* Sticky Student Exam Header */}
        <div className="tbs-card sticky top-16 z-20 space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-extrabold">{examTitle}</span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold"
                  style={{
                    background: isStrict ? 'rgba(239,68,68,0.14)' : 'rgba(16,185,129,0.14)',
                    color: isStrict ? '#dc2626' : '#059669',
                  }}
                >
                  {isStrict ? '🔒 Thi Nghiêm Túc (Chống gian lận)' : '✨ Tự Luyện (Có Trợ giúp)'}
                </span>
              </div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Thí sinh: <strong>{studentName}</strong> · Lớp {studentClass} · SBD {studentSbd} · Mã đề {roomCode} · Đã làm{' '}
                <strong>
                  {answeredCount}/{questions.length}
                </strong>{' '}
                câu ({progressPct}%)
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isStrict && (
                <button
                  type="button"
                  disabled={freezeUsed}
                  onClick={handleUseFreeze}
                  className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-45"
                  style={{ background: 'rgba(14,165,233,0.15)', color: '#0284c7' }}
                  title="Cộng thêm 60 giây & đóng băng đồng hồ (1 lần/đề)"
                >
                  <Snowflake className="h-3.5 w-3.5" />
                  {freezeBannerSeconds > 0
                    ? `Đang đóng băng (${freezeBannerSeconds}s)`
                    : freezeUsed
                      ? 'Đã dùng Đóng băng'
                      : 'Đóng băng +60s'}
                </button>
              )}

              {isStrict && tabSwitches > 0 && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                  <ShieldAlert className="h-4 w-4" />
                  Chuyển tab: {tabSwitches}/{maxTabSwitches}
                </span>
              )}

              <span
                className="tbs-mono inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-extrabold"
                style={{
                  background:
                    freezeBannerSeconds > 0
                      ? 'rgba(14,165,233,0.18)'
                      : secondsLeft < 300
                        ? 'rgba(239,68,68,0.16)'
                        : 'var(--accent-soft)',
                  color:
                    freezeBannerSeconds > 0
                      ? '#0284c7'
                      : secondsLeft < 300
                        ? '#dc2626'
                        : 'var(--accent-primary)',
                }}
              >
                <Clock className="h-4 w-4" />
                {formatTimer(secondsLeft)}
              </span>

              <button
                type="button"
                onClick={() => handleSubmitStudentExam()}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Nộp bài ngay
              </button>
            </div>
          </div>

          {/* Progress Bar & Quick Question Map */}
          <div className="space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-surface-2)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%`, background: 'var(--accent-primary)' }}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {indexedByPart.map(({ q, partNum }) => {
                const isDone =
                  q.kind === 'MC'
                    ? Boolean(mcAns[partNum])
                    : q.kind === 'TF'
                      ? (tfAns[partNum] ?? ['', '', '', '']).some(Boolean)
                      : q.kind === 'SA'
                        ? Boolean((saAns[partNum] ?? '').trim())
                        : false;
                const isFlag = flaggedQs.includes(q.index);
                return (
                  <a
                    key={q.index}
                    href={`#exam-q-${q.index}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-extrabold transition"
                    style={{
                      background: isFlag
                        ? 'rgba(245,158,11,0.22)'
                        : isDone
                          ? 'rgba(16,185,129,0.2)'
                          : 'var(--bg-surface-2)',
                      color: isFlag ? '#b45309' : isDone ? '#059669' : 'var(--text-muted)',
                      border: isFlag ? '1px solid #f59e0b' : '1px solid var(--border-subtle)',
                    }}
                  >
                    {q.index}
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Questions List */}
        <div className="space-y-3 select-none">
          {indexedByPart.map(({ q, partNum }) => {
            const flagged = flaggedQs.includes(q.index);
            const eliminated = eliminatedChoices[q.index] ?? [];
            const hintOpen = revealedHints.includes(q.index);
            const hintSnippet =
              (q.solution ? q.solution.split(/(?<=[.!?\n])\s+/)[0]?.slice(0, 180) : undefined) ||
              'Kiểm tra lại công thức cơ bản và điều kiện xác định của bài toán.';

            return (
              <div key={q.index} id={`exam-q-${q.index}`} className="tbs-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                    Câu {q.index} (
                    {q.kind === 'MC'
                      ? 'Phần I · Trắc nghiệm'
                      : q.kind === 'TF'
                        ? 'Phần II · Đúng/Sai'
                        : q.kind === 'SA'
                          ? 'Phần III · Trả lời ngắn'
                          : 'Tự luận'}
                    )
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isStrict && q.kind === 'MC' && (
                      <button
                        type="button"
                        disabled={fiftyFiftyUsed && eliminated.length === 0}
                        onClick={() => handleUseFiftyFifty(q)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold disabled:opacity-40"
                        style={{ background: 'rgba(139,92,246,0.15)', color: '#7c3aed' }}
                      >
                        <Sparkles className="h-3 w-3" /> {eliminated.length > 0 ? 'Đã lọc 50:50' : 'Trợ giúp 50:50'}
                      </button>
                    )}

                    {!isStrict && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedHints((prev) =>
                            prev.includes(q.index) ? prev.filter((x) => x !== q.index) : [...prev, q.index]
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold"
                        style={{ background: 'rgba(245,158,11,0.16)', color: '#b45309' }}
                      >
                        <Lightbulb className="h-3 w-3" /> {hintOpen ? 'Ẩn gợi ý' : 'Gợi ý bậc 1'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setFlaggedQs((prev) =>
                          prev.includes(q.index) ? prev.filter((x) => x !== q.index) : [...prev, q.index]
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold"
                      style={{
                        background: flagged ? 'rgba(245,158,11,0.2)' : 'var(--bg-surface-2)',
                        color: flagged ? '#d97706' : 'var(--text-muted)',
                      }}
                    >
                      <Flag className="h-3 w-3" /> {flagged ? 'Đã gắn cờ' : 'Xem lại'}
                    </button>
                  </div>
                </div>

                <div className="mt-2 text-sm leading-relaxed">
                  <MathText text={expandVietnameseMathMacros(q.stem)} />
                </div>

                {hintOpen && !isStrict && (
                  <div className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-900 dark:text-amber-200">
                    <strong className="mr-1">💡 Gợi ý hướng giải:</strong>
                    <MathText text={expandVietnameseMathMacros(hintSnippet)} />
                  </div>
                )}

                {q.kind === 'MC' && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.choices.map((c) => {
                      const chosen = mcAns[partNum] === c.label;
                      const isElim = eliminated.includes(c.label);
                      return (
                        <button
                          key={c.label}
                          type="button"
                          disabled={isElim}
                          onClick={() => setMcAns((prev) => ({ ...prev, [partNum]: c.label }))}
                          className="rounded-xl p-3 text-left text-xs transition disabled:line-through disabled:opacity-35"
                          style={{
                            background: chosen ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                            border: chosen ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                          }}
                        >
                          <strong className="mr-1.5">{c.label}.</strong>
                          <MathText text={expandVietnameseMathMacros(c.text)} />
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.kind === 'TF' && (
                  <div className="mt-3 space-y-2">
                    {q.choices.map((c, idx) => {
                      const cur = tfAns[partNum] ?? ['', '', '', ''];
                      const val = cur[idx] ?? '';
                      return (
                        <div
                          key={c.label}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-2.5 text-xs"
                          style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                        >
                          <div>
                            <strong className="mr-1.5">{c.label})</strong>
                            <MathText text={expandVietnameseMathMacros(c.text)} />
                          </div>
                          <div className="flex gap-1.5">
                            {(['Đ', 'S'] as const).map((flag) => (
                              <button
                                key={flag}
                                type="button"
                                onClick={() => {
                                  const next: [string, string, string, string] = [...cur];
                                  next[idx] = flag;
                                  setTfAns((prev) => ({ ...prev, [partNum]: next }));
                                }}
                                className="rounded-lg px-3 py-1 font-bold"
                                style={{
                                  background: val === flag ? 'var(--accent-primary)' : 'var(--bg-surface)',
                                  color: val === flag ? '#fff' : 'var(--text-secondary)',
                                }}
                              >
                                {flag === 'Đ' ? 'Đúng' : 'Sai'}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.kind === 'SA' && (
                  <div className="mt-3 space-y-2">
                    <input
                      value={saAns[partNum] ?? ''}
                      onChange={(e) => setSaAns((prev) => ({ ...prev, [partNum]: e.target.value }))}
                      placeholder="Nhập đáp số ngắn (vd: 8 hoặc 12,5 hoặc -3/2)..."
                      className="tbs-mono w-full max-w-xs rounded-xl px-3 py-2 text-sm outline-none"
                      style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-strong)' }}
                    />
                    {/* Bàn phím ký hiệu toán học nhanh chuẩn v4-unified */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Ký hiệu nhanh:
                      </span>
                      {QUICK_MATH_KEYS.map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() =>
                            setSaAns((prev) => ({
                              ...prev,
                              [partNum]: `${prev[partNum] ?? ''}${sym === '−' ? '-' : sym}`,
                            }))
                          }
                          className="tbs-mono rounded-lg px-2.5 py-1 text-xs font-extrabold transition hover:opacity-80"
                          style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                        >
                          {sym}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setSaAns((prev) => ({
                            ...prev,
                            [partNum]: (prev[partNum] ?? '').slice(0, -1),
                          }))
                        }
                        className="rounded-lg px-2.5 py-1 text-xs font-bold text-rose-600"
                        style={{ background: 'rgba(239,68,68,0.1)' }}
                      >
                        ⌫ Xóa
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Optional Essay Response & Photo Upload */}
          <div className="tbs-card space-y-3 p-4">
            <div className="text-xs font-bold">Phần IV · Bài làm Tự luận (Gõ lời giải hoặc Chụp ảnh giấy làm bài)</div>
            <textarea
              rows={3}
              value={essayText}
              onChange={(e) => setEssayText(e.target.value)}
              placeholder="Gõ tóm tắt lời giải tự luận (nếu có)..."
              className="w-full rounded-xl p-3 text-xs outline-none"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <label
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
              >
                <ImagePlus className="h-4 w-4" /> Đính kèm ảnh chụp bài tự luận
                <input type="file" accept="image/*" onChange={(e) => void handleUploadEssayPhoto(e)} className="hidden" />
              </label>
              {essayPhotoRef && (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  ✓ Đã nén &amp; đính kèm ảnh bài làm
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===================== POST-SUBMISSION RESULT + 4-MODE REVIEW + A4 SCORECARD =====================
  if (runnerMode === 'result' && lastResult) {
    return (
      <div className="space-y-5">
        <div className="tbs-card mx-auto max-w-3xl space-y-4 p-6 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h2 className="text-xl font-extrabold">
            {isFreeCandidate
              ? 'Hoàn thành bài thi (Chế độ Thí sinh tự do)!'
              : 'Đã nộp bài & Ghi nhận vào Sổ điểm!'}
          </h2>
          {isFreeCandidate && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/12 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
              🎯 Bạn đang làm bài ở chế độ <strong>Thí sinh tự do (chưa đăng nhập)</strong>. Điểm số và lời giải chi tiết chỉ hiển thị tạm thời, <strong>KHÔNG lưu</strong> vào Sổ điểm hay Hồ sơ 360°. Hãy đăng nhập tài khoản Học sinh để lưu kết quả cho các lần thi sau.
            </div>
          )}
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {lastResult.name} ({lastResult.className} · SBD {lastResult.sbd} · Mã đề {lastResult.examCode})
          </div>
          <div className="text-4xl font-black" style={{ color: 'var(--accent-primary)' }}>
            {lastResult.total} / {lastResult.maxPoints} đ
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
              P.I (Trắc nghiệm): <strong>{lastResult.p1}</strong>
            </div>
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
              P.II (Đúng/Sai): <strong>{lastResult.p2}</strong>
            </div>
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
              P.III (Trả lời ngắn): <strong>{lastResult.p3}</strong>
            </div>
          </div>
          {lastResult.flags.length > 0 && (
            <div className="rounded-xl bg-amber-500/15 p-3 text-xs text-amber-700 dark:text-amber-300">
              Lưu ý: {lastResult.flags.join(' · ')}
            </div>
          )}

          {/* Print A4 Scorecard (4 templates) + Download Receipt */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <select
              value={scorecardTpl}
              onChange={(e) => setScorecardTpl(e.target.value as ScorecardTemplateId)}
              className="rounded-xl border px-3 py-2 text-xs font-bold"
              style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
            >
              {(Object.keys(SCORECARD_TEMPLATE_META) as ScorecardTemplateId[]).map((tpl) => (
                <option key={tpl} value={tpl}>
                  Mẫu A4: {SCORECARD_TEMPLATE_META[tpl].label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handlePrintScorecard}
              className="tbs-btn-gold inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <Printer className="h-3.5 w-3.5" /> In Phiếu Điểm A4
            </button>

            <button
              type="button"
              onClick={() => {
                const blob = new Blob([JSON.stringify(lastResult, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `BienLai_${lastResult.sbd}_${lastResult.name.replace(/\s+/g, '_')}.tbsres.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              <Download className="h-3.5 w-3.5" /> Tải biên lai (.tbsres.json)
            </button>

            <button
              type="button"
              onClick={() => setRunnerMode('host')}
              className="tbs-btn-primary px-4 py-2 text-xs"
            >
              Quay lại Phòng thi
            </button>
          </div>
        </div>

        {/* 4-MODE ANSWER COMPARISON & SOLUTION REVIEW (v4-unified) */}
        <section className="tbs-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <h3 className="text-base font-extrabold">Đối Chiếu Bài Làm &amp; Lời Giải Chi Tiết (4 Chế Độ Xem)</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                So sánh trực tiếp đáp án học sinh với đáp án chuẩn &amp; lời giải KaTeX từng câu
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'combined', label: 'Tổng hợp', Icon: BookOpen },
                  { id: 'side-by-side', label: 'Song song 2 cột', Icon: Columns2 },
                  { id: 'student-only', label: 'Bài làm HS', Icon: CheckCircle2 },
                  { id: 'key-only', label: 'Đáp án chuẩn', Icon: ShieldCheck },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setReviewMode(id)}
                  className={`tbs-pill-btn inline-flex items-center gap-1.5 text-xs ${reviewMode === id ? 'is-active' : ''}`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {indexedByPart.map(({ q, partNum }) => {
              const studentVal =
                q.kind === 'MC'
                  ? mcAns[partNum] || '(Chưa chọn)'
                  : q.kind === 'TF'
                    ? (tfAns[partNum] ?? ['-', '-', '-', '-']).map((x) => x || '-').join('')
                    : q.kind === 'SA'
                      ? (saAns[partNum] ?? '').trim() || '(Trống)'
                      : essayText.trim() || '(Chưa nhập)';

              const officialVal =
                q.kind === 'MC'
                  ? answerKey.p1Mc[partNum - 1] || q.choices.find((c) => c.isTrue)?.label || '—'
                  : q.kind === 'TF'
                    ? answerKey.p2Tf[partNum - 1] || q.choices.map((c) => (c.isTrue ? 'Đ' : 'S')).join('')
                    : q.kind === 'SA'
                      ? answerKey.p3Sa[partNum - 1] || q.shortAns || '—'
                      : 'Tự luận';

              const isCorrect =
                q.kind === 'MC'
                  ? studentVal.toUpperCase() === officialVal.toUpperCase()
                  : q.kind === 'TF'
                    ? studentVal === officialVal
                    : q.kind === 'SA'
                      ? studentVal.replace(',', '.').trim() === officialVal.replace(',', '.').trim()
                      : true;

              const studentBlock = (
                <div
                  className="rounded-xl p-3 text-xs"
                  style={{
                    background: isCorrect ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.09)',
                    border: `1px solid ${isCorrect ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.35)'}`,
                  }}
                >
                  <div className="mb-1 flex items-center gap-1.5 font-extrabold">
                    {isCorrect ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-rose-600" />
                    )}
                    <span>Bài làm của học sinh:</span>
                    <span className="tbs-mono rounded bg-white/70 px-1.5 py-0.5 text-slate-900 dark:bg-slate-900/60 dark:text-white">
                      {studentVal}
                    </span>
                  </div>
                </div>
              );

              const keyBlock = (
                <div
                  className="space-y-1.5 rounded-xl p-3 text-xs"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="font-extrabold text-emerald-700 dark:text-emerald-400">
                    Đáp án chuẩn: <span className="tbs-mono">{officialVal}</span>
                  </div>
                  {q.solution && (
                    <div className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      <strong>Lời giải: </strong>
                      <MathText text={expandVietnameseMathMacros(q.solution)} />
                    </div>
                  )}
                </div>
              );

              return (
                <div
                  key={q.index}
                  className="rounded-2xl border p-4"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                      Câu {q.index} ({q.kind})
                    </span>
                    <span className={`font-bold ${isCorrect ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {isCorrect ? '✓ Chính xác' : '✕ Cần xem lại'}
                    </span>
                  </div>
                  <div className="mb-3 text-sm">
                    <MathText text={expandVietnameseMathMacros(q.stem)} />
                  </div>

                  {reviewMode === 'combined' && (
                    <div className="space-y-2">
                      {studentBlock}
                      {keyBlock}
                    </div>
                  )}
                  {reviewMode === 'side-by-side' && (
                    <div className="grid gap-3 md:grid-cols-2">
                      {studentBlock}
                      {keyBlock}
                    </div>
                  )}
                  {reviewMode === 'student-only' && studentBlock}
                  {reviewMode === 'key-only' && keyBlock}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ===================== HOST & STUDENT LAUNCHER VIEW =====================
  return (
    <div className={isStaff ? 'grid gap-4 lg:grid-cols-5' : 'mx-auto max-w-2xl'}>
      {/* Left: Teacher Room Publisher + Real Scannable QR (ONLY for authorized staff) */}
      {isStaff && (
      <div className="tbs-card space-y-4 p-5 lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Tổ chức Phòng thi Trực tuyến &amp; Ngoại tuyến (1 Schema v4)</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Tách biệt hoàn toàn <code className="tbs-mono">/public_exam</code> (không đáp án) và{' '}
              <code className="tbs-mono">/answer_key</code> (chỉ giáo viên đọc) trên RTDB <code className="tbs-mono">tpn123-cb59c</code>.
            </p>
          </div>
        </div>

        <div className="grid gap-3 text-xs sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-semibold">Mã phòng thi</label>
            <input
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              className="tbs-mono w-full rounded-xl px-3 py-2 font-bold"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Thời gian (phút)</label>
            <input
              type="number"
              min={5}
              max={180}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value) || 45)}
              className="w-full rounded-xl px-3 py-2"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Giới hạn chuyển tab</label>
            <input
              type="number"
              min={0}
              max={10}
              value={maxTabSwitches}
              onChange={(e) => setMaxTabSwitches(Number(e.target.value) || 0)}
              className="w-full rounded-xl px-3 py-2"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={autoSubmitOnViolation}
            onChange={(e) => setAutoSubmitOnViolation(e.target.checked)}
          />
          <span>Thực thi chống gian lận (Thi Nghiêm Túc): Tự động khóa &amp; nộp bài khi vượt quá số lần chuyển tab</span>
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || questions.length === 0}
            onClick={() => void handlePublishRtdb()}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
            style={{ background: 'var(--accent-primary)' }}
          >
            <CloudUpload className="h-4 w-4" /> Mở phòng Firebase RTDB
          </button>
          <button
            type="button"
            disabled={busy || !isAuthenticated}
            onClick={() => void handlePullSubmissions()}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-50"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Kéo bài nộp RTDB
          </button>
          <button
            type="button"
            onClick={handleExportOfflineExam}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            <Download className="h-3.5 w-3.5" /> Xuất đề Offline (.tbsexam.json)
          </button>
          <label
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          >
            <Upload className="h-3.5 w-3.5" /> Nhập biên lai (.tbsres.json)
            <input type="file" multiple accept=".json" onChange={(e) => void handleImportOfflineReceipts(e)} className="hidden" />
          </label>
          <button
            type="button"
            disabled={busy || !isAuthenticated}
            onClick={() => void handlePurgeRoom()}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-500 disabled:opacity-40"
            style={{ background: 'rgba(239,68,68,0.1)' }}
            title="Xóa phòng khỏi RTDB sau khi đã lưu kết quả để tiết kiệm hạn mức"
          >
            <Trash2 className="h-3.5 w-3.5" /> Dọn RTDB
          </button>
        </div>

        {statusMsg && (
          <div
            className={`flex items-start gap-2 rounded-xl p-3 text-xs font-medium ${
              statusMsg.kind === 'ok'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            {statusMsg.kind === 'ok' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Real Scannable QR Code Card */}
        <div
          className="flex flex-col items-center gap-4 rounded-2xl p-4 sm:flex-row"
          style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
        >
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR phòng thi ${roomCode}`} className="h-36 w-36 rounded-xl bg-white p-2 shadow-sm" />
          ) : (
            <div className="flex h-36 w-36 items-center justify-center rounded-xl bg-white text-slate-400">
              <QrCode className="h-10 w-10" />
            </div>
          )}
          <div className="space-y-1.5 text-xs">
            <div className="font-bold">Mã QR Quét Thật 100% (Thư viện `qrcode`)</div>
            <div className="tbs-mono break-all rounded-lg px-2.5 py-1.5 text-[11px]" style={{ background: 'var(--bg-surface)' }}>
              {roomUrl}
            </div>
            <p style={{ color: 'var(--text-muted)' }}>
              Học sinh quét mã QR bằng điện thoại để vào thẳng phòng thi <strong>{roomCode}</strong> ({questions.length} câu hỏi).
            </p>
          </div>
        </div>
      </div>
      )}

      {/* Right: Direct Interactive Student Exam Launcher (v4-unified parity) */}
      <div className={`tbs-card space-y-4 p-5 ${isStaff ? 'lg:col-span-2' : ''}`}>
        <div>
          <h3 className="text-base font-extrabold">Phần Thi của Học Sinh (Tự Luyện &amp; Thi Nghiêm Túc)</h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            Chọn đề từ Kho Đề Đã Xuất Bản hoặc làm ngay đề đang nạp: <strong>{examTitle}</strong> ({questions.length} câu).
          </p>
          {isFreeCandidate ? (
            <div className="mt-2.5 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3 py-2 text-[11.5px] font-semibold text-amber-800 dark:text-amber-200">
              🎯 <strong>Chế độ Thí sinh tự do (chưa đăng nhập):</strong> Bạn có thể làm bài và xem điểm ngay, nhưng kết quả <strong>không được lưu</strong>. Đăng nhập tài khoản để lưu điểm và bảng thành tích.
            </div>
          ) : (
            <div className="mt-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-300">
              ✅ Đã đăng nhập — Kết quả bài thi sẽ được lưu tự động vào Sổ điểm.
            </div>
          )}
        </div>

        <div className="space-y-2.5 text-xs">
          {/* Published Exam Catalog Selector */}
          {managedExams.length > 0 && (
            <div>
              <label className="mb-1 block font-bold">Chọn đề từ Kho Đề Đã Xuất Bản</label>
              <select
                value={selectedCatalogCode}
                onChange={(e) => handlePickCatalogExam(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 font-semibold outline-none"
                style={{ background: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
              >
                <option value="">-- Đề đang nạp từ Studio ({examTitle}) --</option>
                {managedExams
                  .filter((ex) => ex.status === 'open')
                  .map((ex) => (
                    <option key={ex.code} value={ex.code}>
                      [{ex.code}] {ex.title} ({ex.questionCount} câu · {ex.durationMin}p ·{' '}
                      {ex.examMode === 'exam' ? 'Thi Nghiêm Túc' : 'Tự Luyện'})
                    </option>
                  ))}
              </select>
            </div>
          )}

          {/* Exam Mode Selector: Tự Luyện vs Thi Nghiêm Túc */}
          <div>
            <label className="mb-1 block font-bold">Chế độ làm bài</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setExamMode('practice')}
                className="rounded-xl border px-3 py-2 text-left transition"
                style={{
                  background: examMode === 'practice' ? 'rgba(16,185,129,0.14)' : 'var(--bg-surface-2)',
                  borderColor: examMode === 'practice' ? '#10b981' : 'var(--border-subtle)',
                }}
              >
                <div className="font-extrabold text-emerald-700 dark:text-emerald-400">✨ Tự Luyện</div>
                <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                  Có 50:50, Đóng băng +60s, Gợi ý
                </div>
              </button>
              <button
                type="button"
                onClick={() => setExamMode('exam')}
                className="rounded-xl border px-3 py-2 text-left transition"
                style={{
                  background: examMode === 'exam' ? 'rgba(239,68,68,0.12)' : 'var(--bg-surface-2)',
                  borderColor: examMode === 'exam' ? '#ef4444' : 'var(--border-subtle)',
                }}
              >
                <div className="font-extrabold text-rose-700 dark:text-rose-400">🔒 Thi Nghiêm Túc</div>
                <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                  Chặn chuột phải, Đếm rời tab
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold">Họ và tên học sinh</label>
            <input
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Nguyễn Hoàng Minh"
              className="w-full rounded-xl px-3 py-2 outline-none"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-semibold">Lớp</label>
              <input
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Số báo danh (SBD)</label>
              <input
                value={studentSbd}
                onChange={(e) => setStudentSbd(e.target.value)}
                className="tbs-mono w-full rounded-xl px-3 py-2 outline-none"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={questions.length === 0}
            onClick={handleStartStudentExam}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Play className="h-4 w-4" /> Bắt đầu Làm bài ({durationMinutes} phút)
          </button>
        </div>
      </div>
    </div>
  );
}
