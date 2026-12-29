import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Presentation,
  Radio,
  ScanLine,
} from 'lucide-react';
import { useAuth } from '@core/auth/AuthContext';
import { parseExTestDocument } from '@core/authoring/exTestParser';
import {
  DEFAULT_SCORING_CONFIG,
  extractAnswerKeyFromParsedQuestions,
  type ExamCodeAnswerKey,
  type GradedStudentRecord,
  type ScoringConfig,
} from '@core/exam/scoringEngine';
import { ZoneHeader } from '@ui/ZoneHeader';
import { CttAnalyticsPanel } from './CttAnalyticsPanel';
import { ExamRoomPanel } from './ExamRoomPanel';
import { OmrAiGradingPanel } from './OmrAiGradingPanel';
import { PresentationPanel } from './PresentationPanel';
import { ScoreboardPanel } from './ScoreboardPanel';

interface ExamGradingZoneViewProps {
  examTitle: string;
  examTex: string;
  initialRoomCode?: string;
  students: GradedStudentRecord[];
  onChangeStudents: (next: GradedStudentRecord[]) => void;
  onSelectManagedExam?: (code: string, title: string, tex: string) => void;
}

type ExamGradingTab = 'room' | 'presentation' | 'omr-ai' | 'scoreboard' | 'ctt';

export const INITIAL_DEMO_STUDENTS: GradedStudentRecord[] = [
  { id: 's1', sbd: '001', name: 'Nguyễn Minh Anh', className: '12A1', examCode: '101', status: 'graded', source: 'omr-cv', p1: 2.75, p2: 2.0, p3: 2.0, p4: 2.5, total: 9.25, maxPoints: 10, confidence: 0.98, flags: [], wrongP1: [9], wrongP2: [], wrongP3: [], essayVerdicts: ['dung', 'dung', 'dung', 'thieu_trinh_bay'], tabSwitchCount: 0, note: 'Bài làm trình bày sạch đẹp', submittedAt: Date.now() - 3600_000 },
  { id: 's2', sbd: '002', name: 'Trần Gia Bảo', className: '12A1', examCode: '102', status: 'graded', source: 'online', p1: 2.5, p2: 1.5, p3: 1.5, p4: 2.25, total: 7.75, maxPoints: 10, confidence: 1, flags: [], wrongP1: [7, 11], wrongP2: ['2c'], wrongP3: [4], essayVerdicts: ['dung', 'dung', 'thieu_trinh_bay', 'sai_tinh_toan'], tabSwitchCount: 0, note: '', submittedAt: Date.now() - 3500_000 },
  { id: 's3', sbd: '003', name: 'Lê Ngọc Hân', className: '12A1', examCode: '101', status: 'graded', source: 'ai-vision', p1: 2.25, p2: 1.25, p3: 1.0, p4: 1.5, total: 6.0, maxPoints: 10, confidence: 0.68, flags: ['Ảnh hơi mờ ở câu 2b'], wrongP1: [5, 9, 12], wrongP2: ['1d', '2b'], wrongP3: [3, 4], essayVerdicts: ['dung', 'sai_tinh_toan', 'sai', 'sai'], tabSwitchCount: 0, note: 'Cần GV đối chiếu lại ảnh bài tự luận', submittedAt: Date.now() - 3400_000 },
  { id: 's4', sbd: '004', name: 'Phạm Quốc Huy', className: '12A1', examCode: '102', status: 'graded', source: 'online', p1: 1.5, p2: 0.6, p3: 0.5, p4: 1.0, total: 3.6, maxPoints: 10, confidence: 1, flags: ['Chuyển tab 2 lần'], wrongP1: [3, 5, 7, 9, 11, 12], wrongP2: ['1b', '1d', '2a', '2c', '2d'], wrongP3: [2, 3, 4], essayVerdicts: ['thieu_trinh_bay', 'sai', 'sai_tinh_toan', 'sai'], tabSwitchCount: 2, note: 'Cần ôn tập vá gốc khảo sát hàm số', submittedAt: Date.now() - 3300_000 },
  { id: 's5', sbd: '005', name: 'Võ Khánh Linh', className: '12A1', examCode: '101', status: 'graded', source: 'omr-cv', p1: 3.0, p2: 1.5, p3: 1.5, p4: 2.25, total: 8.25, maxPoints: 10, confidence: 0.96, flags: [], wrongP1: [], wrongP2: ['2d'], wrongP3: [4], essayVerdicts: ['dung', 'dung', 'dung', 'sai_tinh_toan'], tabSwitchCount: 0, note: '', submittedAt: Date.now() - 3200_000 },
  { id: 's6', sbd: '006', name: 'Đặng Tuấn Kiệt', className: '12A1', examCode: '102', status: 'missing', source: 'manual', p1: 0, p2: 0, p3: 0, p4: 0, total: 0, maxPoints: 10, confidence: 1, flags: [], wrongP1: [], wrongP2: [], wrongP3: [], essayVerdicts: [], tabSwitchCount: 0, note: 'Vắng có phép — thi bù thứ 6', submittedAt: Date.now() - 3100_000 },
];

