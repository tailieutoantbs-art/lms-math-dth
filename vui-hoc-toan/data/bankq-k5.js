/* ============================================================================
 * VUI HỌC TOÁN TBS — NGÂN HÀNG CÂU HỎI TOÁN LỚP 5 (CHUẨN GDPT 2018)
 * Giai đoạn 1: Đảo Kho Báu Voxel 3D (6 Ải / Chương · 18 Màn / Bài · 90 câu)
 * Tương thích 100% cấu trúc BankQ-Hung (MC / SA · NB / TH / VD · KaTeX)
 * ============================================================================ */
window.TBS_BANKQ_K5 = {
  meta: {
    source: 'VUI HỌC TOÁN TBS — Chuẩn GDPT 2018 Lớp 5',
    grade: 5,
    total: 90,
    updatedAt: '2026-12-21'
  },
  questions: [
    // ========================================================================
    // CHƯƠNG 1: SỐ THẬP PHÂN (15 câu — 3 Bài)
    // ========================================================================
    // Bài 1: Khái niệm số thập phân
    {
      id: 'T05C01B01-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 1: Khái niệm số thập phân',
      question: 'Phân số thập phân $\\dfrac{7}{10}$ được viết dưới dạng số thập phân là',
      options: ['$0{,}7$', '$0{,}07$', '$7{,}10$', '$0{,}007$'],
      answer: 'A',
      explain: 'Gợi ý: Mẫu số là $10$ nên phần thập phân có $1$ chữ số. Ta có $\\dfrac{7}{10} = 0{,}7$. Chọn A.'
    },
    {
      id: 'T05C01B01-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 1: Khái niệm số thập phân',
      question: 'Số thập phân "ba mươi lăm phẩy không bốn" được viết là',
      options: ['$35{,}4$', '$35{,}04$', '$35{,}004$', '$3{,}504$'],
      answer: 'B',
      explain: 'Phần nguyên là $35$, phần thập phân "không bốn" viết là $04$. Vậy số đó là $35{,}04$. Chọn B.'
    },
    {
      id: 'T05C01B01-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 1: Khái niệm số thập phân',
      question: 'Hỗn số $4\\dfrac{9}{100}$ viết dưới dạng số thập phân là',
      options: ['$4{,}9$', '$4{,}09$', '$4{,}009$', '$49{,}1$'],
      answer: 'B',
      explain: 'Gợi ý: $4\\dfrac{9}{100} = 4 + 0{,}09 = 4{,}09$ (chú ý hàng phần mười bằng $0$). Chọn B.'
    },
    {
      id: 'T05C01B01-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 1: Khái niệm số thập phân',
      question: 'Viết số đo $6\\text{ m } 5\\text{ cm}$ dưới dạng số thập phân có đơn vị mét là',
      options: ['$6{,}5\\text{ m}$', '$6{,}05\\text{ m}$', '$6{,}005\\text{ m}$', '$65\\text{ m}$'],
      answer: 'B',
      explain: 'Vì $1\\text{ m} = 100\\text{ cm}$ nên $5\\text{ cm} = \\dfrac{5}{100}\\text{ m} = 0{,}05\\text{ m}$. Do đó $6\\text{ m } 5\\text{ cm} = 6{,}05\\text{ m}$. Chọn B.'
    },
    {
      id: 'T05C01B01-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 1: Khái niệm số thập phân',
      question: 'Phân số $\\dfrac{3}{4}$ khi viết thành số thập phân sẽ bằng bao nhiêu?',
      answer: '0,75',
      explain: 'Gợi ý: Nhân cả tử và mẫu với $25$ để được phân số thập phân: $\\dfrac{3}{4} = \\dfrac{75}{100} = 0{,}75$.'
    },

    // Bài 2: Hàng của số thập phân và giá trị chữ số
    {
      id: 'T05C01B02-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 2: Hàng của số thập phân',
      question: 'Trong số thập phân $28{,}735$, chữ số $3$ thuộc hàng nào?',
      options: ['Hàng phần mười', 'Hàng phần trăm', 'Hàng phần nghìn', 'Hàng chục'],
      answer: 'B',
      explain: 'Sau dấu phẩy lần lượt là hàng phần mười ($7$), hàng phần trăm ($3$), hàng phần nghìn ($5$). Chọn B.'
    },
    {
      id: 'T05C01B02-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 2: Hàng của số thập phân',
      question: 'Giá trị của chữ số $6$ trong số thập phân $14{,}268$ là',
      options: ['$6$', '$\\dfrac{6}{10}$', '$\\dfrac{6}{100}$', '$\\dfrac{6}{1000}$'],
      answer: 'C',
      explain: 'Chữ số $6$ đứng ở hàng phần trăm nên có giá trị bằng $\\dfrac{6}{100} = 0{,}06$. Chọn C.'
    },
    {
      id: 'T05C01B02-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 2: Hàng của số thập phân',
      question: 'Số thập phân nào dưới đây bằng với số $12{,}5$?',
      options: ['$12{,}05$', '$12{,}500$', '$1{,}25$', '$120{,}5$'],
      answer: 'B',
      explain: 'Viết thêm chữ số $0$ vào tận cùng bên phải phần thập phân thì giá trị không đổi: $12{,}5 = 12{,}500$. Chọn B.'
    },
    {
      id: 'T05C01B02-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 2: Hàng của số thập phân',
      question: 'Số gồm $7$ chục, $2$ đơn vị, $4$ phần mười và $9$ phần nghìn là',
      options: ['$72{,}49$', '$72{,}409$', '$72{,}049$', '$702{,}49$'],
      answer: 'B',
      explain: 'Phần nguyên: $72$; phần thập phân: $4$ phần mười, $0$ phần trăm, $9$ phần nghìn → $72{,}409$. Chọn B.'
    },
    {
      id: 'T05C01B02-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 2: Hàng của số thập phân',
      question: 'Làm tròn số thập phân $18{,}476$ đến hàng phần mười ta được kết quả là bao nhiêu?',
      answer: '18,5',
      explain: 'Gợi ý: Chữ số hàng phần trăm là $7 \\ge 5$ nên ta làm tròn lên: $18{,}476 \\approx 18{,}5$.'
    },

    // Bài 3: So sánh và sắp xếp số thập phân
    {
      id: 'T05C01B03-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 3: So sánh số thập phân',
      question: 'Trong các số $5{,}8$; $5{,}79$; $5{,}81$; $5{,}099$, số lớn nhất là',
      options: ['$5{,}8$', '$5{,}79$', '$5{,}81$', '$5{,}099$'],
      answer: 'C',
      explain: 'So sánh hàng phần mười: $8 > 7 > 0$. So sánh $5{,}80$ và $5{,}81$ ta có $5{,}81$ lớn nhất. Chọn C.'
    },
    {
      id: 'T05C01B03-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 3: So sánh số thập phân',
      question: 'Dấu thích hợp điền vào chỗ chấm $9{,}42 \\; \\dots \\; 9{,}420$ là',
      options: ['$>$', '$<$', '$=$', '$\\ge$'],
      answer: 'C',
      explain: 'Chữ số $0$ ở tận cùng bên phải phần thập phân không làm thay đổi giá trị nên $9{,}42 = 9{,}420$. Chọn C.'
    },
    {
      id: 'T05C01B03-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 3: So sánh số thập phân',
      question: 'Tìm chữ số $x$ biết $8{,}5x2 > 8{,}584$. Giá trị của $x$ là',
      options: ['$7$', '$8$', '$9$', '$6$'],
      answer: 'C',
      explain: 'Để $8{,}5x2 > 8{,}584$, nếu $x = 8$ thì $8{,}582 < 8{,}584$ (loại). Vậy $x = 9$. Chọn C.'
    },
    {
      id: 'T05C01B03-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 3: So sánh số thập phân',
      question: 'Số tự nhiên $n$ thỏa mãn $19{,}6 < n < 20{,}4$ là',
      options: ['$19$', '$20$', '$21$', '$18$'],
      answer: 'B',
      explain: 'Giữa $19{,}6$ và $20{,}4$ chỉ có duy nhất một số tự nhiên là $20$. Chọn B.'
    },
    {
      id: 'T05C01B03-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 1: Số thập phân',
      topic: 'Bài 3: So sánh số thập phân',
      question: 'Có bao nhiêu số tự nhiên $x$ thỏa mãn $3{,}2 < x < 8{,}7$?',
      answer: '5',
      explain: 'Các số tự nhiên $x$ là $4; 5; 6; 7; 8$. Có tất cả $5$ số tự nhiên.'
    },

    // ========================================================================
    // CHƯƠNG 2: CÁC PHÉP TÍNH VỚI SỐ THẬP PHÂN (15 câu — 3 Bài)
    // ========================================================================
    // Bài 4: Cộng, trừ số thập phân
    {
      id: 'T05C02B04-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 4: Cộng và trừ số thập phân',
      question: 'Kết quả của phép tính $12{,}4 + 3{,}5$ là',
      options: ['$15{,}9$', '$15{,}09$', '$16{,}9$', '$14{,}9$'],
      answer: 'A',
      explain: 'Đặt tính thẳng dấu phẩy: $12{,}4 + 3{,}5 = 15{,}9$. Chọn A.'
    },
    {
      id: 'T05C02B04-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 4: Cộng và trừ số thập phân',
      question: 'Kết quả của phép tính $9{,}5 - 4{,}25$ là',
      options: ['$5{,}35$', '$5{,}25$', '$5{,}75$', '$4{,}25$'],
      answer: 'B',
      explain: 'Viết $9{,}5 = 9{,}50$, ta có $9{,}50 - 4{,}25 = 5{,}25$. Chọn B.'
    },
    {
      id: 'T05C02B04-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 4: Cộng và trừ số thập phân',
      question: 'Tính nhanh biểu thức $A = 4{,}65 + 7{,}8 + 5{,}35$',
      options: ['$16{,}8$', '$17{,}8$', '$18{,}8$', '$17{,}7$'],
      answer: 'B',
      explain: 'Nhóm số tròn chục: $(4{,}65 + 5{,}35) + 7{,}8 = 10 + 7{,}8 = 17{,}8$. Chọn B.'
    },
    {
      id: 'T05C02B04-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 4: Cộng và trừ số thập phân',
      question: 'Tìm $x$ biết $x + 6{,}75 = 15{,}2$',
      options: ['$x = 8{,}45$', '$x = 8{,}55$', '$x = 9{,}45$', '$x = 21{,}95$'],
      answer: 'A',
      explain: '$x = 15{,}20 - 6{,}75 = 8{,}45$. Chọn A.'
    },
    {
      id: 'T05C02B04-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 4: Cộng và trừ số thập phân',
      question: 'Một thùng chứa $25\\text{ kg}$ gạo. Lần đầu lấy ra $7{,}6\\text{ kg}$, lần sau lấy ra $8{,}4\\text{ kg}$. Hỏi trong thùng còn lại bao nhiêu ki-lô-gam gạo?',
      answer: '9',
      explain: 'Tổng số gạo lấy ra: $7{,}6 + 8{,}4 = 16\\text{ kg}$. Còn lại: $25 - 16 = 9\\text{ kg}$.'
    },

    // Bài 5: Nhân số thập phân
    {
      id: 'T05C02B05-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 5: Nhân số thập phân',
      question: 'Kết quả của phép nhân nhẩm $3{,}456 \\times 100$ là',
      options: ['$34{,}56$', '$345{,}6$', '$3456$', '$0{,}03456$'],
      answer: 'B',
      explain: 'Nhân với $100$ ta chuyển dấu phẩy sang phải $2$ chữ số: $3{,}456 \\times 100 = 345{,}6$. Chọn B.'
    },
    {
      id: 'T05C02B05-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 5: Nhân số thập phân',
      question: 'Kết quả của phép tính $2{,}5 \\times 4$ là',
      options: ['$1$', '$10$', '$100$', '$8{,}5$'],
      answer: 'B',
      explain: '$25 \\times 4 = 100$, tách $1$ chữ số ở phần thập phân được $10{,}0 = 10$. Chọn B.'
    },
    {
      id: 'T05C02B05-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 5: Nhân số thập phân',
      question: 'Tính $1{,}2 \\times 0{,}5$',
      options: ['$6$', '$0{,}6$', '$0{,}06$', '$1{,}7$'],
      answer: 'B',
      explain: '$12 \\times 5 = 60$; hai thừa số có tổng $2$ chữ số thập phân nên kết quả là $0{,}60 = 0{,}6$. Chọn B.'
    },
    {
      id: 'T05C02B05-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 5: Nhân số thập phân',
      question: 'Tính nhanh giá trị biểu thức $M = 3{,}7 \\times 6{,}4 + 3{,}7 \\times 3{,}6$',
      options: ['$3{,}7$', '$37$', '$370$', '$36{,}7$'],
      answer: 'B',
      explain: 'Đặt thừa số chung: $M = 3{,}7 \\times (6{,}4 + 3{,}6) = 3{,}7 \\times 10 = 37$. Chọn B.'
    },
    {
      id: 'T05C02B05-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 5: Nhân số thập phân',
      question: 'Mỗi quyển vở giá $8{,}5$ nghìn đồng. Bạn Nam mua $6$ quyển vở thì phải trả bao nhiêu nghìn đồng?',
      answer: '51',
      explain: 'Số tiền phải trả là $8{,}5 \\times 6 = 51$ (nghìn đồng).'
    },

    // Bài 6: Chia số thập phân
    {
      id: 'T05C02B06-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 6: Chia số thập phân',
      question: 'Kết quả của phép chia nhẩm $48{,}5 : 10$ là',
      options: ['$485$', '$4{,}85$', '$0{,}485$', '$48{,}05$'],
      answer: 'B',
      explain: 'Chia cho $10$ ta chuyển dấu phẩy sang trái $1$ chữ số: $48{,}5 : 10 = 4{,}85$. Chọn B.'
    },
    {
      id: 'T05C02B06-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 6: Chia số thập phân',
      question: 'Kết quả của phép chia $12{,}6 : 3$ là',
      options: ['$4{,}2$', '$4{,}02$', '$42$', '$3{,}2$'],
      answer: 'A',
      explain: '$12 : 3 = 4$, viết dấu phẩy, $6 : 3 = 2$. Vậy $12{,}6 : 3 = 4{,}2$. Chọn A.'
    },
    {
      id: 'T05C02B06-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 6: Chia số thập phân',
      question: 'Kết quả của phép tính $7 : 0{,}5$ là',
      options: ['$3{,}5$', '$14$', '$7{,}5$', '$1{,}4$'],
      answer: 'B',
      explain: 'Chia một số cho $0{,}5$ chính là nhân số đó với $2$: $7 : 0{,}5 = 7 \\times 2 = 14$. Chọn B.'
    },
    {
      id: 'T05C02B06-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 6: Chia số thập phân',
      question: 'Tìm $x$ biết $x \\times 2{,}5 = 15$',
      options: ['$x = 5$', '$x = 6$', '$x = 7{,}5$', '$x = 37{,}5$'],
      answer: 'B',
      explain: '$x = 15 : 2{,}5 = 150 : 25 = 6$. Chọn B.'
    },
    {
      id: 'T05C02B06-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 2: Các phép tính với số thập phân',
      topic: 'Bài 6: Chia số thập phân',
      question: 'Có $18{,}9$ lít mật ong chia đều vào các chai, mỗi chai chứa $0{,}9$ lít. Hỏi chia được bao nhiêu chai mật ong?',
      answer: '21',
      explain: 'Số chai mật ong là $18{,}9 : 0{,}9 = 189 : 9 = 21$ (chai).'
    },

    // ========================================================================
    // CHƯƠNG 3: HÌNH TAM GIÁC, HÌNH THANG, HÌNH TRÒN (15 câu — 3 Bài)
    // ========================================================================
    // Bài 7: Diện tích hình tam giác
    {
      id: 'T05C03B07-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 7: Diện tích hình tam giác',
      question: 'Công thức tính diện tích $S$ của hình tam giác có độ dài đáy $a$ và chiều cao $h$ (cùng đơn vị đo) là',
      options: ['$S = a \\times h$', '$S = \\dfrac{a \\times h}{2}$', '$S = (a + h) \\times 2$', '$S = a + h$'],
      answer: 'B',
      explain: 'Muốn tính diện tích hình tam giác ta lấy độ dài đáy nhân với chiều cao rồi chia cho $2$. Chọn B.'
    },
    {
      id: 'T05C03B07-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 7: Diện tích hình tam giác',
      question: 'Hình tam giác có đáy $10\\text{ cm}$ và chiều cao $6\\text{ cm}$ có diện tích bằng',
      options: ['$60\\text{ cm}^2$', '$30\\text{ cm}^2$', '$16\\text{ cm}^2$', '$32\\text{ cm}^2$'],
      answer: 'B',
      explain: '$S = \\dfrac{10 \\times 6}{2} = 30\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T05C03B07-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 7: Diện tích hình tam giác',
      question: 'Tam giác vuông có hai cạnh góc vuông dài $8\\text{ cm}$ và $5\\text{ cm}$. Diện tích tam giác đó là',
      options: ['$40\\text{ cm}^2$', '$20\\text{ cm}^2$', '$13\\text{ cm}^2$', '$26\\text{ cm}^2$'],
      answer: 'B',
      explain: 'Diện tích tam giác vuông bằng nửa tích hai cạnh góc vuông: $S = \\dfrac{8 \\times 5}{2} = 20\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T05C03B07-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 7: Diện tích hình tam giác',
      question: 'Một hình tam giác có diện tích $36\\text{ cm}^2$ và đáy dài $9\\text{ cm}$. Chiều cao tương ứng của tam giác là',
      options: ['$4\\text{ cm}$', '$8\\text{ cm}$', '$6\\text{ cm}$', '$12\\text{ cm}$'],
      answer: 'B',
      explain: 'Chiều cao $h = \\dfrac{2 \\times S}{a} = \\dfrac{2 \\times 36}{9} = 8\\text{ cm}$. Chọn B.'
    },
    {
      id: 'T05C03B07-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 7: Diện tích hình tam giác',
      question: 'Một lá cờ hình tam giác có đáy $4{,}5\\text{ dm}$ và chiều cao $4\\text{ dm}$. Diện tích lá cờ đó bằng bao nhiêu $\\text{dm}^2$?',
      answer: '9',
      explain: '$S = \\dfrac{4{,}5 \\times 4}{2} = \\dfrac{18}{2} = 9\\text{ dm}^2$.'
    },

    // Bài 8: Diện tích hình thang
    {
      id: 'T05C03B08-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 8: Diện tích hình thang',
      question: 'Công thức tính diện tích hình thang có hai đáy $a, b$ và chiều cao $h$ (cùng đơn vị đo) là',
      options: ['$S = \\dfrac{(a + b) \\times h}{2}$', '$S = (a + b) \\times h$', '$S = \\dfrac{a \\times b \\times h}{2}$', '$S = (a - b) \\times h$'],
      answer: 'A',
      explain: 'Diện tích hình thang bằng tổng độ dài hai đáy nhân với chiều cao rồi chia cho $2$. Chọn A.'
    },
    {
      id: 'T05C03B08-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 8: Diện tích hình thang',
      question: 'Hình thang có hai đáy $12\\text{ cm}$ và $8\\text{ cm}$, chiều cao $5\\text{ cm}$. Diện tích hình thang là',
      options: ['$100\\text{ cm}^2$', '$50\\text{ cm}^2$', '$40\\text{ cm}^2$', '$60\\text{ cm}^2$'],
      answer: 'B',
      explain: '$S = \\dfrac{(12 + 8) \\times 5}{2} = \\dfrac{20 \\times 5}{2} = 50\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T05C03B08-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 8: Diện tích hình thang',
      question: 'Một mảnh vườn hình thang có trung bình cộng hai đáy bằng $15\\text{ m}$ và chiều cao $8\\text{ m}$. Diện tích mảnh vườn là',
      options: ['$60\\text{ m}^2$', '$120\\text{ m}^2$', '$240\\text{ m}^2$', '$90\\text{ m}^2$'],
      answer: 'B',
      explain: 'Diện tích bằng trung bình cộng hai đáy nhân chiều cao: $S = 15 \\times 8 = 120\\text{ m}^2$. Chọn B.'
    },
    {
      id: 'T05C03B08-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 8: Diện tích hình thang',
      question: 'Hình thang có diện tích $45\\text{ cm}^2$, tổng hai đáy là $15\\text{ cm}$. Chiều cao hình thang là',
      options: ['$3\\text{ cm}$', '$6\\text{ cm}$', '$9\\text{ cm}$', '$5\\text{ cm}$'],
      answer: 'B',
      explain: 'Chiều cao $h = \\dfrac{2 \\times S}{a + b} = \\dfrac{2 \\times 45}{15} = 6\\text{ cm}$. Chọn B.'
    },
    {
      id: 'T05C03B08-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 8: Diện tích hình thang',
      question: 'Một thửa ruộng hình thang có đáy lớn $24\\text{ m}$, đáy bé bằng $\\dfrac{1}{2}$ đáy lớn, chiều cao $10\\text{ m}$. Tính diện tích thửa ruộng (đơn vị $\\text{m}^2$).',
      answer: '180',
      explain: 'Đáy bé $= 24 : 2 = 12\\text{ m}$. Diện tích $S = \\dfrac{(24 + 12) \\times 10}{2} = 180\\text{ m}^2$.'
    },

    // Bài 9: Chu vi và diện tích hình tròn
    {
      id: 'T05C03B09-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 9: Chu vi và diện tích hình tròn',
      question: 'Chu vi $C$ của hình tròn có đường kính $d = 10\\text{ cm}$ là (lấy $\\pi \\approx 3{,}14$)',
      options: ['$31{,}4\\text{ cm}$', '$62{,}8\\text{ cm}$', '$314\\text{ cm}$', '$15{,}7\\text{ cm}$'],
      answer: 'A',
      explain: 'Chu vi hình tròn $C = d \\times 3{,}14 = 10 \\times 3{,}14 = 31{,}4\\text{ cm}$. Chọn A.'
    },
    {
      id: 'T05C03B09-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 9: Chu vi và diện tích hình tròn',
      question: 'Diện tích của hình tròn có bán kính $r = 2\\text{ cm}$ là',
      options: ['$6{,}28\\text{ cm}^2$', '$12{,}56\\text{ cm}^2$', '$25{,}12\\text{ cm}^2$', '$3{,}14\\text{ cm}^2$'],
      answer: 'B',
      explain: '$S = r \\times r \\times 3{,}14 = 2 \\times 2 \\times 3{,}14 = 12{,}56\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T05C03B09-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 9: Chu vi và diện tích hình tròn',
      question: 'Chu vi của hình tròn có bán kính $r = 5\\text{ cm}$ là',
      options: ['$15{,}7\\text{ cm}$', '$31{,}4\\text{ cm}$', '$78{,}5\\text{ cm}$', '$62{,}8\\text{ cm}$'],
      answer: 'B',
      explain: '$C = r \\times 2 \\times 3{,}14 = 5 \\times 2 \\times 3{,}14 = 31{,}4\\text{ cm}$. Chọn B.'
    },
    {
      id: 'T05C03B09-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 9: Chu vi và diện tích hình tròn',
      question: 'Một bánh xe hình tròn có chu vi $62{,}8\\text{ cm}$. Đường kính của bánh xe đó là',
      options: ['$10\\text{ cm}$', '$20\\text{ cm}$', '$30\\text{ cm}$', '$15\\text{ cm}$'],
      answer: 'B',
      explain: 'Đường kính $d = C : 3{,}14 = 62{,}8 : 3{,}14 = 20\\text{ cm}$. Chọn B.'
    },
    {
      id: 'T05C03B09-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 3: Hình tam giác, Hình thang, Hình tròn',
      topic: 'Bài 9: Chu vi và diện tích hình tròn',
      question: 'Một mặt bàn hình tròn có đường kính $10\\text{ dm}$. Diện tích mặt bàn bằng bao nhiêu $\\text{dm}^2$?',
      answer: '78,5',
      explain: 'Bán kính $r = 10 : 2 = 5\\text{ dm}$. Diện tích $S = 5 \\times 5 \\times 3{,}14 = 78{,}5\\text{ dm}^2$.'
    },

    // ========================================================================
    // CHƯƠNG 4: HÌNH HỘP CHỮ NHẬT & HÌNH LẬP PHƯƠNG (15 câu — 3 Bài)
    // ========================================================================
    // Bài 10: Diện tích xung quanh & toàn phần Hình hộp chữ nhật
    {
      id: 'T05C04B10-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 10: Diện tích Hình hộp chữ nhật',
      question: 'Một hình hộp chữ nhật có bao nhiêu mặt, bao nhiêu cạnh và bao nhiêu đỉnh?',
      options: ['6 mặt, 12 cạnh, 8 đỉnh', '6 mặt, 8 cạnh, 12 đỉnh', '4 mặt, 12 cạnh, 8 đỉnh', '8 mặt, 12 cạnh, 6 đỉnh'],
      answer: 'A',
      explain: 'Hình hộp chữ nhật luôn có $6$ mặt hình chữ nhật, $12$ cạnh và $8$ đỉnh. Chọn A.'
    },
    {
      id: 'T05C04B10-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 10: Diện tích Hình hộp chữ nhật',
      question: 'Hình hộp chữ nhật dài $6\\text{ cm}$, rộng $4\\text{ cm}$, cao $5\\text{ cm}$. Diện tích xung quanh là',
      options: ['$100\\text{ cm}^2$', '$120\\text{ cm}^2$', '$50\\text{ cm}^2$', '$148\\text{ cm}^2$'],
      answer: 'A',
      explain: 'Chu vi đáy $= (6 + 4) \\times 2 = 20\\text{ cm}$. $S_{\\text{xq}} = 20 \\times 5 = 100\\text{ cm}^2$. Chọn A.'
    },
    {
      id: 'T05C04B10-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 10: Diện tích Hình hộp chữ nhật',
      question: 'Hình hộp chữ nhật dài $5\\text{ cm}$, rộng $3\\text{ cm}$, cao $2\\text{ cm}$. Diện tích toàn phần là',
      options: ['$32\\text{ cm}^2$', '$62\\text{ cm}^2$', '$30\\text{ cm}^2$', '$47\\text{ cm}^2$'],
      answer: 'B',
      explain: '$S_{\\text{xq}} = (5+3)\\times 2 \\times 2 = 32\\text{ cm}^2$; $S_{\\text{2 đáy}} = 5 \\times 3 \\times 2 = 30\\text{ cm}^2$. $S_{\\text{tp}} = 32 + 30 = 62\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T05C04B10-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 10: Diện tích Hình hộp chữ nhật',
      question: 'Một chiếc hộp không nắp hình hộp chữ nhật dài $10\\text{ cm}$, rộng $6\\text{ cm}$, cao $5\\text{ cm}$. Diện tích giấy làm hộp là',
      options: ['$160\\text{ cm}^2$', '$220\\text{ cm}^2$', '$280\\text{ cm}^2$', '$300\\text{ cm}^2$'],
      answer: 'B',
      explain: '$S_{\\text{xq}} = (10 + 6)\\times 2 \\times 5 = 160\\text{ cm}^2$. Hộp không nắp chỉ có $1$ đáy $= 10 \\times 6 = 60\\text{ cm}^2$. Tổng $= 220\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T05C04B10-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 10: Diện tích Hình hộp chữ nhật',
      question: 'Một căn phòng hình hộp chữ nhật dài $8\\text{ m}$, rộng $5\\text{ m}$, cao $4\\text{ m}$. Diện tích xung quanh $4$ bức tường là bao nhiêu $\\text{m}^2$?',
      answer: '104',
      explain: '$S_{\\text{xq}} = (8 + 5) \\times 2 \\times 4 = 26 \\times 4 = 104\\text{ m}^2$.'
    },

    // Bài 11: Diện tích Hình lập phương
    {
      id: 'T05C04B11-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 11: Diện tích Hình lập phương',
      question: 'Hình lập phương cạnh $3\\text{ cm}$ có diện tích xung quanh là',
      options: ['$36\\text{ cm}^2$', '$54\\text{ cm}^2$', '$27\\text{ cm}^2$', '$18\\text{ cm}^2$'],
      answer: 'A',
      explain: '$S_{\\text{xq}} = 3 \\times 3 \\times 4 = 36\\text{ cm}^2$. Chọn A.'
    },
    {
      id: 'T05C04B11-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 11: Diện tích Hình lập phương',
      question: 'Hình lập phương cạnh $4\\text{ cm}$ có diện tích toàn phần là',
      options: ['$64\\text{ cm}^2$', '$96\\text{ cm}^2$', '$48\\text{ cm}^2$', '$16\\text{ cm}^2$'],
      answer: 'B',
      explain: '$S_{\\text{tp}} = 4 \\times 4 \\times 6 = 96\\text{ cm}^2$. Chọn B.'
    },
    {
      id: 'T05C04B11-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 11: Diện tích Hình lập phương',
      question: 'Một hình lập phương có diện tích toàn phần bằng $150\\text{ cm}^2$. Độ dài một cạnh của hình lập phương là',
      options: ['$5\\text{ cm}$', '$6\\text{ cm}$', '$25\\text{ cm}$', '$4\\text{ cm}$'],
      answer: 'A',
      explain: 'Diện tích $1$ mặt $= 150 : 6 = 25\\text{ cm}^2 = 5 \\times 5$. Vậy cạnh bằng $5\\text{ cm}$. Chọn A.'
    },
    {
      id: 'T05C04B11-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 11: Diện tích Hình lập phương',
      question: 'Nếu gấp cạnh của một hình lập phương lên $2$ lần thì diện tích toàn phần của nó gấp lên mấy lần?',
      options: ['$2$ lần', '$4$ lần', '$6$ lần', '$8$ lần'],
      answer: 'B',
      explain: 'Cạnh tăng $2$ lần → diện tích $1$ mặt tăng $2 \\times 2 = 4$ lần → diện tích toàn phần tăng $4$ lần. Chọn B.'
    },
    {
      id: 'T05C04B11-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 11: Diện tích Hình lập phương',
      question: 'Người ta làm một chiếc hộp lập phương không nắp bằng bìa cứng cạnh $6\\text{ cm}$. Diện tích bìa cần dùng là bao nhiêu $\\text{cm}^2$?',
      answer: '180',
      explain: 'Hộp không nắp có $5$ mặt vuông: $S = 6 \\times 6 \\times 5 = 180\\text{ cm}^2$.'
    },

    // Bài 12: Thể tích Hình hộp chữ nhật & Hình lập phương
    {
      id: 'T05C04B12-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 12: Thể tích khối 3D',
      question: 'Đổi đơn vị đo thể tích: $2{,}5\\text{ dm}^3 = \\dots \\text{ cm}^3$',
      options: ['$250$', '$2500$', '$25$', '$25000$'],
      answer: 'B',
      explain: 'Vì $1\\text{ dm}^3 = 1000\\text{ cm}^3$ nên $2{,}5\\text{ dm}^3 = 2{,}5 \\times 1000 = 2500\\text{ cm}^3$. Chọn B.'
    },
    {
      id: 'T05C04B12-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 12: Thể tích khối 3D',
      question: 'Thể tích hình hộp chữ nhật dài $8\\text{ cm}$, rộng $5\\text{ cm}$, cao $3\\text{ cm}$ là',
      options: ['$120\\text{ cm}^3$', '$78\\text{ cm}^3$', '$16\\text{ cm}^3$', '$158\\text{ cm}^3$'],
      answer: 'A',
      explain: '$V = 8 \\times 5 \\times 3 = 120\\text{ cm}^3$. Chọn A.'
    },
    {
      id: 'T05C04B12-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 12: Thể tích khối 3D',
      question: 'Thể tích hình lập phương cạnh $5\\text{ dm}$ bằng bao nhiêu lít nước? (Biết $1\\text{ dm}^3 = 1$ lít)',
      options: ['$25$ lít', '$125$ lít', '$150$ lít', '$100$ lít'],
      answer: 'B',
      explain: '$V = 5 \\times 5 \\times 5 = 125\\text{ dm}^3 = 125$ lít. Chọn B.'
    },
    {
      id: 'T05C04B12-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 12: Thể tích khối 3D',
      question: 'Cần xếp bao nhiêu khối lập phương nhỏ cạnh $1\\text{ cm}$ để tạo thành một khối lập phương lớn cạnh $4\\text{ cm}$?',
      options: ['$16$ khối', '$48$ khối', '$64$ khối', '$96$ khối'],
      answer: 'C',
      explain: 'Số khối cần xếp bằng thể tích khối lớn: $4 \\times 4 \\times 4 = 64$ (khối). Chọn C.'
    },
    {
      id: 'T05C04B12-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 4: Hình hộp chữ nhật & Hình lập phương',
      topic: 'Bài 12: Thể tích khối 3D',
      question: 'Một bể cá hình hộp chữ nhật dài $10\\text{ dm}$, rộng $6\\text{ dm}$, mực nước trong bể cao $4\\text{ dm}$. Hỏi trong bể đang có bao nhiêu lít nước?',
      answer: '240',
      explain: 'Thể tích nước $V = 10 \\times 6 \\times 4 = 240\\text{ dm}^3 = 240$ lít.'
    },

    // ========================================================================
    // CHƯƠNG 5: SỐ ĐO THỜI GIAN & TOÁN CHUYỂN ĐỘNG ĐỀU (15 câu — 3 Bài)
    // ========================================================================
    // Bài 13: Số đo thời gian
    {
      id: 'T05C05B13-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 13: Số đo thời gian',
      question: 'Đổi $1{,}5$ giờ ra đơn vị phút ta được',
      options: ['$75$ phút', '$90$ phút', '$105$ phút', '$150$ phút'],
      answer: 'B',
      explain: '$1{,}5 \\times 60 = 90$ phút. Chọn B.'
    },
    {
      id: 'T05C05B13-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 13: Số đo thời gian',
      question: '$2$ giờ $45$ phút viết dưới dạng số thập phân có đơn vị giờ là',
      options: ['$2{,}45$ giờ', '$2{,}75$ giờ', '$2{,}5$ giờ', '$2{,}25$ giờ'],
      answer: 'B',
      explain: '$45$ phút $= \\dfrac{45}{60}$ giờ $= 0{,}75$ giờ. Vậy $2$ giờ $45$ phút $= 2{,}75$ giờ. Chọn B.'
    },
    {
      id: 'T05C05B13-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 13: Số đo thời gian',
      question: 'Kết quả của phép tính $3\\text{ giờ } 40\\text{ phút} + 1\\text{ giờ } 35\\text{ phút}$ là',
      options: ['$4\\text{ giờ } 75\\text{ phút}$', '$5\\text{ giờ } 15\\text{ phút}$', '$5\\text{ giờ } 25\\text{ phút}$', '$4\\text{ giờ } 15\\text{ phút}$'],
      answer: 'B',
      explain: '$40 + 35 = 75$ phút $= 1$ giờ $15$ phút. Cộng thêm $4$ giờ được $5$ giờ $15$ phút. Chọn B.'
    },
    {
      id: 'T05C05B13-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 13: Số đo thời gian',
      question: 'Một trận đấu bắt đầu lúc $8\\text{ giờ } 25\\text{ phút}$ và kết thúc lúc $9\\text{ giờ } 10\\text{ phút}$. Trận đấu kéo dài bao lâu?',
      options: ['$45$ phút', '$35$ phút', '$55$ phút', '$1$ giờ $15$ phút'],
      answer: 'A',
      explain: '$9\\text{ giờ } 10\\text{ phút} - 8\\text{ giờ } 25\\text{ phút} = 8\\text{ giờ } 70\\text{ phút} - 8\\text{ giờ } 25\\text{ phút} = 45$ phút. Chọn A.'
    },
    {
      id: 'T05C05B13-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 13: Số đo thời gian',
      question: 'Một người thợ làm $1$ chiếc thuyền gỗ hết $1$ giờ $15$ phút. Hỏi người đó làm $4$ chiếc thuyền như thế hết bao nhiêu giờ?',
      answer: '5',
      explain: '$1\\text{ giờ } 15\\text{ phút} = 1{,}25$ giờ. Làm $4$ chiếc hết $1{,}25 \\times 4 = 5$ giờ.'
    },

    // Bài 14: Vận tốc và Quãng đường
    {
      id: 'T05C05B14-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 14: Vận tốc & Quãng đường',
      question: 'Một ô tô đi được quãng đường $120\\text{ km}$ trong $2$ giờ. Vận tốc của ô tô là',
      options: ['$60\\text{ km/giờ}$', '$240\\text{ km/giờ}$', '$50\\text{ km/giờ}$', '$65\\text{ km/giờ}$'],
      answer: 'A',
      explain: 'Vận tốc $v = s : t = 120 : 2 = 60\\text{ km/giờ}$. Chọn A.'
    },
    {
      id: 'T05C05B14-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 14: Vận tốc & Quãng đường',
      question: 'Một tàu cao tốc chạy với vận tốc $42\\text{ km/giờ}$ trong $3$ giờ. Quãng đường tàu đi được là',
      options: ['$14\\text{ km}$', '$126\\text{ km}$', '$116\\text{ km}$', '$136\\text{ km}$'],
      answer: 'B',
      explain: 'Quãng đường $s = v \\times t = 42 \\times 3 = 126\\text{ km}$. Chọn B.'
    },
    {
      id: 'T05C05B14-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 14: Vận tốc & Quãng đường',
      question: 'Một người đi xe đạp với vận tốc $12\\text{ km/giờ}$ trong $2$ giờ $30$ phút. Quãng đường người đó đi được là',
      options: ['$24\\text{ km}$', '$30\\text{ km}$', '$27\\text{ km}$', '$36\\text{ km}$'],
      answer: 'B',
      explain: '$2\\text{ giờ } 30\\text{ phút} = 2{,}5$ giờ. Quãng đường $s = 12 \\times 2{,}5 = 30\\text{ km}$. Chọn B.'
    },
    {
      id: 'T05C05B14-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 14: Vận tốc & Quãng đường',
      question: 'Một vận động viên chạy $100\\text{ m}$ hết $10$ giây. Vận tốc chạy của vận động viên đó là',
      options: ['$10\\text{ m/giây}$', '$1000\\text{ m/giây}$', '$10\\text{ km/giờ}$', '$20\\text{ m/giây}$'],
      answer: 'A',
      explain: '$v = 100 : 10 = 10\\text{ m/giây}$. Chọn A.'
    },
    {
      id: 'T05C05B14-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 14: Vận tốc & Quãng đường',
      question: 'Một ca nô đi từ bến A lúc $7\\text{ giờ } 30\\text{ phút}$ đến bến B lúc $9\\text{ giờ } 30\\text{ phút}$ với vận tốc $28\\text{ km/giờ}$. Quãng đường AB dài bao nhiêu km?',
      answer: '56',
      explain: 'Thời gian đi là $9\\text{ giờ } 30\\text{ phút} - 7\\text{ giờ } 30\\text{ phút} = 2$ giờ. Quãng đường $s = 28 \\times 2 = 56\\text{ km}$.'
    },

    // Bài 15: Thời gian & Hai chuyển động gặp nhau
    {
      id: 'T05C05B15-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 15: Thời gian & Gặp nhau',
      question: 'Một xe máy đi quãng đường $90\\text{ km}$ với vận tốc $45\\text{ km/giờ}$ thì hết bao nhiêu thời gian?',
      options: ['$1{,}5$ giờ', '$2$ giờ', '$2{,}5$ giờ', '$3$ giờ'],
      answer: 'B',
      explain: 'Thời gian $t = s : v = 90 : 45 = 2$ giờ. Chọn B.'
    },
    {
      id: 'T05C05B15-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 15: Thời gian & Gặp nhau',
      question: 'Công thức tính thời gian $t$ khi biết quãng đường $s$ và vận tốc $v$ là',
      options: ['$t = s \\times v$', '$t = s : v$', '$t = v : s$', '$t = s + v$'],
      answer: 'B',
      explain: 'Muốn tìm thời gian ta lấy quãng đường chia cho vận tốc: $t = s : v$. Chọn B.'
    },
    {
      id: 'T05C05B15-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 15: Thời gian & Gặp nhau',
      question: 'Hai bến A và B cách nhau $150\\text{ km}$. Hai thuyền đi ngược chiều nhau cùng lúc từ A và B với vận tốc $35\\text{ km/giờ}$ và $40\\text{ km/giờ}$. Sau mấy giờ hai thuyền gặp nhau?',
      options: ['$1{,}5$ giờ', '$2$ giờ', '$2{,}5$ giờ', '$3$ giờ'],
      answer: 'B',
      explain: 'Tổng hai vận tốc $= 35 + 40 = 75\\text{ km/giờ}$. Thời gian gặp nhau $= 150 : 75 = 2$ giờ. Chọn B.'
    },
    {
      id: 'T05C05B15-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 15: Thời gian & Gặp nhau',
      question: 'Một con chim đại bàng bay $18\\text{ km}$ với vận tốc $36\\text{ km/giờ}$. Thời gian bay của đại bàng là',
      options: ['$30$ phút', '$45$ phút', '$20$ phút', '$2$ giờ'],
      answer: 'A',
      explain: '$t = 18 : 36 = 0{,}5$ giờ $= 30$ phút. Chọn A.'
    },
    {
      id: 'T05C05B15-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 5: Số đo thời gian & Chuyển động đều',
      topic: 'Bài 15: Thời gian & Gặp nhau',
      question: 'Hai xe xuất phát cùng lúc từ hai đầu quãng đường $240\\text{ km}$ đi ngược chiều nhau với vận tốc $50\\text{ km/giờ}$ và $30\\text{ km/giờ}$. Hỏi sau bao nhiêu giờ hai xe gặp nhau?',
      answer: '3',
      explain: 'Tổng vận tốc $= 50 + 30 = 80\\text{ km/giờ}$. Thời gian gặp nhau $= 240 : 80 = 3$ giờ.'
    },

    // ========================================================================
    // CHƯƠNG 6: TỈ SỐ PHẦN TRĂM, THỐNG KÊ & XÁC SUẤT (15 câu — 3 Bài)
    // ========================================================================
    // Bài 16: Tỉ số phần trăm
    {
      id: 'T05C06B16-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 16: Tỉ số phần trăm',
      question: 'Tỉ số phần trăm của $12$ và $25$ là',
      options: ['$48\\%$', '$24\\%$', '$50\\%$', '$12\\%$'],
      answer: 'A',
      explain: '$12 : 25 = 0{,}48 = 48\\%$. Chọn A.'
    },
    {
      id: 'T05C06B16-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 16: Tỉ số phần trăm',
      question: 'Số thập phân $0{,}35$ viết dưới dạng tỉ số phần trăm là',
      options: ['$3{,}5\\%$', '$35\\%$', '$350\\%$', '$0{,}35\\%$'],
      answer: 'B',
      explain: 'Nhân với $100$ rồi viết thêm kí hiệu $\\%$: $0{,}35 = 35\\%$. Chọn B.'
    },
    {
      id: 'T05C06B16-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 16: Tỉ số phần trăm',
      question: 'Lớp 5A có $40$ học sinh, trong đó có $18$ học sinh nữ. Tỉ số phần trăm học sinh nữ của lớp 5A là',
      options: ['$40\\%$', '$45\\%$', '$55\\%$', '$36\\%$'],
      answer: 'B',
      explain: '$18 : 40 = 0{,}45 = 45\\%$. Chọn B.'
    },
    {
      id: 'T05C06B16-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 16: Tỉ số phần trăm',
      question: 'Kết quả của phép tính $42{,}5\\% + 17{,}5\\%$ là',
      options: ['$59\\%$', '$60\\%$', '$61\\%$', '$50\\%$'],
      answer: 'B',
      explain: '$42{,}5 + 17{,}5 = 60$, giữ nguyên kí hiệu $\\%$ được $60\\%$. Chọn B.'
    },
    {
      id: 'T05C06B16-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 16: Tỉ số phần trăm',
      question: 'Một rương kho báu có $50$ viên ngọc, trong đó có $35$ viên ngọc xanh. Hỏi ngọc xanh chiếm bao nhiêu phần trăm? (Chỉ nhập số, không nhập dấu %)',
      answer: '70',
      explain: '$35 : 50 = 0{,}7 = 70\\%$. Đáp số: $70$.'
    },

    // Bài 17: Giải toán về Tỉ số phần trăm
    {
      id: 'T05C06B17-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 17: Giải toán Tỉ số phần trăm',
      question: 'Tính $25\\%$ của $200$',
      options: ['$25$', '$50$', '$40$', '$75$'],
      answer: 'B',
      explain: '$200 \\times 25 : 100 = 50$. Chọn B.'
    },
    {
      id: 'T05C06B17-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 17: Giải toán Tỉ số phần trăm',
      question: 'Tìm một số biết $20\\%$ của số đó bằng $16$',
      options: ['$80$', '$64$', '$32$', '$100$'],
      answer: 'A',
      explain: 'Số cần tìm là $16 : 20 \\times 100 = 80$. Chọn A.'
    },
    {
      id: 'T05C06B17-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 17: Giải toán Tỉ số phần trăm',
      question: 'Một chiếc ba lô giá $300$ nghìn đồng được giảm giá $10\\%$. Giá bán sau khi giảm là',
      options: ['$290$ nghìn đồng', '$270$ nghìn đồng', '$260$ nghìn đồng', '$30$ nghìn đồng'],
      answer: 'B',
      explain: 'Tiền giảm $= 300 \\times 10 : 100 = 30$ nghìn đồng. Giá mới $= 300 - 30 = 270$ nghìn đồng. Chọn B.'
    },
    {
      id: 'T05C06B17-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 17: Giải toán Tỉ số phần trăm',
      question: 'Một khu vườn trồng $120$ cây ăn quả, trong đó $30\\%$ là cây cam. Số cây cam trong vườn là',
      options: ['$30$ cây', '$36$ cây', '$40$ cây', '$48$ cây'],
      answer: 'B',
      explain: 'Số cây cam $= 120 \\times 30 : 100 = 36$ (cây). Chọn B.'
    },
    {
      id: 'T05C06B17-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 17: Giải toán Tỉ số phần trăm',
      question: 'Một đội thám hiểm đã đi được $40\\%$ quãng đường, ứng với $18\\text{ km}$. Hỏi cả quãng đường dài bao nhiêu km?',
      answer: '45',
      explain: 'Độ dài cả quãng đường là $18 : 40 \\times 100 = 45\\text{ km}$.'
    },

    // Bài 18: Biểu đồ hình quạt tròn & Xác suất
    {
      id: 'T05C06B18-NB-MC-001', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 18: Biểu đồ & Xác suất',
      question: 'Trên biểu đồ hình quạt tròn thể hiện sở thích thể thao của $100$ bạn: Bóng đá $45\\%$, Bơi lội $30\\%$, Cầu lông $25\\%$. Số bạn thích Bơi lội là',
      options: ['$45$ bạn', '$30$ bạn', '$25$ bạn', '$70$ bạn'],
      answer: 'B',
      explain: '$100 \\times 30\\% = 30$ (bạn). Chọn B.'
    },
    {
      id: 'T05C06B18-NB-MC-002', type: 'MC', level: 'NB', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 18: Biểu đồ & Xác suất',
      question: 'Trong hộp có $5$ viên bi đỏ và $5$ viên bi xanh. Bốc ngẫu nhiên $1$ viên bi. Khả năng lấy được viên bi vàng là',
      options: ['Chắc chắn xảy ra', 'Có thể xảy ra', 'Không thể xảy ra', 'Bằng $50\\%$'],
      answer: 'C',
      explain: 'Trong hộp không có viên bi vàng nào nên sự kiện lấy được bi vàng không thể xảy ra. Chọn C.'
    },
    {
      id: 'T05C06B18-TH-MC-003', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 18: Biểu đồ & Xác suất',
      question: 'Tung một đồng xu $20$ lần, thấy mặt Ngửa xuất hiện $11$ lần. Tỉ số mô tả số lần xuất hiện mặt Ngửa so với tổng số lần tung là',
      options: ['$\\dfrac{9}{20}$', '$\\dfrac{11}{20}$', '$\\dfrac{11}{9}$', '$\\dfrac{9}{11}$'],
      answer: 'B',
      explain: 'Tỉ số số lần xuất hiện mặt Ngửa trên tổng số lần tung là $\\dfrac{11}{20}$. Chọn B.'
    },
    {
      id: 'T05C06B18-TH-MC-004', type: 'MC', level: 'TH', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 18: Biểu đồ & Xác suất',
      question: 'Biểu đồ hình quạt tròn của $80$ học sinh khối 5 cho thấy $25\\%$ thích vẽ, $35\\%$ thích âm nhạc, còn lại thích tin học. Tỉ lệ học sinh thích tin học là',
      options: ['$30\\%$', '$40\\%$', '$50\\%$', '$60\\%$'],
      answer: 'B',
      explain: 'Cả hình tròn ứng với $100\\%$. Tỉ lệ thích tin học $= 100\\% - (25\\% + 35\\%) = 40\\%$. Chọn B.'
    },
    {
      id: 'T05C06B18-VD-SA-005', type: 'SA', level: 'VD', grade: 5, subject: 'Toán',
      chapter: 'Chương 6: Tỉ số phần trăm, Thống kê & Xác suất',
      topic: 'Bài 18: Biểu đồ & Xác suất',
      question: 'Trong cuộc khảo sát $200$ học sinh, biểu đồ hình quạt tròn cho thấy $35\\%$ học sinh đi học bằng xe đạp. Hỏi có bao nhiêu học sinh đi học bằng xe đạp?',
      answer: '70',
      explain: 'Số học sinh đi xe đạp là $200 \\times 35 : 100 = 70$ (học sinh).'
    }
  ]
};
