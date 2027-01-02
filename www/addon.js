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
  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function syncDailyScores() {
    const today = getTodayKey();
    const savedDate = localStorage.getItem('fc_daily_score_date') || '';
    if (savedDate !== today) {
      localStorage.setItem('fc_daily_score_date', today);
      localStorage.setItem('fc_daily_scores_v1', JSON.stringify({ ok: 0, err: 0, streak: 0 }));
      localStorage.removeItem('fc_saved_scores_v2');
      applyScoresToTopBar({
        ok: 0,
        err: 0,
        streak: 0,
        best: parseInt(localStorage.getItem('fc_best_streak') || '0', 10) || 0
      });
      return;
    }
    try {
      const ds = JSON.parse(localStorage.getItem('fc_daily_scores_v1') || 'null');
      if (ds) {
        applyScoresToTopBar({
          ok: ds.ok || 0,
          err: ds.err || 0,
          streak: ds.streak || 0,
          best: parseInt(localStorage.getItem('fc_best_streak') || '0', 10) || 0
        });
      }
    } catch (e) {}
  }

  window.addEventListener('load', () => {
    setTimeout(syncDailyScores, 700);
    setTimeout(syncDailyScores, 1600);

    // Salvăm scorul zilei după fiecare răspuns (✓ sau ✕) și verificăm trecerea peste 00:00
    document.addEventListener('click', () => {
      setTimeout(() => {
        const today = getTodayKey();
        if (localStorage.getItem('fc_daily_score_date') !== today) {
          syncDailyScores();
          return;
        }
        const ok = parseInt((document.getElementById('sessionOk') || {}).textContent || '0', 10) || 0;
        const err = parseInt((document.getElementById('sessionErr') || {}).textContent || '0', 10) || 0;
        const streak = parseInt((document.getElementById('sessionStreak') || {}).textContent || '0', 10) || 0;
        localStorage.setItem('fc_daily_scores_v1', JSON.stringify({ ok, err, streak }));
      }, 150);
    }, true);

    setInterval(() => {
      if (localStorage.getItem('fc_daily_score_date') !== getTodayKey()) {
        syncDailyScores();
      }
    }, 30000);
  });



    const _fbInpAddon = document.getElementById('fullBackupInput');
  const _fbBtnAddon = document.querySelector('button[onclick*="fullBackupInput"]');
  if (_fbInpAddon) {
    _fbInpAddon.removeAttribute('accept');
    _fbInpAddon.style.cssText = 'display:block;width:100%;margin-top:4px;padding:8px;background:#f0fdf4;border:1.5px dashed #16a34a;border-radius:10px;font-size:13px;';
    _fbInpAddon.onchange = function() { window.importFullProgressBackup(this); };
    if (_fbBtnAddon) {
      _fbBtnAddon.textContent = '📂 Alege fișierul de progres (.json) mai jos:';
      _fbBtnAddon.onclick = () => _fbInpAddon.click();
    }
  }

  window.importFullProgressBackup = function(input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const rawTxt = String((e.target && e.target.result) || '').replace(/^\uFEFF/, '').trim();
        const data = JSON.parse(rawTxt);
        const activeDbKey = (typeof DB_KEY === 'string' && DB_KEY) ? DB_KEY : 'flashcards_pro_db_v28';

        let foundCards = null;
        const findCardsArray = (obj, depth = 0) => {
          if (!obj || depth > 5) return;
          if (Array.isArray(obj) && obj.length > 0 && obj[0] && typeof obj[0] === 'object' &&
              (obj[0].en !== undefined || obj[0].ro !== undefined || obj[0].word !== undefined)) {
            if (!foundCards || obj.length > foundCards.length) foundCards = obj;
            return;
          }
          if (typeof obj === 'string' && (obj.startsWith('[') || obj.startsWith('{'))) {
            try { findCardsArray(JSON.parse(obj), depth + 1); } catch (err) {}
            return;
          }
          if (typeof obj === 'object') {
            Object.values(obj).forEach(v => findCardsArray(v, depth + 1));
          }
        };
        findCardsArray(data);

        if (!foundCards || !foundCards.length) {
          alert('❌ Fișier invalid! Nu am găsit o listă de cuvinte în acest .json.');
          return;
        }
        if (!confirm(`Restaurezi tot progresul salvat (${foundCards.length} cuvinte, poziția exactă, scorul și greșelile)?`)) return;

        localStorage.clear();
        if (data && data.storage && typeof data.storage === 'object') {
          Object.keys(data.storage).forEach(k => {
            if (data.storage[k] !== null && data.storage[k] !== undefined) {
              localStorage.setItem(k, String(data.storage[k]));
            }
          });
        }
        localStorage.setItem(activeDbKey, JSON.stringify(foundCards));
        if (data && data.scores) {
          localStorage.setItem('fc_saved_scores_v2', JSON.stringify(data.scores));
        }
        alert(`✅ Restaurat complet: ${foundCards.length} cuvinte! Aplicația se reîncarcă...`);
        location.reload();
      } catch (err) {
        alert('❌ Eroare la citirea fișierului .json: ' + err.message);
      } finally {
        input.value = '';
      }
    };
    reader.readAsText(file);
  };

  // === GENERATOR INTELIGENT DE 10 CUVINTE NOI (B2/C1 + CATEGORII) ===
  (function initSmartWordGenerator() {
    const CATEGORY_BANKS = {
      b2c1: {
        label: '📚 Vocabular B2/C1 (Default)',
        words: [
          'eloquent', 'resilient', 'ambiguous', 'meticulous', 'ephemeral', 'pragmatic', 'candid', 'obscure',
          'tenacious', 'scrutinize', 'alleviate', 'vindicate', 'placate', 'ostentatious', 'gregarious', 'taciturn',
          'benevolent', 'malevolent', 'capricious', 'fastidious', 'indolent', 'zealous', 'prudent', 'reckless',
          'serendipity', 'melancholy', 'nostalgia', 'apathy', 'euphoria', 'trepidation', 'animosity', 'camaraderie',
          'conundrum', 'dichotomy', 'paradigm', 'anomaly', 'catalyst', 'harbinger', 'epitome', 'quandary',
          'reluctant', 'nonchalant', 'adamant', 'lenient', 'arduous', 'futile', 'plausible', 'dubious',
          'embellish', 'fabricate', 'corroborate', 'refute', 'instigate', 'deter', 'squander', 'hoard',
          'remorse', 'wrath', 'disdain', 'reverence', 'humility', 'hubris', 'solitude', 'turmoil',
          'shrewd', 'gullible', 'astute', 'obtuse', 'eloquence', 'brevity', 'candor', 'subtlety',
          'ubiquitous', 'inevitable', 'arbitrary', 'coherent', 'tangible', 'elusive', 'pervasive', 'dormant',
          'mitigate', 'exacerbate', 'fluctuate', 'stagnate', 'proliferate', 'dwindle', 'subside', 'escalate',
          'comprehensive', 'superficial', 'intricate', 'mundane', 'tedious', 'exhilarating', 'daunting', 'formidable'
        ]
      },
      c1c2: {
        label: '🎓 Vocabular C1/C2 (Următorul nivel)',
        words: [
          'perspicacious', 'obfuscate', 'recalcitrant', 'magnanimous', 'pusillanimous', 'equanimity', 'vicissitude',
          'idiosyncrasy', 'sycophant', 'iconoclast', 'esoteric', 'abstruse', 'arcane', 'ineffable', 'epiphany',
          'quintessential', 'anachronism', 'juxtaposition', 'panacea', 'plethora', 'dearth', 'cacophony', 'euphony',
          'sanguine', 'phlegmatic', 'lugubrious', 'lachrymose', 'ebullient', 'irascible', 'truculent', 'bellicose',
          'munificent', 'parsimonious', 'penurious', 'opulent', 'prodigal', 'profligate', 'ascetic', 'hedonist',
          'perfidious', 'duplicitous', 'mendacious', 'veracious', 'probity', 'rectitude', 'turpitude', 'ignominy',
          'obsequious', 'supercilious', 'imperious', 'haughty', 'diffident', 'reticent', 'garrulous', 'loquacious',
          'laconic', 'pithy', 'terse', 'verbose', 'prolix', 'circumlocution', 'equivocate', 'prevaricate',
          'exculpate', 'exonerate', 'castigate', 'vituperate', 'lambaste', 'berate', 'reproach', 'admonish',
          'mollify', 'assuage', 'ameliorate', 'palliate', 'enfeeble', 'enervate', 'invigorate', 'galvanize'
        ]
      },
      nextlvl: {
        label: '🚀 Vocabular Nivel Superior (Rar & Literar)',
        words: [
          'verisimilitude', 'sesquipedalian', 'pulchritude', 'defenestration', 'persiflage', 'badinage', 'schadenfreude',
          'zeitgeist', 'weltschmerz', 'ennui', 'malaise', 'lassitude', 'torpor', 'somnolent', 'insouciant',
          'sangfroid', 'savoir-faire', 'aplomb', 'panache', 'elan', 'brio', 'verve', 'gusto',
          'umbrage', 'pique', 'dudgeon', 'chagrin', 'consternation', 'trepidation', 'compunction', 'contrition',
          'penitence', 'redemption', 'absolution', 'clemency', 'forbearance', 'magnanimity', 'philanthropy', 'altruism',
          'misanthrope', 'curmudgeon', 'recluse', 'hermit', 'anchorite', 'dilettante', 'connoisseur', 'aficionado',
          'virtuoso', 'polymath', 'erudite', 'pedantic', 'didactic', 'dogmatic', 'doctrinaire', 'pragmatist',
          'utilitarian', 'nihilist', 'existential', 'metaphysical', 'epistemology', 'ontology', 'tautology', 'paradox',
          'oxymoron', 'euphemism', 'hyperbole', 'litotes', 'allegory', 'metaphor', 'parable', 'fable'
        ]
      },
      phrasal: {
        label: '🔥 Phrasal Verbs & Expresii',
        words: [
          'bite the bullet', 'break the ice', 'call it a day', 'cut corners', 'get out of hand',
          'hit the nail on the head', 'let the cat out of the bag', 'miss the boat', 'on the ball', 'pull someone’s leg',
          'under the weather', 'spill the beans', 'burn the midnight oil', 'beat around the bush', 'cost an arm and a leg',
          'bring up', 'call off', 'carry out', 'come across', 'come up with', 'cut down on', 'do away with',
          'fall through', 'figure out', 'get away with', 'get over', 'give in', 'go through', 'hold back',
          'keep up with', 'let down', 'look down on', 'look forward to', 'look into', 'make up for', 'pass out',
          'put off', 'put up with', 'run out of', 'set up', 'show off', 'stand out', 'take after',
          'take for granted', 'turn down', 'turn out', 'work out', 'brush up on', 'catch up on', 'zero in on',
          'bail out', 'back down', 'bear with', 'boil down to', 'crack down on', 'dawn on', 'iron out', 'rule out'
        ]
      },
      business: {
        label: '💼 Business & Tech',
        words: [
          'leverage', 'scalability', 'benchmark', 'stakeholder', 'bottleneck', 'deliverable', 'bandwidth', 'synergy',
          'streamline', 'outsource', 'onboarding', 'retention', 'churn', 'acquisition', 'valuation', 'equity',
          'dividend', 'collateral', 'liability', 'solvency', 'liquidity', 'insolvency', 'bankruptcy', 'audit',
          'compliance', 'governance', 'procurement', 'logistics', 'supply chain', 'inventory', 'overhead', 'margin',
          'revenue', 'turnover', 'forecast', 'projection', 'milestone', 'roadmap', 'agile', 'iteration',
          'deployment', 'latency', 'throughput', 'encryption', 'firewall', 'vulnerability', 'phishing', 'ransomware',
          'algorithm', 'heuristic', 'automation', 'integration', 'migration', 'redundancy', 'uptime', 'downtime',
          'monetize', 'subsidize', 'diversify', 'consolidate', 'restructure', 'downsize', 'merger', 'takeover'
        ]
      },
      emotions: {
        label: '🎭 Emoții & Caracter',
        words: [
          'empathetic', 'compassionate', 'resentful', 'envious', 'jealous', 'vindictive', 'spiteful', 'bitter',
          'remorseful', 'guilty', 'ashamed', 'humiliated', 'mortified', 'embarrassed', 'flustered', 'self-conscious',
          'anxious', 'apprehensive', 'petrified', 'terrified', 'frantic', 'overwhelmed', 'exasperated', 'infuriated',
          'livid', 'irate', 'indignant', 'outraged', 'defiant', 'stubborn', 'obstinate', 'headstrong',
          'humble', 'modest', 'meek', 'timid', 'bashful', 'introverted', 'extroverted', 'charismatic',
          'charming', 'witty', 'hilarious', 'sarcastic', 'cynical', 'pessimistic', 'optimistic', 'hopeful',
          'ecstatic', 'elated', 'thrilled', 'overjoyed', 'blissful', 'content', 'grateful', 'appreciative',
          'heartbroken', 'devastated', 'grief-stricken', 'despondent', 'forlorn', 'crestfallen', 'wistful', 'yearning'
        ]
      }
    };
        let selectedCat = 'b2c1';

    function mountGeneratorButton() {
      if (document.getElementById('btnSmartGen10')) return;
      const pasteBtn = Array.from(document.querySelectorAll('button')).find(b => /lipește lista/i.test(b.textContent || ''));
      if (!pasteBtn || !pasteBtn.parentElement) return;

      const btn = document.createElement('button');
      btn.id = 'btnSmartGen10';
      btn.type = 'button';
      btn.style.cssText = 'background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;font-weight:700;font-size:14.5px;border:none;border-radius:10px;padding:12px 14px;margin-top:8px;width:100%;cursor:pointer;box-shadow:0 4px 12px rgba(99,102,241,0.25);display:block;';
      btn.textContent = '✨ Generează 10 cuvinte noi (B2/C1)';
      btn.onclick = () => openSmartGeneratorModal();
      pasteBtn.parentElement.insertBefore(btn, pasteBtn.nextSibling);
    }

    async function generateTenFreshWords(catKey) {
      const cat = CATEGORY_BANKS[catKey] || CATEGORY_BANKS.b2c1;
      const existing = new Set((typeof cards !== 'undefined' ? cards : []).map(c => (c.en || '').toLowerCase().replace(/\s+/g, ' ').trim()));
      const candidates = cat.words.filter(w => !existing.has(w.toLowerCase().replace(/\s+/g, ' ').trim()));

      if (catKey !== 'phrasal' && candidates.length < 25) {
        try {
          const seed = cat.words[Math.floor(Math.random() * cat.words.length)];
          const ctrl = new AbortController();
          const tId = setTimeout(() => ctrl.abort(), 2800);
          const r = await fetch('https://api.datamuse' + '.com/words?ml=' + encodeURIComponent(seed) + '&max=20', { signal: ctrl.signal });
          clearTimeout(tId);
          if (r.ok) {
            const arr = await r.json();
            arr.forEach(x => {
              const w = (x.word || '').toLowerCase().trim();
              if (/^[a-z]{4,16}$/.test(w) && !existing.has(w) && !candidates.includes(w)) candidates.push(w);
            });
          }
        } catch (e) {}
      }

      const chosen = candidates.sort(() => Math.random() - 0.5).slice(0, 10);
      const results = [];
      for (const w of chosen) {
        let ro = '', phon = '';
        if (typeof processLineItem === 'function') {
          try {
            const item = await processLineItem(w, false);
            if (item) {
              ro = (item.ro || '').trim();
              phon = (item.phon || '').trim();
            }
          } catch (e) {}
        }
        if (!ro) {
          try {
            const r = await fetch('https://translate.googleapis' + '.com/translate_a/single?client=gtx&sl=en&tl=ro&dt=t&q=' + encodeURIComponent(w));
            const d = await r.json();
            ro = (d && d[0] && d[0][0] && d[0][0][0]) ? d[0][0][0].toLowerCase().trim() : '';
          } catch (e) {}
        }
        if (ro && ro.toLowerCase() !== w.toLowerCase()) {
          results.push({ en: w, ro, phon, checked: true });
        }
      }
      return results;
    }
        async function openSmartGeneratorModal() {
      let overlay = document.getElementById('smartGenOverlay');
      if (overlay) overlay.remove();

      const optionsHtml = Object.keys(CATEGORY_BANKS).map(k =>
        `<option value="${k}" ${k === selectedCat ? 'selected' : ''}>${CATEGORY_BANKS[k].label}</option>`
      ).join('');

      overlay = document.createElement('div');
      overlay.id = 'smartGenOverlay';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px;';
      overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

      overlay.innerHTML = `
        <div style="background:#fff;color:#0f172a;width:100%;max-width:450px;max-height:84vh;border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 48px rgba(0,0,0,0.4);">
          <div style="padding:14px 16px;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;display:flex;justify-content:space-between;align-items:center;">
            <div style="font-weight:800;font-size:15px;">✨ Generator Cuvinte Noi</div>
            <button id="sgCloseBtn" style="background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer;">✕</button>
          </div>
          <div style="padding:10px 14px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;">
            <select id="sgCategorySelect" style="width:100%;padding:9px 10px;border-radius:10px;border:1px solid #cbd5e1;font-size:14px;font-weight:700;color:#1e1b4b;background:#fff;">
              ${optionsHtml}
            </select>
          </div>
          <div id="sgBody" style="overflow-y:auto;flex:1;padding:12px 14px;">
            <div style="text-align:center;padding:34px 10px;color:#4f46e5;font-weight:700;">⏳ Pregătesc 10 cuvinte noi care nu sunt în lista ta...</div>
          </div>
          <div style="padding:12px 14px;background:#f8fafc;border-top:1px solid #e2e8f0;display:flex;gap:8px;">
            <button id="sgRefreshBtn" style="flex:1;background:#e0e7ff;color:#3730a3;border:none;border-radius:10px;padding:10px;font-weight:700;cursor:pointer;">🔄 Alte 10</button>
            <button id="sgAddBtn" style="flex:2;background:#16a34a;color:#fff;border:none;border-radius:10px;padding:10px;font-weight:800;cursor:pointer;">✅ Adaugă selectate</button>
          </div>
        </div>`;
      document.body.appendChild(overlay);
      document.getElementById('sgCloseBtn').onclick = () => overlay.remove();

      let currentItems = [];
      const renderList = async () => {
        const body = document.getElementById('sgBody');
        body.innerHTML = '<div style="text-align:center;padding:34px 10px;color:#4f46e5;font-weight:700;">⏳ Generez 10 cuvinte noi cu fonetică și traducere...</div>';
        currentItems = await generateTenFreshWords(selectedCat);
        if (!currentItems.length) {
          body.innerHTML = '<div style="text-align:center;padding:24px;color:#dc2626;font-weight:600;">Nu s-au putut prelua cuvinte noi din această categorie acum. Încearcă altă categorie sau apasă „Alte 10”.</div>';
          return;
        }
        body.innerHTML = currentItems.map((it, idx) => `
          <div style="display:flex;align-items:flex-start;gap:10px;padding:10px 8px;border-bottom:1px solid #e2e8f0;">
            <input type="checkbox" data-sg-idx="${idx}" checked style="margin-top:4px;width:18px;height:18px;accent-color:#4f46e5;">
            <div style="flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="font-size:15px;color:#1e1b4b;">${it.en}</strong>
                ${it.phon ? `<span style="font-size:12px;color:#64748b;font-style:italic;">(${it.phon})</span>` : ''}
                <button type="button" data-sg-speak="${it.en.replace(/"/g, '&quot;')}" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;padding:2px 7px;font-size:12px;cursor:pointer;">🔊</button>
              </div>
              <div style="font-size:13.5px;color:#334155;margin-top:3px;">${it.ro}</div>
            </div>
          </div>`).join('');

        body.querySelectorAll('input[data-sg-idx]').forEach(cb => {
          cb.onchange = () => { currentItems[Number(cb.dataset.sgIdx)].checked = cb.checked; };
        });
        body.querySelectorAll('button[data-sg-speak]').forEach(sb => {
          sb.onclick = () => {
            if (typeof speakText === 'function') speakText(sb.dataset.sgSpeak);
          };
        });
      };

      const catSelect = document.getElementById('sgCategorySelect');
      catSelect.onchange = () => {
        selectedCat = catSelect.value;
        renderList();
      };
      document.getElementById('sgRefreshBtn').onclick = renderList;
      document.getElementById('sgAddBtn').onclick = () => {
        const picked = currentItems.filter(x => x.checked);
        if (!picked.length) { alert('Selectează cel puțin un cuvânt.'); return; }
        picked.forEach(item => {
          const nc = {
            id: Date.now() + Math.random(),
            en: item.en,
            ro: item.ro,
            phon: item.phon || '',
            fav: false,
            wrong: 0,
            right: 0,
            wrongCount: 0,
            hardPerm: false
          };
          cards.push(nc);
          if (typeof favOnlyMode !== 'undefined' && !favOnlyMode && Array.isArray(queue)) {
            queue.push(nc);
          }
        });
        if (typeof saveDatabase === 'function') saveDatabase();
        if (typeof renderCurrentCard === 'function') renderCurrentCard();
        overlay.remove();
        alert(`✅ Am adăugat ${picked.length} cuvinte noi la sfârșitul listei (#${cards.length})!`);
      };

      await renderList();
    }

    window.addEventListener('load', () => setTimeout(mountGeneratorButton, 500));
    const _genMountTimer = setInterval(() => {
      if (document.getElementById('btnSmartGen10')) {
        clearInterval(_genMountTimer);
        return;
      }
      mountGeneratorButton();
    }, 2000);

    // Economisire baterie: oprește TTS-ul și activitatea când aplicația trece în fundal
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
      }
    });
  })();
})();














  

