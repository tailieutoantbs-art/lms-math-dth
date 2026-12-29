import { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  FileBarChart2,
  GitBranch,
  HeartHandshake,
  Lock,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@core/auth/AuthContext';
import { canModifyOrDeleteResource } from '@core/auth/rbac';
import type { GradedStudentRecord } from '@core/exam/scoringEngine';
import {
  getStoredTeacherPinHash,
  loadStudent360Records,
  saveStudent360Records,
  setStoredTeacherPin,
  syncZone2GradesIntoStudent360,
  verifyTeacherPin,
  type Student360Record,
} from '@core/lms/student360Store';
import { ZoneHeader, type ZoneTab } from '@ui/ZoneHeader';
import { MonthlyReportPanel } from './MonthlyReportPanel';
import { ParentPortalPanel } from './ParentPortalPanel';
import { RemedialMapPanel } from './RemedialMapPanel';
import { Roster360Panel } from './Roster360Panel';
import { StudyRoomPanel } from './StudyRoomPanel';

interface StudentLmsZoneViewProps {
  zone2Grades: GradedStudentRecord[];
  studentLockActive: boolean;
  onToggleStudentLock: (locked: boolean) => void;
}

type LmsTab = 'roster' | 'map' | 'studyroom' | 'monthly' | 'parent';

const LMS_TABS: ReadonlyArray<ZoneTab<LmsTab>> = [
  { id: 'roster', label: 'Hồ sơ HS 360°', Icon: Users },
  { id: 'map', label: 'Bản đồ Vá gốc & Tuần', Icon: GitBranch },
  { id: 'studyroom', label: 'Phòng Học 3 Chặng & FSRS', Icon: BookOpenCheck },
  { id: 'monthly', label: 'Báo cáo Tháng & TT22/27', Icon: FileBarChart2 },
  { id: 'parent', label: 'Cổng Phụ huynh', Icon: HeartHandshake },
];

export function StudentLmsZoneView({
  zone2Grades,
  studentLockActive,
  onToggleStudentLock,
}: StudentLmsZoneViewProps) {
  const { firebaseUser, profile, isAuthenticated, isAccountActive, effectiveRole, isStaff } = useAuth();

  const visibleTabs = useMemo<ReadonlyArray<ZoneTab<LmsTab>>>(() => {
    if (isStaff) return LMS_TABS;
    if (effectiveRole === 'parent') {
      return LMS_TABS.filter((t) => t.id === 'parent');
    }
    // Logged-in student: ONLY their own Remedial Map & 3-Stage StudyRoom / FSRS
    return LMS_TABS.filter((t) => t.id === 'map' || t.id === 'studyroom');
  }, [isStaff, effectiveRole]);

  const [tab, setTab] = useState<LmsTab>(() => (isStaff ? 'roster' : effectiveRole === 'parent' ? 'parent' : 'studyroom'));
  const [students, setStudents] = useState<Student360Record[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === tab)) {
      setTab(visibleTabs[0]?.id ?? 'studyroom');
    }
  }, [visibleTabs, tab]);

  // PIN Lock Modal State (salted SHA-256 — ZERO hardcoded default PIN!)
  const [pinModal, setPinModal] = useState<'none' | 'setup-and-lock' | 'unlock'>('none');
  const [pinInput, setPinInput] = useState('');
  const [pinErr, setPinErr] = useState<string | null>(null);

  useEffect(() => {
    void loadStudent360Records().then((list) => {
      setStudents(list);
      setActiveId(list[0]?.id ?? '');
    });
  }, []);

  const persistStudents = (next: Student360Record[]) => {
    setStudents(next);
    void saveStudent360Records(next);
  };

  const canEditOrDeleteStudent = (st: Student360Record) =>
    canModifyOrDeleteResource({
      isAuthenticated,
      role: effectiveRole,
      active: isAccountActive,
      currentUid: firebaseUser?.uid,
      ownerUid: st.ownerUid,
      isShared: st.isShared,
    });

  const activeStudent = students.find((s) => s.id === activeId) ?? students[0] ?? null;

  const handleUpdateStudent = (updated: Student360Record) => {
    if (isStaff && !canEditOrDeleteStudent(updated)) {
      setToast('🔒 Hồ sơ học sinh chung / của GV khác — chỉ Admin hoặc GV tạo ra mới được sửa. Bạn có thể tạo HS mới của lớp mình!');
      setTimeout(() => setToast(null), 4000);
      return;
    }
    persistStudents(students.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleAddStudent = (created: Student360Record) => {
    if (!isStaff || !firebaseUser) return;
    const stamped: Student360Record = {
      ...created,
      ownerUid: firebaseUser.uid,
      isShared: false,
      teacherName: profile?.displayName || firebaseUser.email || created.teacherName,
    };
    persistStudents([stamped, ...students]);
  };

  const handleDeleteStudent = (studentId: string) => {
    const target = students.find((s) => s.id === studentId);
    if (!target || !canEditOrDeleteStudent(target)) {
      setToast('🔒 Không thể xóa hồ sơ chung hoặc hồ sơ học sinh của giáo viên khác.');
      setTimeout(() => setToast(null), 4000);
      return;
    }
    const remaining = students.filter((s) => s.id !== studentId);
    persistStudents(remaining);
    if (activeId === studentId) {
      setActiveId(remaining[0]?.id ?? '');
    }
    setToast(`Đã xóa hồ sơ học sinh "${target.fullName}" do bạn tạo.`);
    setTimeout(() => setToast(null), 3500);
  };

  const handleSyncFromZone2 = () => {
    const res = syncZone2GradesIntoStudent360(students, zone2Grades);
    persistStudents(res.updated);
    setToast(
      `Đã đồng bộ từ Sổ điểm Phòng thi: cập nhật ${res.syncedStudents} học sinh và đẩy ${res.addedCards} lỗi sai mới vào Sổ tay Phục thù FSRS!`
    );
    setTimeout(() => setToast(null), 4500);
  };

  const handleRequestLock = async () => {
    const hasPin = await getStoredTeacherPinHash();
    setPinInput('');
    setPinErr(null);
    if (hasPin) {
      setTab('studyroom');
      onToggleStudentLock(true);
    } else {
      setPinModal('setup-and-lock');
    }
  };

  const handleConfirmPinModal = async () => {
    setPinErr(null);
    if (pinModal === 'setup-and-lock') {
      try {
        await setStoredTeacherPin(pinInput);
        setPinModal('none');
        setTab('studyroom');
        onToggleStudentLock(true);
      } catch (err) {
        setPinErr(err instanceof Error ? err.message : 'Mã PIN không hợp lệ.');
      }
      return;
    }

    if (pinModal === 'unlock') {
      const ok = await verifyTeacherPin(pinInput);
      if (ok) {
        setPinModal('none');
        onToggleStudentLock(false);
      } else {
        setPinErr('Sai mã PIN Giáo viên. Vui lòng thử lại.');
      }
    }
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="rounded-xl bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          {toast}
        </div>
      )}

      {/* Zone Header */}
      <ZoneHeader
        zone="student-lms"
        eyebrow={studentLockActive ? '🔒 Đang khóa Chế độ Học sinh' : 'Quản Trị Học Sinh · FSRS & Socratic'}
        title={
          studentLockActive
            ? `Phòng Học Tập Trung — ${activeStudent?.fullName ?? 'Học sinh'}`
            : 'Hồ sơ Học sinh 360°, Bản đồ Vá gốc & Sổ tay FSRS'
        }
        subtitle={
          !studentLockActive
            ? 'Bản đồ kiến thức S01–S20 · Phòng học 3 Chặng · Sổ tay FSRS · Gia sư Socratic · Báo cáo TT22/27 · Cổng Phụ huynh'
            : undefined
        }
        tabs={studentLockActive ? undefined : visibleTabs}
        activeTab={tab}
        onTabChange={setTab}
        actions={
          isStaff ? (
          <div className="flex flex-wrap items-center gap-2">
            {!studentLockActive && activeStudent && (
              <select
                value={activeStudent.id}
                onChange={(e) => setActiveId(e.target.value)}
                className="rounded-xl px-3 py-2 text-xs font-bold"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    HS: {s.fullName} ({s.className})
                  </option>
                ))}
              </select>
            )}

            {studentLockActive ? (
              <button
                type="button"
                onClick={() => {
                  setPinInput('');
                  setPinErr(null);
                  setPinModal('unlock');
                }}
                className="tbs-btn-gold inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              >
                <Unlock className="h-3.5 w-3.5" /> Mở khóa Giáo viên (PIN)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleRequestLock()}
                className="tbs-pill-btn is-gold"
                title="Ẩn thanh điều hướng và khóa giao diện chỉ cho học sinh học 3 chặng"
              >
                <Lock className="h-3.5 w-3.5" /> Khóa Chế độ Học sinh
              </button>
            )}
          </div>
          ) : undefined
        }
      />

      {activeStudent && (
        <>
          {studentLockActive || tab === 'studyroom' ? (
            <StudyRoomPanel student={activeStudent} onUpdateStudent={handleUpdateStudent} />
          ) : isStaff && tab === 'roster' ? (
            <Roster360Panel
              students={students}
              activeStudentId={activeStudent.id}
              onSelectStudent={setActiveId}
              onAddStudent={handleAddStudent}
              onUpdateStudent={handleUpdateStudent}
              onDeleteStudent={handleDeleteStudent}
              canModifyStudent={canEditOrDeleteStudent}
              onSyncFromZone2={handleSyncFromZone2}
            />
          ) : tab === 'map' ? (
            <RemedialMapPanel student={activeStudent} onUpdateStudent={handleUpdateStudent} />
          ) : isStaff && tab === 'monthly' ? (
            <MonthlyReportPanel student={activeStudent} onUpdateStudent={handleUpdateStudent} />
          ) : (
            <ParentPortalPanel student={activeStudent} />
          )}
        </>
      )}

      {/* Teacher PIN Lock / Unlock Modal */}
      {pinModal !== 'none' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={() => setPinModal('none')}>
          <div className="tbs-card w-full max-w-sm space-y-3.5 p-5 text-xs" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {pinModal === 'setup-and-lock'
                  ? 'Thiết lập Mã PIN Giáo viên (SHA-256)'
                  : 'Nhập Mã PIN Giáo viên để mở khóa'}
              </h3>
              <button type="button" onClick={() => setPinModal('none')}><X className="h-4 w-4" /></button>
            </div>
            <p style={{ color: 'var(--text-muted)' }}>
              {pinModal === 'setup-and-lock'
                ? 'Không sử dụng mã PIN mặc định "1234" như bản cũ. Hãy đặt mã PIN riêng (≥ 4 ký tự) để bảo vệ chế độ khóa học sinh.'
                : 'Nhập mã PIN Giáo viên đã thiết lập để thoát Chế độ Khóa Học sinh.'}
            </p>
            <input
              type="password"
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Nhập mã PIN (≥ 4 ký tự)..."
              className="tbs-mono w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
            />
            {pinErr && <div className="font-semibold text-rose-500">{pinErr}</div>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPinModal('none')} className="rounded-xl px-3.5 py-2 font-semibold" style={{ background: 'var(--bg-surface-2)' }}>Hủy</button>
              <button
                type="button"
                onClick={() => void handleConfirmPinModal()}
                className="rounded-xl px-4 py-2 font-bold text-white"
                style={{ background: 'var(--accent-primary)' }}
              >
                {pinModal === 'setup-and-lock' ? 'Lưu PIN & Khóa ngay' : 'Mở khóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
