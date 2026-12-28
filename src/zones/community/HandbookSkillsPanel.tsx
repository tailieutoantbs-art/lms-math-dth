import { useState } from 'react';
import { BookOpen, CheckCircle2, Copy, Download, ExternalLink, FileSpreadsheet, Package, Sparkles } from 'lucide-react';
import { assetUrl } from '@core/assetUrl';

/**
 * TBS Math Universe — Sổ tay Tiện ích v4, Checklist Trước giờ thi & Gói AI Skills
 * Integrated cleanly from EDUMATH v4-unified (0% duplicate features).
 */

const DOWNLOAD_PACKS = [
  {
    name: 'Gói AI Skill Soạn Đề CV 7991 (tbs-exam-crafter.zip)',
    desc: 'Cài 1 lần vào Gemini Gem / ChatGPT GPT / Claude để bóc tách PDF/Ảnh và tự sinh đề 12-4-6 chuẩn ex_test.',
    href: assetUrl('skills/tbs-exam-crafter.zip'),
    badge: 'AI Skill Đề thi',
  },
  {
    name: 'Gói AI Skill Sinh Đề 14 Game (tbs-game-crafter.zip)',
    desc: 'Tự sinh bộ câu hỏi nhanh cho 14 Game Lớp học & Đấu trường 3D.',
    href: assetUrl('skills/tbs-game-crafter.zip'),
    badge: 'AI Skill Game',
  },
  {
    name: 'Gói AI Skill Infographic A4 (tbs-infographic-crafter.zip)',
    desc: 'Thiết kế trang Infographic tóm tắt lý thuyết 1 trang A4 chuẩn SGK KNTT.',
    href: assetUrl('skills/tbs-infographic-crafter.zip'),
    badge: 'AI Skill A4',
  },
  {
    name: 'Gói LaTeX chuẩn ex_test.sty (Biên dịch Overleaf / TeX Live)',
    desc: 'Tệp ex_test.sty chính thức dùng chung cho toàn bộ đề xuất từ Studio GV.',
    href: assetUrl('ex_test.sty'),
    badge: 'LaTeX Core',
  },
  {
    name: 'Mẫu CSV Cấp Tài khoản Giáo viên TBS',
    desc: 'Biểu mẫu chuẩn để nhập danh sách Giáo viên vào hệ thống quản trị.',
    href: assetUrl('templates/Mau_Cap_Tai_Khoan_Giao_Vien_TBS.csv'),
    badge: 'Mẫu CSV GV',
  },
  {
    name: 'Mẫu CSV Danh sách Học sinh TBS',
    desc: 'Biểu mẫu chuẩn để nhập nhanh SBD, Họ tên, Lớp vào Sổ điểm & Hồ sơ 360°.',
    href: assetUrl('templates/Mau_Cap_Tai_Khoan_Hoc_Sinh_TBS.csv'),
    badge: 'Mẫu CSV HS',
  },
];

