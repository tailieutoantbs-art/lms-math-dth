/* ============================================================================
 * VUI HỌC TOÁN TBS — UNIFIED SHELL BRIDGE & NAVIGATION SYNC
 * Works seamlessly on both file:// (double-click) and http(s):// (Netlify/LAN)
 * ============================================================================ */
(function (global) {
  'use strict';

  const THEME_KEY = 'tbs_unified_theme';
  const ACTIVE_EXAM_KEY = 'tbs_active_game_exam_v1';
  const SAVED_EXAMS_KEY = 'tbs_saved_game_exams_v1';
  const BANKQ_CUSTOM_KEY = 'tbs_bankq_live_cache_v1';
  const DEFAULT_THEME = 'light'; // 'light' ("Sáng Lớp Học") | 'dark' ("Đấu Trường LED")

  let examBroadcast = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      examBroadcast = new BroadcastChannel('tbs-exam-sync');
    }
  } catch (e) {}

  const LEVEL_LABELS = {
    NB: 'Nhận biết',
    TH: 'Thông hiểu',
    VD: 'Vận dụng',
    VDC: 'Vận dụng cao'
  };

  function hashSeed(str) {
    let h = 2166136261;
    const s = String(str || 'tbs');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededRand(seed) {
    let s = seed >>> 0 || 123456789;
    return function () {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function normalizeAnswer(val) {
    const raw = String(val == null ? '' : val).trim();
    if (!raw) return '';
    const cleaned = raw.replace(/\s+/g, '').replace(/,/g, '.');
    if (/^[+-]?\d+(\.\d+)?$/.test(cleaned)) {
      const n = Number(cleaned);
      if (Number.isFinite(n)) return String(n);
    }
    return cleaned.toLowerCase();
  }

  function isAnswerMatch(userVal, correctVal) {
    const u = normalizeAnswer(userVal);
    const c = normalizeAnswer(correctVal);
    if (!u || !c) return false;
    if (u === c) return true;
    const un = Number(u), cn = Number(c);
    if (Number.isFinite(un) && Number.isFinite(cn)) {
      return Math.abs(un - cn) <= 1e-6;
    }
    return false;
  }

  function formatNumberLike(num, useComma, decimals) {
    let s = decimals > 0 ? Number(num).toFixed(decimals) : String(Math.round(num));
    if (decimals > 0) {
      s = s.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
    }
    if (s === '-0') s = '0';
    return useComma ? s.replace('.', ',') : s;
  }

  function generateDistractors(answerStr, seedStr) {
    const raw = String(answerStr == null ? '' : answerStr).trim();
    const useComma = raw.includes(',');
    const dotStr = raw.replace(/\s+/g, '').replace(/,/g, '.');
    const num = Number(dotStr);
    const rnd = seededRand(hashSeed(seedStr || raw));

    if (!Number.isFinite(num)) {
      const opts = [raw || '0', '1', '2', '3'];
      return { options: opts, answer: 0 };
    }

    const decPart = dotStr.includes('.') ? dotStr.split('.')[1] : '';
    const decimals = decPart.length;
    const isInt = decimals === 0;
    const seen = new Set([normalizeAnswer(raw)]);
    const distractors = [];

    const tryAdd = (val) => {
      if (!Number.isFinite(val)) return;
      if (num >= 0 && val < 0 && Math.abs(num) > 5) return; // keep positive counts positive
      const formatted = formatNumberLike(val, useComma, decimals);
      const norm = normalizeAnswer(formatted);
      if (!seen.has(norm)) {
        seen.add(norm);
        distractors.push(formatted);
      }
    };

    const abs = Math.abs(num);
    let candidates = [];
    if (isInt) {
      if (abs <= 10) {
        candidates = [num + 1, num - 1, num + 2, num - 2, num * 2, num + 3, -num];
      } else if (abs <= 100) {
        candidates = [num + 2, num - 2, num + 5, num - 5, num + 10, num - 10, Math.round(num * 1.2), Math.round(num * 0.8)];
      } else {
        const step = Math.pow(10, Math.max(1, Math.floor(Math.log10(abs)) - 1));
        candidates = [num + step, num - step, num + 2 * step, num - 2 * step, Math.round(num * 1.5), Math.round(num * 0.5), num + 10, num - 10];
      }
    } else {
      const unit = Math.pow(10, -decimals);
      candidates = [
        num + unit, num - unit, num + 2 * unit, num - 2 * unit,
        num + 5 * unit, num - 5 * unit, num + 10 * unit, num - 10 * unit,
        num * 1.2, num * 0.8
      ];
    }

    // Deterministic shuffle of candidates
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    for (const c of candidates) {
      if (distractors.length >= 3) break;
      tryAdd(c);
    }
    let bump = 1;
    while (distractors.length < 3) {
      tryAdd(num + bump * (isInt ? 1 : Math.pow(10, -decimals)));
      bump++;
    }

    const combined = [
      { text: `$${raw}$`, isCorrect: true },
      ...distractors.slice(0, 3).map((d) => ({ text: `$${d}$`, isCorrect: false }))
    ];
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    return {
      options: combined.map((c) => c.text),
      answer: combined.findIndex((c) => c.isCorrect)
    };
  }

  function inferCompetency(q) {
    const txt = ((q.chapter || '') + ' ' + (q.topic || '') + ' ' + (q.question || '')).toLowerCase();
    if (/xác suất|mẫu số liệu|thống kê|thực tế|chi phí|tối ưu/.test(txt)) return 'mhht';
    if (/không gian|hình học|vectơ|oxyz|parabol|đồ thị/.test(txt)) return 'ccpt';
    if (q.level === 'VD' || q.level === 'VDC') return 'gqvđ';
    if (q.type === 'TF') return 'gtt';
    return 'tdll';
  }

  function splitExplainToHintsAndSteps(explain) {
    const raw = String(explain || '').trim();
    if (!raw) {
      return {
        hints: ['Áp dụng công thức trọng tâm theo chuẩn GDPT 2018.'],
        steps: ['Xem đáp án chính xác của câu hỏi.']
      };
    }
    let hint = '';
    let rest = raw;
    const mHint = raw.match(/Gợi ý:\s*([^.\n]+(?:\.[^.\n]+)?)/i);
    if (mHint) {
      hint = mHint[1].trim();
      rest = raw.replace(mHint[0], '').trim().replace(/^\.\s*/, '');
    }
    const hints = [hint || raw.split(/(?<=[.!?])\s+/)[0] || raw];
    const stepParts = (rest || raw).split(/\n+/).map((s) => s.trim()).filter(Boolean);
    return {
      hints,
      steps: stepParts.length ? stepParts : [raw]
    };
  }

  function convertBankQToExamItem(q, targetRound, opts) {
    const options = opts || {};
    const { hints, steps } = splitExplainToHintsAndSteps(q.explain);
    const levelLabel = LEVEL_LABELS[q.level] || q.level || 'Thông hiểu';
    const base = {
      id: q.id || ('bq-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)),
      idCode: q.id || 'TBS-Q',
      grade: Number(q.grade) || 10,
      level: levelLabel,
      levelCode: q.level || 'TH',
      chapter: q.chapter || '',
      topic: q.topic || q.chapter || 'Toán THPT',
      competency: inferCompetency(q),
      text: q.question || q.text || '',
      hints,
      steps,
      solution: q.explain || steps.join(' '),
      trap: ''
    };

    if (targetRound === 1) {
      if (q.type === 'MC' && Array.isArray(q.options) && q.options.length >= 4) {
        const ansIdx = { A: 0, B: 1, C: 2, D: 3 }[String(q.answer || 'A').trim().toUpperCase()] ?? 0;
        let finalOpts = q.options.slice(0, 4);
        let finalAns = ansIdx;
        if (options.shuffleOptions) {
          const pairs = finalOpts.map((t, i) => ({ t, ok: i === ansIdx }));
          const rnd = seededRand(hashSeed((q.id || '') + (options.seed || '')));
          for (let i = pairs.length - 1; i > 0; i--) {
            const j = Math.floor(rnd() * (i + 1));
            [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
          }
          finalOpts = pairs.map((p) => p.t);
          finalAns = pairs.findIndex((p) => p.ok);
        }
        return Object.assign(base, { options: finalOpts, answer: finalAns });
      }
      // Convert SA -> 4-option MC for games requiring 4 choices (Đường Đua 3D / Thủ Thành 2D / Vòng 1)
      const gen = generateDistractors(q.answer, (q.id || '') + (options.seed || ''));
      return Object.assign(base, {
        options: gen.options,
        answer: gen.answer,
        convertedFromSA: true
      });
    }

    if (targetRound === 2) {
      const labels = ['a)', 'b)', 'c)', 'd)'];
      const rawAns = String(q.answer || 'Đ-Đ-Đ-Đ').toUpperCase().split(/[-,\s]+/).filter(Boolean);
      const stmts = labels.map((lbl, idx) => {
        const token = rawAns[idx] || 'Đ';
        const isTrue = token.startsWith('Đ') || token.startsWith('D') || token === 'T' || token === 'TRUE' || token === '1';
        return {
          label: lbl,
          lbl: lbl,
          text: (q.options && q.options[idx]) || `Mệnh đề ${lbl}`,
          isTrue
        };
      });
      return Object.assign(base, {
        tile: (options.index || 0) + 1,
        clue: q.topic || `Ô dữ kiện ${(options.index || 0) + 1}`,
        statements: stmts
      });
    }

    if (targetRound === 4) {
      const gen = q.type === 'MC' && Array.isArray(q.options) && q.options.length >= 4
        ? {
            options: q.options.slice(0, 4),
            answer: { A: 0, B: 1, C: 2, D: 3 }[String(q.answer || 'A').trim().toUpperCase()] ?? 0
          }
        : generateDistractors(q.answer, (q.id || '') + '-r4');
      const shortAns = q.type === 'MC'
        ? (q.options && q.options[gen.answer]) || q.answer
        : String(q.answer || '').trim();
      return Object.assign(base, {
        title: `${q.topic || 'Thử thách Đỉnh cao'} (${q.id || ''})`,
        answer: shortAns,
        options: gen.options,
        qrChoices: gen.options,
        qrCorrectIdx: gen.answer
      });
    }

    // Default: round 3 (short answer)
    return Object.assign(base, {
      answer: String(q.answer || '').trim()
    });
  }

  function driveImageUrl(id, size) {
    return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${size || 900}`;
  }

  function openImageLightbox(src, fileId) {
    let modal = document.getElementById('tbs-img-lightbox');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'tbs-img-lightbox';
      modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,0.88);backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;gap:12px;';
      modal.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;">
          <a id="tbs-lb-drive" href="#" target="_blank" rel="noopener" style="padding:6px 12px;border-radius:10px;background:rgba(56,189,248,0.2);border:1px solid rgba(56,189,248,0.5);color:#e0f2fe;font-size:12px;font-weight:700;text-decoration:none;">Mở ảnh gốc trên Drive ↗</a>
          <button id="tbs-lb-close" type="button" style="padding:6px 14px;border-radius:10px;background:#ef4444;color:#fff;font-size:12px;font-weight:800;border:none;cursor:pointer;">Đóng ✕</button>
        </div>
        <img id="tbs-lb-img" alt="Hình minh họa câu hỏi" referrerpolicy="no-referrer" style="max-width:92vw;max-height:82vh;border-radius:14px;background:#ffffff;padding:8px;box-shadow:0 24px 60px rgba(0,0,0,0.55);object-fit:contain;" />
      `;
      modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.id === 'tbs-lb-close') modal.style.display = 'none';
      });
      document.body.appendChild(modal);
    }
    const img = modal.querySelector('#tbs-lb-img');
    const link = modal.querySelector('#tbs-lb-drive');
    img.src = src;
    if (fileId) {
      link.href = `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`;
      link.style.display = 'inline-block';
    } else {
      link.style.display = 'none';
    }
    modal.style.display = 'flex';
  }

  function renderLatexExpr(cleanExpr, displayMode) {
    try {
      if (window.katex && typeof window.katex.renderToString === 'function') {
        return window.katex.renderToString(cleanExpr, { throwOnError: false, displayMode: !!displayMode });
      }
    } catch (e) {}
    return cleanExpr
      .replace(/\\dfrac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
      .replace(/\\vec\{([^}]+)\}/g, '$1⃗')
      .replace(/\\widehat\{([^}]+)\}/g, '∠$1')
      .replace(/\\mathbb\{R\}/g, 'ℝ')
      .replace(/\\mathbb\{N\}/g, 'ℕ')
      .replace(/\\mathbb\{Z\}/g, 'ℤ')
      .replace(/\\setminus/g, ' \\ ')
      .replace(/\\log_([0-9a-zA-Z]+)/g, 'log<sub>$1</sub>')
      .replace(/\\int_([^\s^]+)\^([^\s]+)/g, '∫<sub>$1</sub><sup>$2</sup> ')
      .replace(/\\cdot/g, '·')
      .replace(/\\times/g, '×')
      .replace(/\\parallel/g, '∥')
      .replace(/\\perp/g, '⊥')
      .replace(/\\ne/g, '≠')
      .replace(/\\le/g, '≤')
      .replace(/\\ge/g, '≥')
      .replace(/\\approx/g, '≈')
      .replace(/\\in/g, '∈')
      .replace(/\\infty/g, '∞')
      .replace(/\\pi/g, 'π')
      .replace(/\\alpha/g, 'α')
      .replace(/\\beta/g, 'β')
      .replace(/\\Delta/g, 'Δ')
      .replace(/\\circ/g, '°')
      .replace(/\\Rightarrow/g, '⇒')
      .replace(/\\Leftrightarrow/g, '⇔')
      .replace(/\\text\{([^}]+)\}/g, '$1')
      .replace(/\{,\}/g, ',')
      .replace(/\\left|\\right/g, '')
      .replace(/\^2/g, '²')
      .replace(/\^3/g, '³')
      .replace(/\^4/g, '⁴')
      .replace(/_([0-9a-zA-Z]+)/g, '<sub>$1</sub>');
  }

  function sanitizeSvg(rawSvg) {
    if (!rawSvg || typeof rawSvg !== 'string') return '';
    const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
    if (!match) return '';
    let svg = match[0]
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript\s*:/gi, '');
    if (!/\bxmlns=/.test(svg)) {
      svg = svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    return svg;
  }

  function openSvgLightbox(svgMarkup, caption) {
    const clean = sanitizeSvg(svgMarkup);
    if (!clean) return;
    const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clean);
    openImageLightbox(dataUrl, null);
  }

  function renderQuestionMedia(q, opts) {
    if (!q || typeof q !== 'object') return '';
    const options = opts || {};
    const maxH = options.compact ? 'max-height:130px;' : 'max-height:240px;';
    const parts = [];
    if (q.imageSvg) {
      const clean = sanitizeSvg(q.imageSvg);
      if (clean) {
        const encoded = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clean);
        parts.push(`
          <div class="tbs-q-img-wrap" style="margin-top:8px;margin-bottom:4px;display:flex;flex-direction:column;align-items:center;gap:4px;">
            <img src="${encoded}" alt="${String(q.imageCaption || 'Hình vẽ minh họa Toán học').replace(/"/g, '&quot;')}"
              style="${maxH}max-width:100%;border-radius:12px;background:#ffffff;padding:6px;border:1.5px solid rgba(56,189,248,0.45);cursor:zoom-in;object-fit:contain;box-shadow:0 8px 22px rgba(0,0,0,0.22);"
              onclick="if(window.TBS)TBS.openImageLightbox(this.src,null)" />
            ${q.imageCaption ? `<div style="font-size:11px;opacity:0.8;text-align:center;font-style:italic;">${String(q.imageCaption).replace(/</g, '&lt;')}</div>` : ''}
          </div>`);
      }
    }
    if (q.imageUrl) {
      const rawUrl = String(q.imageUrl).trim();
      const m = rawUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || rawUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      const thumbSrc = m ? driveImageUrl(m[1], options.compact ? 420 : 900) : rawUrl;
      const idAttr = m ? `'${m[1]}'` : 'null';
      parts.push(`
        <div class="tbs-q-img-wrap" style="margin-top:8px;margin-bottom:4px;display:flex;flex-direction:column;align-items:center;gap:4px;">
          <img src="${thumbSrc}" alt="${String(q.imageCaption || 'Hình minh họa câu hỏi').replace(/"/g, '&quot;')}" loading="lazy" referrerpolicy="no-referrer"
            style="${maxH}max-width:100%;border-radius:12px;background:#ffffff;padding:6px;border:1.5px solid rgba(148,163,184,0.45);cursor:zoom-in;object-fit:contain;box-shadow:0 8px 22px rgba(0,0,0,0.22);"
            onclick="if(window.TBS)TBS.openImageLightbox(this.src,${idAttr})" />
          ${q.imageCaption && !q.imageSvg ? `<div style="font-size:11px;opacity:0.8;text-align:center;font-style:italic;">${String(q.imageCaption).replace(/</g, '&lt;')}</div>` : ''}
        </div>`);
    }
    return parts.join('');
  }

  function renderRichMath(text, opts) {
    if (text == null || text === '') return '';
    const options = opts || {};
    const imgTokens = [];

    // Extract [SVG: <svg>...</svg>] before escaping
    let src = String(text).replace(/\[SVG:\s*(<svg[\s\S]*?<\/svg>)\s*\]/gi, (_, rawSvg) => {
      const clean = sanitizeSvg(rawSvg);
      const token = `@@TBSIMG_${imgTokens.length}@@`;
      imgTokens.push({ url: clean ? ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clean)) : '', id: null, isSvg: true });
      return token;
    });

    // Extract [Hình: https://... or data:image/...] before escaping
    src = src.replace(/\[Hình:\s*((?:https?:\/\/|data:image\/)[^\]]+)\]/gi, (_, rawUrl) => {
      const m = rawUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || rawUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      const token = `@@TBSIMG_${imgTokens.length}@@`;
      imgTokens.push({ url: rawUrl.trim(), id: m ? m[1] : null });
      return token;
    });

    // Escape HTML
    let out = src.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Protect rendered KaTeX HTML (which may contain multiline SVG <path d="...\n...">)
    // before converting plain-text newlines to <br/>
    const mathTokens = [];
    const stashMath = (html) => {
      const tok = `@@TBSMATH_${mathTokens.length}@@`;
      mathTokens.push(html);
      return tok;
    };

    // Display math $$...$$ first
    out = out.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
      const clean = expr.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      return stashMath(`<div class="my-1.5 overflow-x-auto">${renderLatexExpr(clean, true)}</div>`);
    });

    // Inline math $...$
    out = out.replace(/\$([^$\n]+)\$/g, (_, expr) => {
      const clean = expr.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      return stashMath(renderLatexExpr(clean, false));
    });

    // Line breaks (plain text only)
    out = out.replace(/\n/g, '<br/>');

    // Restore KaTeX blocks intact
    mathTokens.forEach((html, idx) => {
      out = out.replace(`@@TBSMATH_${idx}@@`, () => html);
    });

    // Restore images
    imgTokens.forEach((img, idx) => {
      const token = `@@TBSIMG_${idx}@@`;
      if (options.hideImages) {
        out = out.replace(token, '<span class="inline-flex items-center px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-bold ml-1">🖼️ Có hình</span>');
        return;
      }
      const thumbSrc = img.id ? driveImageUrl(img.id, options.compact ? 420 : 900) : img.url;
      const fallbackSrc = img.id ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(img.id)}` : img.url;
      const maxH = options.compact ? 'max-height:110px;' : 'max-height:230px;';
      const idAttr = img.id ? `'${img.id}'` : 'null';
      const html = `
        <div class="tbs-q-img-wrap" style="margin-top:8px;margin-bottom:4px;display:flex;justify-content:center;">
          <img src="${thumbSrc}" alt="Hình minh họa" loading="lazy" referrerpolicy="no-referrer"
            style="${maxH}max-width:100%;border-radius:10px;background:#ffffff;padding:5px;border:1px solid rgba(148,163,184,0.35);cursor:zoom-in;object-fit:contain;box-shadow:0 6px 18px rgba(0,0,0,0.18);"
            onclick="if(window.TBS)TBS.openImageLightbox(this.src,${idAttr})"
            onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${fallbackSrc}';}else{this.style.display='none';}" />
        </div>`;
      out = out.replace(token, html);
    });

    return out;
  }

  function readSavedTheme() {
    try {
      const params = new URLSearchParams(window.location.search);
      const qTheme = params.get('theme');
      if (qTheme === 'dark' || qTheme === 'light') return qTheme;
      const stored = localStorage.getItem(THEME_KEY);
      if (stored === 'dark' || stored === 'light') return stored;
    } catch (e) {}
    return DEFAULT_THEME;
  }

  function applyThemeToDOM(theme) {
    const valid = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-tbs-theme', valid);
    document.documentElement.classList.toggle('dark', valid === 'dark');
    updateThemeButtons(valid);
    return valid;
  }

  function updateThemeButtons(theme) {
    document.querySelectorAll('[data-tbs-theme-toggle]').forEach(btn => {
      const isDark = theme === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      btn.title = isDark ? 'Chuyển sang giao diện Sáng Lớp Học' : 'Chuyển sang giao diện Tối Đấu Trường LED';
      const iconSpan = btn.querySelector('[data-tbs-theme-icon]');
      const labelSpan = btn.querySelector('[data-tbs-theme-label]');
      if (iconSpan) iconSpan.textContent = isDark ? '☀️' : '🌙';
      if (labelSpan) labelSpan.textContent = isDark ? 'Sáng' : 'Tối LED';
    });
  }

  function isEmbedded() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('embed') === '1') return true;
      return window.self !== window.top;
    } catch (e) {
      return true;
    }
  }

  // Apply theme immediately to avoid FOUC
  applyThemeToDOM(readSavedTheme());

  const TBS = {
    THEME_KEY,
    ACTIVE_EXAM_KEY,
    SAVED_EXAMS_KEY,
    BANKQ_CUSTOM_KEY,
    LEVEL_LABELS,

    normalizeAnswer,
    isAnswerMatch,
    generateDistractors,
    convertBankQToExamItem,
    driveImageUrl,
    openImageLightbox,
    openSvgLightbox,
    sanitizeSvg,
    renderQuestionMedia,
    renderRichMath,

    getActiveExam() {
      try {
        const raw = localStorage.getItem(ACTIVE_EXAM_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.bank || parsed.round1 || parsed.round2 || parsed.round3 || parsed.round4)) {
          return parsed;
        }
      } catch (e) {}
      return null;
    },

    setActiveExam(examPayload) {
      if (!examPayload) return this.clearActiveExam();
      try {
        localStorage.setItem(ACTIVE_EXAM_KEY, JSON.stringify(examPayload));
      } catch (e) {}
      if (examBroadcast) {
        try { examBroadcast.postMessage({ type: 'tbs:exam-updated', exam: examPayload }); } catch (e) {}
      }
      this.notifyParent('tbs:state', { activeExam: examPayload.title || '' });
      this.notifyParent('tbs:exam-updated', { exam: examPayload });
      document.querySelectorAll('iframe[data-tbs-frame]').forEach(frame => {
        try { frame.contentWindow.postMessage({ type: 'tbs:exam-updated', exam: examPayload }, '*'); } catch (e) {}
      });
      return examPayload;
    },

    clearActiveExam() {
      try { localStorage.removeItem(ACTIVE_EXAM_KEY); } catch (e) {}
      if (examBroadcast) {
        try { examBroadcast.postMessage({ type: 'tbs:exam-updated', exam: null }); } catch (e) {}
      }
      this.notifyParent('tbs:state', { activeExam: null });
      this.notifyParent('tbs:exam-updated', { exam: null });
      document.querySelectorAll('iframe[data-tbs-frame]').forEach(frame => {
        try { frame.contentWindow.postMessage({ type: 'tbs:exam-updated', exam: null }, '*'); } catch (e) {}
      });
      return null;
    },

    onExamChange(handler) {
      if (typeof handler !== 'function') return;
      window.addEventListener('storage', (e) => {
        if (e.key === ACTIVE_EXAM_KEY) {
          handler(this.getActiveExam());
        }
      });
      window.addEventListener('message', (ev) => {
        if (ev.data && ev.data.type === 'tbs:exam-updated') {
          handler(ev.data.exam || this.getActiveExam());
        }
      });
      if (examBroadcast) {
        examBroadcast.addEventListener('message', (ev) => {
          if (ev.data && ev.data.type === 'tbs:exam-updated') {
            handler(ev.data.exam || this.getActiveExam());
          }
        });
      }
    },

    getTheme() {
      return document.documentElement.getAttribute('data-tbs-theme') || readSavedTheme();
    },

    setTheme(theme, options) {
      const opts = options || {};
      const valid = applyThemeToDOM(theme);
      try {
        localStorage.setItem(THEME_KEY, valid);
      } catch (e) {}
      if (!opts.silent) {
        // Notify embedded iframes (when called from Root Shell)
        document.querySelectorAll('iframe[data-tbs-frame]').forEach(frame => {
          try {
            frame.contentWindow.postMessage({ type: 'tbs:theme', theme: valid }, '*');
          } catch (e) {}
        });
        // Notify parent shell (when called from a Sub-App)
        if (window.self !== window.top) {
          try {
            window.parent.postMessage({ type: 'tbs:theme', theme: valid }, '*');
          } catch (e) {}
        }
      }
      return valid;
    },

    toggleTheme() {
      return this.setTheme(this.getTheme() === 'dark' ? 'light' : 'dark');
    },

    isEmbedded,

    notifyParent(type, payload) {
      if (window.self !== window.top) {
        try {
          window.parent.postMessage(Object.assign({ type }, payload || {}), '*');
        } catch (e) {}
      }
    },

    readUnifiedSummary() {
      const summary = {
        studentName: 'Bé Minh Anh',
        studentAvatar: '🚀',
        studentGrade: 3,
        stars: 120,
        shards: 2,
        trophies: 1,
        customPrimaryQuestions: 0,
        gameshowRoundsPlayed: 0,
        firebaseConfigured: false
      };
      try {
        const stuRaw = localStorage.getItem('tbs_vuihoctoan_student');
        if (stuRaw) {
          const stu = JSON.parse(stuRaw);
          if (stu.name) summary.studentName = stu.name;
          if (stu.avatar) summary.studentAvatar = stu.avatar;
          if (stu.grade) summary.studentGrade = Number(stu.grade);
          if (typeof stu.stars === 'number') summary.stars = stu.stars;
          if (typeof stu.shards === 'number') summary.shards = stu.shards;
          if (typeof stu.unlockedTrophies === 'number') summary.trophies = stu.unlockedTrophies;
          else if (Array.isArray(stu.unlockedTrophies)) summary.trophies = stu.unlockedTrophies.length;
        }
        const qRaw = localStorage.getItem('tbs_vuihoctoan_questions');
        if (qRaw) {
          const qs = JSON.parse(qRaw);
          if (Array.isArray(qs)) summary.customPrimaryQuestions = qs.length;
        }
        const gsRaw = localStorage.getItem('tbs_gs_history');
        if (gsRaw) {
          const hist = JSON.parse(gsRaw);
          if (Array.isArray(hist)) summary.gameshowRoundsPlayed = hist.length;
        }
        const fbRaw = localStorage.getItem('tbs_fb_cfg');
        if (fbRaw && fbRaw.trim().length > 10) summary.firebaseConfigured = true;
        const activeExam = this.getActiveExam();
        if (activeExam) {
          const bk = activeExam.bank || activeExam;
          const totalQ = (bk.round1 ? bk.round1.length : 0) + (bk.round2 ? bk.round2.length : 0) + (bk.round3 ? bk.round3.length : 0) + (bk.round4 ? bk.round4.length : 0);
          summary.activeExamTitle = activeExam.title || 'Bộ đề tùy chỉnh TBS';
          summary.activeExamCount = totalQ;
        } else {
          summary.activeExamTitle = null;
          summary.activeExamCount = 0;
        }
      } catch (e) {}
      return summary;
    },

    initSubApp(config) {
      const cfg = Object.assign({
        branch: 'primary',
        rootUrl: '../index.html',
        hideHeaderWhenEmbedded: true,
        injectStandaloneNav: true,
        onNavigate: null
      }, config || {});

      const embedded = isEmbedded();

      const setupDOM = () => {
        if (cfg.branch) document.body.classList.add('tbs-branch-' + cfg.branch);
        if (embedded && cfg.hideHeaderWhenEmbedded) {
          document.body.classList.add('tbs-embedded');
        }
        applyThemeToDOM(readSavedTheme());

        // Bind any existing theme toggles in page
        document.querySelectorAll('[data-tbs-theme-toggle]').forEach(btn => {
          btn.addEventListener('click', () => TBS.toggleTheme());
        });

        // In standalone mode, inject unified "← Cổng TBS" + Theme Toggle into header
        if (!embedded && cfg.injectStandaloneNav && !document.getElementById('tbs-standalone-controls')) {
          const header = document.querySelector('body > header');
          if (header) {
            const container = header.querySelector('.max-w-7xl') || header;
            const controls = document.createElement('div');
            controls.id = 'tbs-standalone-controls';
            controls.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex-shrink:0;';

            const homeLink = document.createElement('a');
            homeLink.href = cfg.rootUrl;
            homeLink.className = 'tbs-standalone-home';
            homeLink.title = 'Quay về Cổng Hợp Nhất VUI HỌC TOÁN TBS (Khối 1–12)';
            homeLink.innerHTML = '<span>←</span><span class="hidden sm:inline">Cổng TBS</span>';

            const themeBtn = document.createElement('button');
            themeBtn.type = 'button';
            themeBtn.className = 'tbs-theme-btn';
            themeBtn.setAttribute('data-tbs-theme-toggle', '1');
            themeBtn.innerHTML = '<span data-tbs-theme-icon>🌙</span><span data-tbs-theme-label class="hidden lg:inline">Tối LED</span>';
            themeBtn.addEventListener('click', () => TBS.toggleTheme());

            controls.appendChild(homeLink);
            if (cfg.branch !== 'secondary-3d') {
              controls.appendChild(themeBtn);
            }

            if (cfg.branch === 'secondary-3d') {
              // 3D Racer header has pointer-events-none wrapper
              controls.classList.add('pointer-events-auto');
              homeLink.style.cssText = 'background:rgba(7,14,30,0.82);color:#e0f2fe;border-color:rgba(56,189,248,0.38);backdrop-filter:blur(10px);';
              container.insertBefore(controls, container.firstChild);
            } else {
              container.insertBefore(controls, container.firstChild);
            }
            updateThemeButtons(TBS.getTheme());
          }
        }

        // Notify parent shell that sub-app is ready
        TBS.notifyParent('tbs:ready', { branch: cfg.branch });
      };

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupDOM);
      } else {
        setupDOM();
      }

      // Listen for cross-window commands from Root Shell
      window.addEventListener('message', (event) => {
        const msg = event.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'tbs:theme' && (msg.theme === 'light' || msg.theme === 'dark')) {
          TBS.setTheme(msg.theme, { silent: true });
        } else if (msg.type === 'tbs:navigate' && typeof cfg.onNavigate === 'function') {
          cfg.onNavigate(msg);
        }
      });

      // Sync theme across tabs via localStorage
      window.addEventListener('storage', (e) => {
        if (e.key === THEME_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
          applyThemeToDOM(e.newValue);
        }
      });
    }
  };

  global.TBS = TBS;
})(window);
