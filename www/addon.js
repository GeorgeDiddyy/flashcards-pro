(function() {
  const style = document.createElement('style');
  style.textContent = `
    #editModal { z-index: 9999 !important; }
    .btn-blue-full { width: 100%; background: var(--primary); color: white; border: none; border-radius: 10px; padding: 11px; font-size: 14px; font-weight: 700; cursor: pointer; }
    .btn-repair-dark { background: #f59e0b; color: #fff; border: none; border-radius: 8px; padding: 6px 12px; font-size: 13px; font-weight: 700; cursor: pointer; }
    .btn-act-syn { background: #ec4899; color: #fff; border: none; border-radius: 8px; width: 32px; height: 32px; font-size: 14px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
    .btn-act-swap { background: #8b5cf6; color: #fff; border: none; border-radius: 8px; width: 32px; height: 32px; font-size: 14px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
    .btn-act-edit { background: #2563eb; color: #fff; border: none; border-radius: 8px; width: 32px; height: 32px; font-size: 14px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
    .btn-act-del { background: #dc2626; color: #fff; border: none; border-radius: 8px; width: 32px; height: 32px; font-size: 14px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
    .dark-list-item { display: flex; justify-content: space-between; align-items: center; padding: 12px 4px; border-bottom: 1px solid #334155; gap: 8px; }
  `;
  document.head.appendChild(style);

  window.showLastAddedMsg = function(en, ro) {
    if (!en || !ro) return;
    const txt = 'Adăugat: ' + en + ' - ' + ro;
    const s1 = document.getElementById('statusMsg');
    const s2 = document.getElementById('lastAddedUnderGreen');
    if (s1) s1.textContent = txt;
    if (s2) s2.textContent = txt;
  };

  const fileRow = document.querySelector('.file-row');
  const exportBtn = fileRow && fileRow.querySelector('.btn-green');
  if (fileRow && exportBtn && !document.getElementById('btnFullListBottom')) {
    const listBtn = document.createElement('button');
    listBtn.id = 'btnFullListBottom';
    listBtn.className = 'btn-blue-full';
    listBtn.textContent = '📋 Toată lista (Cauta / Editeaza)';
    listBtn.onclick = function() { window.openFullListModal(); };
    fileRow.insertBefore(listBtn, exportBtn);

    const lastDiv = document.createElement('div');
    lastDiv.id = 'lastAddedUnderGreen';
    lastDiv.style.cssText = 'font-size:13px; color:var(--primary); font-weight:700; min-height:18px; text-align:center; word-break:break-word;';
    exportBtn.insertAdjacentElement('afterend', lastDiv);
  }
  if (!document.getElementById('fullListModal')) {
    const modalDiv = document.createElement('div');
    modalDiv.id = 'fullListModal';
    modalDiv.className = 'modal-backdrop';
    modalDiv.style.background = 'rgba(15,23,42,0.85)';
    modalDiv.innerHTML = `
      <div class="modal-card" style="background:#1e293b; color:#f8fafc; max-height:88vh; display:flex; flex-direction:column; border:1px solid #334155;">
        <div class="search-wrap" style="margin-bottom:10px;">
          <input type="text" id="modalSearchInput" placeholder="Caută (RO / EN)..." style="background:#0f172a; color:#fff; border-color:#475569;" oninput="renderFullList()">
          <button id="btnClearModalSearch" class="btn-clear-search" onclick="document.getElementById('modalSearchInput').value=''; renderFullList();">✕</button>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span style="font-size:14px; font-weight:700; color:#cbd5e1;" id="fullListCounter">0 / 0 (Total: 0)</span>
          <div style="display:flex; gap:6px;">
            <button class="btn-repair-dark" id="btnModalRepair" onclick="repairUntranslatedDark()">✨ Repară</button>
            <button class="modal-close" style="background:#ef4444; color:#fff; padding:6px 12px;" onclick="closeModal('fullListModal')">Închide</button>
          </div>
        </div>
        <div id="fullListBody" style="overflow-y:auto; flex:1;"></div>
      </div>`;
    document.body.appendChild(modalDiv);
  }

  window.openFullListModal = function() { window.renderFullList(); document.getElementById('fullListModal').style.display = 'flex'; };
  window.renderFullList = function() {
    const q = normStr(document.getElementById('modalSearchInput').value);
    document.getElementById('btnClearModalSearch').style.display = q ? 'flex' : 'none';
    const filtered = q ? cards.filter(c => normStr(c.en).includes(q) || normStr(c.ro).includes(q)) : cards;
    document.getElementById('fullListCounter').textContent = `${filtered.length} / ${cards.length} (Total: ${cards.length})`;
    document.getElementById('fullListBody').innerHTML = filtered.map(c => `
      <div class="dark-list-item">
        <div style="flex:1; min-width:0;">
          <div><strong style="color:#fff; font-size:16px;">${escapeHtml(c.en)}</strong> ${c.phon ? `<span style="color:#94a3b8; font-size:13px;">(${escapeHtml(c.phon.replace(/^\(+|\)+$/g, ''))})</span>` : ''}</div>
          <div style="color:#cbd5e1; font-size:14px; margin-top:2px;">${escapeHtml(c.ro)}</div>
        </div>
        <div style="display:flex; gap:5px; flex-shrink:0;">
          <button class="btn-act-syn" id="synFull_${c.id}" onclick="addSynonymsToCard(${c.id})" title="Adaugă sinonime">✨</button>
          <button class="btn-act-swap" onclick="swapCardLangs(${c.id})" title="Inversează EN/RO">⇄</button>
          <button class="btn-act-edit" onclick="openEditModal(${c.id})" title="Editează">✏️</button>
          <button class="btn-act-del" onclick="deleteCardById(${c.id}); renderFullList();" title="Șterge">🗑</button>
        </div>
      </div>`).join('');
  };

  window.swapCardLangs = function(id) {
    const c = cards.find(x => x.id === id);
    if (!c) return;
    const tmp = c.en; c.en = c.ro; c.ro = tmp;
    saveDatabase(); renderCurrentCard(); handleSearch();
    if (document.getElementById('fullListModal').style.display === 'flex') window.renderFullList();
  };

  window.repairUntranslatedDark = async function() {
    const btn = document.getElementById('btnModalRepair');
    const broken = cards.filter(c => !c.ro || normStr(c.en) === normStr(c.ro));
    if (!broken.length) { if (btn) btn.textContent = '✅ OK'; setTimeout(() => { if (btn) btn.textContent = '✨ Repară'; }, 1500); return; }
    for (let i = 0; i < broken.length; i += 10) {
      const slice = broken.slice(i, i + 10);
      if (btn) btn.textContent = `⏳ ${Math.min(i + 10, broken.length)}/${broken.length}`;
      await Promise.all(slice.map(async c => {
        const res = await window.googleAutoTranslate(c.en);
        if (res && res.en && res.ro) { c.en = res.en; c.ro = res.ro; c.phon = await window.fetchPhoneticAPI(c.en); }
      }));
    }
    saveDatabase(); renderCurrentCard(); handleSearch(); window.renderFullList();
    if (btn) btn.textContent = '✨ Repară';
  };
  window.addSynonymsToCard = async function(id) {
    const c = cards.find(x => x.id === id);
    if (!c) return;
    const b1 = document.getElementById('synFull_' + id);
    const b2 = document.getElementById('synSearch_' + id);
    if (b1) b1.textContent = '⏳';
    if (b2) b2.textContent = '⏳';
    const cleanEn = c.en.split(/[,;\/]/)[0].trim();
    try {
      const res = await fetch('https://translate.googleapis' + '.com/translate_a/single?client=gtx&sl=en&tl=ro&dt=t&dt=bd&q=' + encodeURIComponent(cleanEn));
      const data = await res.json();
      let existing = c.ro.split(',').map(s => s.trim()).filter(Boolean);
      let existingNorm = new Set(existing.map(s => normStr(s)));
      const p = (data[0] && data[0].map(x => x[0]).join('').trim()) || '';
      if (p && !existingNorm.has(normStr(p)) && normStr(p) !== normStr(cleanEn)) { existing.push(p); existingNorm.add(normStr(p)); }
      if (Array.isArray(data[1])) {
        for (let group of data[1]) {
          if (Array.isArray(group[1])) {
            for (let term of group[1]) {
              if (term && !existingNorm.has(normStr(term)) && normStr(term) !== normStr(cleanEn)) {
                existing.push(term.trim()); existingNorm.add(normStr(term));
                if (existing.length >= 6) break;
              }
            }
          }
          if (existing.length >= 6) break;
        }
      }
      c.ro = existing.join(', ');
      saveDatabase(); renderCurrentCard(); handleSearch();
      if (document.getElementById('fullListModal').style.display === 'flex') window.renderFullList();
    } catch (e) {}
  };

  window.handleSearch = function() {
    const input = document.getElementById('searchInput');
    const clearBtn = document.getElementById('btnClearSearch');
    const q = normStr(input.value);
    if (clearBtn) clearBtn.style.display = q ? 'flex' : 'none';
    const box = document.getElementById('searchResults');
    if (!q) { box.innerHTML = ''; return; }
    const found = cards.filter(c => normStr(c.en).includes(q) || normStr(c.ro).includes(q)).slice(0, 50);
    box.innerHTML = found.map(c => `<div class="search-item"><div><strong>${escapeHtml(c.en)}</strong> ${c.phon ? `<span style="color:var(--muted); font-size:12px;">(${escapeHtml(c.phon.replace(/^\(+|\)+$/g, ''))})</span>` : ''}<div style="color:var(--primary); font-size:13px;">${escapeHtml(c.ro)}</div></div><div class="search-item-actions"><button class="btn-act-syn" style="width:28px;height:28px;" id="synSearch_${c.id}" onclick="addSynonymsToCard(${c.id})" title="Sinonim">✨</button><button class="btn-icon btn-edit" onclick="openEditModal(${c.id})">✏️</button><button class="btn-icon btn-del" onclick="deleteCardById(${c.id})">✕</button></div></div>`).join('');
  };

  const _realCardsPush = Array.prototype.push;
  cards.push = function(...items) {
    const res = _realCardsPush.apply(this, items);
    const last = items[items.length - 1];
    if (last && last.en && last.ro) window.showLastAddedMsg(last.en, last.ro);
    return res;
  };


  const origAddSingle = window.addSingleWord;
  window.addSingleWord = async function() {
    const prevId = cards[0] ? cards[0].id : null;
    await origAddSingle();
    if (cards[0] && cards[0].id !== prevId) window.showLastAddedMsg(cards[0].en, cards[0].ro);
  };

  window.trOneExact = async function(w) {
    try {
      const r = await fetch('https://translate.googleapis' + '.com/translate_a/single?client=gtx&sl=en&tl=ro&dt=t&dt=bd&q=' + encodeURIComponent(w));
      if (r && r.ok) {
        const d = await r.json();
        let p = (d && d[0] && d[0].map(x => x[0]).join('').trim()) || '';
        let ex = [];
        if (Array.isArray(d && d[1])) {
          for (let g of d[1]) if (Array.isArray(g[1])) for (let t of g[1].slice(0, 2)) if (normStr(t) !== normStr(p) && !ex.includes(t)) ex.push(t);
        }
        return ex.length ? p + ', ' + ex.slice(0, 2).join(', ') : p;
      }
    } catch (e) {}
    return await myMemoryFallback(w, 'en|ro');
  };

  window.speakText = async function(t, l) {
    if (!t) return;
    const c = t.replace(/\([^)]*\)/g, '').replace(/\/[^\/]*\//g, '').trim();
    if (!c) return;
    try {
      const cap = window.Capacitor;
      const tts = cap && ((cap.Plugins && cap.Plugins.TextToSpeech) || (cap.registerPlugin && cap.registerPlugin('TextToSpeech')));
      if (tts && typeof tts.speak === 'function') {
        if (typeof tts.stop === 'function') await tts.stop().catch(() => {});
        await tts.speak({ text: c, lang: l || 'en-US', rate: 0.92, pitch: 1.0, volume: 1.0, category: 'ambient' });
        return;
      }
    } catch (e) {}
    try { if (window.TTS && typeof window.TTS.speak === 'function') { window.TTS.speak({ text: c, locale: l || 'en-US', rate: 0.92 }); return; } } catch (e) {}
    try { if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(c); u.lang = l || 'en-US'; u.rate = 0.92; window.speechSynthesis.speak(u); } } catch (e) {}
  };

  const origSaveEdit = window.saveEditedWord;
  window.saveEditedWord = function() {
    origSaveEdit();
    if (document.getElementById('fullListModal').style.display === 'flex') window.renderFullList();
  };
    async function getJsonUniversal(url) {
    try { const r = await fetch(url); if (r && r.ok) return await r.json(); } catch (e) {}
    try {
      const cap = window.Capacitor;
      const http = cap && ((cap.Plugins && cap.Plugins.CapacitorHttp) || (cap.Plugins && cap.Plugins.Http));
      if (http && typeof http.get === 'function') {
        const resp = await http.get({ url: url });
        if (resp && resp.data) return (typeof resp.data === 'string') ? JSON.parse(resp.data) : resp.data;
      }
    } catch (e) {}
    return new Promise((resolve) => {
      const cb = 'cb_' + Math.round(Math.random() * 1e6) + '_' + Date.now();
      const s = document.createElement('script');
      const t = setTimeout(() => { delete window[cb]; s.remove(); resolve(null); }, 4000);
      window[cb] = function(d) { clearTimeout(t); delete window[cb]; s.remove(); resolve(d); };
      s.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb;
      s.onerror = () => { clearTimeout(t); delete window[cb]; s.remove(); resolve(null); };
      document.head.appendChild(s);
    });
  }

  window.myMemoryFallback = async function(word, pair) {
    const data = await getJsonUniversal('https://mymemory.translated' + '.net/get?q=' + encodeURIComponent(word) + '&langpair=' + pair);
    const tr = (data && data.responseData && data.responseData.translatedText && data.responseData.translatedText.trim()) || '';
    return (tr && normStr(tr) !== normStr(word) && !tr.includes('MYMEMORY WARNING')) ? tr : '';
  };

  window.googleAutoTranslate = async function(word) {
    const base = 'https://translate.googleapis' + '.com/translate_a/single?client=gtx';
    const data = await getJsonUniversal(base + '&sl=auto&tl=en&dt=t&dt=bd&q=' + encodeURIComponent(word));
    if (data && data[0]) {
      const detected = data[2] || 'en';
      if (detected === 'ro') {
        let p = data[0].map(x => x[0]).join('').trim() || '';
        let ex = [];
        if (Array.isArray(data[1])) for (let g of data[1]) if (Array.isArray(g[1])) for (let t of g[1].slice(0, 2)) if (normStr(t) !== normStr(p) && !ex.includes(t)) ex.push(t);
        const fullEn = ex.length ? p + ', ' + ex.slice(0, 2).join(', ') : p;
        if (fullEn && normStr(fullEn) !== normStr(word)) return { lang: 'ro', en: fullEn, ro: word };
      }
    }
    const dataRo = await getJsonUniversal(base + '&sl=en&tl=ro&dt=t&dt=bd&q=' + encodeURIComponent(word));
    if (dataRo && dataRo[0]) {
      let pRo = dataRo[0].map(x => x[0]).join('').trim() || '';
      let exRo = [];
      if (Array.isArray(dataRo[1])) for (let g of dataRo[1]) if (Array.isArray(g[1])) for (let t of g[1].slice(0, 2)) if (normStr(t) !== normStr(pRo) && !exRo.includes(t)) exRo.push(t);
      const fullRo = exRo.length ? pRo + ', ' + exRo.slice(0, 2).join(', ') : pRo;
      if (fullRo && normStr(fullRo) !== normStr(word)) return { lang: 'en', en: word, ro: fullRo };
    }
    return null;
  };

  window.exportTxtFile = async function() {
    if (!cards.length) { alert('Baza de cuvinte este goală.'); return; }
    const lines = cards.map(c => `${c.ro} - ${c.en}${c.phon ? ' ' + (c.phon.startsWith('(') ? c.phon : '(' + c.phon + ')') : ''}`);
    const content = lines.join('\n');
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const filename = `flashcard_backup_${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}_${pad(now.getHours())}-${pad(now.getMinutes())}.txt`;
    const st = document.getElementById('lastAddedUnderGreen');
    try {
      const cap = window.Capacitor;
      const fs = cap && cap.Plugins && cap.Plugins.Filesystem;
      if (fs && typeof fs.writeFile === 'function') {
        try {
          await fs.writeFile({ path: 'Download/' + filename, data: content, directory: 'EXTERNAL_STORAGE', encoding: 'utf8', recursive: true });
          if (st) st.textContent = '✅ Salvat în Download/' + filename;
          return;
        } catch (e1) {
          await fs.writeFile({ path: filename, data: content, directory: 'DOCUMENTS', encoding: 'utf8' });
          if (st) st.textContent = '✅ Salvat în Documents/' + filename;
          return;
        }
      }
    } catch (e) {}
    const a = document.createElement('a');
    a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(content);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (st) st.textContent = '✅ Descărcat: ' + filename;
  };
  async function saveCustomFileNative(filename, content) {
    const st = document.getElementById('lastAddedUnderGreen') || document.getElementById('fileStatusMsg');
    try {
      const cap = window.Capacitor;
      const fs = cap && cap.Plugins && cap.Plugins.Filesystem;
      if (fs && typeof fs.writeFile === 'function') {
        try {
          await fs.writeFile({ path: 'Download/' + filename, data: content, directory: 'EXTERNAL_STORAGE', encoding: 'utf8', recursive: true });
          if (st) st.textContent = '✅ Salvat în Download/' + filename;
          alert('✅ Salvat în Download/' + filename);
          return;
        } catch (e1) {
          await fs.writeFile({ path: filename, data: content, directory: 'DOCUMENTS', encoding: 'utf8' });
          if (st) st.textContent = '✅ Salvat în Documents/' + filename;
          alert('✅ Salvat în Documents/' + filename);
          return;
        }
      }
    } catch (e) {}
    const a = document.createElement('a');
    a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(content);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (st) st.textContent = '✅ Descărcat: ' + filename;
  }

  function makeStampNow() {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
  }

  // 1. Reparăm și Favoritele să salveze direct în Download/ (la fel ca toate celelalte)
  window.exportFavoritesTxtFile = function() {
    const favCards = cards.filter(c => c.fav);
    if (!favCards.length) { alert('Nu ai niciun cuvânt marcat la Favorite (⭐).'); return; }
    const lines = favCards.map(c => `${c.ro} - ${c.en}${c.phon ? ' ' + (c.phon.startsWith('(') ? c.phon : '(' + c.phon + ')') : ''}`);
    saveCustomFileNative(`flashcard_favorite_${makeStampNow()}.txt`, lines.join('\n'));
  };

  window.exportHard2xWords = function() {
    const hardList = cards.filter(c => Boolean(c.hardPerm) || (c.wrongCount || 0) >= 2);
    if (!hardList.length) { alert('Nu ai încă niciun cuvânt în lista ≥2x.'); return; }
    const lines = hardList.map(c => `${c.ro} - ${c.en}${c.phon ? ' ' + (c.phon.startsWith('(') ? c.phon : '(' + c.phon + ')') : ''}`);
    saveCustomFileNative(`flashcard_gresite_2x_${makeStampNow()}.txt`, lines.join('\n'));
  };

  window.exportCleanWithoutFavAnd2x = function() {
    const cleanList = cards.filter(c => !c.fav && !(Boolean(c.hardPerm) || (c.wrongCount || 0) >= 2));
    if (!cleanList.length) { alert('Nu există cuvinte rămase după excluderea favoritelor și a listei ≥2x.'); return; }
    const lines = cleanList.map(c => `${c.ro} - ${c.en}${c.phon ? ' ' + (c.phon.startsWith('(') ? c.phon : '(' + c.phon + ')') : ''}`);
    saveCustomFileNative(`flashcard_curat_fara_fav_2x_${makeStampNow()}.txt`, lines.join('\n'));
  };

  // 2. Salvăm explicit și scorurile de sus în fișierul .json
  window.exportFullProgressBackup = function() {
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      dump[k] = localStorage.getItem(k);
    }
    const okVal = parseInt((document.getElementById('sessionOk') || {}).textContent || '0', 10) || 0;
    const errVal = parseInt((document.getElementById('sessionErr') || {}).textContent || '0', 10) || 0;
    const streakVal = parseInt((document.getElementById('sessionStreak') || {}).textContent || '0', 10) || 0;
    const bestVal = parseInt(localStorage.getItem('fc_best_streak') || '0', 10) || 0;

    const payload = JSON.stringify({
      app: 'FlashcardsPro',
      version: 2,
      exportedAt: new Date().toISOString(),
      totalCards: cards.length,
      scores: { ok: okVal, err: errVal, streak: streakVal, best: bestVal },
      storage: dump
    }, null, 2);
    saveCustomFileNative(`flashcard_FULL_PROGRES_${makeStampNow()}.json`, payload);
  };

  function applyScoresToTopBar(sc) {
    if (!sc) return;
    const ok = sc.ok || 0;
    const err = sc.err || 0;
    const tot = ok + err;
    const pct = tot > 0 ? Math.round((ok / tot) * 100) : 0;
    const streak = sc.streak || 0;
    const best = Math.max(sc.best || 0, parseInt(localStorage.getItem('fc_best_streak') || '0', 10) || 0);

    try { sessionOk = ok; sessionErr = err; } catch (e) {}
    localStorage.setItem('fc_best_streak', String(best));

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('sessionOk', ok);
    setTxt('sessionErr', err);
    setTxt('sessionTotal', tot);
    setTxt('sessionPct', pct);
    setTxt('sessionStreak', streak);
    const badge = document.getElementById('btnStreakRecordTop');
    if (badge) badge.innerHTML = '🏆 ' + best;
  }

  // Reaplicăm scorurile salvate și la pornirea aplicației
    window.addEventListener('load', () => {
    const restoreTopScores = () => {
      try {
        const saved = JSON.parse(localStorage.getItem('fc_saved_scores_v2') || 'null');
        const st = JSON.parse(localStorage.getItem('fc_last_session_state_v2') || 'null');
        const ok = (saved && saved.ok != null) ? saved.ok : ((st && (st.ok ?? st.sessionOk)) || 0);
        const err = (saved && saved.err != null) ? saved.err : ((st && (st.err ?? st.sessionErr)) || 0);
        const streak = (saved && saved.streak != null) ? saved.streak : ((st && (st.streak ?? st.currentStreak)) || 0);
        const best = Math.max((saved && saved.best) || 0, parseInt(localStorage.getItem('fc_best_streak') || '0', 10) || 0);
        if (ok || err || streak || best) {
          applyScoresToTopBar({ ok, err, streak, best });
        }
      } catch (e) {}
    };
    setTimeout(restoreTopScores, 700);
    setTimeout(restoreTopScores, 1600);
  });


  window.importFullProgressBackup = function(input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const data = JSON.parse(e.target.result);
        if (!data || !data.storage || typeof data.storage !== 'object') {
          alert('❌ Fișier invalid! Alege un fișier .json salvat cu „Salvează Tot Progresul”.');
          return;
        }
        if (!confirm(`Restaurezi tot progresul salvat (${data.totalCards || '?'} cuvinte, poziția exactă, scorul și greșelile)?`)) return;
        localStorage.clear();
        Object.keys(data.storage).forEach(k => { localStorage.setItem(k, data.storage[k]); });
        if (data.scores) {
          localStorage.setItem('fc_saved_scores_v2', JSON.stringify(data.scores));
        }
        alert('✅ Progres complet restaurat! Aplicația se reîncarcă...');
        location.reload();
      } catch (err) {
        alert('❌ Eroare la citirea fișierului .json: ' + err.message);
      } finally {
        input.value = '';
      }
    };
    reader.readAsText(file);
  };
})();

  