const AI_PROMPT_TEMPLATES = [
  {
    title: '1. Tự sinh đề chuẩn Công văn 7991 (12 MC · 4 TF · 6 SA)',
    prompt:
      'Hãy đóng vai chuyên gia soạn đề Toán THPT theo GDPT 2018 & Công văn 7991. Soạn 1 đề kiểm tra Toán 12 (KNTT) chủ đề Nguyên hàm – Tích phân gồm 12 câu Trắc nghiệm (\\choice), 4 câu Đúng/Sai (\\choiceTF có \\itemch) và 6 câu Trả lời ngắn (\\shortans), định dạng LaTeX ex_test chuẩn, có \\loigiai chi tiết.',
  },
  {
    title: '2. Bóc tách PDF / Ảnh đề thi sang mã ex_test',
    prompt:
      'Hãy chuyển đổi toàn bộ câu hỏi trong ảnh/PDF đính kèm sang định dạng LaTeX ex_test (\\begin{ex}...\\end{ex}), giữ nguyên mọi công thức trong $...$, đánh dấu \\True cho đáp án đúng, và tự viết bổ sung \\loigiai ngắn gọn dễ hiểu.',
  },
  {
    title: '3. Tạo câu hỏi Vận dụng thực tế gắn Hình học 3D Oxyz',
    prompt:
      'Soạn 4 câu hỏi Toán 12 dạng Trả lời ngắn (\\shortans) ứng dụng hệ tọa độ Oxyz vào bài toán thực tế (radar, máy bay, vòm cầu, cảm biến), có đáp số là số nguyên hoặc thập phân 1 chữ số.',
  },
  {
    title: '4. Tạo kịch bản Video STEM DTHCut.Edit/1 (5 Track)',
    prompt:
      'Hãy viết 1 kịch bản JSON theo schema "DTHCut.Edit/1" gồm 3 cảnh (slide, math với [[...]] tô sáng vùng biến đổi, geometry có graphExpr theo tham số a) kèm subtitle và voiceScript giọng giáo viên miền Tây thân thiện.',
  },
  {
    title: '5. Tạo bộ 10 câu hỏi nhanh cho 14 Game Lớp học',
    prompt:
      'Tạo 10 câu hỏi trắc nghiệm 4 phương án A/B/C/D môn Toán lớp 9 (Hệ thức Vi-ét & Đường tròn) độ khó Nhận biết – Thông hiểu để tổ chức trò chơi Đua Xe / Kéo Co trên lớp trong 15 phút.',
  },
];

const PROCESS_GUIDES = [
  { title: '00 · Bộ Tài Liệu Quy Trình Tổng Hợp EDUMATH TBS', href: assetUrl('huong-dan/00_Bo_Tai_Lieu_Quy_Trinh_EDUMATH_TBS.html') },
  { title: '01 · Quy Trình Vào Phòng Thi, Game & Tra Cứu Kết Quả (HS)', href: assetUrl('huong-dan/01_Quy_Trinh_Vao_Phong_Thi_Game_Tra_Cuu_Ket_Qua.html') },
  { title: '02 · Quy Trình Tạo Đề Thi 3 Hình Thức (GV & Admin)', href: assetUrl('huong-dan/02_Quy_Trinh_Tao_De_Thi_3_Hinh_Thuc_GV_Admin.html') },
  { title: '03 · Quy Trình Tạo Phòng Thi & Phát Đề Đến Học Sinh', href: assetUrl('huong-dan/03_Quy_Trinh_Tao_Phong_Thi_Phat_De_Den_Hoc_Sinh.html') },
  { title: '04 · Quy Trình Tạo Câu Hỏi & Xây Dựng Ngân Hàng BankQ', href: assetUrl('huong-dan/04_Quy_Trinh_Tao_Cau_Hoi_Xay_Dung_Ngan_Hang_Cau_Hoi.html') },
];

const PRE_EXAM_CHECKLIST = [
  'Kiểm tra tab Linter & CAS Verifier trong Studio GV đạt 0 lỗi cấu trúc CV 7991.',
  'Đặt đúng thời gian làm bài và chế độ Thi nghiêm túc (tách public_exam & answer_key).',
  'Kiểm thử hiển thị công thức KaTeX, hình ảnh R2/Drive và bảng nháp phủ nổi.',
  'Phát hành Mã Phòng thi & chiếu Mã QR thật trên màn hình lớn.',
  'Nhắc học sinh không rời tab trình duyệt (vi phạm vượt ngưỡng sẽ tự động nộp bài).',
];

