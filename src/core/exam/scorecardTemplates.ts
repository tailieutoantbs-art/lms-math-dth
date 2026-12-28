import { getTt22Rank, type GradedStudentRecord } from './scoringEngine';

/**
 * 4 Printable A4 Exam Scorecard Templates (integrated cleanly from EDUMATH v4-unified):
 *  1. bogd      — Mẫu Bộ GD&ĐT (Quốc hiệu, Tiêu ngữ, Chữ ký Giám thị & Thí sinh)
 *  2. sogd      — Mẫu Sở GD&ĐT (Kỳ thi Thử / Học kỳ cấp Sở)
 *  3. school    — Mẫu Cấp Trường TH–THCS–THPT Thanh Bình (TBS)
 *  4. practice  — Phiếu Tự Luyện & Nhận xét Năng lực
 */

export type ScorecardTemplateId = 'bogd' | 'sogd' | 'school' | 'practice';

export const SCORECARD_TEMPLATE_META: Record<
  ScorecardTemplateId,
  { label: string; headerTop: string; headerSub: string }
> = {
  bogd: {
    label: 'Mẫu Bộ GD&ĐT',
    headerTop: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
    headerSub: 'Độc lập - Tự do - Hạnh phúc',
  },
  sogd: {
    label: 'Mẫu Sở GD&ĐT',
    headerTop: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
    headerSub: 'PHIẾU BÁO ĐIỂM KIỂM TRA ĐỊNH KỲ (CHUẨN CV 7991)',
  },
  school: {
    label: 'Cấp Trường TBS',
    headerTop: 'TRƯỜNG TH – THCS – THPT THANH BÌNH (TBS)',
    headerSub: 'CLB VUI HỌC TOÁN TBS · PHIẾU KẾT QUẢ BÀI KIỂM TRA',
  },
  practice: {
    label: 'Phiếu Tự Luyện',
    headerTop: 'CLB VUI HỌC TOÁN TBS — PHIẾU TỰ LUYỆN NĂNG LỰC',
    headerSub: 'Lưu hồ sơ học tập 360° & Theo dõi tiến bộ cá nhân',
  },
};

export function buildPrintableScorecardHtml(
  student: GradedStudentRecord,
  examTitle: string,
  template: ScorecardTemplateId = 'school'
): string {
  const meta = SCORECARD_TEMPLATE_META[template];
  const rank = getTt22Rank(student.total, student.maxPoints, student.status);
  const esc = (s: string) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>Phiếu Điểm A4 — ${esc(student.name)}</title>
<style>
  @page { size: A4 portrait; margin: 16mm; }
  body { font-family: 'Times New Roman', Georgia, serif; color: #0f172a; margin: 0; padding: 18px; }
  .box { border: 2px solid #1e3a8a; border-radius: 12px; padding: 22px 26px; max-width: 760px; margin: 0 auto; }
  .head { text-align: center; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 12px; margin-bottom: 16px; }
  .head h1 { font-size: 16px; margin: 0; letter-spacing: 0.4px; }
  .head h2 { font-size: 13px; margin: 4px 0 0; color: #1d4ed8; }
  .title { text-align: center; font-size: 20px; font-weight: bold; margin: 12px 0; color: #0f172a; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; font-size: 14px; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0 18px; font-size: 14px; }
  th, td { border: 1px solid #94a3b8; padding: 8px 10px; text-align: center; }
  th { background: #eff6ff; color: #1e3a8a; }
  .total { font-size: 24px; font-weight: bold; color: #dc2626; }
  .sign { display: grid; grid-template-columns: 1fr 1fr; text-align: center; margin-top: 28px; font-size: 14px; }
</style>
</head>
<body>
  <div class="box">
    <div class="head">
      <h1>${esc(meta.headerTop)}</h1>
      <h2>${esc(meta.headerSub)}</h2>
    </div>
    <div class="title">PHIẾU ĐIỂM BÀI THI MÔN TOÁN (${esc(meta.label)})</div>
    <div class="grid">
      <div><strong>Họ và tên:</strong> ${esc(student.name)}</div>
      <div><strong>Số báo danh:</strong> ${esc(student.sbd)}</div>
      <div><strong>Lớp:</strong> ${esc(student.className)}</div>
      <div><strong>Mã đề:</strong> ${esc(student.examCode)}</div>
      <div><strong>Kỳ kiểm tra:</strong> ${esc(examTitle)}</div>
      <div><strong>Xếp loại TT22:</strong> ${esc(rank)}</div>
    </div>
    <table>
      <thead>
        <tr>
          <th>P.I Trắc nghiệm</th>
          <th>P.II Đúng/Sai</th>
          <th>P.III Trả lời ngắn</th>
          <th>P.IV Tự luận</th>
          <th>TỔNG ĐIỂM</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${student.p1.toFixed(2)}</td>
          <td>${student.p2.toFixed(2)}</td>
          <td>${student.p3.toFixed(2)}</td>
          <td>${student.p4.toFixed(2)}</td>
          <td class="total">${student.total.toFixed(2)} / ${student.maxPoints}</td>
        </tr>
      </tbody>
    </table>
    <p style="font-size:13px;"><strong>Nguồn chấm:</strong> ${esc(student.source)} ${student.note ? `· <strong>Ghi chú:</strong> ${esc(student.note)}` : ''}</p>
    <div class="sign">
      <div><strong>XÁC NHẬN CỦA GIÁO VIÊN</strong><br/><br/><br/><em>(Ký và ghi rõ họ tên)</em></div>
      <div><strong>CHỮ KÝ THÍ SINH / PHỤ HUYNH</strong><br/><br/><br/><em>(Ký và ghi rõ họ tên)</em></div>
    </div>
  </div>
</body>
</html>`;
}
