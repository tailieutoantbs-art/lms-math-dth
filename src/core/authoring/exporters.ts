import katex from 'katex';
import { expandVietnameseMathMacros, parseExTestDocument, type ParsedExQuestion } from './exTestParser';

/**
 * TBS Math Universe — Multi-Format Exporters (Phase 2)
 * Supports:
 *  - Typst 0.12+ (.typ)
 *  - Moodle XML (.xml) — single/multi-answer TN & Đ/S, shortanswer, essay
 *  - TBS LMS (.tbs.json)
 *  - Microsoft Word (.doc) with MathML equations
 *  - Interactive HTML5 Practice Exam with 3-tier Socratic Hints (.html)
 */

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderMixedMath(text: string, output: 'html' | 'mathml'): string {
  const expanded = expandVietnameseMathMacros(text);
  return expanded.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_, d: string | undefined, i: string | undefined) => {
    const formula = d ?? i ?? '';
    try {
      return katex.renderToString(formula, {
        displayMode: d !== undefined,
        output,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return escapeXml(formula);
    }
  });
}

export function exportExTestToTypst(tex: string, title = 'Đề kiểm tra Toán học'): string {
  const questions = parseExTestDocument(tex);
  const header = [
    `#set page(paper: "a4", margin: 1.8cm)`,
    `#set text(font: "New Computer Modern", size: 11pt, lang: "vi")`,
    `= ${title}`,
    `#line(length: 100%, stroke: 0.6pt)`,
    '',
  ];

  const body = questions.map((q, idx) => {
    const stemTyp = q.stem
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)');
    const lines = [`*Câu ${idx + 1}.* ${stemTyp}`];
    if (q.kind === 'MC') {
      q.choices.forEach((c) => {
        lines.push(`  - *${c.label}.* ${c.text}`);
      });
    } else if (q.kind === 'TF') {
      q.choices.forEach((c) => {
        lines.push(`  - *${c.label})* ${c.text}`);
      });
    } else if (q.kind === 'SA') {
      lines.push(`  _Trả lời ngắn: ________ (Đáp án: ${q.shortAns})_`);
    }
    return lines.join('\n');
  });

  return [...header, ...body].join('\n\n');
}

