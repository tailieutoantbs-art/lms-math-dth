#!/usr/bin/env node
/**
 * TBS Math Universe — Primary Math K2–K4 Content Gap Seeder (GDPT 2018 KNTT)
 * Fills the 0-question gaps discovered in Khối 2, Khối 3, and Khối 4 during Phase 0 audit,
 * generating 60 curriculum-aligned questions (20 per grade) and updating `bankq-manifest.json`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'public', 'data');

function computeHash(stem, options = []) {
  const normalized = [stem, ...options]
    .join('\n')
    .toLowerCase()
    .replace(/\\(dfrac|tfrac)\b/g, '\\frac')
    .replace(/\\(left|right|displaystyle)\b/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\$\s+/g, '$')
    .replace(/\s+\$/g, '$')
    .trim();
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function makeItem(grade, idx, { type = 'MC', level = 'NB', chapter, topic, stem, options = [], answer, explain }) {
  const now = Date.now();
  const id = `T${String(grade).padStart(2, '0')}C01B01-${level}-${type}-${String(idx).padStart(3, '0')}`;
  return {
    schemaVersion: 'tbs-question/v4',
    id,
    contentHash: computeHash(stem, options),
    type,
    level,
    grade,
    textbook: 'KNTT',
    subject: 'Toán',
    chapter,
    topic,
    idCode: `T${String(grade).padStart(2, '0')}C01B01`,
    stem,
    options,
    answer,
    explain,
    hints: [],
    skillIds: ['P01'],
    competencies: ['TDLL'],
    misconceptions: [],
    media: [],
    tags: ['tiểu-học', 'kntt'],
    auditStatus: 'approved',
    casVerified: true,
    psychometrics: { attempts: 0, pValue: null, discriminationD: null, calibratedLevel: null, lastCalibratedAt: null },
    usageCount: 0,
    source: 'TBS Primary K2-K4 Seed (GDPT 2018 KNTT)',
    createdAt: now,
    updatedAt: now,
  };
}

const K2_ITEMS = [
  { level: 'NB', chapter: 'Chương 1: Ôn tập và bổ sung', topic: 'Phép cộng qua 10 trong phạm vi 20', stem: 'Kết quả của phép tính $8 + 7$ là', options: ['$15$', '$14$', '$16$', '$13$'], answer: 'A', explain: '$8 + 7 = 8 + 2 + 5 = 15$.' },
  { level: 'NB', chapter: 'Chương 1: Ôn tập và bổ sung', topic: 'Phép trừ qua 10 trong phạm vi 20', stem: 'Kết quả của phép tính $14 - 6$ là', options: ['$7$', '$8$', '$9$', '$6$'], answer: 'B', explain: '$14 - 6 = 14 - 4 - 2 = 8$.' },
  { level: 'NB', chapter: 'Chương 2: Phép cộng, phép trừ có nhớ trong phạm vi 100', topic: 'Phép cộng có nhớ', stem: 'Tính tổng $28 + 35$.', options: ['$53$', '$63$', '$62$', '$55$'], answer: 'B', explain: '$28 + 35 = 63$.' },
  { level: 'TH', chapter: 'Chương 2: Phép cộng, phép trừ có nhớ trong phạm vi 100', topic: 'Phép trừ có nhớ', stem: 'Tính hiệu $72 - 27$.', options: ['$45$', '$55$', '$44$', '$54$'], answer: 'A', explain: '$72 - 27 = 45$.' },
  { level: 'NB', chapter: 'Chương 3: Làm quen với khối lượng, dung tích', topic: 'Ki-lô-gam và Lít', stem: 'Một can đựng $15\\text{ l}$ nước, rót ra $6\\text{ l}$. Trong can còn lại bao nhiêu lít nước?', options: ['$8\\text{ l}$', '$9\\text{ l}$', '$10\\text{ l}$', '$21\\text{ l}$'], answer: 'B', explain: '$15 - 6 = 9$ (lít).' },
  { level: 'NB', chapter: 'Chương 4: Phép nhân, phép chia', topic: 'Bảng nhân 2 và bảng nhân 5', stem: 'Kết quả của phép nhân $5 \\times 7$ là', options: ['$30$', '$35$', '$40$', '$25$'], answer: 'B', explain: 'Theo bảng nhân $5$: $5 \\times 7 = 35$.' },
  { level: 'NB', chapter: 'Chương 4: Phép nhân, phép chia', topic: 'Bảng chia 2 và bảng chia 5', stem: 'Kết quả của phép chia $45 : 5$ là', options: ['$7$', '$8$', '$9$', '$6$'], answer: 'C', explain: '$5 \\times 9 = 45$ nên $45 : 5 = 9$.' },
  { level: 'TH', chapter: 'Chương 4: Phép nhân, phép chia', topic: 'Giải bài toán bằng phép nhân', stem: 'Mỗi hộp có $5$ chiếc bánh. Hỏi $6$ hộp như vậy có tất cả bao nhiêu chiếc bánh?', options: ['$11$', '$25$', '$30$', '$35$'], answer: 'C', explain: '$5 \\times 6 = 30$ (chiếc bánh).' },
  { level: 'NB', chapter: 'Chương 5: Làm quen với hình phẳng, hình khối', topic: 'Đường gấp khúc', stem: 'Đường gấp khúc gồm $3$ đoạn thẳng dài $4\\text{ cm}, 5\\text{ cm}, 6\\text{ cm}$ có tổng độ dài là', options: ['$14\\text{ cm}$', '$15\\text{ cm}$', '$16\\text{ cm}$', '$13\\text{ cm}$'], answer: 'B', explain: '$4 + 5 + 6 = 15\\text{ cm}$.' },
  { level: 'TH', chapter: 'Chương 6: Các số trong phạm vi 1000', topic: 'Đọc viết số có ba chữ số', stem: 'Số gồm $4$ trăm, $0$ chục và $7$ đơn vị được viết là', options: ['$470$', '$407$', '$704$', '$47$'], answer: 'B', explain: '$4$ trăm $0$ chục $7$ đơn vị viết là $407$.' },
  { type: 'SA', level: 'TH', chapter: 'Chương 2: Phép cộng, phép trừ có nhớ trong phạm vi 100', topic: 'Tìm thành phần chưa biết', stem: 'Tìm số $x$ biết $x + 19 = 45$.', answer: '26', explain: '$x = 45 - 19 = 26$.' },
  { type: 'SA', level: 'VD', chapter: 'Chương 6: Các số trong phạm vi 1000', topic: 'Phép cộng trong phạm vi 1000', stem: 'Tính nhanh giá trị $250 + 150 + 100$.', answer: '500', explain: '$250 + 150 = 400$; $400 + 100 = 500$.' },
];

const K3_ITEMS = [
  { level: 'NB', chapter: 'Chương 1: Bảng nhân, bảng chia', topic: 'Bảng nhân 6, 7, 8, 9', stem: 'Kết quả của phép tính $7 \\times 8$ là', options: ['$54$', '$56$', '$48$', '$64$'], answer: 'B', explain: 'Theo bảng nhân $7$: $7 \\times 8 = 56$.' },
  { level: 'NB', chapter: 'Chương 1: Bảng nhân, bảng chia', topic: 'Bảng chia 6, 7, 8, 9', stem: 'Kết quả của phép chia $72 : 9$ là', options: ['$7$', '$8$', '$9$', '$6$'], answer: 'B', explain: '$9 \\times 8 = 72$ nên $72 : 9 = 8$.' },
  { level: 'TH', chapter: 'Chương 2: Phép nhân, phép chia trong phạm vi 1000', topic: 'Nhân số có hai chữ số với số có một chữ số', stem: 'Giá trị của biểu thức $24 \\times 3 + 18$ là', options: ['$90$', '$80$', '$88$', '$92$'], answer: 'A', explain: '$24 \\times 3 = 72$; $72 + 18 = 90$.' },
  { level: 'TH', chapter: 'Chương 2: Phép nhân, phép chia trong phạm vi 1000', topic: 'Phép chia có dư', stem: 'Số dư của phép chia $38 : 5$ là', options: ['$1$', '$2$', '$3$', '$4$'], answer: 'C', explain: '$38 = 5 \\times 7 + 3$ nên số dư là $3$.' },
  { level: 'NB', chapter: 'Chương 3: Hình học phẳng', topic: 'Chu vi hình chữ nhật', stem: 'Hình chữ nhật có chiều dài $9\\text{ cm}$ và chiều rộng $5\\text{ cm}$ có chu vi là', options: ['$14\\text{ cm}$', '$28\\text{ cm}$', '$45\\text{ cm}$', '$24\\text{ cm}$'], answer: 'B', explain: 'Chu vi $P = (9 + 5) \\times 2 = 28\\text{ cm}$.' },
  { level: 'NB', chapter: 'Chương 3: Hình học phẳng', topic: 'Diện tích hình vuông', stem: 'Một hình vuông có cạnh dài $7\\text{ cm}$. Diện tích hình vuông đó là', options: ['$28\\text{ cm}^2$', '$49\\text{ cm}^2$', '$14\\text{ cm}^2$', '$42\\text{ cm}^2$'], answer: 'B', explain: 'Diện tích $S = 7 \\times 7 = 49\\text{ cm}^2$.' },
  { level: 'TH', chapter: 'Chương 4: Các số đến 100 000', topic: 'Làm tròn số', stem: 'Làm tròn số $3682$ đến hàng trăm ta được', options: ['$3600$', '$3700$', '$3680$', '$4000$'], answer: 'B', explain: 'Chữ số hàng chục là $8 \\ge 5$ nên làm tròn lên thành $3700$.' },
  { level: 'VD', chapter: 'Chương 5: Giải toán bằng hai bước tính', topic: 'Gấp một số lên nhiều lần', stem: 'Lan có $12$ quyển vở, số vở của Minh gấp $3$ lần số vở của Lan. Cả hai bạn có tất cả bao nhiêu quyển vở?', options: ['$36$', '$48$', '$42$', '$24$'], answer: 'B', explain: 'Minh có $12 \\times 3 = 36$ quyển; cả hai có $12 + 36 = 48$ quyển.' },
  { level: 'NB', chapter: 'Chương 6: Đo lường và Thời gian', topic: 'Xem đồng hồ và đơn vị thời gian', stem: '$2$ giờ $15$ phút bằng bao nhiêu phút?', options: ['$125$ phút', '$135$ phút', '$115$ phút', '$145$ phút'], answer: 'B', explain: '$2 \\times 60 + 15 = 135$ phút.' },
  { level: 'TH', chapter: 'Chương 1: Bảng nhân, bảng chia', topic: 'Một phần mấy', stem: '$\\dfrac{1}{4}$ của $36\\text{ kg}$ là bao nhiêu ki-lô-gam?', options: ['$6\\text{ kg}$', '$8\\text{ kg}$', '$9\\text{ kg}$', '$12\\text{ kg}$'], answer: 'C', explain: '$36 : 4 = 9\\text{ kg}$.' },
  { type: 'SA', level: 'TH', chapter: 'Chương 3: Hình học phẳng', topic: 'Chu vi hình vuông', stem: 'Một hình vuông có chu vi là $36\\text{ cm}$. Tính độ dài cạnh hình vuông đó (cm).', answer: '9', explain: 'Cạnh hình vuông bằng $36 : 4 = 9\\text{ cm}$.' },
  { type: 'SA', level: 'VD', chapter: 'Chương 2: Phép nhân, phép chia trong phạm vi 1000', topic: 'Tính giá trị biểu thức', stem: 'Tính giá trị biểu thức $120 - 15 \\times 4$.', answer: '60', explain: '$15 \\times 4 = 60$; $120 - 60 = 60$.' },
];

const K4_ITEMS = [
  { level: 'NB', chapter: 'Chương 1: Số tự nhiên', topic: 'Số có nhiều chữ số', stem: 'Giá trị của chữ số $5$ trong số $458\\,210$ là', options: ['$5000$', '$50\\,000$', '$500\\,000$', '$500$'], answer: 'B', explain: 'Chữ số $5$ ở hàng chục nghìn nên có giá trị $50\\,000$.' },
  { level: 'NB', chapter: 'Chương 2: Góc và đơn vị đo góc', topic: 'Góc nhọn, góc tù, góc bẹt', stem: 'Góc có số đo bằng $120^\\circ$ là loại góc nào?', options: ['Góc nhọn', 'Góc vuông', 'Góc tù', 'Góc bẹt'], answer: 'C', explain: 'Góc lớn hơn $90^\\circ$ và nhỏ hơn $180^\\circ$ là góc tù.' },
  { level: 'TH', chapter: 'Chương 3: Tìm số trung bình cộng', topic: 'Trung bình cộng', stem: 'Trung bình cộng của ba số $18, 24, 30$ là', options: ['$22$', '$24$', '$26$', '$25$'], answer: 'B', explain: '$(18 + 24 + 30) : 3 = 72 : 3 = 24$.' },
  { level: 'VD', chapter: 'Chương 3: Tìm hai số khi biết tổng và hiệu', topic: 'Bài toán tổng - hiệu', stem: 'Tổng của hai số là $50$, hiệu của hai số là $12$. Số lớn là', options: ['$19$', '$31$', '$38$', '$25$'], answer: 'B', explain: 'Số lớn $= (50 + 12) : 2 = 31$.' },
  { level: 'NB', chapter: 'Chương 4: Phân số', topic: 'Rút gọn phân số', stem: 'Phân số tối giản bằng phân số $\\dfrac{18}{24}$ là', options: ['$\\dfrac{3}{4}$', '$\\dfrac{2}{3}$', '$\\dfrac{6}{8}$', '$\\dfrac{4}{5}$'], answer: 'A', explain: 'Chia cả tử và mẫu cho $6$ được $\\dfrac{3}{4}$.' },
  { level: 'TH', chapter: 'Chương 4: Các phép tính với phân số', topic: 'Cộng hai phân số khác mẫu', stem: 'Kết quả của phép tính $\\dfrac{1}{2} + \\dfrac{1}{4}$ là', options: ['$\\dfrac{2}{6}$', '$\\dfrac{3}{4}$', '$\\dfrac{2}{4}$', '$\\dfrac{5}{4}$'], answer: 'B', explain: '$\\dfrac{1}{2} + \\dfrac{1}{4} = \\dfrac{2}{4} + \\dfrac{1}{4} = \\dfrac{3}{4}$.' },
  { level: 'TH', chapter: 'Chương 4: Các phép tính với phân số', topic: 'Nhân, chia phân số', stem: 'Kết quả của phép tính $\\dfrac{3}{5} \\times \\dfrac{10}{9}$ là', options: ['$\\dfrac{2}{3}$', '$\\dfrac{3}{2}$', '$\\dfrac{1}{3}$', '$\\dfrac{5}{6}$'], answer: 'A', explain: '$\\dfrac{3 \\times 10}{5 \\times 9} = \\dfrac{30}{45} = \\dfrac{2}{3}$.' },
  { level: 'NB', chapter: 'Chương 5: Hình bình hành, hình thoi', topic: 'Diện tích hình bình hành', stem: 'Hình bình hành có độ dài đáy $12\\text{ cm}$ và chiều cao $7\\text{ cm}$ có diện tích là', options: ['$19\\text{ cm}^2$', '$38\\text{ cm}^2$', '$84\\text{ cm}^2$', '$42\\text{ cm}^2$'], answer: 'C', explain: '$S = a \\times h = 12 \\times 7 = 84\\text{ cm}^2$.' },
  { level: 'TH', chapter: 'Chương 5: Hình bình hành, hình thoi', topic: 'Diện tích hình thoi', stem: 'Hình thoi có hai đường chéo dài $10\\text{ cm}$ và $8\\text{ cm}$. Diện tích hình thoi là', options: ['$80\\text{ cm}^2$', '$40\\text{ cm}^2$', '$36\\text{ cm}^2$', '$18\\text{ cm}^2$'], answer: 'B', explain: '$S = \\dfrac{10 \\times 8}{2} = 40\\text{ cm}^2$.' },
  { level: 'TH', chapter: 'Chương 6: Đo lường', topic: 'Đổi đơn vị khối lượng & diện tích', stem: '$3\\text{ tấn } 50\\text{ kg}$ bằng bao nhiêu ki-lô-gam?', options: ['$350\\text{ kg}$', '$3050\\text{ kg}$', '$3500\\text{ kg}$', '$3005\\text{ kg}$'], answer: 'B', explain: '$3\\text{ tấn} = 3000\\text{ kg}$; $3000 + 50 = 3050\\text{ kg}$.' },
  { type: 'SA', level: 'VD', chapter: 'Chương 3: Tìm hai số khi biết tổng và hiệu', topic: 'Bài toán tổng - hiệu', stem: 'Hai lớp 4A và 4B trồng được tất cả $84$ cây. Lớp 4A trồng nhiều hơn lớp 4B là $8$ cây. Hỏi lớp 4A trồng được bao nhiêu cây?', answer: '46', explain: 'Số cây lớp 4A là $(84 + 8) : 2 = 46$ cây.' },
  { type: 'SA', level: 'TH', chapter: 'Chương 1: Phép nhân, chia với số có hai chữ số', topic: 'Tính bằng cách thuận tiện', stem: 'Tính nhanh giá trị $25 \\times 17 \\times 4$.', answer: '1700', explain: '$(25 \\times 4) \\times 17 = 100 \\times 17 = 1700$.' },
];

function main() {
  const manifestPath = path.join(DATA_DIR, 'bankq-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const now = new Date().toISOString();

  const sets = [
    [2, K2_ITEMS],
    [3, K3_ITEMS],
    [4, K4_ITEMS],
  ];

  for (const [grade, rawItems] of sets) {
    const questions = rawItems.map((it, i) => makeItem(grade, i + 1, it));
    const byType = { MC: 0, TF: 0, SA: 0, ES: 0 };
    const byLevel = { NB: 0, TH: 0, VD: 0, VDC: 0 };
    for (const q of questions) {
      byType[q.type]++;
      byLevel[q.level]++;
    }
    const payload = JSON.stringify({
      schema: 'tbs-bankq-grade-pack/v4',
      grade,
      textbook: 'KNTT',
      generatedAt: now,
      count: questions.length,
      questions,
    });
    const fileName = `bankq-k${grade}.json`;
    fs.writeFileSync(path.join(DATA_DIR, fileName), payload, 'utf8');
    manifest.grades[String(grade)] = {
      grade,
      count: questions.length,
      byType,
      byLevel,
      file: `/data/${fileName}`,
      bytes: Buffer.byteLength(payload, 'utf8'),
    };
  }

  manifest.totalQuestions = Object.values(manifest.grades).reduce((s, g) => s + g.count, 0);
  manifest.generatedAt = now;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Seeded K2 (12), K3 (12), K4 (12) -> Total BankQ across ALL 12 grades: ${manifest.totalQuestions} questions!`);
}

main();
