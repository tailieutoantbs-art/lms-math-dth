import { useState } from 'react';
import { Check, Play, Sparkles } from 'lucide-react';
import {
  BUILTIN_13_SKILLS,
  runSkillOffline,
  type SkillRunResult,
} from '@core/authoring/aiSkills';

interface SkillsPanelProps {
  currentTex: string;
  onApplyPatch: (newTex: string) => void;
}

export function SkillsPanel({ currentTex, onApplyPatch }: SkillsPanelProps) {
  const [selectedSkillId, setSelectedSkillId] = useState<string>('latex-doctor');
  const [promptInput, setPromptInput] = useState('');
  const [result, setResult] = useState<SkillRunResult | null>(null);
  const [applied, setApplied] = useState(false);

  const selectedSkill = BUILTIN_13_SKILLS.find((s) => s.id === selectedSkillId) ?? BUILTIN_13_SKILLS[0]!;

  const handleRun = () => {
    const out = runSkillOffline(selectedSkill.id, currentTex, promptInput);
    setResult(out);
    setApplied(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      {/* Left: 13 Built-in Skills Grid */}
      <div className="tbs-card space-y-2 p-4 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-bold">
            <Sparkles className="h-4 w-4 text-sky-500" />
            13 AI Skills Co-Pilot (Offline + BYOK)
          </h2>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            0đ API
          </span>
        </div>

        <div className="max-h-[540px] space-y-1.5 overflow-y-auto pr-1">
          {BUILTIN_13_SKILLS.map((sk) => {
            const active = sk.id === selectedSkillId;
            return (
              <button
                key={sk.id}
                type="button"
                onClick={() => {
                  setSelectedSkillId(sk.id);
                  setResult(null);
                  setApplied(false);
                }}
                className="w-full rounded-xl p-3 text-left transition"
                style={{
                  background: active ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                  border: active ? '1px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">
                    <code className="tbs-mono mr-1.5" style={{ color: 'var(--accent-primary)' }}>
                      {sk.slash}
                    </code>
                    {sk.name}
                  </span>
                  <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold" style={{ background: 'var(--bg-surface)' }}>
                    {sk.badge}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {sk.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Runner + Diff Preview Card */}
      <div className="tbs-card space-y-4 p-5 lg:col-span-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--accent-primary)' }}>
            {selectedSkill.slash} · {selectedSkill.badge}
          </div>
          <h3 className="mt-0.5 text-lg font-bold">{selectedSkill.name}</h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {selectedSkill.description}
          </p>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold">
            Đầu vào bổ sung (tùy chọn — vd: biểu thức hàm số cho `/vehinh`, văn bản Word cho `/chuanhoa`, chủ đề cho `/taocau`)
          </label>
          <textarea
            rows={4}
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Nhập yêu cầu hoặc để trống để chạy trực tiếp trên đề đang mở ở tab Soạn đề..."
            className="w-full rounded-xl p-3 text-xs outline-none"
            style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
          />
          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white"
            style={{ background: 'var(--accent-primary)' }}
          >
            <Play className="h-3.5 w-3.5" /> Chạy Skill {selectedSkill.slash}
          </button>
        </div>

        {result && (
          <div className="space-y-3 rounded-2xl p-4" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
            <div className="text-sm font-bold">{result.summary}</div>
            <pre className="whitespace-pre-wrap text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {result.markdownReport}
            </pre>

            {result.proposedTex && result.diff && (
              <div className="space-y-2.5 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">Diff Preview (Đối chiếu trước khi áp dụng)</span>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPatch(result.proposedTex!);
                      setApplied(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {applied ? 'Đã áp dụng vào Soạn đề!' : 'Áp dụng Patch vào Soạn đề'}
                  </button>
                </div>

                <div className="tbs-mono max-h-64 overflow-auto rounded-xl p-2.5 text-[11px]" style={{ background: 'var(--bg-surface)' }}>
                  {result.diff.map((line, i) => (
                    <div
                      key={i}
                      className="px-2 py-0.5"
                      style={{
                        background:
                          line.kind === 'add'
                            ? 'rgba(16,185,129,0.16)'
                            : line.kind === 'del'
                              ? 'rgba(239,68,68,0.16)'
                              : 'transparent',
                        color:
                          line.kind === 'add'
                            ? '#059669'
                            : line.kind === 'del'
                              ? '#dc2626'
                              : 'var(--text-secondary)',
                      }}
                    >
                      <span className="mr-2 select-none font-bold">
                        {line.kind === 'add' ? '+' : line.kind === 'del' ? '-' : ' '}
                      </span>
                      {line.text || ' '}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
