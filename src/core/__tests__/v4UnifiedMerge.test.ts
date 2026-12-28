import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  exportProvisionedStudentsCsv,
  generateTempPassword,
  inferGradeFromClassName,
  parseStudentsCsv,
  parseTeachersCsv,
} from '@core/auth/accountProvisioning';
import {
  SEED_MANAGED_EXAMS,
  generateExamCode,
} from '@core/authoring/examCatalogStore';
import { parseExTestDocument } from '@core/authoring/exTestParser';
import {
  SCORECARD_TEMPLATE_META,
  buildPrintableScorecardHtml,
} from '@core/exam/scorecardTemplates';
import { CLASSROOM_14_GAMES } from '@zones/gamification3d/ClassroomArcadePanel';

const ROOT = path.resolve(__dirname, '..', '..', '..');

describe('EDUMATH v4-unified Integration & Zero-Duplication Verification', () => {
  it('merges 14 unique Classroom Games with local sprite assets', () => {
    expect(CLASSROOM_14_GAMES).toHaveLength(14);
    const ids = new Set(CLASSROOM_14_GAMES.map((g) => g.id));
    expect(ids.size).toBe(14);
    for (const g of CLASSROOM_14_GAMES) {
      const spritePath = path.join(ROOT, 'public', g.sprite.replace(/^\//, ''));
      expect(fs.existsSync(spritePath), `Missing sprite ${g.sprite}`).toBe(true);
    }
  });

  it('includes downloadable AI Skill ZIP packs, ex_test.sty, Infographic A4 template, and CSV templates', () => {
    const requiredAssets = [
      'public/skills/tbs-exam-crafter.zip',
      'public/skills/tbs-game-crafter.zip',
      'public/skills/tbs-infographic-crafter.zip',
      'public/skills/infographic-a4-mau-kntt.html',
      'public/ex_test.sty',
      'public/templates/Mau_Cap_Tai_Khoan_Giao_Vien_TBS.csv',
      'public/templates/Mau_Cap_Tai_Khoan_Hoc_Sinh_TBS.csv',
      'public/huong-dan/00_Bo_Tai_Lieu_Quy_Trinh_EDUMATH_TBS.html',
      'public/huong-dan/01_Quy_Trinh_Vao_Phong_Thi_Game_Tra_Cuu_Ket_Qua.html',
      'public/huong-dan/02_Quy_Trinh_Tao_De_Thi_3_Hinh_Thuc_GV_Admin.html',
      'public/huong-dan/03_Quy_Trinh_Tao_Phong_Thi_Phat_De_Den_Hoc_Sinh.html',
      'public/huong-dan/04_Quy_Trinh_Tao_Cau_Hoi_Xay_Dung_Ngan_Hang_Cau_Hoi.html',
    ];
    for (const rel of requiredAssets) {
      expect(fs.existsSync(path.join(ROOT, rel)), `Missing asset ${rel}`).toBe(true);
    }
  });

  it('generates all 4 printable A4 scorecard templates (Bộ GD&ĐT, Sở GD&ĐT, Trường TBS, Tự luyện)', () => {
    const sample = {
      id: 'stu_1',
      sbd: 'TBS001',
      name: 'Nguyễn Minh Anh',
      className: '12A1',
      examCode: '101',
      status: 'graded' as const,
      source: 'online' as const,
      p1: 2.75,
      p2: 3.5,
      p3: 2.5,
      p4: 0.75,
      total: 9.5,
      maxPoints: 10,
      confidence: 0.98,
      flags: [],
      wrongP1: [],
      wrongP2: [],
      wrongP3: [],
      essayVerdicts: [],
      tabSwitchCount: 0,
      note: 'Làm bài tốt',
      submittedAt: Date.now(),
    };
    const keys = Object.keys(SCORECARD_TEMPLATE_META) as Array<keyof typeof SCORECARD_TEMPLATE_META>;
    expect(keys).toHaveLength(4);
    for (const tpl of keys) {
      const html = buildPrintableScorecardHtml(sample, 'Kiểm tra Giữa kỳ 1', tpl);
      expect(html).toContain('Nguyễn Minh Anh');
      expect(html).toContain('9.50');
      expect(html).toContain(SCORECARD_TEMPLATE_META[tpl].headerTop);
    }
  });

  it('parses & exports student/teacher provisioning CSVs with auto temp passwords', () => {
    const csv = `MaHS,HoTen,Lop\nHS1201,Nguyễn Văn An,12A1\nHS0905,Trần Thị Bình,9A2`;
    const students = parseStudentsCsv(csv);
    expect(students).toHaveLength(2);
    expect(students[0]!.grade).toBe(12);
    expect(students[1]!.grade).toBe(9);
    expect(students[0]!.tempPassword).toMatch(/^TBS-[A-Z0-9]{6}$/);
    expect(students[0]!.mustChangePassword).toBe(true);
    expect(inferGradeFromClassName('10A3')).toBe(10);
    expect(generateTempPassword('TBS')).toMatch(/^TBS-[A-Z0-9]{6}$/);

    const exported = exportProvisionedStudentsCsv(students);
    expect(exported).toContain('HS1201');
    expect(exported).toContain('Nguyễn Văn An');

    const teachers = parseTeachersCsv(`Email,HoTen,ToChuyenMon,VaiTro\ngv1@tbs.edu.vn,Thầy Minh,Tổ Toán,teacher`);
    expect(teachers).toHaveLength(1);
    expect(teachers[0]!.email).toBe('gv1@tbs.edu.vn');
    expect(teachers[0]!.role).toBe('teacher');
  });

  it('provides valid seeded managed exams and generates structured exam codes', () => {
    expect(SEED_MANAGED_EXAMS.length).toBeGreaterThanOrEqual(2);
    for (const ex of SEED_MANAGED_EXAMS) {
      const parsed = parseExTestDocument(ex.tex);
      expect(parsed.length).toBe(ex.questionCount);
    }
    expect(generateExamCode(12)).toMatch(/^T12-[A-Z0-9]{4}$/);
    expect(generateExamCode(9)).toMatch(/^T09-[A-Z0-9]{4}$/);
  });
});
