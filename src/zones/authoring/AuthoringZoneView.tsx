import { useEffect, useState } from 'react';
import { BookOpen, Compass, FileCode2, Film, FolderKanban, Radio, Shuffle, Sparkles } from 'lucide-react';
import type { UnifiedQuestion } from '@core/schemas';
import { ZoneHeader, type ZoneTab } from '@ui/ZoneHeader';
import { BankPanel } from './BankPanel';
import { ComposePanel } from './ComposePanel';
import { ExamCatalogManagerPanel } from './ExamCatalogManagerPanel';
import { FiguresPanel } from './FiguresPanel';
import { MixPanel } from './MixPanel';
import { SkillsPanel } from './SkillsPanel';

type AuthoringTab = 'bank' | 'catalog' | 'compose' | 'mix' | 'figures' | 'skills';

const AUTHORING_TABS: ReadonlyArray<ZoneTab<AuthoringTab>> = [
  { id: 'bank', label: 'Ngân hàng K1–12', Icon: BookOpen },
  { id: 'catalog', label: 'Quản trị Đề & Tạo Trực quan', Icon: FolderKanban },
  { id: 'compose', label: 'Soạn đề LaTeX & A4', Icon: FileCode2 },
  { id: 'mix', label: 'Trộn đề CV 7991', Icon: Shuffle },
  { id: 'figures', label: 'Hình 3D & BBT', Icon: Compass },
  { id: 'skills', label: '13 AI Skills', Icon: Sparkles },
];

interface AuthoringZoneViewProps {
  docTitle: string;
  onChangeDocTitle: (title: string) => void;
  tex: string;
  onChangeTex: (tex: string) => void;
  openComposeTrigger?: number;
  onPushToExamZone: () => void;
  onDispatchToExamRoom?: (code: string, title: string, tex: string) => void;
  onJumpToGames?: () => void;
  onCreateVideoFromQuestion: (q: UnifiedQuestion) => void;
  onCreateVideoFromActiveExam: () => void;
}

export function AuthoringZoneView({
  docTitle,
  onChangeDocTitle,
  tex,
  onChangeTex,
  openComposeTrigger = 0,
  onPushToExamZone,
  onDispatchToExamRoom,
  onJumpToGames,
  onCreateVideoFromQuestion,
  onCreateVideoFromActiveExam,
}: AuthoringZoneViewProps) {
  const [tab, setTab] = useState<AuthoringTab>(openComposeTrigger > 0 ? 'compose' : 'bank');

  useEffect(() => {
    if (openComposeTrigger > 0) setTab('compose');
  }, [openComposeTrigger]);

  const handleSendFromBank = (title: string, generatedTex: string) => {
    onChangeDocTitle(title);
    onChangeTex(generatedTex);
    setTab('compose');
  };

  const handleInsertLatex = (snippet: string) => {
    onChangeTex(`${tex.trimEnd()}\n${snippet}`);
    setTab('compose');
  };

  return (
    <div className="space-y-4">
      <ZoneHeader
        zone="authoring"
        eyebrow="Studio Giáo Viên · GDPT 2018 & CV 7991"
        title="Ngân hàng K1–K12 & Xưởng Biên soạn Toán Pro"
        subtitle="Ngân hàng BankQ K1–12 · Soạn đề LaTeX & Word · Trộn đa mã · Hình 3D/BBT · 13 AI Skills"
        tabs={AUTHORING_TABS}
        activeTab={tab}
        onTabChange={setTab}
        actions={
          <>
            <button
              type="button"
              onClick={onPushToExamZone}
              className="tbs-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              title="Đưa đề đang soạn sang Phòng thi, Trình chiếu Pro & Chấm OMR/AI"
            >
              <Radio className="h-3.5 w-3.5" />
              Mở Phòng thi &amp; Trình chiếu
            </button>
            <button
              type="button"
              onClick={onCreateVideoFromActiveExam}
              className="tbs-btn-gold inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              title="Tạo tự động Video Chữa đề trên Xưởng Video STEM"
            >
              <Film className="h-3.5 w-3.5" />
              Tạo Video Chữa đề
            </button>
          </>
        }
      />

      {tab === 'bank' && (
        <BankPanel
          onSendToCompose={handleSendFromBank}
          onCreateVideoFromQuestion={onCreateVideoFromQuestion}
        />
      )}
      {tab === 'catalog' && (
        <ExamCatalogManagerPanel
          docTitle={docTitle}
          tex={tex}
          onLoadExamToEditor={(title, nextTex) => {
            onChangeDocTitle(title);
            onChangeTex(nextTex);
            setTab('compose');
          }}
          onAppendQuestionTex={(snippet) => {
            onChangeTex(`${tex.trimEnd()}\n\n${snippet}`);
          }}
          onDispatchToExamRoom={(code, title, nextTex) => {
            if (onDispatchToExamRoom) {
              onDispatchToExamRoom(code, title, nextTex);
            } else {
              onChangeDocTitle(title);
              onChangeTex(nextTex);
              onPushToExamZone();
            }
          }}
          onJumpToGames={onJumpToGames}
        />
      )}
      {tab === 'compose' && (
        <ComposePanel docTitle={docTitle} onChangeTitle={onChangeDocTitle} tex={tex} onChangeTex={onChangeTex} />
      )}
      {tab === 'mix' && <MixPanel docTitle={docTitle} tex={tex} />}
      {tab === 'figures' && <FiguresPanel onInsertLatex={handleInsertLatex} />}
      {tab === 'skills' && (
        <SkillsPanel
          currentTex={tex}
          onApplyPatch={(next) => {
            onChangeTex(next);
            setTab('compose');
          }}
        />
      )}
    </div>
  );
}
