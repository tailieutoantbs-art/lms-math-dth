import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Lightbulb,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  ThumbsUp,
} from 'lucide-react';
import {
  loadCommunityQa,
  saveCommunityQa,
  type CommunityAnswer,
  type CommunityQaPost,
} from '@core/community/communityStore';
import { useAuth } from '@core/auth/AuthContext';
import { MathText } from '@ui/MathText';

const MATH_KEYPAD = [
  { label: 'Phân số', code: '$\\dfrac{a}{b}$' },
  { label: 'Căn bậc 2', code: '$\\sqrt{x}$' },
  { label: 'Tích phân', code: '$\\int_a^b f(x)\\,\\mathrm{d}x$' },
  { label: 'Vectơ', code: '$\\vec{u}$' },
  { label: 'Giới hạn', code: '$\\lim_{x \\to 0}$' },
  { label: 'Tổ hợp', code: '$C_n^k$' },
];

export function MathQaForumPanel() {
  const { profile, isAuthenticated, isStaff, effectiveRole } = useAuth();
  const canVerify = isAuthenticated && isStaff && (effectiveRole === 'super_admin' || effectiveRole === 'dept_head' || effectiveRole === 'teacher');

  const [posts, setPosts] = useState<CommunityQaPost[]>([]);
  const [selectedId, setSelectedId] = useState<string>('qa_001');
  const [showAskForm, setShowAskForm] = useState(false);

  // Ask form
  const [askTitle, setAskTitle] = useState('');
  const [askGrade, setAskGrade] = useState(12);
  const [askTopic, setAskTopic] = useState('Hình học Oxyz');
  const [askBody, setAskBody] = useState('');

  // Reply form
  const [replyText, setReplyText] = useState('');
  const [replyHint, setReplyHint] = useState('');
  const [revealedAnsIds, setRevealedAnsIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    void loadCommunityQa().then((list) => {
      setPosts(list);
      if (list[0]) setSelectedId(list[0].id);
    });
  }, []);

  const activePost = posts.find((p) => p.id === selectedId) ?? posts[0] ?? null;

  const commitPosts = async (next: CommunityQaPost[]) => {
    setPosts(next);
    await saveCommunityQa(next);
  };

  const handleCreatePost = async () => {
    if (!isAuthenticated || !askTitle.trim() || !askBody.trim()) return;
    const created: CommunityQaPost = {
      id: `qa_${Date.now()}`,
      title: askTitle.trim(),
      body: askBody.trim(),
      grade: askGrade,
      topic: askTopic.trim() || 'Toán học',
      authorName: profile?.displayName || 'Học sinh TBS',
      upvotes: 1,
      solved: false,
      answers: [],
      createdAt: Date.now(),
    };
    await commitPosts([created, ...posts]);
    setSelectedId(created.id);
    setAskTitle('');
    setAskBody('');
    setShowAskForm(false);
  };

  const handleAddAnswer = async () => {
    if (!isAuthenticated || !activePost || !replyText.trim()) return;
    const ans: CommunityAnswer = {
      id: `ans_${Date.now()}`,
      authorName: profile?.displayName || (canVerify ? 'Giáo viên TBS' : 'Thành viên Cộng đồng'),
      authorRole: canVerify ? 'teacher' : 'student',
      content: replyText.trim(),
      socraticHint: replyHint.trim() || undefined,
      upvotes: 1,
      teacherVerified: canVerify,
      createdAt: Date.now(),
    };
    const next = posts.map((p) =>
      p.id === activePost.id
        ? { ...p, solved: p.solved || canVerify, answers: [...p.answers, ans] }
        : p
    );
    await commitPosts(next);
    setReplyText('');
    setReplyHint('');
  };

  const handleToggleVerify = async (postId: string, ansId: string) => {
    if (!canVerify) return;
    const next = posts.map((p) => {
      if (p.id !== postId) return p;
      const answers = p.answers.map((a) =>
        a.id === ansId ? { ...a, teacherVerified: !a.teacherVerified } : a
      );
      return { ...p, solved: answers.some((a) => a.teacherVerified), answers };
    });
    await commitPosts(next);
  };

  const handleUpvotePost = async (postId: string) => {
    const next = posts.map((p) => (p.id === postId ? { ...p, upvotes: p.upvotes + 1 } : p));
    await commitPosts(next);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12 text-xs">
      {/* Left Thread List */}
      <div className="space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">Chủ đề Hỏi–Đáp Toán học ({posts.length})</h3>
          <button
            type="button"
            disabled={!isAuthenticated}
            onClick={() => setShowAskForm((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
            style={{ background: 'var(--accent-primary)' }}
            title={isAuthenticated ? 'Đặt câu hỏi mới' : 'Đăng nhập để đặt câu hỏi & trả lời'}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" /> {isAuthenticated ? 'Đặt câu hỏi mới' : '🔒 Đăng nhập để hỏi'}
          </button>
        </div>

        {showAskForm && (
          <div className="tbs-card space-y-2 p-3.5">
            <input value={askTitle} onChange={(e) => setAskTitle(e.target.value)} placeholder="Tiêu đề bài toán cần hỏi..." className="w-full rounded-xl px-3 py-2 font-semibold" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            <div className="grid grid-cols-2 gap-2">
              <select value={askGrade} onChange={(e) => setAskGrade(Number(e.target.value))} className="rounded-xl px-2.5 py-1.5" style={{ background: 'var(--bg-surface-2)' }}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g}>Khối {g}</option>)}
              </select>
              <input value={askTopic} onChange={(e) => setAskTopic(e.target.value)} placeholder="Chủ đề (vd: Tích phân)" className="rounded-xl px-2.5 py-1.5" style={{ background: 'var(--bg-surface-2)' }} />
            </div>
            <div className="flex flex-wrap gap-1">
              {MATH_KEYPAD.map((k) => (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => setAskBody((prev) => `${prev} ${k.code}`.trim())}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                  style={{ background: 'var(--bg-surface-2)' }}
                >
                  + {k.label}
                </button>
              ))}
            </div>
            <textarea value={askBody} onChange={(e) => setAskBody(e.target.value)} rows={3} placeholder="Mô tả bài toán (gõ công thức bằng $...$)..." className="w-full rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }} />
            {askBody.trim() && (
              <div className="rounded-lg p-2" style={{ background: 'var(--bg-surface-2)' }}>
                <span className="font-bold text-[10px]" style={{ color: 'var(--text-muted)' }}>Xem trước KaTeX: </span>
                <MathText text={askBody} />
              </div>
            )}
            <button type="button" onClick={() => void handleCreatePost()} className="w-full rounded-xl py-2 font-bold text-white" style={{ background: 'var(--accent-primary)' }}>
              Đăng câu hỏi lên Diễn đàn
            </button>
          </div>
        )}

        <div className="space-y-2">
          {posts.map((p) => {
            const active = p.id === activePost?.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className="tbs-card w-full p-3.5 text-left transition"
                style={{
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  background: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="rounded-full px-2 py-0.5 font-bold" style={{ background: 'var(--bg-surface-2)' }}>
                    Khối {p.grade} · {p.topic}
                  </span>
                  {p.solved && (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Đã giải đáp
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-sm font-bold leading-snug">
                  <MathText text={p.title} />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <span>{p.authorName}</span>
                  <span>👍 {p.upvotes} · 💬 {p.answers.length}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Active Thread + Socratic Answers */}
      <div className="tbs-card space-y-4 p-5 lg:col-span-7">
        {activePost ? (
          <>
            <div className="space-y-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full px-2.5 py-0.5 font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
                  Khối {activePost.grade} · {activePost.topic}
                </span>
                <button
                  type="button"
                  onClick={() => void handleUpvotePost(activePost.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold"
                  style={{ background: 'var(--bg-surface-2)' }}
                >
                  <ThumbsUp className="h-3.5 w-3.5 text-sky-500" /> Hữu ích ({activePost.upvotes})
                </button>
              </div>
              <h3 className="text-base font-extrabold">{activePost.title}</h3>
              <div className="text-sm leading-relaxed">
                <MathText text={activePost.body} />
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Đăng bởi <strong>{activePost.authorName}</strong>
              </div>
            </div>

            {/* Answers */}
            <div className="space-y-3">
              <div className="font-bold">Câu trả lời &amp; Gợi mở Socratic ({activePost.answers.length})</div>
              {activePost.answers.map((ans) => {
                const isRevealed = !ans.socraticHint || revealedAnsIds[ans.id];
                return (
                  <div
                    key={ans.id}
                    className="space-y-2 rounded-2xl p-3.5"
                    style={{
                      background: 'var(--bg-surface-2)',
                      border: ans.teacherVerified ? '1.5px solid #10b981' : '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <strong>{ans.authorName}</strong>
                        {ans.teacherVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            <ShieldCheck className="h-3 w-3" /> GV Xác thực chuẩn
                          </span>
                        )}
                      </div>
                      {canVerify && (
                        <button
                          type="button"
                          onClick={() => void handleToggleVerify(activePost.id, ans.id)}
                          className="rounded-lg px-2 py-0.5 text-[11px] font-semibold"
                          style={{ background: 'var(--bg-surface)' }}
                        >
                          {ans.teacherVerified ? 'Bỏ xác thực' : '✓ Xác thực GV'}
                        </button>
                      )}
                    </div>

                    {ans.socraticHint && (
                      <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-700 dark:text-amber-300">
                        <div className="mb-1 flex items-center gap-1 font-bold">
                          <Lightbulb className="h-3.5 w-3.5" /> Gợi ý Tư duy Socratic (Tự suy nghĩ trước khi mở đáp án!)
                        </div>
                        <MathText text={ans.socraticHint} />
                      </div>
                    )}

                    {isRevealed ? (
                      <div className="text-sm leading-relaxed">
                        <MathText text={ans.content} />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRevealedAnsIds((prev) => ({ ...prev, [ans.id]: true }))}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold"
                        style={{ background: 'var(--bg-surface)', color: 'var(--accent-primary)' }}
                      >
                        <Eye className="h-3.5 w-3.5" /> Mở lời giải chi tiết
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Reply Composer */}
            <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap gap-1">
                {MATH_KEYPAD.map((k) => (
                  <button
                    key={k.label}
                    type="button"
                    onClick={() => setReplyText((prev) => `${prev} ${k.code}`.trim())}
                    className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                    style={{ background: 'var(--bg-surface-2)' }}
                  >
                    + {k.label}
                  </button>
                ))}
              </div>
              <input
                value={replyHint}
                onChange={(e) => setReplyHint(e.target.value)}
                placeholder="Gợi ý Socratic (tùy chọn — giúp bạn tự suy luận trước khi xem lời giải)..."
                className="w-full rounded-xl px-3 py-2"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                rows={3}
                placeholder="Viết câu trả lời chi tiết (hỗ trợ KaTeX $...$)..."
                className="w-full rounded-xl p-2.5"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              />
              <button
                type="button"
                onClick={() => void handleAddAnswer()}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                <Send className="h-3.5 w-3.5" /> Gửi lời giải
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
