import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { buildVideoProjectFromExamTex } from '@core/video/stemSubEngines';
import { ZoneHeader } from '@ui/ZoneHeader';
import {
  createHistoryState,
  createStarterVideoProject,
  getAspectDimensions,
  getProjectDurationSec,
  loadSavedVideoProjects,
  pushProjectHistory,
  redoProjectHistory,
  saveVideoProject,
  undoProjectHistory,
  type AspectRatio,
  type EasingKind,
  type ProjectHistoryState,
  type TimelineClip,
  type TransitionKind,
  type VideoProject,
} from '@core/video/videoTypes';
import {
  computeClipGainAtTime,
  exportTimelineToWebM,
  isVoiceActiveAt,
  isWebCodecsAvailable,
  renderVideoFrame,
} from '@core/video/voiceAndExportEngine';
import { StemSubStudiosPanel } from './StemSubStudiosPanel';

interface VideoStemZoneViewProps {
  activeExamTitle: string;
  activeExamTex: string;
  incomingProject: VideoProject | null;
  onConsumeIncomingProject: () => void;
}

export function VideoStemZoneView({
  activeExamTitle,
  activeExamTex,
  incomingProject,
  onConsumeIncomingProject,
}: VideoStemZoneViewProps) {
  const [history, setHistory] = useState<ProjectHistoryState>(() =>
    createHistoryState(incomingProject ?? createStarterVideoProject())
  );
  const project = history.present;

  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(project.clips[0]?.id ?? null);
  const [savedProjects, setSavedProjects] = useState<VideoProject[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Export state
  const [exportRes, setExportRes] = useState<'720p' | '1080p'>('720p');
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [exportLabel, setExportLabel] = useState('');
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const durationSec = useMemo(() => getProjectDurationSec(project), [project]);
  const selectedClip = useMemo(
    () => project.clips.find((c) => c.id === selectedClipId) ?? null,
    [project.clips, selectedClipId]
  );

  // Consume 1-click bridge project pushed from Phân khu 1 (BankQ / Compose)
  useEffect(() => {
    if (!incomingProject) return;
    setHistory((h) => pushProjectHistory(h, incomingProject));
    setCurrentTime(0);
    setPlaying(false);
    setSelectedClipId(incomingProject.clips[0]?.id ?? null);
    setStatusMsg(`Đã nạp 1 chạm "${incomingProject.name}" từ Studio GV vào Timeline 5 Track!`);
    onConsumeIncomingProject();
  }, [incomingProject, onConsumeIncomingProject]);

  useEffect(() => {
    void loadSavedVideoProjects().then(setSavedProjects);
  }, []);

  // Playback loop
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= durationSec) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, durationSec]);

  // Render Canvas 2D preview frame whenever project / currentTime changes
  useEffect(() => {
    const cv = previewCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const { w, h } = getAspectDimensions(project.aspectRatio, '720p');
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    renderVideoFrame(ctx, project, currentTime, w, h);
  }, [project, currentTime]);

  const commitProject = (next: VideoProject) => {
    setHistory((h) => pushProjectHistory(h, next));
  };

  const updateClip = (clipId: string, updater: (c: TimelineClip) => TimelineClip) => {
    commitProject({
      ...project,
      clips: project.clips.map((c) => (c.id === clipId ? updater(c) : c)),
    });
  };

  const deleteClip = (clipId: string) => {
    commitProject({
      ...project,
      clips: project.clips.filter((c) => c.id !== clipId),
    });
    if (selectedClipId === clipId) setSelectedClipId(null);
  };

  const handleOneClickFromExam = () => {
    const built = buildVideoProjectFromExamTex(activeExamTitle, activeExamTex);
    commitProject(built);
    setCurrentTime(0);
    setPlaying(false);
    setSelectedClipId(built.clips[0]?.id ?? null);
    setStatusMsg(`Đã tạo tự động Video Chữa đề "${activeExamTitle}" (${built.clips.length} clips · 5 Tracks)!`);
  };

  const handleSaveProject = async () => {
    const list = await saveVideoProject(project);
    setSavedProjects(list);
    setStatusMsg('Đã lưu dự án DTHCut v3 vào IndexedDB (Media dạng Blob độc lập, không phình JSON)!');
  };

  const handleExportVideo = async () => {
    if (exporting) return;
    setExporting(true);
    setExportPct(0);
    if (exportedUrl) {
      URL.revokeObjectURL(exportedUrl);
      setExportedUrl(null);
    }
    try {
      const res = await exportTimelineToWebM(project, exportRes, (pct, msg) => {
        setExportPct(pct);
        setExportLabel(msg);
      });
      const url = URL.createObjectURL(res.blob);
      setExportedUrl(url);
      setStatusMsg(
        `Xuất thành công ${Math.round(res.blob.size / 1024)} KB (${res.mimeType} · ${res.hasAudio ? 'Có âm thanh Opus' : 'Video'})!`
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Lỗi xuất video.');
    } finally {
      setExporting(false);
    }
  };

  const voiceActiveNow = isVoiceActiveAt(project, currentTime);
  const bgmClipNow = project.clips.find(
    (c) => c.kind === 'audio' && currentTime >= c.startSec && currentTime <= c.startSec + c.durationSec
  );
  const bgmGainNow = bgmClipNow
    ? computeClipGainAtTime(bgmClipNow, currentTime, voiceActiveNow ? project.duckMusicLevel : 1)
    : 0;

  return (
    <div className="space-y-4">
      <ZoneHeader
        zone="video-stem"
        eyebrow={`Xưởng Video Bài Giảng STEM · ${isWebCodecsAvailable() ? 'WebCodecs GPU' : 'Canvas / MediaRecorder'}`}
        title={
          <input
            value={project.name}
            onChange={(e) => commitProject({ ...project, name: e.target.value })}
            aria-label="Tên dự án Video STEM"
            className="w-full min-w-[240px] rounded-lg bg-transparent font-black outline-none focus:ring-2 sm:min-w-[340px]"
          />
        }
        actions={
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <select
              value={project.aspectRatio}
              onChange={(e) => commitProject({ ...project, aspectRatio: e.target.value as AspectRatio })}
              aria-label="Tỷ lệ khung hình"
              className="rounded-xl px-2.5 py-1.5 font-bold"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              <option value="16:9">16:9 YouTube</option>
              <option value="9:16">9:16 TikTok/Shorts</option>
              <option value="1:1">1:1 Vuông</option>
            </select>

            <button
              type="button"
              disabled={history.past.length === 0}
              onClick={() => setHistory(undoProjectHistory)}
              title={`Hoàn tác (${history.past.length}/40)`}
              className="tbs-pill-btn disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo ({history.past.length})
            </button>
            <button
              type="button"
              disabled={history.future.length === 0}
              onClick={() => setHistory(redoProjectHistory)}
              className="tbs-pill-btn disabled:opacity-40"
            >
              <Redo2 className="h-3.5 w-3.5" /> Redo
            </button>

            <button
              type="button"
              onClick={handleOneClickFromExam}
              className="tbs-btn-gold inline-flex items-center gap-1.5 px-3 py-1.5 font-bold"
            >
              <Sparkles className="h-3.5 w-3.5" /> Dựng từ Đề đang soạn
            </button>

            <button
              type="button"
              onClick={() => void handleSaveProject()}
              className="tbs-pill-btn"
            >
              <Save className="h-3.5 w-3.5" /> Lưu ({savedProjects.length})
            </button>

            <select
              value={exportRes}
              onChange={(e) => setExportRes(e.target.value as '720p' | '1080p')}
              aria-label="Độ phân giải xuất video"
              className="rounded-xl px-2 py-1.5 font-bold"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            >
              <option value="720p">720p HD</option>
              <option value="1080p">1080p Full HD</option>
            </select>

            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExportVideo()}
              className="tbs-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 font-bold disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" /> {exporting ? `${exportPct}%` : 'Xuất WebM'}
            </button>
          </div>
        }
      />

      {(statusMsg || exporting || exportedUrl) && (
        <div className="tbs-card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" /> {exporting ? exportLabel : statusMsg}
          </span>
          {exportedUrl && (
            <a
              href={exportedUrl}
              download={`${project.name.replace(/\s+/g, '_')}.webm`}
              className="tbs-btn-emerald inline-flex items-center gap-1 px-3 py-1.5 font-bold"
            >
              <Download className="h-3.5 w-3.5" /> Tải xuống Video (.webm)
            </a>
          )}
        </div>
      )}

      {/* Main Workspace: Live Canvas Preview (Left) + Clip Inspector (Right) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="tbs-card space-y-3 p-4 lg:col-span-8">
          <div className="flex justify-center overflow-hidden rounded-xl bg-slate-950 p-2">
            <canvas
              ref={previewCanvasRef}
              className="max-h-[340px] max-w-full rounded-lg shadow-lg"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-bold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'Tạm dừng' : 'Phát thử'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setCurrentTime(0);
                }}
                className="rounded-xl p-1.5"
                style={{ background: 'var(--bg-surface-2)' }}
                aria-label="Về đầu video"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <span className="tbs-mono font-bold">
                {currentTime.toFixed(1)}s / {durationSec.toFixed(1)}s
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span>Voice: <strong className={voiceActiveNow ? 'text-emerald-500' : ''}>{voiceActiveNow ? 'Đang giảng' : 'Nghỉ'}</strong></span>
              <span>· BGM Gain (Auto-Ducking): <strong>{Math.round(bgmGainNow * 100)}%</strong></span>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={durationSec}
            step={0.1}
            value={currentTime}
            onChange={(e) => {
              setPlaying(false);
              setCurrentTime(Number(e.target.value));
            }}
            aria-label="Thanh thời gian phát video"
            className="w-full"
          />
        </div>

        {/* Clip Inspector */}
        <div className="tbs-card space-y-3 p-4 text-xs lg:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Thuộc tính Clip (Inspector)</h3>
            {selectedClip && (
              <button
                type="button"
                onClick={() => deleteClip(selectedClip.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2 py-1 font-semibold text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xóa
              </button>
            )}
          </div>

          {selectedClip ? (
            <div className="space-y-2.5">
              <div className="font-bold" style={{ color: 'var(--accent-primary)' }}>
                {selectedClip.name} ({selectedClip.kind})
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label>
                  Bắt đầu (s)
                  <input
                    type="number"
                    step={0.2}
                    min={0}
                    value={selectedClip.startSec}
                    onChange={(e) => updateClip(selectedClip.id, (c) => ({ ...c, startSec: Math.max(0, Number(e.target.value)) }))}
                    className="mt-0.5 w-full rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface-2)' }}
                  />
                </label>
                <label>
                  Thời lượng (s)
                  <input
                    type="number"
                    step={0.5}
                    min={0.5}
                    value={selectedClip.durationSec}
                    onChange={(e) => updateClip(selectedClip.id, (c) => ({ ...c, durationSec: Math.max(0.5, Number(e.target.value)) }))}
                    className="mt-0.5 w-full rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface-2)' }}
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label>
                  Hiệu ứng chuyển
                  <select
                    value={selectedClip.transition}
                    onChange={(e) => updateClip(selectedClip.id, (c) => ({ ...c, transition: e.target.value as TransitionKind }))}
                    className="mt-0.5 w-full rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface-2)' }}
                  >
                    <option value="none">Không</option>
                    <option value="fade">Fade mờ dần</option>
                    <option value="slide-left">Trượt ngang</option>
                    <option value="lms-flip">Lật Slide LMS</option>
                  </select>
                </label>
                <label>
                  Keyframe Easing
                  <select
                    value={selectedClip.transform.easing}
                    onChange={(e) =>
                      updateClip(selectedClip.id, (c) => ({
                        ...c,
                        transform: { ...c.transform, easing: e.target.value as EasingKind },
                      }))
                    }
                    className="mt-0.5 w-full rounded-lg px-2 py-1"
                    style={{ background: 'var(--bg-surface-2)' }}
                  >
                    <option value="ease-out">Ease-Out mượt</option>
                    <option value="ease-in-out">Ease-In-Out</option>
                    <option value="linear">Linear đều</option>
                    <option value="bounce">Nảy đàn hồi</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label>
                  Độ mờ: {Math.round(selectedClip.transform.opacity * 100)}%
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={selectedClip.transform.opacity}
                    onChange={(e) =>
                      updateClip(selectedClip.id, (c) => ({
                        ...c,
                        transform: { ...c.transform, opacity: Number(e.target.value) },
                      }))
                    }
                    className="w-full"
                  />
                </label>
                <label>
                  Scale: {selectedClip.transform.scale.toFixed(1)}x
                  <input
                    type="range"
                    min={0.5}
                    max={1.6}
                    step={0.1}
                    value={selectedClip.transform.scale}
                    onChange={(e) =>
                      updateClip(selectedClip.id, (c) => ({
                        ...c,
                        transform: { ...c.transform, scale: Number(e.target.value) },
                      }))
                    }
                    className="w-full"
                  />
                </label>
                <label>
                  Blur: {selectedClip.transform.blur}px
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={1}
                    value={selectedClip.transform.blur}
                    onChange={(e) =>
                      updateClip(selectedClip.id, (c) => ({
                        ...c,
                        transform: { ...c.transform, blur: Number(e.target.value) },
                      }))
                    }
                    className="w-full"
                  />
                </label>
              </div>

              {(selectedClip.kind === 'voice' || selectedClip.kind === 'audio') && (
                <div className="grid grid-cols-3 gap-2 rounded-xl p-2.5" style={{ background: 'var(--bg-surface-2)' }}>
                  <label>
                    Vol: {Math.round(selectedClip.volume * 100)}%
                    <input type="range" min={0} max={1.4} step={0.05} value={selectedClip.volume} onChange={(e) => updateClip(selectedClip.id, (c) => ({ ...c, volume: Number(e.target.value) }))} className="w-full" />
                  </label>
                  <label>
                    FadeIn (s)
                    <input type="number" step={0.1} min={0} max={5} value={selectedClip.fadeInSec} onChange={(e) => updateClip(selectedClip.id, (c) => ({ ...c, fadeInSec: Number(e.target.value) }))} className="w-full rounded px-1.5 py-0.5" style={{ background: 'var(--bg-surface)' }} />
                  </label>
                  <label>
                    FadeOut (s)
                    <input type="number" step={0.1} min={0} max={5} value={selectedClip.fadeOutSec} onChange={(e) => updateClip(selectedClip.id, (c) => ({ ...c, fadeOutSec: Number(e.target.value) }))} className="w-full rounded px-1.5 py-0.5" style={{ background: 'var(--bg-surface)' }} />
                  </label>
                </div>
              )}

              {selectedClip.kind === 'subtitle' && (
                <textarea
                  value={selectedClip.subtitleText ?? ''}
                  onChange={(e) => updateClip(selectedClip.id, (c) => ({ ...c, subtitleText: e.target.value }))}
                  rows={3}
                  className="w-full rounded-xl p-2"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                />
              )}
            </div>
          ) : (
            <div className="py-10 text-center" style={{ color: 'var(--text-muted)' }}>
              Bấm chọn bất kỳ clip nào trên Timeline 5 Track bên dưới để tinh chỉnh Keyframe, Blur, FadeIn/FadeOut.
            </div>
          )}
        </div>
      </div>

      {/* 5-Track Multi-Layer Timeline */}
      <section className="tbs-card space-y-2 p-4 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">Timeline Đa lớp 5 Track ({project.clips.length} clips)</h3>
          <span style={{ color: 'var(--text-muted)' }}>Bấm vào clip để chọn · Bấm thước thời gian để tua nhanh</span>
        </div>

        <div className="space-y-1.5 overflow-x-auto">
          {project.tracks.map((track) => {
            const trackClips = project.clips.filter((c) => c.trackId === track.id);
            return (
              <div key={track.id} className="flex min-w-[680px] items-stretch gap-2">
                <div
                  className="flex w-48 shrink-0 items-center justify-between rounded-lg px-2.5 py-2 font-semibold"
                  style={{ background: 'var(--bg-surface-2)', borderLeft: `4px solid ${track.color}` }}
                >
                  <span className="truncate">{track.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      commitProject({
                        ...project,
                        tracks: project.tracks.map((t) => (t.id === track.id ? { ...t, muted: !t.muted } : t)),
                      })
                    }
                    aria-label={track.muted ? 'Bật track' : 'Tắt track'}
                  >
                    {track.muted ? <VolumeX className="h-3.5 w-3.5 text-rose-500" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div
                  className="relative flex-1 rounded-lg"
                  style={{ background: 'var(--bg-surface-2)', minHeight: 42 }}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    setCurrentTime(Number((pct * durationSec).toFixed(1)));
                  }}
                >
                  {/* Playhead indicator */}
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 bg-rose-500"
                    style={{ left: `${(currentTime / Math.max(0.1, durationSec)) * 100}%` }}
                  />

                  {trackClips.map((clip) => {
                    const leftPct = (clip.startSec / Math.max(0.1, durationSec)) * 100;
                    const widthPct = Math.max(4, (clip.durationSec / Math.max(0.1, durationSec)) * 100);
                    const isSel = clip.id === selectedClipId;
                    return (
                      <button
                        key={clip.id}
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSelectedClipId(clip.id);
                          setCurrentTime(clip.startSec + 0.1);
                        }}
                        className="absolute top-1 bottom-1 overflow-hidden rounded-md px-2 text-left text-[11px] font-bold text-white transition"
                        style={{
                          left: `${leftPct}%`,
                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                          background: track.muted ? '#64748b' : track.color,
                          outline: isSel ? '2px solid #ffffff' : 'none',
                          opacity: track.muted ? 0.5 : 0.92,
                        }}
                      >
                        <div className="truncate">{clip.name}</div>
                        {clip.waveform && (
                          <div className="mt-0.5 flex h-2.5 items-end gap-0.5 opacity-70">
                            {clip.waveform.slice(0, 16).map((pk, idx) => (
                              <span
                                key={idx}
                                className="flex-1 rounded-t bg-white"
                                style={{ height: `${Math.max(15, Math.round(pk * 100))}%` }}
                              />
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7 STEM Sub-Studios */}
      <StemSubStudiosPanel
        project={project}
        currentTimeSec={currentTime}
        onAddClip={(clip) => {
          commitProject({ ...project, clips: [...project.clips, clip] });
          setSelectedClipId(clip.id);
        }}
        onReplaceProject={(next) => {
          commitProject(next);
          setCurrentTime(0);
          setSelectedClipId(next.clips[0]?.id ?? null);
        }}
        onUpdateProjectMeta={(patch) => commitProject({ ...project, ...patch })}
      />
    </div>
  );
}
