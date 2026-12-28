/**
 * TBS Math Universe — 3-Tier Socratic Math Tutor Engine
 * Guides students step-by-step via questioning instead of immediately giving away the answer.
 */

export interface SocraticHintBundle {
  tier1Identify: string;
  tier2Transform: string;
  tier3Verify: string;
}

export function generateSocraticHints(stem: string, skillId = '', explain = ''): SocraticHintBundle {
  const lower = `${stem} ${skillId}`.toLowerCase();

  if (/parabol|đỉnh|s16/.test(lower)) {
    return {
      tier1Identify: 'Bước 1 (Nhận diện): Hãy xác định đúng 3 hệ số $a, b, c$ của hàm số bậc hai $y = ax^2 + bx + c$. Hệ số $a$ dương hay âm?',
      tier2Transform: 'Bước 2 (Gợi mở): Hoành độ đỉnh Parabol tính bằng công thức nào? Hãy thử tính $x_I = -\\dfrac{b}{2a}$ rồi thay vào hàm số để tìm $y_I$.',
      tier3Verify: explain || 'Bước 3 (Kiểm chứng): Kiểm tra lại dấu trừ trước $\\dfrac{b}{2a}$ — đây là lỗi sai phổ biến nhất!',
    };
  }

  if (/đạo hàm|cực trị|đồng biến|s17/.test(lower)) {
    return {
      tier1Identify: 'Bước 1 (Nhận diện): Trước hết, tập xác định của hàm số là gì? Có mẫu số hay căn thức cần đặt điều kiện không?',
      tier2Transform: 'Bước 2 (Gợi mở): Tính đạo hàm $y\'$ và giải phương trình $y\' = 0$. Đạo hàm có đổi dấu khi đi qua các nghiệm đó không?',
      tier3Verify: explain || 'Bước 3 (Kiểm chứng): Lập nhanh bảng xét dấu $y\'$ trên từng khoảng và đối chiếu kết luận câu hỏi.',
    };
  }

  if (/tích phân|nguyên hàm|s18/.test(lower)) {
    return {
      tier1Identify: 'Bước 1 (Nhận diện): Hàm dưới dấu tích phân thuộc dạng cơ bản nào ($x^n$, $e^x$, $\\sin x$, $\\cos x$)?',
      tier2Transform: 'Bước 2 (Gợi mở): Hãy tìm một nguyên hàm $F(x)$ rồi kiểm tra lại bằng cách đạo hàm $F\'(x)$ xem có khớp hàm ban đầu không.',
      tier3Verify: explain || 'Bước 3 (Kiểm chứng): Áp dụng Newton–Leibniz $F(b) - F(a)$ (nhớ lấy cận trên TRỪ cận dưới!).',
    };
  }

  if (/ngoặc|âm|s02|hằng đẳng thức|s06/.test(lower)) {
    return {
      tier1Identify: 'Bước 1 (Nhận diện): Quan sát kỹ các dấu trừ `−` đứng trước ngoặc hoặc các bình phương $(a\\pm b)^2$.',
      tier2Transform: 'Bước 2 (Gợi mở): Phá ngoặc từng lớp từ trong ra ngoài; nếu dùng $(a\\pm b)^2$, kiểm tra xem bạn đã viết đủ số hạng $2ab$ chưa?',
      tier3Verify: explain || 'Bước 3 (Kiểm chứng): Thử thay một giá trị đơn giản (như $x=1$ hoặc $x=2$) để tự kiểm tra kết quả rút gọn.',
    };
  }

  return {
    tier1Identify: 'Bước 1 (Đọc kỹ đề): Gạch chân dữ kiện đã cho, điều kiện xác định và đại lượng đề bài yêu cầu tìm.',
    tier2Transform: 'Bước 2 (Kết nối công thức): Bài toán này dùng định lý hoặc công thức nền tảng nào? Hãy viết ra 1 bước biến đổi trung gian đầu tiên.',
    tier3Verify: explain || 'Bước 3 (Tự kiểm tra): Thay ngược đáp số vừa tìm vào giả thiết ban đầu để chắc chắn không nhầm dấu hoặc đơn vị.',
  };
}
