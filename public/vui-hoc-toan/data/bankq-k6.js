/* ============================================================================
 * VUI HỌC TOÁN TBS — NGÂN HÀNG CÂU HỎI TOÁN LỚP 6 (CHUẨN GDPT 2018)
 * Giai đoạn 2: Vương Quốc Nguyên Tố Cổ Đại 3D (7 Ải · 21 Bài + 7 Boss · 105 câu)
 * Tương thích 100% cấu trúc BankQ-Hung (MC / SA · NB / TH / VD · KaTeX)
 * ============================================================================ */
window.TBS_BANKQ_K6 = {
  meta: {
    source: 'VUI HỌC TOÁN TBS — Chuẩn GDPT 2018 Lớp 6',
    grade: 6,
    total: 105,
    updatedAt: '2026-12-21'
  },
  questions: [
    // ========================================================================
    // CHƯƠNG 1: TẬP HỢP VÀ SỐ TỰ NHIÊN (15 câu)
    // ========================================================================
    // Bài 1: Tập hợp và các phần tử
    {
      id: 'T06C01B01-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 1: Tập hợp & Phần tử',
      question: 'Cho tập hợp $A = \\{2; 4; 6; 8\\}$. Khẳng định nào sau đây đúng?',
      options: ['$5 \\in A$', '$4 \\in A$', '$6 \\notin A$', '$2 \\notin A$'],
      answer: 'B',
      explain: 'Số $4$ là một phần tử nằm trong tập hợp $A$, nên $4 \\in A$. Chọn B.'
    },
    {
      id: 'T06C01B01-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 1: Tập hợp & Phần tử',
      question: 'Tập hợp các số tự nhiên nhỏ hơn $4$ viết bằng cách liệt kê phần tử là',
      options: ['$\\{1; 2; 3\\}$', '$\\{0; 1; 2; 3\\}$', '$\\{0; 1; 2; 3; 4\\}$', '$\\{1; 2; 3; 4\\}$'],
      answer: 'B',
      explain: 'Số tự nhiên bắt đầu từ $0$, nhỏ hơn $4$ gồm $0; 1; 2; 3$. Chọn B.'
    },
    {
      id: 'T06C01B01-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 1: Tập hợp & Phần tử',
      question: 'Số La Mã $\\text{XIV}$ biểu diễn số tự nhiên nào trong hệ thập phân?',
      options: ['$16$', '$14$', '$24$', '$19$'],
      answer: 'B',
      explain: '$\\text{X} = 10$ và $\\text{IV} = 4$, nên $\\text{XIV} = 10 + 4 = 14$. Chọn B.'
    },
    {
      id: 'T06C01B01-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 1: Tập hợp & Phần tử',
      question: 'Tập hợp $M = \\{x \\in \\mathbb{N} \\mid 5 < x \\le 9\\}$ có bao nhiêu phần tử?',
      options: ['$3$ phần tử', '$4$ phần tử', '$5$ phần tử', '$6$ phần tử'],
      answer: 'B',
      explain: 'Các phần tử của $M$ là $6; 7; 8; 9$. Vậy $M$ có $4$ phần tử. Chọn B.'
    },
    {
      id: 'T06C01B01-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 1: Tập hợp & Phần tử',
      question: 'Tập hợp các số tự nhiên chẵn từ $10$ đến $24$ (kể cả $10$ và $24$) có tất cả bao nhiêu phần tử?',
      answer: '8',
      explain: 'Công thức số phần tử cách đều: $(24 - 10) : 2 + 1 = 8$ phần tử ($10; 12; 14; 16; 18; 20; 22; 24$).'
    },

    // Bài 2: Lũy thừa & Thứ tự thực hiện phép tính
    {
      id: 'T06C01B02-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 2: Lũy thừa & Thứ tự phép tính',
      question: 'Giá trị của lũy thừa $2^4$ bằng',
      options: ['$8$', '$16$', '$6$', '$32$'],
      answer: 'B',
      explain: '$2^4 = 2 \\cdot 2 \\cdot 2 \\cdot 2 = 16$. Chọn B.'
    },
    {
      id: 'T06C01B02-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 2: Lũy thừa & Thứ tự phép tính',
      question: 'Viết tích $5^3 \\cdot 5^4$ dưới dạng một lũy thừa ta được',
      options: ['$5^{12}$', '$5^7$', '$25^7$', '$5^1$'],
      answer: 'B',
      explain: 'Nhân hai lũy thừa cùng cơ số: $5^3 \\cdot 5^4 = 5^{3+4} = 5^7$. Chọn B.'
    },
    {
      id: 'T06C01B02-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 2: Lũy thừa & Thứ tự phép tính',
      question: 'Giá trị của biểu thức $3^2 \\cdot 4 - 2^3$ bằng',
      options: ['$28$', '$16$', '$20$', '$30$'],
      answer: 'A',
      explain: 'Tính lũy thừa trước: $3^2 = 9$, $2^3 = 8$. Ta có $9 \\cdot 4 - 8 = 36 - 8 = 28$. Chọn A.'
    },
    {
      id: 'T06C01B02-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 2: Lũy thừa & Thứ tự phép tính',
      question: 'Kết quả của phép chia lũy thừa $7^6 : 7^4 + 2026^0$ là',
      options: ['$49$', '$50$', '$15$', '$48$'],
      answer: 'B',
      explain: '$7^6 : 7^4 = 7^2 = 49$ và $2026^0 = 1$. Tổng bằng $49 + 1 = 50$. Chọn B.'
    },
    {
      id: 'T06C01B02-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 2: Lũy thừa & Thứ tự phép tính',
      question: 'Tìm số tự nhiên $x$ thỏa mãn $2^x = 32$. Giá trị của $x$ là bao nhiêu?',
      answer: '5',
      explain: 'Vì $32 = 2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = 2^5$, nên $x = 5$.'
    },

    // Bài 3: Quan hệ chia hết, Số nguyên tố, ƯCLN & BCNN
    {
      id: 'T06C01B03-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 3: Chia hết · ƯCLN · BCNN',
      question: 'Trong các số sau, số nào là số nguyên tố?',
      options: ['$1$', '$9$', '$13$', '$15$'],
      answer: 'C',
      explain: 'Số $13$ lớn hơn $1$ và chỉ có hai ước là $1$ và $13$ nên là số nguyên tố. Chọn C.'
    },
    {
      id: 'T06C01B03-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 3: Chia hết · ƯCLN · BCNN',
      question: 'Số nào dưới đây chia hết cho cả $2; 3; 5$ và $9$?',
      options: ['$135$', '$180$', '$150$', '$210$'],
      answer: 'B',
      explain: 'Chia hết cho $2$ và $5$ → tận cùng là $0$. Tổng chữ số của $180$ là $1+8+0=9$ chia hết cho $3$ và $9$. Chọn B.'
    },
    {
      id: 'T06C01B03-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 3: Chia hết · ƯCLN · BCNN',
      question: 'Tìm $\\text{ƯCLN}(18, 24)$',
      options: ['$3$', '$6$', '$9$', '$12$'],
      answer: 'B',
      explain: '$18 = 2 \\cdot 3^2$, $24 = 2^3 \\cdot 3$. Thừa số chung với số mũ nhỏ nhất: $2 \\cdot 3 = 6$. Chọn B.'
    },
    {
      id: 'T06C01B03-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 3: Chia hết · ƯCLN · BCNN',
      question: 'Tìm $\\text{BCNN}(12, 15)$',
      options: ['$30$', '$45$', '$60$', '$180$'],
      answer: 'C',
      explain: '$12 = 2^2 \\cdot 3$, $15 = 3 \\cdot 5$. Vậy $\\text{BCNN}(12, 15) = 2^2 \\cdot 3 \\cdot 5 = 60$. Chọn C.'
    },
    {
      id: 'T06C01B03-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 1: Tập hợp và Số tự nhiên',
      topic: 'Bài 3: Chia hết · ƯCLN · BCNN',
      question: 'Có $24$ viên ngọc lửa và $36$ viên ngọc băng muốn chia đều vào nhiều túi nhất có thể sao cho mỗi túi có số ngọc mỗi loại như nhau. Hỏi chia được nhiều nhất bao nhiêu túi?',
      answer: '12',
      explain: 'Số túi nhiều nhất là $\\text{ƯCLN}(24, 36) = 12$ (túi).'
    },

    // ========================================================================
    // CHƯƠNG 2: SỐ NGUYÊN (15 câu)
    // ========================================================================
    // Bài 4: Số nguyên & Thứ tự trong tập số nguyên
    {
      id: 'T06C02B04-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 4: Số nguyên & Thứ tự',
      question: 'Số đối của số nguyên $-15$ là',
      options: ['$-15$', '$15$', '$0$', '$\\dfrac{1}{15}$'],
      answer: 'B',
      explain: 'Hai số đối nhau có tổng bằng $0$. Số đối của $-15$ là $15$. Chọn B.'
    },
    {
      id: 'T06C02B04-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 4: Số nguyên & Thứ tự',
      question: 'Trong các số $-8; 0; -3; 2$, số nguyên nhỏ nhất là',
      options: ['$0$', '$-3$', '$-8$', '$2$'],
      answer: 'C',
      explain: 'Trên trục số nằm ngang, điểm $-8$ nằm bên trái nhất nên $-8$ là số nhỏ nhất. Chọn C.'
    },
    {
      id: 'T06C02B04-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 4: Số nguyên & Thứ tự',
      question: 'Sắp xếp các số nguyên $-5; 3; -1; 0; -9$ theo thứ tự tăng dần là',
      options: ['$-1; -5; -9; 0; 3$', '$-9; -5; -1; 0; 3$', '$0; -1; 3; -5; -9$', '$3; 0; -1; -5; -9$'],
      answer: 'B',
      explain: 'Ta có $-9 < -5 < -1 < 0 < 3$. Chọn B.'
    },
    {
      id: 'T06C02B04-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 4: Số nguyên & Thứ tự',
      question: 'Nhiệt độ đỉnh núi băng buổi sáng là $-4^\\circ\\text{C}$, buổi trưa tăng thêm $7^\\circ\\text{C}$. Nhiệt độ buổi trưa là',
      options: ['$-11^\\circ\\text{C}$', '$3^\\circ\\text{C}$', '$-3^\\circ\\text{C}$', '$11^\\circ\\text{C}$'],
      answer: 'B',
      explain: '$-4 + 7 = 3^\\circ\\text{C}$. Chọn B.'
    },
    {
      id: 'T06C02B04-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 4: Số nguyên & Thứ tự',
      question: 'Có tất cả bao nhiêu số nguyên $x$ thỏa mãn $-3 \\le x < 4$?',
      answer: '7',
      explain: 'Các số nguyên $x$ gồm: $-3; -2; -1; 0; 1; 2; 3$. Có tất cả $7$ số nguyên.'
    },

    // Bài 5: Phép cộng và phép trừ số nguyên
    {
      id: 'T06C02B05-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 5: Cộng & Trừ số nguyên',
      question: 'Kết quả của phép tính $(-12) + (-8)$ là',
      options: ['$-4$', '$-20$', '$20$', '$4$'],
      answer: 'B',
      explain: 'Cộng hai số nguyên âm: đặt dấu $-$ rồi cộng hai phần số tự nhiên: $-(12 + 8) = -20$. Chọn B.'
    },
    {
      id: 'T06C02B05-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 5: Cộng & Trừ số nguyên',
      question: 'Kết quả của phép tính $15 + (-23)$ là',
      options: ['$8$', '$-8$', '$-38$', '$38$'],
      answer: 'B',
      explain: 'Cộng hai số nguyên trái dấu: $-(23 - 15) = -8$. Chọn B.'
    },
    {
      id: 'T06C02B05-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 5: Cộng & Trừ số nguyên',
      question: 'Kết quả của phép trừ $7 - (-9)$ là',
      options: ['$-2$', '$2$', '$16$', '$-16$'],
      answer: 'C',
      explain: 'Trừ đi một số nguyên là cộng với số đối của nó: $7 - (-9) = 7 + 9 = 16$. Chọn C.'
    },
    {
      id: 'T06C02B05-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 5: Cộng & Trừ số nguyên',
      question: 'Tính nhanh tổng $S = (-25) + 47 + 25 + (-17)$',
      options: ['$30$', '$-30$', '$64$', '$20$'],
      answer: 'A',
      explain: 'Nhóm số đối: $[(-25) + 25] + [47 + (-17)] = 0 + 30 = 30$. Chọn A.'
    },
    {
      id: 'T06C02B05-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 5: Cộng & Trừ số nguyên',
      question: 'Tìm số nguyên $x$ biết $x + 14 = 5$. Giá trị của $x$ bằng bao nhiêu?',
      answer: '-9',
      explain: '$x = 5 - 14 = -9$.'
    },

    // Bài 6: Nhân, chia & Bội ước số nguyên
    {
      id: 'T06C02B06-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 6: Nhân & Chia số nguyên',
      question: 'Kết quả của phép nhân $(-6) \\cdot (-5)$ là',
      options: ['$-30$', '$30$', '$-11$', '$11$'],
      answer: 'B',
      explain: 'Tích của hai số nguyên âm là một số nguyên dương: $(-6)\\cdot(-5) = 30$. Chọn B.'
    },
    {
      id: 'T06C02B06-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 6: Nhân & Chia số nguyên',
      question: 'Kết quả của phép chia $(-48) : 6$ là',
      options: ['$8$', '$-8$', '$-6$', '$6$'],
      answer: 'B',
      explain: 'Thương của hai số nguyên khác dấu là số âm: $(-48) : 6 = -8$. Chọn B.'
    },
    {
      id: 'T06C02B06-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 6: Nhân & Chia số nguyên',
      question: 'Tính giá trị biểu thức $P = (-4) \\cdot 7 \\cdot (-25)$',
      options: ['$-700$', '$700$', '$140$', '$-140$'],
      answer: 'B',
      explain: 'Nhóm $[(-4)\\cdot(-25)] \\cdot 7 = 100 \\cdot 7 = 700$. Chọn B.'
    },
    {
      id: 'T06C02B06-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 6: Nhân & Chia số nguyên',
      question: 'Tính hợp lý $A = (-15) \\cdot 38 + (-15) \\cdot 62$',
      options: ['$1500$', '$-1500$', '$-150$', '$150$'],
      answer: 'B',
      explain: '$A = (-15) \\cdot (38 + 62) = (-15) \\cdot 100 = -1500$. Chọn B.'
    },
    {
      id: 'T06C02B06-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 2: Số nguyên',
      topic: 'Bài 6: Nhân & Chia số nguyên',
      question: 'Tìm số nguyên $x$ biết $(-3) \\cdot x = 27$. Giá trị của $x$ bằng bao nhiêu?',
      answer: '-9',
      explain: '$x = 27 : (-3) = -9$.'
    },

    // ========================================================================
    // CHƯƠNG 3: HÌNH HỌC TRỰC QUAN & ĐỐI XỨNG (15 câu)
    // ========================================================================
    // Bài 7: Tam giác đều, Hình vuông, Lục giác đều
    {
      id: 'T06C03B07-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 7: Tam giác đều · Hình vuông · Lục giác đều',
      question: 'Mỗi góc trong của một tam giác đều có số đo bằng',
      options: ['$45^\\circ$', '$60^\\circ$', '$90^\\circ$', '$120^\\circ$'],
      answer: 'B',
      explain: 'Tam giác đều có $3$ cạnh bằng nhau và $3$ góc bằng nhau, mỗi góc bằng $60^\\circ$. Chọn B.'
    },
    {
      id: 'T06C03B07-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 7: Tam giác đều · Hình vuông · Lục giác đều',
      question: 'Một hình lục giác đều được ghép từ bao nhiêu tam giác đều bằng nhau?',
      options: ['$4$', '$5$', '$6$', '$8$'],
      answer: 'C',
      explain: 'Hình lục giác đều được tạo thành từ $6$ tam giác đều bằng nhau có chung đỉnh ở tâm. Chọn C.'
    },
    {
      id: 'T06C03B07-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 7: Tam giác đều · Hình vuông · Lục giác đều',
      question: 'Chu vi hình lục giác đều có cạnh dài $7\\text{ cm}$ là',
      options: ['$28\\text{ cm}$', '$42\\text{ cm}$', '$35\\text{ cm}$', '$49\\text{ cm}$'],
      answer: 'B',
      explain: 'Lục giác đều có $6$ cạnh bằng nhau: $C = 6 \\times 7 = 42\\text{ cm}$. Chọn B.'
    },
    {
      id: 'T06C03B07-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 7: Tam giác đều · Hình vuông · Lục giác đều',
      question: 'Một hình vuông có chu vi $36\\text{ cm}$. Diện tích của hình vuông đó là',
      options: ['$36\\text{ cm}^2$', '$81\\text{ cm}^2$', '$72\\text{ cm}^2$', '$64\\text{ cm}^2$'],
      answer: 'B',
      explain: 'Cạnh hình vuông $= 36 : 4 = 9\\text{ cm}$. Diện tích $= 9 \\times 9 = 81\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T06C03B07-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 7: Tam giác đều · Hình vuông · Lục giác đều',
      question: 'Một hình lục giác đều có độ dài một cạnh là $5\\text{ cm}$. Độ dài đường chéo chính của lục giác đều đó bằng bao nhiêu cm?',
      answer: '10',
      explain: 'Đường chéo chính của lục giác đều dài gấp đôi cạnh: $2 \\times 5 = 10\\text{ cm}$.'
    },

    // Bài 8: Hình thoi, Hình bình hành, Hình thang cân
    {
      id: 'T06C03B08-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 8: Hình thoi · Bình hành · Thang cân',
      question: 'Hai đường chéo của hình thoi có tính chất nào sau đây?',
      options: ['Song song với nhau', 'Vuông góc với nhau', 'Luôn bằng nhau', 'Không cắt nhau'],
      answer: 'B',
      explain: 'Hai đường chéo của hình thoi vuông góc với nhau và cắt nhau tại trung điểm mỗi đường. Chọn B.'
    },
    {
      id: 'T06C03B08-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 8: Hình thoi · Bình hành · Thang cân',
      question: 'Diện tích hình bình hành có độ dài đáy $12\\text{ cm}$ và chiều cao tương ứng $5\\text{ cm}$ là',
      options: ['$30\\text{ cm}^2$', '$60\\text{ cm}^2$', '$34\\text{ cm}^2$', '$17\\text{ cm}^2$'],
      answer: 'B',
      explain: 'Diện tích hình bình hành $S = a \\cdot h = 12 \\cdot 5 = 60\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T06C03B08-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 8: Hình thoi · Bình hành · Thang cân',
      question: 'Diện tích hình thoi có độ dài hai đường chéo là $10\\text{ cm}$ và $8\\text{ cm}$ bằng',
      options: ['$80\\text{ cm}^2$', '$40\\text{ cm}^2$', '$18\\text{ cm}^2$', '$36\\text{ cm}^2$'],
      answer: 'B',
      explain: '$S = \\dfrac{1}{2} d_1 d_2 = \\dfrac{10 \\times 8}{2} = 40\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T06C03B08-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 8: Hình thoi · Bình hành · Thang cân',
      question: 'Trong hình thang cân, hai đường chéo luôn',
      options: ['Vuông góc nhau', 'Bằng nhau', 'Song song nhau', 'Bằng độ dài đáy lớn'],
      answer: 'B',
      explain: 'Hình thang cân có hai cạnh bên bằng nhau và hai đường chéo bằng nhau. Chọn B.'
    },
    {
      id: 'T06C03B08-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 8: Hình thoi · Bình hành · Thang cân',
      question: 'Một viên gạch hình thoi có diện tích $48\\text{ cm}^2$ và một đường chéo dài $12\\text{ cm}$. Độ dài đường chéo còn lại bằng bao nhiêu cm?',
      answer: '8',
      explain: 'Đường chéo còn lại $d_2 = \\dfrac{2 \\cdot S}{d_1} = \\dfrac{2 \\cdot 48}{12} = 8\\text{ cm}$.'
    },

    // Bài 9: Trục đối xứng & Tâm đối xứng
    {
      id: 'T06C03B09-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 9: Trục đối xứng & Tâm đối xứng',
      question: 'Hình vuông có bao nhiêu trục đối xứng?',
      options: ['$2$', '$3$', '$4$', '$6$'],
      answer: 'C',
      explain: 'Hình vuông có $4$ trục đối xứng: $2$ đường chéo và $2$ đường thẳng đi qua trung điểm hai cạnh đối. Chọn C.'
    },
    {
      id: 'T06C03B09-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 9: Trục đối xứng & Tâm đối xứng',
      question: 'Hình nào dưới đây KHÔNG có tâm đối xứng?',
      options: ['Hình vuông', 'Hình bình hành', 'Tam giác đều', 'Hình chữ nhật'],
      answer: 'C',
      explain: 'Tam giác đều chỉ có $3$ trục đối xứng, không có tâm đối xứng. Chọn C.'
    },
    {
      id: 'T06C03B09-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 9: Trục đối xứng & Tâm đối xứng',
      question: 'Trong các chữ cái in hoa $\\text{H, A, M, N}$, chữ cái nào có cả trục đối xứng và tâm đối xứng?',
      options: ['Chữ $\\text{A}$', 'Chữ $\\text{H}$', 'Chữ $\\text{M}$', 'Chữ $\\text{N}$'],
      answer: 'B',
      explain: 'Chữ $\\text{H}$ có $2$ trục đối xứng (ngang và dọc) và $1$ tâm đối xứng ở chính giữa. Chọn B.'
    },
    {
      id: 'T06C03B09-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 9: Trục đối xứng & Tâm đối xứng',
      question: 'Hình tròn có bao nhiêu trục đối xứng?',
      options: ['$1$', '$2$', '$4$', 'Vô số'],
      answer: 'D',
      explain: 'Mọi đường thẳng đi qua tâm hình tròn đều là trục đối xứng nên hình tròn có vô số trục đối xứng. Chọn D.'
    },
    {
      id: 'T06C03B09-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 3: Hình học trực quan & Đối xứng',
      topic: 'Bài 9: Trục đối xứng & Tâm đối xứng',
      question: 'Hình lục giác đều có tất cả bao nhiêu trục đối xứng?',
      answer: '6',
      explain: 'Lục giác đều có $6$ trục đối xứng: $3$ đường chéo chính và $3$ đường nối trung điểm các cặp cạnh đối.'
    },

    // ========================================================================
    // CHƯƠNG 4: PHÂN SỐ (15 câu)
    // ========================================================================
    // Bài 10: Phân số bằng nhau & So sánh phân số
    {
      id: 'T06C04B10-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 10: Phân số bằng nhau & So sánh',
      question: 'Rút gọn phân số $\\dfrac{-12}{18}$ về dạng tối giản ta được',
      options: ['$\\dfrac{-2}{3}$', '$\\dfrac{2}{3}$', '$\\dfrac{-4}{6}$', '$\\dfrac{-3}{2}$'],
      answer: 'A',
      explain: 'Chia cả tử và mẫu cho $\\text{ƯCLN}(12, 18) = 6$: $\\dfrac{-12}{18} = \\dfrac{-2}{3}$. Chọn A.'
    },
    {
      id: 'T06C04B10-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 10: Phân số bằng nhau & So sánh',
      question: 'Phân số nào bằng phân số $\\dfrac{3}{5}$?',
      options: ['$\\dfrac{9}{10}$', '$\\dfrac{-6}{-10}$', '$\\dfrac{-3}{5}$', '$\\dfrac{6}{15}$'],
      answer: 'B',
      explain: 'Nhân cả tử và mẫu của $\\dfrac{3}{5}$ với $-2$ ta được $\\dfrac{-6}{-10}$. Chọn B.'
    },
    {
      id: 'T06C04B10-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 10: Phân số bằng nhau & So sánh',
      question: 'Tìm số nguyên $x$ biết $\\dfrac{x}{6} = \\dfrac{-2}{3}$',
      options: ['$x = 4$', '$x = -4$', '$x = -3$', '$x = -6$'],
      answer: 'B',
      explain: 'Quy tắc bằng nhau: $3x = 6 \\cdot (-2) = -12 \\Rightarrow x = -4$. Chọn B.'
    },
    {
      id: 'T06C04B10-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 10: Phân số bằng nhau & So sánh',
      question: 'Hỗn số $3\\dfrac{2}{5}$ viết dưới dạng phân số là',
      options: ['$\\dfrac{17}{5}$', '$\\dfrac{11}{5}$', '$\\dfrac{15}{5}$', '$\\dfrac{13}{5}$'],
      answer: 'A',
      explain: '$3\\dfrac{2}{5} = \\dfrac{3 \\cdot 5 + 2}{5} = \\dfrac{17}{5}$. Chọn A.'
    },
    {
      id: 'T06C04B10-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 10: Phân số bằng nhau & So sánh',
      question: 'Tìm số nguyên $x$ thỏa mãn $\\dfrac{-5}{8} = \\dfrac{x}{24}$. Giá trị của $x$ bằng bao nhiêu?',
      answer: '-15',
      explain: 'Nhân cả tử và mẫu với $3$: $\\dfrac{-5}{8} = \\dfrac{-15}{24} \\Rightarrow x = -15$.'
    },

    // Bài 11: Phép cộng và phép trừ phân số
    {
      id: 'T06C04B11-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 11: Cộng & Trừ phân số',
      question: 'Kết quả của phép tính $\\dfrac{-5}{7} + \\dfrac{2}{7}$ là',
      options: ['$\\dfrac{-3}{7}$', '$\\dfrac{3}{7}$', '$\\dfrac{-7}{7}$', '$\\dfrac{-3}{14}$'],
      answer: 'A',
      explain: 'Cộng tử giữ nguyên mẫu: $\\dfrac{-5 + 2}{7} = \\dfrac{-3}{7}$. Chọn A.'
    },
    {
      id: 'T06C04B11-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 11: Cộng & Trừ phân số',
      question: 'Số đối của phân số $\\dfrac{-4}{9}$ là',
      options: ['$\\dfrac{4}{9}$', '$\\dfrac{9}{4}$', '$\\dfrac{-9}{4}$', '$\\dfrac{4}{-9}$'],
      answer: 'A',
      explain: 'Số đối của $\\dfrac{-4}{9}$ là $\\dfrac{4}{9}$ vì tổng của chúng bằng $0$. Chọn A.'
    },
    {
      id: 'T06C04B11-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 11: Cộng & Trừ phân số',
      question: 'Kết quả của phép tính $\\dfrac{1}{2} + \\dfrac{1}{3}$ là',
      options: ['$\\dfrac{2}{5}$', '$\\dfrac{5}{6}$', '$\\dfrac{1}{6}$', '$\\dfrac{2}{6}$'],
      answer: 'B',
      explain: 'Quy đồng mẫu chung $6$: $\\dfrac{3}{6} + \\dfrac{2}{6} = \\dfrac{5}{6}$. Chọn B.'
    },
    {
      id: 'T06C04B11-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 11: Cộng & Trừ phân số',
      question: 'Tính nhanh $B = \\dfrac{5}{11} + \\dfrac{-3}{7} + \\dfrac{6}{11} + \\dfrac{-4}{7}$',
      options: ['$0$', '$1$', '$2$', '$-1$'],
      answer: 'A',
      explain: 'Nhóm cùng mẫu: $\\left(\\dfrac{5}{11} + \\dfrac{6}{11}\\right) + \\left(\\dfrac{-3}{7} + \\dfrac{-4}{7}\\right) = 1 + (-1) = 0$. Chọn A.'
    },
    {
      id: 'T06C04B11-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 11: Cộng & Trừ phân số',
      question: 'Tính giá trị của biểu thức $M = \\dfrac{7}{4} - \\dfrac{3}{4} + 2$. Kết quả là bao nhiêu?',
      answer: '3',
      explain: '$\\dfrac{7}{4} - \\dfrac{3}{4} = \\dfrac{4}{4} = 1$. Do đó $M = 1 + 2 = 3$.'
    },

    // Bài 12: Nhân, chia phân số & Hai bài toán cơ bản về phân số
    {
      id: 'T06C04B12-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 12: Nhân chia & Bài toán phân số',
      question: 'Kết quả của phép nhân $\\dfrac{-3}{4} \\cdot \\dfrac{8}{9}$ sau khi rút gọn là',
      options: ['$\\dfrac{-2}{3}$', '$\\dfrac{2}{3}$', '$\\dfrac{-1}{3}$', '$\\dfrac{-24}{36}$'],
      answer: 'A',
      explain: '$\\dfrac{-3 \\cdot 8}{4 \\cdot 9} = \\dfrac{-24}{36} = \\dfrac{-2}{3}$. Chọn A.'
    },
    {
      id: 'T06C04B12-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 12: Nhân chia & Bài toán phân số',
      question: 'Số nghịch đảo của phân số $\\dfrac{-5}{7}$ là',
      options: ['$\\dfrac{5}{7}$', '$\\dfrac{-7}{5}$', '$\\dfrac{7}{5}$', '$1$'],
      answer: 'B',
      explain: 'Hai số nghịch đảo có tích bằng $1$: $\\dfrac{-5}{7} \\cdot \\dfrac{-7}{5} = 1$. Chọn B.'
    },
    {
      id: 'T06C04B12-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 12: Nhân chia & Bài toán phân số',
      question: 'Tính $\\dfrac{3}{5}$ của $45$ viên pha lê',
      options: ['$15$', '$27$', '$75$', '$25$'],
      answer: 'B',
      explain: 'Muốn tìm giá trị phân số của một số, ta lấy số đó nhân với phân số: $45 \\cdot \\dfrac{3}{5} = 27$. Chọn B.'
    },
    {
      id: 'T06C04B12-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 12: Nhân chia & Bài toán phân số',
      question: 'Tìm một số biết $\\dfrac{2}{3}$ của số đó bằng $18$',
      options: ['$12$', '$27$', '$36$', '$24$'],
      answer: 'B',
      explain: 'Số cần tìm là $18 : \\dfrac{2}{3} = 18 \\cdot \\dfrac{3}{2} = 27$. Chọn B.'
    },
    {
      id: 'T06C04B12-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 4: Phân số',
      topic: 'Bài 12: Nhân chia & Bài toán phân số',
      question: 'Một rương có $60$ đồng tiền vàng. Dũng sĩ dùng $\\dfrac{2}{5}$ số vàng để rèn kiếm. Hỏi trong rương còn lại bao nhiêu đồng tiền vàng?',
      answer: '36',
      explain: 'Số vàng đã dùng $= 60 \\cdot \\dfrac{2}{5} = 24$. Còn lại $60 - 24 = 36$ đồng vàng.'
    },

    // ========================================================================
    // CHƯƠNG 5: SỐ THẬP PHÂN (15 câu)
    // ========================================================================
    // Bài 13: Số thập phân âm & Làm tròn số
    {
      id: 'T06C05B13-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 13: Số thập phân & Làm tròn',
      question: 'Số đối của số thập phân $-4{,}75$ là',
      options: ['$4{,}75$', '$-4{,}75$', '$47{,}5$', '$0{,}475$'],
      answer: 'A',
      explain: 'Số đối của $-4{,}75$ là $4{,}75$. Chọn A.'
    },
    {
      id: 'T06C05B13-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 13: Số thập phân & Làm tròn',
      question: 'Phân số thập phân $\\dfrac{-37}{100}$ viết dưới dạng số thập phân là',
      options: ['$-3{,}7$', '$-0{,}37$', '$-0{,}037$', '$0{,}37$'],
      answer: 'B',
      explain: '$\\dfrac{-37}{100} = -0{,}37$. Chọn B.'
    },
    {
      id: 'T06C05B13-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 13: Số thập phân & Làm tròn',
      question: 'Làm tròn số $32{,}648$ đến hàng phần trăm ta được',
      options: ['$32{,}64$', '$32{,}65$', '$32{,}6$', '$33$'],
      answer: 'B',
      explain: 'Chữ số hàng phần nghìn là $8 \\ge 5$ nên làm tròn lên thành $32{,}65$. Chọn B.'
    },
    {
      id: 'T06C05B13-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 13: Số thập phân & Làm tròn',
      question: 'Trong các số $-1{,}2$; $-1{,}05$; $-1{,}5$; $0{,}1$, số nhỏ nhất là',
      options: ['$-1{,}05$', '$-1{,}2$', '$-1{,}5$', '$0{,}1$'],
      answer: 'C',
      explain: 'Vì $1{,}5 > 1{,}2 > 1{,}05$ nên $-1{,}5 < -1{,}2 < -1{,}05 < 0{,}1$. Chọn C.'
    },
    {
      id: 'T06C05B13-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 13: Số thập phân & Làm tròn',
      question: 'Làm tròn số $147{,}83$ đến hàng chục ta được kết quả là bao nhiêu?',
      answer: '150',
      explain: 'Chữ số hàng đơn vị là $7 \\ge 5$ nên làm tròn đến hàng chục được $150$.'
    },

    // Bài 14: Phép tính với số thập phân (cả số âm)
    {
      id: 'T06C05B14-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 14: Phép tính số thập phân',
      question: 'Kết quả của phép tính $(-2{,}5) + (-1{,}5)$ là',
      options: ['$-4$', '$-1$', '$4$', '$-3{,}5$'],
      answer: 'A',
      explain: '$(-2{,}5) + (-1{,}5) = -(2{,}5 + 1{,}5) = -4$. Chọn A.'
    },
    {
      id: 'T06C05B14-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 14: Phép tính số thập phân',
      question: 'Kết quả của phép nhân $(-0{,}4) \\cdot (-5)$ là',
      options: ['$-2$', '$2$', '$20$', '$-0{,}2$'],
      answer: 'B',
      explain: 'Hai số âm nhân nhau ra dương: $0{,}4 \\cdot 5 = 2$. Chọn B.'
    },
    {
      id: 'T06C05B14-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 14: Phép tính số thập phân',
      question: 'Kết quả của phép tính $3{,}6 - 8{,}6$ là',
      options: ['$5$', '$-5$', '$-12{,}2$', '$-4{,}6$'],
      answer: 'B',
      explain: '$3{,}6 - 8{,}6 = -(8{,}6 - 3{,}6) = -5$. Chọn B.'
    },
    {
      id: 'T06C05B14-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 14: Phép tính số thập phân',
      question: 'Tính nhanh $Q = (-1{,}25) \\cdot 4{,}7 \\cdot (-8)$',
      options: ['$47$', '$-47$', '$4{,}7$', '$470$'],
      answer: 'A',
      explain: 'Nhóm $[(-1{,}25)\\cdot(-8)] \\cdot 4{,}7 = 10 \\cdot 4{,}7 = 47$. Chọn A.'
    },
    {
      id: 'T06C05B14-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 14: Phép tính số thập phân',
      question: 'Kết quả của phép chia $(-9{,}6) : 1{,}2$ bằng bao nhiêu?',
      answer: '-8',
      explain: '$(-9{,}6) : 1{,}2 = -(96 : 12) = -8$.'
    },

    // Bài 15: Tỉ số và Tỉ số phần trăm
    {
      id: 'T06C05B15-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 15: Tỉ số & Tỉ số phần trăm',
      question: 'Tỉ số phần trăm của $9$ và $20$ là',
      options: ['$45\\%$', '$40\\%$', '$55\\%$', '$18\\%$'],
      answer: 'A',
      explain: '$\\dfrac{9}{20} \\cdot 100\\% = 45\\%$. Chọn A.'
    },
    {
      id: 'T06C05B15-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 15: Tỉ số & Tỉ số phần trăm',
      question: 'Tính $15\\%$ của $80$',
      options: ['$10$', '$12$', '$15$', '$16$'],
      answer: 'B',
      explain: '$80 \\cdot \\dfrac{15}{100} = 12$. Chọn B.'
    },
    {
      id: 'T06C05B15-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 15: Tỉ số & Tỉ số phần trăm',
      question: 'Một thanh kiếm phép giá $400$ xu được giảm giá $25\\%$. Giá sau khi giảm là',
      options: ['$300$ xu', '$325$ xu', '$375$ xu', '$100$ xu'],
      answer: 'A',
      explain: 'Giảm $25\\%$ → còn trả $75\\%$: $400 \\cdot 75\\% = 300$ xu. Chọn A.'
    },
    {
      id: 'T06C05B15-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 15: Tỉ số & Tỉ số phần trăm',
      question: 'Tỉ số của $30\\text{ cm}$ và $1{,}5\\text{ m}$ là',
      options: ['$\\dfrac{1}{5}$', '$20$', '$\\dfrac{1}{2}$', '$\\dfrac{1}{50}$'],
      answer: 'A',
      explain: 'Đổi cùng đơn vị: $1{,}5\\text{ m} = 150\\text{ cm}$. Tỉ số là $\\dfrac{30}{150} = \\dfrac{1}{5}$. Chọn A.'
    },
    {
      id: 'T06C05B15-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 5: Số thập phân',
      topic: 'Bài 15: Tỉ số & Tỉ số phần trăm',
      question: 'Biết $30\\%$ số tinh thể trong đền là $45$ viên. Hỏi trong đền có tất cả bao nhiêu tinh thể?',
      answer: '150',
      explain: 'Tổng số tinh thể là $45 : 30\\% = 45 \\cdot \\dfrac{100}{30} = 150$ viên.'
    },

    // ========================================================================
    // CHƯƠNG 6: HÌNH HỌC PHẲNG CƠ BẢN (15 câu)
    // ========================================================================
    // Bài 16: Điểm, Đường thẳng, Ba điểm thẳng hàng
    {
      id: 'T06C06B16-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 16: Điểm & Đường thẳng',
      question: 'Có bao nhiêu đường thẳng đi qua hai điểm phân biệt $A$ và $B$?',
      options: ['Có duy nhất $1$ đường thẳng', 'Có $2$ đường thẳng', 'Có vô số đường thẳng', 'Không có đường thẳng nào'],
      answer: 'A',
      explain: 'Qua hai điểm phân biệt luôn vẽ được một và chỉ một đường thẳng. Chọn A.'
    },
    {
      id: 'T06C06B16-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 16: Điểm & Đường thẳng',
      question: 'Hai đường thẳng song song có bao nhiêu điểm chung?',
      options: ['$0$ điểm chung', '$1$ điểm chung', '$2$ điểm chung', 'Vô số điểm chung'],
      answer: 'A',
      explain: 'Hai đường thẳng song song không cắt nhau nên không có điểm chung nào. Chọn A.'
    },
    {
      id: 'T06C06B16-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 16: Điểm & Đường thẳng',
      question: 'Cho $3$ điểm $A, B, C$ không thẳng hàng. Vẽ được bao nhiêu đường thẳng đi qua các cặp điểm đó?',
      options: ['$1$', '$2$', '$3$', '$6$'],
      answer: 'C',
      explain: 'Ta vẽ được $3$ đường thẳng là $AB, BC$ và $CA$. Chọn C.'
    },
    {
      id: 'T06C06B16-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 16: Điểm & Đường thẳng',
      question: 'Nếu điểm $B$ nằm giữa hai điểm $A$ và $C$ thì khẳng định nào đúng?',
      options: ['Hai điểm $A$ và $C$ nằm cùng phía đối với $B$', 'Hai điểm $A$ và $B$ nằm cùng phía đối với $C$', 'Ba điểm $A, B, C$ không thẳng hàng', 'Điểm $C$ nằm giữa $A$ và $B$'],
      answer: 'B',
      explain: 'Khi $B$ nằm giữa $A$ và $C$, hai điểm $A$ và $B$ nằm cùng phía đối với điểm $C$. Chọn B.'
    },
    {
      id: 'T06C06B16-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 16: Điểm & Đường thẳng',
      question: 'Cho $4$ điểm phân biệt trong đó không có $3$ điểm nào thẳng hàng. Hỏi kẻ được tất cả bao nhiêu đường thẳng đi qua từng cặp điểm?',
      answer: '6',
      explain: 'Số đường thẳng là $\\dfrac{4 \\cdot 3}{2} = 6$ đường thẳng.'
    },

    // Bài 17: Tia, Đoạn thẳng & Trung điểm
    {
      id: 'T06C06B17-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 17: Tia · Đoạn thẳng · Trung điểm',
      question: 'Điểm $M$ là trung điểm của đoạn thẳng $AB$ dài $14\\text{ cm}$. Độ dài đoạn thẳng $AM$ là',
      options: ['$7\\text{ cm}$', '$28\\text{ cm}$', '$6\\text{ cm}$', '$8\\text{ cm}$'],
      answer: 'A',
      explain: 'Trung điểm chia đoạn thẳng thành hai phần bằng nhau: $AM = \\dfrac{AB}{2} = \\dfrac{14}{2} = 7\\text{ cm}$. Chọn A.'
    },
    {
      id: 'T06C06B17-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 17: Tia · Đoạn thẳng · Trung điểm',
      question: 'Điểm $O$ nằm trên đường thẳng $xy$ tạo thành hai tia $Ox$ và $Oy$. Hai tia này được gọi là',
      options: ['Hai tia trùng nhau', 'Hai tia đối nhau', 'Hai tia song song', 'Hai đoạn thẳng'],
      answer: 'B',
      explain: 'Hai tia chung gốc $O$ và tạo thành đường thẳng $xy$ là hai tia đối nhau. Chọn B.'
    },
    {
      id: 'T06C06B17-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 17: Tia · Đoạn thẳng · Trung điểm',
      question: 'Điểm $B$ nằm giữa hai điểm $A$ và $C$, biết $AB = 4\\text{ cm}$ và $AC = 11\\text{ cm}$. Độ dài đoạn thẳng $BC$ là',
      options: ['$15\\text{ cm}$', '$7\\text{ cm}$', '$6\\text{ cm}$', '$8\\text{ cm}$'],
      answer: 'B',
      explain: 'Vì $B$ nằm giữa $A$ và $C$ nên $AB + BC = AC \\Rightarrow BC = 11 - 4 = 7\\text{ cm}$. Chọn B.'
    },
    {
      id: 'T06C06B17-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 17: Tia · Đoạn thẳng · Trung điểm',
      question: 'Trên tia $Ox$ lấy $OA = 3\\text{ cm}, OB = 9\\text{ cm}$. Gọi $M$ là trung điểm $AB$. Độ dài $MB$ bằng',
      options: ['$3\\text{ cm}$', '$4{,}5\\text{ cm}$', '$6\\text{ cm}$', '$2\\text{ cm}$'],
      answer: 'A',
      explain: '$AB = 9 - 3 = 6\\text{ cm}$. Vì $M$ là trung điểm $AB$ nên $MB = 6 : 2 = 3\\text{ cm}$. Chọn A.'
    },
    {
      id: 'T06C06B17-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 17: Tia · Đoạn thẳng · Trung điểm',
      question: 'Cho đoạn thẳng $AB = 16\\text{ cm}$. Gọi $M$ là trung điểm $AB$, $N$ là trung điểm $AM$. Độ dài đoạn thẳng $AN$ bằng bao nhiêu cm?',
      answer: '4',
      explain: '$AM = 16 : 2 = 8\\text{ cm}$, suy ra $AN = 8 : 2 = 4\\text{ cm}$.'
    },

    // Bài 18: Góc và Số đo góc
    {
      id: 'T06C06B18-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 18: Góc & Số đo góc',
      question: 'Góc có số đo bằng $90^\\circ$ là',
      options: ['Góc nhọn', 'Góc vuông', 'Góc tù', 'Góc bẹt'],
      answer: 'B',
      explain: 'Góc $90^\\circ$ là góc vuông (nhọn $< 90^\\circ$, tù từ $90^\\circ$ đến $180^\\circ$, bẹt $= 180^\\circ$). Chọn B.'
    },
    {
      id: 'T06C06B18-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 18: Góc & Số đo góc',
      question: 'Góc có số đo $135^\\circ$ là loại góc nào?',
      options: ['Góc nhọn', 'Góc vuông', 'Góc tù', 'Góc bẹt'],
      answer: 'C',
      explain: 'Vì $90^\\circ < 135^\\circ < 180^\\circ$ nên đây là góc tù. Chọn C.'
    },
    {
      id: 'T06C06B18-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 18: Góc & Số đo góc',
      question: 'Lúc $3$ giờ đúng, kim giờ và kim phút của đồng hồ tạo thành một góc có số đo bằng',
      options: ['$60^\\circ$', '$90^\\circ$', '$120^\\circ$', '$180^\\circ$'],
      answer: 'B',
      explain: 'Mỗi giờ ứng với $360^\\circ : 12 = 30^\\circ$. Lúc $3$ giờ góc bằng $3 \\times 30^\\circ = 90^\\circ$. Chọn B.'
    },
    {
      id: 'T06C06B18-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 18: Góc & Số đo góc',
      question: 'Lúc $6$ giờ đúng, hai kim đồng hồ tạo thành góc gì?',
      options: ['Góc nhọn', 'Góc vuông', 'Góc tù', 'Góc bẹt'],
      answer: 'D',
      explain: 'Lúc $6$ giờ, kim giờ và kim phút thẳng hàng ngược chiều nhau tạo thành góc bẹt $180^\\circ$. Chọn D.'
    },
    {
      id: 'T06C06B18-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 6: Hình học phẳng cơ bản',
      topic: 'Bài 18: Góc & Số đo góc',
      question: 'Lúc $4$ giờ đúng, kim giờ và kim phút tạo với nhau góc nhỏ nhất bằng bao nhiêu độ?',
      answer: '120',
      explain: 'Khoảng cách giữa số $12$ và số $4$ là $4$ khoảng giờ: $4 \\times 30^\\circ = 120^\\circ$.'
    },

    // ========================================================================
    // CHƯƠNG 7: DỮ LIỆU VÀ XÁC SUẤT THỰC NGHIỆM (15 câu)
    // ========================================================================
    // Bài 19: Thu thập dữ liệu & Biểu đồ cột
    {
      id: 'T06C07B19-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 19: Bảng thống kê & Biểu đồ cột',
      question: 'Dữ liệu nào sau đây là dữ liệu số (số liệu)?',
      options: ['Tên các hành tinh', 'Màu sắc yêu thích', 'Chiều cao (cm) của học sinh lớp 6A', 'Tên các môn học'],
      answer: 'C',
      explain: 'Chiều cao được đo bằng các con số nên là dữ liệu số (số liệu). Chọn C.'
    },
    {
      id: 'T06C07B19-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 19: Bảng thống kê & Biểu đồ cột',
      question: 'Trong biểu đồ tranh, mỗi biểu tượng ⭐ ứng với $5$ học sinh. Nếu tổ 1 có $4$ biểu tượng ⭐ thì tổ 1 có bao nhiêu học sinh?',
      options: ['$9$ học sinh', '$20$ học sinh', '$15$ học sinh', '$25$ học sinh'],
      answer: 'B',
      explain: 'Số học sinh là $4 \\times 5 = 20$ học sinh. Chọn B.'
    },
    {
      id: 'T06C07B19-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 19: Bảng thống kê & Biểu đồ cột',
      question: 'Điểm kiểm tra Toán của tổ 2 gồm: $8; 9; 7; 9; 10; 8; 9$. Điểm số xuất hiện nhiều nhất là',
      options: ['$8$', '$9$', '$7$', '$10$'],
      answer: 'B',
      explain: 'Điểm $9$ xuất hiện $3$ lần (nhiều nhất trong dãy số liệu). Chọn B.'
    },
    {
      id: 'T06C07B19-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 19: Bảng thống kê & Biểu đồ cột',
      question: 'Biểu đồ cột cho biết số sách đọc trong tháng của 4 bạn: An $6$, Bình $9$, Chi $5$, Dũng $8$. Tổng số sách cả 4 bạn đọc được là',
      options: ['$26$ quyển', '$28$ quyển', '$30$ quyển', '$24$ quyển'],
      answer: 'B',
      explain: 'Tổng $= 6 + 9 + 5 + 8 = 28$ quyển. Chọn B.'
    },
    {
      id: 'T06C07B19-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 19: Bảng thống kê & Biểu đồ cột',
      question: 'Một biểu đồ tranh dùng $1$ viên ngọc 💎 ứng với $4$ điểm. Muốn biểu diễn $28$ điểm thì cần vẽ bao nhiêu viên ngọc 💎?',
      answer: '7',
      explain: 'Số viên ngọc cần vẽ là $28 : 4 = 7$.'
    },

    // Bài 20: Biểu đồ cột kép
    {
      id: 'T06C07B20-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 20: Biểu đồ cột kép',
      question: 'Biểu đồ cột kép thường được dùng để làm gì?',
      options: ['So sánh trực quan hai tập dữ liệu cùng loại', 'Vẽ hình tròn', 'Tính chu vi tam giác', 'Đo số đo góc'],
      answer: 'A',
      explain: 'Biểu đồ cột kép đặt hai cột cạnh nhau giúp so sánh trực quan hai tập dữ liệu. Chọn A.'
    },
    {
      id: 'T06C07B20-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 20: Biểu đồ cột kép',
      question: 'Biểu đồ cột kép ghi số HS giỏi của lớp 6A (HK1: $14$, HK2: $18$). Số HS giỏi HK2 tăng thêm bao nhiêu so với HK1?',
      options: ['$2$ bạn', '$4$ bạn', '$6$ bạn', '$32$ bạn'],
      answer: 'B',
      explain: '$18 - 14 = 4$ bạn. Chọn B.'
    },
    {
      id: 'T06C07B20-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 20: Biểu đồ cột kép',
      question: 'Số huy chương của 2 đội trong 2 ngày: Đội Lửa (Ngày 1: $5$, Ngày 2: $9$); Đội Nước (Ngày 1: $7$, Ngày 2: $6$). Đội nào có tổng huy chương nhiều hơn và hơn bao nhiêu?',
      options: ['Đội Lửa hơn $1$', 'Đội Nước hơn $1$', 'Hai đội bằng nhau', 'Đội Lửa hơn $2$'],
      answer: 'A',
      explain: 'Tổng Đội Lửa $= 5 + 9 = 14$; Tổng Đội Nước $= 7 + 6 = 13$. Đội Lửa hơn $1$ huy chương. Chọn A.'
    },
    {
      id: 'T06C07B20-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 20: Biểu đồ cột kép',
      question: 'Số cây trồng của lớp 6A và 6B lần lượt là: Tuần 1 ($12$ và $15$), Tuần 2 ($18$ và $15$). Tổng số cây lớp 6A trồng trong 2 tuần là',
      options: ['$27$ cây', '$30$ cây', '$33$ cây', '$60$ cây'],
      answer: 'B',
      explain: 'Lớp 6A trồng $12 + 18 = 30$ cây. Chọn B.'
    },
    {
      id: 'T06C07B20-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 20: Biểu đồ cột kép',
      question: 'Trung bình cộng số điểm của 4 vòng đấu là $8; 10; 7; 11$ bằng bao nhiêu?',
      answer: '9',
      explain: 'Trung bình cộng $= (8 + 10 + 7 + 11) : 4 = 36 : 4 = 9$.'
    },

    // Bài 21: Kết quả có thể & Xác suất thực nghiệm
    {
      id: 'T06C07B21-NB-MC-001', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 21: Xác suất thực nghiệm',
      question: 'Gieo một con xúc xắc $6$ mặt cân đối. Tập hợp các kết quả có thể xảy ra đối với mặt xuất hiện là',
      options: ['$\\{1; 2; 3; 4; 5; 6\\}$', '$\\{0; 1; 2; 3; 4; 5\\}$', '$\\{1; 2; 3; 4\\}$', '$\\{2; 4; 6\\}$'],
      answer: 'A',
      explain: 'Xúc xắc $6$ mặt có các số chấm từ $1$ đến $6$. Chọn A.'
    },
    {
      id: 'T06C07B21-NB-MC-002', type: 'MC', level: 'NB', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 21: Xác suất thực nghiệm',
      question: 'Tung một đồng xu $50$ lần, có $27$ lần xuất hiện mặt Sấp. Xác suất thực nghiệm xuất hiện mặt Sấp là',
      options: ['$\\dfrac{27}{50}$', '$\\dfrac{23}{50}$', '$\\dfrac{27}{23}$', '$\\dfrac{1}{2}$'],
      answer: 'A',
      explain: 'Xác suất thực nghiệm $= \\dfrac{\\text{Số lần xảy ra}}{\\text{Tổng số lần thử}} = \\dfrac{27}{50}$. Chọn A.'
    },
    {
      id: 'T06C07B21-TH-MC-003', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 21: Xác suất thực nghiệm',
      question: 'Gieo xúc xắc $40$ lần, thấy mặt $6$ chấm xuất hiện $8$ lần. Xác suất thực nghiệm xuất hiện mặt $6$ chấm là',
      options: ['$0{,}1$', '$0{,}2$', '$0{,}25$', '$0{,}8$'],
      answer: 'B',
      explain: 'Xác suất thực nghiệm $= \\dfrac{8}{40} = \\dfrac{1}{5} = 0{,}2$. Chọn B.'
    },
    {
      id: 'T06C07B21-TH-MC-004', type: 'MC', level: 'TH', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 21: Xác suất thực nghiệm',
      question: 'Trong hộp có $10$ thẻ ghi số từ $1$ đến $10$. Rút ngẫu nhiên $1$ thẻ. Sự kiện "Rút được thẻ ghi số lớn hơn $12$" là sự kiện gì?',
      options: ['Chắc chắn xảy ra', 'Có thể xảy ra', 'Không thể xảy ra', 'Có xác suất bằng $1$'],
      answer: 'C',
      explain: 'Số lớn nhất trên thẻ là $10$ nên không thể rút được số lớn hơn $12$. Chọn C.'
    },
    {
      id: 'T06C07B21-VD-SA-005', type: 'SA', level: 'VD', grade: 6, subject: 'Toán',
      chapter: 'Chương 7: Dữ liệu & Xác suất thực nghiệm',
      topic: 'Bài 21: Xác suất thực nghiệm',
      question: 'Bắn cung vào bia $25$ lần, trúng hồng tâm $15$ lần. Xác suất thực nghiệm bắn trúng hồng tâm (viết dưới dạng số thập phân) là bao nhiêu?',
      answer: '0,6',
      explain: 'Xác suất thực nghiệm $= \\dfrac{15}{25} = \\dfrac{3}{5} = 0{,}6$.'
    }
  ]
};