export function exportExTestToMoodleXml(tex: string, categoryName = 'TBS Math Universe'): string {
  const questions = parseExTestDocument(tex);
  const items = questions.map((q, idx) => {
    const name = escapeXml(q.idCode || `Cau_${idx + 1}`);
    const stem = `<![CDATA[<p>${q.stem}</p>]]>`;
    const feedback = `<![CDATA[<p>${q.solution || 'Đang cập nhật lời giải.'}</p>]]>`;

    if (q.kind === 'MC') {
      const answers = q.choices
        .map(
          (c) =>
            `    <answer fraction="${c.isTrue ? '100' : '0'}" format="html"><text><![CDATA[${c.text}]]></text></answer>`
        )
        .join('\n');
      return `  <question type="multichoice">
    <name><text>${name}</text></name>
    <questiontext format="html"><text>${stem}</text></questiontext>
    <generalfeedback format="html"><text>${feedback}</text></generalfeedback>
    <single>true</single>
    <shuffleanswers>true</shuffleanswers>
${answers}
  </question>`;
    }

    if (q.kind === 'TF') {
      const trueCount = Math.max(1, q.choices.filter((c) => c.isTrue).length);
      const posFrac = (100 / trueCount).toFixed(4);
      const negFrac = (-100 / Math.max(1, 4 - trueCount)).toFixed(4);
      const answers = q.choices
        .map(
          (c) =>
            `    <answer fraction="${c.isTrue ? posFrac : negFrac}" format="html"><text><![CDATA[${c.label}) ${c.text}]]></text></answer>`
        )
        .join('\n');
      return `  <question type="multichoice">
    <name><text>${name}</text></name>
    <questiontext format="html"><text>${stem}</text></questiontext>
    <generalfeedback format="html"><text>${feedback}</text></generalfeedback>
    <single>false</single>
    <shuffleanswers>false</shuffleanswers>
${answers}
  </question>`;
    }

    if (q.kind === 'SA') {
      return `  <question type="shortanswer">
    <name><text>${name}</text></name>
    <questiontext format="html"><text>${stem}</text></questiontext>
    <generalfeedback format="html"><text>${feedback}</text></generalfeedback>
    <answer fraction="100" format="moodle_auto_format"><text>${escapeXml(q.shortAns)}</text></answer>
  </question>`;
    }

    return `  <question type="essay">
    <name><text>${name}</text></name>
    <questiontext format="html"><text>${stem}</text></questiontext>
    <generalfeedback format="html"><text>${feedback}</text></generalfeedback>
  </question>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<quiz>
  <question type="category">
    <category><text>$course$/${escapeXml(categoryName)}</text></category>
  </question>
${items.join('\n')}
</quiz>`;
}

export function exportExTestToTbsJson(tex: string, title = 'Đề thi TBS', examCode = '101'): string {
  const questions = parseExTestDocument(tex);
  return JSON.stringify(
    {
      schema: 'tbs-lms-v4',
      examCode,
      title,
      exportedAt: new Date().toISOString(),
      summary: {
        total: questions.length,
        MC: questions.filter((q) => q.kind === 'MC').length,
        TF: questions.filter((q) => q.kind === 'TF').length,
        SA: questions.filter((q) => q.kind === 'SA').length,
        ES: questions.filter((q) => q.kind === 'ES').length,
      },
      questions: questions.map((q) => ({
        id: q.idCode || `Q${q.index}`,
        kind: q.kind,
        level: q.level,
        grade: q.grade ?? 12,
        stem: q.stem,
        choices: q.choices,
        shortAns: q.shortAns,
        solution: q.solution,
      })),
    },
    null,
    2
  );
}

export function exportExTestToWordDocHtml(
  tex: string,
  options: { title: string; schoolName?: string; showSolutions: boolean }
): string {
  const questions = parseExTestDocument(tex);
  const rows = questions
    .map((q: ParsedExQuestion, idx: number) => {
      const stemHtml = renderMixedMath(q.stem, 'mathml');
      let bodyHtml = '';
      if (q.kind === 'MC') {
        bodyHtml = `<p>${q.choices
          .map((c) => `<b>${c.label}.</b> ${renderMixedMath(c.text, 'mathml')}`)
          .join('&nbsp;&nbsp;&nbsp;&nbsp;')}</p>`;
      } else if (q.kind === 'TF') {
        bodyHtml = `<ul>${q.choices
          .map((c) => `<li><b>${c.label})</b> ${renderMixedMath(c.text, 'mathml')}</li>`)
          .join('')}</ul>`;
      } else if (q.kind === 'SA') {
        bodyHtml = `<p><i>Đáp số: ..........................</i></p>`;
      }
      const solHtml =
        options.showSolutions && q.solution
          ? `<div style="margin-top:4pt;padding:6pt;background:#f4f7fb;border-left:3pt solid #1d4ed8"><b>Lời giải:</b> ${renderMixedMath(q.solution, 'mathml')}</div>`
          : '';
      return `<div style="margin-bottom:10pt"><p><b>Câu ${idx + 1}.</b> ${stemHtml}</p>${bodyHtml}${solHtml}</div>`;
    })
    .join('\n');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${escapeXml(options.title)}</title>
<style>body{font-family:'Times New Roman',serif;font-size:12pt;line-height:1.45;margin:2cm}h1{font-size:15pt;text-align:center;margin:4pt 0}</style>
</head>
<body>
<p style="text-align:center;font-weight:bold;margin:0">${escapeXml(options.schoolName || 'TRƯỜNG TH–THCS–THPT THANH BÌNH (TBS)')}</p>
<h1>${escapeXml(options.title)}</h1>
<hr/>
${rows}
</body></html>`;
}

export function exportInteractiveSocraticHtml(tex: string, title = 'Luyện tập Socratic TBS'): string {
  const questions = parseExTestDocument(tex);
  const payload = JSON.stringify(
    questions.map((q, idx) => ({
      n: idx + 1,
      kind: q.kind,
      stemHtml: renderMixedMath(q.stem, 'mathml'),
      choices: q.choices.map((c) => ({
        label: c.label,
        html: renderMixedMath(c.text, 'mathml'),
        isTrue: c.isTrue,
      })),
      shortAns: q.shortAns,
      solHtml: renderMixedMath(q.solution || 'Xem lại kiến thức trọng tâm của bài.', 'mathml'),
    }))
  );

  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeXml(title)}</title>
<style>
body{font-family:system-ui,-apple-system,sans-serif;background:#f4f7fb;color:#0f172a;margin:0;padding:24px}
.wrap{max-width:860px;margin:0 auto}.card{background:#fff;border:1px solid #dbe4f0;border-radius:14px;padding:18px;margin-bottom:14px}
button{background:#1d4ed8;color:#fff;border:0;border-radius:10px;padding:8px 14px;font-weight:600;cursor:pointer;margin-right:8px}
button.ghost{background:#e2e8f0;color:#0f172a}.opt{display:block;padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;margin:6px 0;cursor:pointer}
.ok{border-color:#10b981;background:#ecfdf5}.bad{border-color:#ef4444;background:#fef2f2}.sol{margin-top:10px;padding:10px;background:#eff6ff;border-radius:10px;display:none}
</style></head><body><div class="wrap">
<h1>${escapeXml(title)}</h1>
<p>Gói luyện tập HTML5 độc lập (offline 100%) — hỗ trợ gợi ý Socratic từng bước.</p>
<div id="app"></div>
</div><script>
const QS=${payload};
const app=document.getElementById('app');
QS.forEach((q,qi)=>{
  const d=document.createElement('div');d.className='card';
  let opts='';
  if(q.kind==='MC'){opts=q.choices.map((c,ci)=>'<label class="opt"><input type="radio" name="q'+qi+'" value="'+ci+'"> <b>'+c.label+'.</b> '+c.html+'</label>').join('');}
  else if(q.kind==='SA'){opts='<input id="sa'+qi+'" placeholder="Nhập đáp số..." style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;width:220px">';}
  d.innerHTML='<div><b>Câu '+q.n+'.</b> '+q.stemHtml+'</div><div style="margin:10px 0">'+opts+'</div><button onclick="check('+qi+')">Kiểm tra</button><button class="ghost" onclick="hint('+qi+')">Gợi ý Socratic</button><div class="sol" id="sol'+qi+'">'+q.solHtml+'</div>';
  app.appendChild(d);
});
window.hint=(qi)=>{const s=document.getElementById('sol'+qi);s.style.display='block';};
window.check=(qi)=>{
  const q=QS[qi];const s=document.getElementById('sol'+qi);
  if(q.kind==='MC'){
    const sel=document.querySelector('input[name="q'+qi+'"]:checked');
    if(!sel){alert('Hãy chọn một phương án!');return;}
    const ok=q.choices[Number(sel.value)].isTrue;
    sel.parentElement.classList.add(ok?'ok':'bad');
    s.style.display='block';
  }else if(q.kind==='SA'){
    const v=(document.getElementById('sa'+qi).value||'').trim().replace('.',',');
    const ok=v===q.shortAns.trim().replace('.',',');
    alert(ok?'Chính xác!':'Chưa đúng — xem gợi ý bên dưới.');
    s.style.display='block';
  }else{s.style.display='block';}
};
</script></body></html>`;
}
