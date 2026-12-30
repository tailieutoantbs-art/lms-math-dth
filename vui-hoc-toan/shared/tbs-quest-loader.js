/* ============================================================================
 * VUI HỌC TOÁN TBS — QUEST CAMPAIGN LOADER, AI SKILL COMPOSER & FIREBASE SYNC
 * Connects TBS Quest Studio (bien-soan-vuot-ai.html) <-> Firebase RTDB
 * (tbs_app/campaigns/k5..k12) <-> All 8 3D Universes (Grades 5–12)
 * ============================================================================ */
(function (global) {
  'use strict';

  const CACHE_KEY = 'tbs_campaigns_cache_v1';

  const GRADES_META = {
    5: { grade: 5, key: 'k5', label: 'Khối 5', world: '🏝️ Đảo Kho Báu Voxel 3D', file: 'VUI_HOC_TOAN_TBS_GAMES/k5_dao_kho_bau_voxel_3d.html', supportsTF: false, color: '#10b981' },
    6: { grade: 6, key: 'k6', label: 'Khối 6', world: '🔥 Vương Quốc Nguyên Tố 3D', file: 'VUI_HOC_TOAN_TBS_GAMES/k6_vuong_quoc_nguyen_to_3d.html', supportsTF: false, color: '#a855f7' },
    7: { grade: 7, key: 'k7', label: 'Khối 7', world: '⚓ Hải Tặc Bầu Trời 3D', file: 'VUI_HOC_TOAN_TBS_GAMES/k7_hai_tac_bau_troi_3d.html', supportsTF: false, color: '#f59e0b' },
    8: { grade: 8, key: 'k8', label: 'Khối 8', world: '⚔️ Học Viện Cyber-Ninja 3D', file: 'VUI_HOC_TOAN_TBS_GAMES/k8_cyber_ninja_3d.html', supportsTF: false, color: '#f43f5e' },
    9: { grade: 9, key: 'k9', label: 'Khối 9', world: '🎯 Đấu Trường Vượt Vũ Môn 3D', file: 'VUI_HOC_TOAN_TBS_GAMES/k9_dau_truong_vuot_vu_mon_3d.html', supportsTF: false, color: '#84cc16' },
    10: { grade: 10, key: 'k10', label: 'Khối 10', world: '🌃 Đô Thị Cyberpunk 2099 3D', file: 'VUI_HOC_TOAN_TBS_GAMES/k10_cyberpunk_2099_3d.html', supportsTF: true, color: '#22d3ee' },
    11: { grade: 11, key: 'k11', label: 'Khối 11', world: '🚀 Du Hành Liên Sao 3D', file: 'VUI_HOC_TOAN_TBS_GAMES/k11_du_hanh_lien_sao_3d.html', supportsTF: true, color: '#6366f1' },
    12: { grade: 12, key: 'k12', label: 'Khối 12', world: '👑 Thợ Săn Hạng S Thủ Khoa 3D', file: 'VUI_HOC_TOAN_TBS_GAMES/k12_tho_san_hang_s_3d.html', supportsTF: true, color: '#fbbf24' }
  };

  function readAllCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) { return {}; }
  }

  function writeAllCache(obj) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(obj || {})); } catch (e) {}
  }

  function getCachedCampaign(grade) {
    const gKey = 'k' + Number(grade);
    const all = readAllCache();
    return all[gKey] || null;
  }

  function saveCachedCampaign(grade, campaign) {
    const gKey = 'k' + Number(grade);
    const all = readAllCache();
    if (campaign) all[gKey] = campaign;
    else delete all[gKey];
    writeAllCache(all);
    return campaign;
  }

  async function fetchCampaignFromFirebase(grade) {
    const gKey = 'k' + Number(grade);
    if (!global.TBSAuth || !global.TBSAuth.fbRequest) return { ok: false, data: getCachedCampaign(grade) };
    const res = await global.TBSAuth.fbRequest(`tbs_app/campaigns/${gKey}`, 'GET');
    if (res && res.ok) {
      if (res.data && typeof res.data === 'object') {
        saveCachedCampaign(grade, res.data);
      } else {
        saveCachedCampaign(grade, null);
      }
      return { ok: true, data: res.data || null };
    }
    return { ok: false, error: res && res.error, data: getCachedCampaign(grade) };
  }

  async function saveCampaignToFirebase(grade, campaign) {
    const gKey = 'k' + Number(grade);
    const cur = global.TBSAuth ? global.TBSAuth.getSession() : null;
    if (global.TBSAuth && !global.TBSAuth.isTeacherOrAdmin(cur)) {
      return { ok: false, error: 'Chỉ Giáo viên hoặc Admin mới được xuất bản Ải/Màn.' };
    }
    const payload = Object.assign({}, campaign, {
      grade: Number(grade),
      schema: 'tbs-campaign-v1',
      updatedAt: new Date().toISOString(),
      updatedBy: cur ? cur.username : 'teacher'
    });
    saveCachedCampaign(grade, payload);
    if (!global.TBSAuth || !global.TBSAuth.fbRequest || !global.TBSAuth.getFirebaseBaseUrl()) {
      return { ok: true, firebaseSynced: false, data: payload, warning: 'Đã lưu cục bộ (chưa bật Firebase).' };
    }
    const res = await global.TBSAuth.fbRequest(`tbs_app/campaigns/${gKey}`, 'PUT', payload);
    return {
      ok: true,
      firebaseSynced: !!(res && res.ok),
      firebaseError: res && !res.ok ? res.error : null,
      data: payload
    };
  }

  async function deleteCampaignFromFirebase(grade) {
    const gKey = 'k' + Number(grade);
    const cur = global.TBSAuth ? global.TBSAuth.getSession() : null;
    if (global.TBSAuth && !global.TBSAuth.isTeacherOrAdmin(cur)) {
      return { ok: false, error: 'Chỉ Giáo viên hoặc Admin mới được khôi phục mặc định.' };
    }
    saveCachedCampaign(grade, null);
    if (global.TBSAuth && global.TBSAuth.fbRequest && global.TBSAuth.getFirebaseBaseUrl()) {
      await global.TBSAuth.fbRequest(`tbs_app/campaigns/${gKey}`, 'DELETE');
    }
    return { ok: true };
  }

  // Attach inline [SVG:...] or [Hình:...] token seamlessly so every existing 3D game
  // displays custom illustrations automatically with zero extra rendering code!
  function decorateQuestionWithVisual(q) {
    if (!q || typeof q !== 'object') return q;
    const copy = Object.assign({}, q);
    let qText = String(copy.question || '');
    if (copy.imageSvg && !qText.includes('[SVG:')) {
      qText += `\n[SVG: ${copy.imageSvg}]`;
    }
    if (copy.imageUrl && !qText.includes('[Hình:')) {
      qText += `\n[Hình: ${copy.imageUrl}]`;
    }
    if (copy.imageCaption && (copy.imageSvg || copy.imageUrl) && !qText.includes(copy.imageCaption)) {
      qText += `\n(${copy.imageCaption})`;
    }
    copy.question = qText;
    return copy;
  }

  function isStageScheduleOpen(stageMeta) {
    if (!stageMeta) return true;
    if (stageMeta.hidden) return false;
    const now = Date.now();
    if (stageMeta.openAt) {
      const tOpen = Date.parse(stageMeta.openAt);
      if (Number.isFinite(tOpen) && now < tOpen) return false;
    }
    if (stageMeta.closeAt) {
      const tClose = Date.parse(stageMeta.closeAt);
      if (Number.isFinite(tClose) && now > tClose) return false;
    }
    return true;
  }

  // Merges teacher-authored campaign (from Firebase/cache) onto a grade's built-in chapters
  function applyCampaignOverlay(grade, baseChapters, themes) {
    const camp = getCachedCampaign(grade);
    if (!camp || !Array.isArray(camp.chapters) || !camp.chapters.length) return baseChapters;

    const themeList = Array.isArray(themes) && themes.length ? themes : [{ realm: 'Ải Tùy Chỉnh', bossName: 'Trùm Ải TBS', color: 0xf59e0b }];
    const out = camp.globalMode === 'override' ? [] : baseChapters.map((ch) => ({
      index: ch.index,
      name: ch.name,
      theme: Object.assign({}, ch.theme),
      totalQuestions: ch.totalQuestions,
      stages: ch.stages.map((st) => Object.assign({}, st, {
        questions: (st.questions || []).slice(),
        chapterPool: (st.chapterPool || []).slice()
      }))
    }));

    camp.chapters.forEach((cCh, cIdx) => {
      if (!cCh || cCh.hidden) return;
      const customStages = (Array.isArray(cCh.stages) ? cCh.stages : []).filter((st) => st && !st.hidden && isStageScheduleOpen(st));
      if (!customStages.length) return;

      const matchIdx = out.findIndex((x) => x.name === cCh.name || (cCh.baseChapterIdx != null && x.index === Number(cCh.baseChapterIdx)));
      const theme = Object.assign({}, themeList[(matchIdx >= 0 ? matchIdx : out.length) % themeList.length], {
        realm: cCh.realm || (matchIdx >= 0 ? out[matchIdx].theme.realm : cCh.name),
        bossName: cCh.bossName || (matchIdx >= 0 ? out[matchIdx].theme.bossName : 'Trùm Ải Giáo Viên')
      });

      if (matchIdx >= 0 && cCh.mergeMode !== 'override') {
        // Merge custom stages/questions into existing chapter
        const targetCh = out[matchIdx];
        targetCh.theme = theme;
        const bossStage = targetCh.stages.length && targetCh.stages[targetCh.stages.length - 1].isBoss ? targetCh.stages.pop() : null;
        customStages.forEach((cst) => {
          const qs = (cst.questions || []).map(decorateQuestionWithVisual);
          if (!qs.length) return;
          const existSt = targetCh.stages.find((s) => s.name === cst.name);
          if (existSt) {
            existSt.questions = cst.mergeMode === 'override' ? qs : [...qs, ...existSt.questions];
            if (cst.timeSec) existSt.customTimeSec = Number(cst.timeSec);
          } else {
            targetCh.stages.push({
              key: `K${grade}_GV_${cIdx}_${targetCh.stages.length}`,
              chapterIdx: targetCh.index,
              chapterName: targetCh.name,
              stageIdx: targetCh.stages.length,
              name: cst.name || `Màn GV ${targetCh.stages.length + 1}`,
              isBoss: !!cst.isBoss,
              questions: qs,
              chapterPool: qs,
              theme,
              isTeacherCustom: true
            });
          }
          if (bossStage) bossStage.questions = [...qs, ...bossStage.questions];
        });
        if (bossStage) {
          bossStage.stageIdx = targetCh.stages.length;
          bossStage.theme = theme;
          targetCh.stages.push(bossStage);
        }
        const allPool = targetCh.stages.filter((s) => !s.isBoss).flatMap((s) => s.questions);
        targetCh.stages.forEach((s) => { s.chapterPool = allPool.length ? allPool : s.questions; });
        targetCh.totalQuestions = allPool.length;
      } else {
        // Create brand new chapter (or replace matched chapter in override mode)
        const chIdx = matchIdx >= 0 ? matchIdx : out.length;
        const allQs = [];
        const stagesBuilt = customStages.map((cst, sIdx) => {
          const qs = (cst.questions || []).map(decorateQuestionWithVisual);
          qs.forEach((x) => allQs.push(x));
          return {
            key: `K${grade}_GVCH${chIdx}_S${sIdx}`,
            chapterIdx: chIdx,
            chapterName: cCh.name || `Ải Giáo Viên ${chIdx + 1}`,
            stageIdx: sIdx,
            name: cst.name || `Màn ${sIdx + 1}`,
            isBoss: !!cst.isBoss,
            questions: qs,
            chapterPool: allQs,
            theme,
            isTeacherCustom: true
          };
        });
        if (!stagesBuilt.some((s) => s.isBoss) && allQs.length) {
          stagesBuilt.push({
            key: `K${grade}_GVCH${chIdx}_BOSS`,
            chapterIdx: chIdx,
            chapterName: cCh.name || `Ải Giáo Viên ${chIdx + 1}`,
            stageIdx: stagesBuilt.length,
            name: `👑 Trùm Ải: ${theme.bossName}`,
            isBoss: true,
            questions: allQs,
            chapterPool: allQs,
            theme,
            isTeacherCustom: true
          });
        }
        const builtCh = {
          index: chIdx,
          name: cCh.name || `Ải Giáo Viên ${chIdx + 1}`,
          theme,
          totalQuestions: allQs.length,
          stages: stagesBuilt,
          isTeacherCustom: true
        };
        if (matchIdx >= 0) out[matchIdx] = builtCh;
        else out.push(builtCh);
      }
    });

    // Re-index cleanly
    out.forEach((ch, idx) => {
      ch.index = idx;
      ch.stages.forEach((st, sIdx) => { st.chapterIdx = idx; st.stageIdx = sIdx; });
    });
    return out;
  }

  // =========================================================================
  // SMART AI JSON PARSER & VALIDATOR (Gemini / ChatGPT / Claude output)
  // =========================================================================
  function parseAIQuestJson(rawText) {
    const txt = String(rawText || '').trim();
    if (!txt) return { ok: false, errors: ['Vui lòng dán nội dung JSON do AI tạo ra.'], warnings: [] };

    let candidate = txt;
    const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) candidate = fenced[1].trim();
    else {
      const firstBrace = txt.indexOf('{');
      const lastBrace = txt.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        candidate = txt.slice(firstBrace, lastBrace + 1);
      }
    }

    let parsed;
    try {
      parsed = JSON.parse(candidate);
    } catch (e) {
      return { ok: false, errors: ['JSON chưa đúng cú pháp: ' + e.message + ' (Hãy kiểm tra dấu phẩy hoặc ký tự \\ trong LaTeX phải viết là \\\\).'], warnings: [] };
    }

    const questions = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.questions) ? parsed.questions : []);
    if (!questions.length) {
      return { ok: false, errors: ['Không tìm thấy mảng "questions" chứa câu hỏi nào trong JSON.'], warnings: [] };
    }

    const errors = [];
    const warnings = [];
    const normalized = questions.map((raw, i) => {
      const idxLabel = `Câu #${i + 1}`;
      const type = String(raw.type || 'MC').trim().toUpperCase();
      const levelRaw = String(raw.level || 'TH').trim().toUpperCase();
      const level = ['NB', 'TH', 'VD', 'VDC'].includes(levelRaw) ? levelRaw : 'TH';
      const q = {
        id: String(raw.id || `GV-${Date.now().toString(36).toUpperCase()}-${i + 1}`),
        type: ['MC', 'TF', 'SA'].includes(type) ? type : 'MC',
        level,
        question: String(raw.question || '').trim(),
        options: Array.isArray(raw.options) ? raw.options.map((x) => String(x || '').trim()) : [],
        answer: String(raw.answer == null ? '' : raw.answer).trim(),
        explain: String(raw.explain || '').trim(),
        imageSvg: raw.imageSvg ? (global.TBS && global.TBS.sanitizeSvg ? global.TBS.sanitizeSvg(raw.imageSvg) : String(raw.imageSvg)) : '',
        imageUrl: String(raw.imageUrl || '').trim(),
        imageCaption: String(raw.imageCaption || '').trim(),
        imageSpec: String(raw.imageSpec || '').trim()
      };

      if (!q.question) errors.push(`${idxLabel}: Thiếu nội dung câu hỏi ("question").`);
      if (q.type === 'MC') {
        if (q.options.length < 4) errors.push(`${idxLabel}: Câu trắc nghiệm MC cần đủ 4 phương án A, B, C, D.`);
        if (!['A', 'B', 'C', 'D'].includes(q.answer.toUpperCase())) {
          warnings.push(`${idxLabel}: Đáp án "${q.answer}" không thuộc A/B/C/D → tự chuẩn hóa về A.`);
          q.answer = 'A';
        } else q.answer = q.answer.toUpperCase();
      } else if (q.type === 'TF') {
        if (q.options.length < 4) errors.push(`${idxLabel}: Câu Đúng/Sai TF cần đủ 4 mệnh đề a), b), c), d).`);
        if (!q.answer) q.answer = 'Đ-Đ-S-S';
      } else if (q.type === 'SA') {
        if (!q.answer) errors.push(`${idxLabel}: Câu Trả lời ngắn SA đang thiếu đáp án số ("answer").`);
      }

      if (!q.explain) warnings.push(`${idxLabel}: Chưa có lời giải chiến thuật ("explain").`);
      if (!q.imageSvg && !q.imageUrl && q.imageSpec) {
        warnings.push(`${idxLabel}: Có ghi chú hình mẫu "${q.imageSpec.slice(0, 60)}" → Hãy dán ảnh (Ctrl+V) hoặc vẽ SVG.`);
      }
      return q;
    });

    return {
      ok: errors.length === 0,
      errors,
      warnings,
      pack: {
        schema: 'tbs-quest-pack-v1',
        grade: Number(parsed.grade) || 10,
        chapterTitle: String(parsed.chapterTitle || parsed.chapter || '').trim(),
        stageTitle: String(parsed.stageTitle || parsed.topic || '').trim(),
        bossName: String(parsed.bossName || '').trim(),
        questions: normalized
      }
    };
  }

  // =========================================================================
  // AI SKILL PROMPT COMPOSER (For Gemini / ChatGPT / Claude + Direct API)
  // =========================================================================
  function composeAIPrompt(opts) {
    const o = Object.assign({
      grade: 9,
      chapterTitle: 'Chương 1',
      stageTitle: 'Bài 1',
      sourceMode: 'generate', // 'generate' | 'document'
      easyCount: 3,
      medCount: 3,
      hardCount: 2,
      includeTF: false,
      includeSA: true,
      visualPolicy: 'svg_all', // 'svg_all' | 'svg_needed' | 'spec_for_paste'
      extraNotes: ''
    }, opts || {});

    const meta = GRADES_META[Number(o.grade)] || GRADES_META[10];
    const total = Number(o.easyCount) + Number(o.medCount) + Number(o.hardCount);
    const formats = ['MC (trắc nghiệm 4 đáp án A/B/C/D)'];
    if (o.includeTF) formats.push('TF (Đúng/Sai 4 ý a,b,c,d — đáp án dạng "Đ-S-Đ-S")');
    if (o.includeSA) formats.push('SA (Trả lời ngắn — đáp án là 1 số nguyên hoặc thập phân, ưu tiên cho câu Khó VD/VDC)');

    const visualRule = o.visualPolicy === 'spec_for_paste'
      ? '- Nếu câu hỏi có hình trong tài liệu đính kèm: KHÔNG tự bịa số liệu hình; hãy để `"imageSvg": ""` và mô tả rõ hình cần cắt dán vào `"imageSpec"` (VD: "Cắt Hình 2.1 trang 3: Đồ thị hàm số bậc 3"). Với câu chưa có hình mà cần minh họa, hãy tự vẽ SVG sạch vào `"imageSvg"`.'
      : (o.visualPolicy === 'svg_all'
        ? '- BẮT BUỘC sinh hình minh họa Vector SVG sắc nét (`"imageSvg"`) cho TẤT CẢ các câu hỏi (hình học, đồ thị, bảng biến thiên, trục số, sơ đồ khối Voxel, biểu đồ hoặc sơ đồ mô hình hóa thực tế).'
        : '- BẮT BUỘC sinh hình minh họa Vector SVG sắc nét (`"imageSvg"`) cho mọi câu liên quan đến hình học phẳng/không gian, đồ thị, bảng biến thiên, biểu đồ, trục số và bài toán thực tế mô hình hóa.');

    const sourceRule = o.sourceMode === 'document'
      ? `CHẾ ĐỘ BÓC TÁCH TÀI LIỆU NGUỒN:
- Đọc kỹ tài liệu (PDF / Word / ảnh / văn bản) mà Giáo viên đính kèm ngay dưới đây.
- Bóc tách, chuẩn hóa công thức LaTeX, bổ sung lời giải ngắn gọn kiểu "Thẻ Chiến Thuật" và phân loại mức độ đúng ma trận yêu cầu. Giữ nguyên ý nghĩa toán học chuẩn xác của đề gốc.`
      : `CHẾ ĐỘ TỰ SINH CHUẨN GDPT 2018:
- Tự biên soạn mới hoàn toàn ${total} câu hỏi Toán Lớp ${o.grade} chuẩn Chương trình GDPT 2018 (bộ sách KNTT / CTST / Cánh Diều), đa dạng tình huống, tính toán kiểm chứng đáp án chính xác 100%, không lặp dạng.`;

    return `# SKILL: TBS-QUEST-AUTHOR-V1 (Biên Soạn Vượt Ải 3D — CLB VUI HỌC TOÁN TBS)

Bạn là **Chuyên gia Khảo thí & Sư phạm Toán học GDPT 2018** thiết kế màn chơi Vượt Ải cho thế giới **${meta.world} (${meta.label})**.

## 1. YÊU CẦU NHIỆM VỤ
- **Khối lớp:** Toán Lớp ${o.grade}
- **Ải (Chương):** ${o.chapterTitle}
- **Màn (Bài):** ${o.stageTitle}
- **Số lượng & Phân bổ Mức độ (${total} câu):**
  + 🟢 **Dễ (\`NB\` — Nhận biết):** ${o.easyCount} câu
  + 🟡 **Trung bình (\`TH\` — Thông hiểu):** ${o.medCount} câu
  + 🔴 **Khó (\`VD\` / \`VDC\` — Vận dụng & Vận dụng cao):** ${o.hardCount} câu
- **Định dạng cho phép:** ${formats.join('; ')}.
${o.extraNotes ? `- **Ghi chú riêng của Giáo viên:** ${o.extraNotes}\n` : ''}
## 2. NGUỒN BIÊN SOẠN
${sourceRule}

## 3. QUY CHUẨN HÌNH ẢNH MINH HỌA THEO MỨC ĐỘ (RẤT QUAN TRỌNG)
${visualRule}
- **Quy ước vẽ SVG (\`imageSvg\`)**:
  + Dùng \`<svg viewBox="0 0 420 260" xmlns="http://www.w3.org/2000/svg">\`, nền trắng \`<rect width="420" height="260" rx="14" fill="#ffffff"/>\`.
  + Chữ nhãn dùng font \`sans-serif\`, cỡ \`13px–15px\`, đậm rõ nét, KHÔNG bị chồng đè lên đường vẽ.
  + Hình không gian 3D dùng nét đứt \`stroke-dasharray="5,4"\` cho cạnh khuất.
  + **Phân tầng sư phạm bắt buộc theo mức độ**:
    * **🟢 Dễ (\`NB\`):** Minh họa trực quan rõ ràng, ghi ĐẦY ĐỦ ký hiệu góc vuông, độ dài, tọa độ điểm, tô màu nhấn dịu nhẹ giúp học sinh nhận diện ngay.
    * **🟡 Trung bình (\`TH\`):** Chuẩn hình đề thi — lưới tọa độ vừa đủ, ghi ẩn số ($x, h, \\alpha$), KHÔNG tô màu lộ đáp án.
    * **🔴 Khó (\`VD\`/\`VDC\`):** Sơ đồ mô hình hóa tình huống thực tế (cầu vòm, tháp, hộp tối ưu, quỹ đạo, thiết diện $Oxyz$) gắn kích thước & hệ trục tọa độ.
  + LƯU Ý JSON: Bên trong chuỗi \`imageSvg\`, hãy dùng dấu nháy đơn \`'\` cho thuộc tính SVG (VD: \`fill='#2563eb'\`) để không làm hỏng dấu nháy kép JSON!

## 4. QUY CHUẨN CÔNG THỨC & ĐẦU RA JSON
- Mọi công thức toán học bọc trong \`$...$\` (ví dụ \`$x^2 - 4x + 3 = 0$\`). Trong JSON, dấu gạch chéo ngược LaTeX phải viết gấp đôi \`\\\\\` (ví dụ \`\\\\frac{1}{2}\`, \`\\\\sqrt{3}\`, \`\\\\Delta\`).
- **CHỈ TRẢ VỀ DUY NHẤT 1 KHỐI \`\`\`json ... \`\`\`** theo đúng cấu trúc sau (không thêm lời giải thích dài dòng ngoài khối JSON):

\`\`\`json
{
  "schema": "tbs-quest-pack-v1",
  "grade": ${o.grade},
  "chapterTitle": "${String(o.chapterTitle).replace(/"/g, '\\"')}",
  "stageTitle": "${String(o.stageTitle).replace(/"/g, '\\"')}",
  "bossName": "Trùm Ải ${String(o.stageTitle).replace(/"/g, '\\"').slice(0, 32)}",
  "questions": [
    {
      "id": "K${o.grade}-GV-01",
      "type": "MC",
      "level": "NB",
      "question": "Nội dung câu hỏi có công thức $...$",
      "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "answer": "A",
      "explain": "Lời giải chiến thuật súc tích 2-3 dòng giúp học sinh hiểu ngay bản chất.",
      "imageCaption": "Chú thích ngắn cho hình (nếu có)",
      "imageSvg": "<svg viewBox='0 0 420 260' xmlns='http://www.w3.org/2000/svg'>...</svg>",
      "imageSpec": ""
    }
  ]
}
\`\`\``;
  }

  // Optional direct Gemini API call right inside TBS Quest Studio
  async function callGeminiDirect(apiKey, model, promptText) {
    const key = String(apiKey || '').trim();
    if (!key) return { ok: false, error: 'Chưa nhập Gemini API Key.' };
    const m = String(model || 'gemini-2.5-flash').trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(key)}`;
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: { temperature: 0.45, maxOutputTokens: 8192 }
        })
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: (data && data.error && data.error.message) || `Lỗi Gemini API (HTTP ${resp.status})` };
      }
      const text = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts)
        ? data.candidates[0].content.parts.map((p) => p.text || '').join('\n')
        : '';
      if (!text) return { ok: false, error: 'Gemini không trả về nội dung.' };
      return { ok: true, text };
    } catch (e) {
      return { ok: false, error: e.message || 'Lỗi kết nối Gemini API.' };
    }
  }

  // Compress uploaded or Ctrl+V pasted image into lightweight WebP/JPEG data URL (~25-60KB)
  function compressImageFile(fileOrBlob, maxWidth, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
        img.onload = () => {
          const mw = maxWidth || 780;
          const scale = img.width > mw ? (mw / img.width) : 1;
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/webp', quality || 0.78);
          if (!out.startsWith('data:image/webp')) {
            out = canvas.toDataURL('image/jpeg', quality || 0.78);
          }
          resolve({ dataUrl: out, width: w, height: h, sizeKB: Math.round((out.length * 0.75) / 1024) });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(fileOrBlob);
    });
  }

  global.TBSQuest = {
    CACHE_KEY,
    GRADES_META,
    getCachedCampaign,
    saveCachedCampaign,
    fetchCampaignFromFirebase,
    saveCampaignToFirebase,
    deleteCampaignFromFirebase,
    decorateQuestionWithVisual,
    applyCampaignOverlay,
    parseAIQuestJson,
    composeAIPrompt,
    callGeminiDirect,
    compressImageFile
  };
})(window);