export function ExamGradingZoneView({
  examTitle,
  examTex,
  initialRoomCode,
  students,
  onChangeStudents,
  onSelectManagedExam,
}: ExamGradingZoneViewProps) {
  const { isStaff, isFreeCandidate } = useAuth();
  const [tab, setTab] = useState<ExamGradingTab>('room');
  const [scoringConfig, setScoringConfig] = useState<ScoringConfig>(DEFAULT_SCORING_CONFIG);
  const [activeCode, setActiveCode] = useState('101');

  useEffect(() => {
    if (!isStaff && tab !== 'room') {
      setTab('room');
    }
  }, [isStaff, tab]);

  const parsedQuestions = useMemo(() => parseExTestDocument(examTex), [examTex]);

  const codeKeys = useMemo<Record<string, ExamCodeAnswerKey>>(() => {
    const k101 = extractAnswerKeyFromParsedQuestions(parsedQuestions, '101');
    // Ensure a realistic 12-MC default fallback if active tex has few items, while preserving real parsed items
    const p1 = k101.p1Mc.length > 0 ? k101.p1Mc : ['A', 'C', 'B', 'D', 'A', 'B', 'C', 'D', 'A', 'B', 'C', 'A'];
    const p2 = k101.p2Tf.length > 0 ? k101.p2Tf : ['ĐSĐS', 'SĐĐĐ'];
    const p3 = k101.p3Sa.length > 0 ? k101.p3Sa : ['8', '12,5', '-3', '108'];
    return {
      '101': { code: '101', p1Mc: p1, p2Tf: p2, p3Sa: p3 },
      '102': { code: '102', p1Mc: [...p1].reverse(), p2Tf: [...p2].reverse(), p3Sa: [...p3].reverse() },
    };
  }, [parsedQuestions]);

  const activeKey = codeKeys[activeCode] ?? codeKeys['101']!;

  const handleAddSubmissions = (records: GradedStudentRecord[]) => {
    onChangeStudents([...records, ...students]);
  };

  const handleUpdateStudent = (updated: GradedStudentRecord) => {
    onChangeStudents(students.map((s) => (s.id === updated.id ? updated : s)));
  };

  const flaggedBadge = students.filter(
    (s) => s.status === 'graded' && (s.flags.length > 0 || s.confidence < 0.75)
  ).length;

  const examTabs = useMemo(() => {
    if (!isStaff) {
      return [{ id: 'room' as const, label: 'Phòng thi Học sinh', Icon: Radio }];
    }
    return [
      { id: 'room' as const, label: 'Phòng thi & QR thật', Icon: Radio },
      { id: 'presentation' as const, label: 'Trình chiếu Pro', Icon: Presentation },
      { id: 'omr-ai' as const, label: 'Phiếu OMR & Chấm AI', Icon: ScanLine },
      { id: 'scoreboard' as const, label: 'Sổ điểm', Icon: ClipboardCheck, badge: flaggedBadge > 0 ? flaggedBadge : undefined },
      { id: 'ctt' as const, label: 'Phân tích CTT', Icon: BarChart3 },
    ];
  }, [flaggedBadge, isStaff]);

  return (
    <div className="space-y-4">
      <ZoneHeader
        zone="exam-grading"
        eyebrow={
          isStaff
            ? 'Khảo Thí & Chấm Bài · OMR + AI Vision'
            : isFreeCandidate
              ? 'Phòng Thi Tự Do · Không Lưu Kết Quả'
              : 'Phòng Thi Học Sinh · Lưu Kết Quả Tự Động'
        }
        title={isStaff ? 'Phòng thi, Trình chiếu Pro & Chấm bài Lai OMR + AI' : 'Phòng thi Trực tuyến & Tự luyện CV 7991'}
        subtitle={
          <>
            Đề đang nạp: <strong>{examTitle}</strong> ({parsedQuestions.length} câu hỏi)
            {isStaff
              ? ' · Liên thông trực tiếp từ Studio GV'
              : isFreeCandidate
                ? ' · Chế độ Thí sinh tự do (kết quả không lưu — đăng nhập để lưu điểm)'
                : ' · Kết quả bài thi sẽ được ghi nhận vào tài khoản của bạn'}
          </>
        }
        tabs={examTabs}
        activeTab={tab}
        onTabChange={setTab}
      />

      {tab === 'room' && (
        <ExamRoomPanel
          examTitle={examTitle}
          initialRoomCode={initialRoomCode}
          questions={parsedQuestions}
          answerKey={activeKey}
          scoringConfig={scoringConfig}
          onAddSubmissions={handleAddSubmissions}
          onSelectManagedExam={onSelectManagedExam}
        />
      )}
      {isStaff && tab === 'presentation' && (
        <PresentationPanel
          examTitle={examTitle}
          questions={parsedQuestions}
          studentNames={students.map((s) => s.name)}
        />
      )}
      {isStaff && tab === 'omr-ai' && (
        <OmrAiGradingPanel
          examTitle={examTitle}
          codeKeys={codeKeys}
          activeCode={activeCode}
          onChangeActiveCode={setActiveCode}
          scoringConfig={scoringConfig}
          onChangeScoringConfig={setScoringConfig}
          onAddSubmissions={handleAddSubmissions}
        />
      )}
      {isStaff && tab === 'scoreboard' && (
        <ScoreboardPanel
          students={students}
          scoringConfig={scoringConfig}
          onUpdateStudent={handleUpdateStudent}
          onImportRoster={handleAddSubmissions}
        />
      )}
      {isStaff && tab === 'ctt' && <CttAnalyticsPanel examTitle={examTitle} students={students} />}
    </div>
  );
}