export function HandbookSkillsPanel() {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopyPrompt = (idx: number, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2500);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Downloadable AI Skill Packs & Templates */}
      <div className="tbs-card space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-extrabold">
            <Package className="h-4 w-4 text-blue-600 dark:text-sky-400" />
            Kho Gói AI Skill, LaTeX Core &amp; Biểu mẫu CSV (Tải trực tiếp 1 chạm)
          </h3>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            Hợp nhất từ EDUMATH v4
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {DOWNLOAD_PACKS.map((p) => (
            <div key={p.href} className="flex flex-col justify-between rounded-2xl p-3.5" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/12 px-2 py-0.5 text-[10px] font-extrabold text-blue-600 dark:text-sky-300">
                  {p.href.endsWith('.csv') ? <FileSpreadsheet className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                  {p.badge}
                </span>
                <div className="font-bold text-sm leading-snug">{p.name}</div>
                <p style={{ color: 'var(--text-muted)' }}>{p.desc}</p>
              </div>
              <a
                href={p.href}
                download
                className="tbs-pill-btn is-active mt-3 justify-center"
              >
                <Download className="h-3.5 w-3.5" /> Tải xuống ngay
              </a>
            </div>
          ))}
        </div>

        {/* 5 Illustrated HTML Process Guides from EDUMATH v4 */}
        <div className="border-t pt-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="mb-2 font-extrabold text-xs">
            📚 Bộ 5 Tài liệu Quy trình Minh họa Chi tiết (HTML A4 — Mở trực tiếp trên trình duyệt)
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {PROCESS_GUIDES.map((g) => (
              <a
                key={g.href}
                href={g.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 font-semibold transition hover:border-indigo-500/40"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <span className="truncate">{g.title}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* 5 Copy-Ready AI Prompts */}
        <div className="tbs-card space-y-3 p-5 lg:col-span-7">
          <h3 className="flex items-center gap-2 text-sm font-extrabold">
            <BookOpen className="h-4 w-4 text-amber-500" /> 5 Câu lệnh AI Mẫu Copy Dùng Ngay (Gemini / ChatGPT / Claude)
          </h3>
          <div className="space-y-2.5">
            {AI_PROMPT_TEMPLATES.map((tpl, idx) => (
              <div key={tpl.title} className="rounded-xl p-3" style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-xs">{tpl.title}</strong>
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(idx, tpl.prompt)}
                    className="tbs-pill-btn"
                  >
                    {copiedIdx === idx ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedIdx === idx ? 'Đã copy!' : 'Copy lệnh'}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {tpl.prompt}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Pre-Exam Checklist & Shortcuts */}
        <div className="space-y-4 lg:col-span-5">
          <div className="tbs-card space-y-2.5 p-5">
            <h3 className="text-sm font-extrabold">Checklist 5 bước Trước giờ Phát đề (Giáo viên)</h3>
            {PRE_EXAM_CHECKLIST.map((item, idx) => (
              <label
                key={idx}
                className="flex cursor-pointer items-start gap-2 rounded-xl p-2.5"
                style={{ background: checked[idx] ? 'rgba(16,185,129,0.12)' : 'var(--bg-surface-2)' }}
              >
                <input
                  type="checkbox"
                  checked={Boolean(checked[idx])}
                  onChange={(e) => setChecked((prev) => ({ ...prev, [idx]: e.target.checked }))}
                  className="mt-0.5"
                />
                <span className={checked[idx] ? 'line-through opacity-75' : ''}>{item}</span>
              </label>
            ))}
          </div>

          <div className="tbs-card space-y-2 p-5">
            <h3 className="text-sm font-extrabold">Bảng Phím tắt Toàn Hệ thống</h3>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between"><span>Mở Bảng Lệnh Nhanh</span><kbd className="tbs-mono rounded px-1.5 py-0.5" style={{ background: 'var(--bg-surface-2)' }}>Ctrl + K</kbd></div>
              <div className="flex justify-between"><span>Đóng hộp thoại / Bảng nháp</span><kbd className="tbs-mono rounded px-1.5 py-0.5" style={{ background: 'var(--bg-surface-2)' }}>Esc</kbd></div>
              <div className="flex justify-between"><span>Bật/Tắt Bảng nháp vô cực</span><kbd className="tbs-mono rounded px-1.5 py-0.5" style={{ background: 'var(--bg-surface-2)' }}>Nút ✏️ Header</kbd></div>
              <div className="flex justify-between"><span>Tăng / Giảm cỡ chữ toàn app</span><kbd className="tbs-mono rounded px-1.5 py-0.5" style={{ background: 'var(--bg-surface-2)' }}>A- / A+</kbd></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
