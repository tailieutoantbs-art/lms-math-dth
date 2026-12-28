import { useState } from 'react';
import { BookOpen, Box, Image as ImageIcon, MessageSquare, Package, Trophy } from 'lucide-react';
import { ZoneHeader, type ZoneTab } from '@ui/ZoneHeader';
import { HandbookSkillsPanel } from './HandbookSkillsPanel';
import { InfographicStudioPanel } from './InfographicStudioPanel';
import { MathQaForumPanel } from './MathQaForumPanel';
import { OpenLibraryPanel } from './OpenLibraryPanel';
import { OxyzLab3DPanel } from './OxyzLab3DPanel';
import { SeasonalExamPanel } from './SeasonalExamPanel';

type CommunityTab = 'library' | 'qa' | 'seasonal' | 'oxyz-lab' | 'infographic' | 'handbook';

const COMMUNITY_TABS: ReadonlyArray<ZoneTab<CommunityTab>> = [
  { id: 'library', label: 'Thư viện Học liệu Mở', Icon: BookOpen },
  { id: 'qa', label: 'Hỏi–Đáp Toán & Socratic', Icon: MessageSquare },
  { id: 'seasonal', label: 'Thi thử & BXH Mùa', Icon: Trophy },
  { id: 'oxyz-lab', label: 'Phòng Lab 3D Oxyz', Icon: Box },
  { id: 'infographic', label: 'Kho Infographic A4', Icon: ImageIcon },
  { id: 'handbook', label: 'Sổ tay & Gói Skill AI', Icon: Package },
];

interface CommunityZoneViewProps {
  onCloneToAuthoring: (title: string, tex: string) => void;
  onLaunchMockExam: (title: string, tex: string) => void;
}

export function CommunityZoneView({
  onCloneToAuthoring,
  onLaunchMockExam,
}: CommunityZoneViewProps) {
  const [tab, setTab] = useState<CommunityTab>('library');

  return (
    <div className="space-y-4">
      <ZoneHeader
        zone="community"
        eyebrow="Cộng Đồng Toán Học · Học Liệu Mở & 3D Oxyz"
        title="Cộng đồng Toán học, Infographic & Phòng Lab 3D Oxyz"
        subtitle="Thư viện Mở K1–K12 · Hỏi–Đáp KaTeX & Socratic · Thi thử Mùa · Lab 3D Oxyz · Infographic A4 · Gói Skill AI"
        tabs={COMMUNITY_TABS}
        activeTab={tab}
        onTabChange={setTab}
      />

      {tab === 'library' && <OpenLibraryPanel onCloneToAuthoring={onCloneToAuthoring} />}
      {tab === 'qa' && <MathQaForumPanel />}
      {tab === 'seasonal' && <SeasonalExamPanel onLaunchMockExam={onLaunchMockExam} />}
      {tab === 'oxyz-lab' && <OxyzLab3DPanel onSendLatexToAuthoring={onCloneToAuthoring} />}
      {tab === 'infographic' && <InfographicStudioPanel />}
      {tab === 'handbook' && <HandbookSkillsPanel />}
    </div>
  );
}
