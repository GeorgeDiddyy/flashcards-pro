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

  function isGarbageText(s) {
    if (!s) return true;
    if (s.includes('\uFFFD') || s.includes('QUERY LENGTH LIMIT')) return true;
    return /[\x00-\x08\x0E-\x1F]/.test(s);
  }

  function ipaToRo(ipa) {
    if (!ipa) return '';
    let s = ipa.replace(/\//g, '').replace(/[ˈˌ]/g, '').trim();
    const map = [['tʃ','ci'],['dʒ','gi'],['ʃ','ș'],['ʒ','j'],['θ','f'],['ð','d'],['ŋ','ng'],['aɪ','ai'],['eɪ','ei'],['ɔɪ','oi'],['aʊ','au'],['oʊ','ou'],['əʊ','ou'],['ɪə','ir'],['eə','er'],['ɛə','er'],['ʊə','ur'],['iː','i'],['ɑː','a'],['ɔː','o'],['uː','u'],['ɜː','ăr'],['ɝ','ăr'],['ɚ','ăr'],['æ','e'],['ʌ','a'],['ɒ','o'],['ə','ă'],['ɛ','e'],['ɪ','i'],['ʊ','u'],['w','u'],['j','i'],['r','r'],['ː','']];
    for (const [k, v] of map) s = s.split(k).join(v);
    return s.replace(/k([eiy])/g, 'ch$1').replace(/g([eiy])/g, 'gh$1').replace(/k/g, 'c');
  }

  function approxEnPhonetics(en) {
    let w = en.toLowerCase().replace(/[^a-z\s'-]/g, '').trim();
    if (!w) return '';
    let ro = w.replace(/tion\b/g,'șăn').replace(/sion\b/g,'jăn').replace(/ture\b/g,'ciăr').replace(/ough/g,'of').replace(/igh/g,'ai').replace(/ph/g,'f').replace(/sh/g,'ș').replace(/ch/g,'ci').replace(/th/g,'f').replace(/qu/g,'cu').replace(/wh/g,'u').replace(/ee/g,'i').replace(/ea/g,'i').replace(/oo/g,'u').replace(/ou/g,'au').replace(/ow/g,'au').replace(/ai/g,'ei').replace(/ay/g,'ei').replace(/oy/g,'oi').replace(/oi/g,'oi').replace(/c([eiy])/g,'s$1').replace(/c/g,'c').replace(/k/g,'c').replace(/w/g,'u').replace(/y\b/g,'i').replace(/\by/g,'i').replace(/e\b/g,'').replace(/([bcdfghjklmnpqrstvwxz])\1+/g,'$1');
    return '/' + w + '/ - ' + ro;
  }

  window.formatDualPhonetic = function(en, rawIpa) {
    let clean = (rawIpa || '').replace(/^\(+|\)+$/g, '').trim();
    if (clean.includes(' - ') && clean.includes('/')) return clean;
    if (clean.includes('(') && clean.includes('/')) {
      return clean.replace(/\s*\(([^)]+)\)\s*$/, ' - $1');
    }
    if (clean) {
      let cleanIpa = clean.replace(/[()]/g, '').trim();
      if (!cleanIpa.startsWith('/')) cleanIpa = '/' + cleanIpa + '/';
      const ro = ipaToRo(cleanIpa);
      return ro ? cleanIpa + ' - ' + ro : cleanIpa;
    }
    return approxEnPhonetics(en);
  };

  window.showLastAddedMsg = function(en, ro) {
    if (isGarbageText(en) || isGarbageText(ro)) return;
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
          <div><strong style="color:#fff; font-size:16px;">${escapeHtml(c.en)}</strong> ${c.phon ? `<span style="color:#94a3b8; font-size:13px;">(${escapeHtml(c.phon)})</span>` : ''}</div>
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
    c.phon = window.formatDualPhonetic(c.en, '');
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
    box.innerHTML = found.map(c => `<div class="search-item"><div><strong>${escapeHtml(c.en)}</strong> ${c.phon ? `<span style="color:var(--muted); font-size:12px;">(${escapeHtml(c.phon)})</span>` : ''}<div style="color:var(--primary); font-size:13px;">${escapeHtml(c.ro)}</div></div><div class="search-item-actions"><button class="btn-act-syn" style="width:28px;height:28px;" id="synSearch_${c.id}" onclick="addSynonymsToCard(${c.id})" title="Sinonim">✨</button><button class="btn-icon btn-edit" onclick="openEditModal(${c.id})">✏️</button><button class="btn-icon btn-del" onclick="deleteCardById(${c.id})">✕</button></div></div>`).join('');
  };

  cards.push = function(...items) {
    const valid = items.filter(it => it && !isGarbageText(it.en) && !isGarbageText(it.ro));
    if (!valid.length) return cards.length;
    const res = cards.unshift(...valid);
    const last = valid[valid.length - 1];
    if (last) window.showLastAddedMsg(last.en, last.ro);
    return res;
  };
  queue.push = function(...items) {
    const valid = items.filter(it => it && !isGarbageText(it.en) && !isGarbageText(it.ro));
    return valid.length ? queue.unshift(...valid) : queue.length;
  };

  const origAddSingle = window.addSingleWord;
  window.addSingleWord = async function() {
    const prevId = cards[0] ? cards[0].id : null;
    await origAddSingle();
    if (cards[0] && cards[0].id !== prevId) window.showLastAddedMsg(cards[0].en, cards[0].ro);
  };
  async function getRoDiacriticsWiktionary(word) {
    const q = word.trim().toLowerCase();
    const urls = [
      'https://ro.wiktionary' + '.org/w/api.php?action=opensearch&format=json&origin=*&limit=10&search=' + encodeURIComponent(q),
      'https://ro.wikipedia' + '.org/w/api.php?action=opensearch&format=json&origin=*&limit=10&search=' + encodeURIComponent(q)
    ];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (res && res.ok) {
          const data = await res.json();
          const titles = Array.isArray(data[1]) ? data[1] : [];
          const exact = titles.find(t => normStr(t) === normStr(q) && /[ăâîșțĂÂÎȘȚ]/.test(t));
          if (exact) return exact.toLowerCase();
        }
      } catch (e) {}
    }
    return '';
  }

  async function tryTranslateAsRo(wordToTranslate, displayRo) {
    const resRo = await fetch('https://translate.googleapis' + '.com/translate_a/single?client=gtx&sl=ro&tl=en&dt=t&dt=bd&q=' + encodeURIComponent(wordToTranslate));
    if (!resRo || !resRo.ok) return null;
    const dataRo = await resRo.json();
    let pEn = (dataRo && dataRo[0] && dataRo[0].map(x => x[0]).join('').trim()) || '';
    let extras = [];
    if (Array.isArray(dataRo && dataRo[1])) {
      for (let group of dataRo[1]) {
        if (Array.isArray(group[1])) {
          for (let term of group[1].slice(0, 2)) {
            if (normStr(term) !== normStr(pEn) && !extras.includes(term)) extras.push(term);
          }
        }
      }
    }
    const fullEn = extras.length > 0 ? pEn + ', ' + extras.slice(0, 2).join(', ') : pEn;
    if (fullEn && normStr(fullEn) !== normStr(wordToTranslate)) return { lang: 'ro', en: fullEn, ro: displayRo };
    return null;
  }

  const origGat = window.googleAutoTranslate;
  window.googleAutoTranslate = async function(word) {
    const cleanWord = word.trim();
    if (isGarbageText(cleanWord)) return null;
    const fromLang = (document.getElementById('fromLang') && document.getElementById('fromLang').value) || 'en';
    const hasRo = /[ăâîșțĂÂÎȘȚ]/.test(cleanWord);
    if (hasRo) {
      try { const r = await tryTranslateAsRo(cleanWord, cleanWord); if (r) return r; } catch (e) {}
    } else {
      const diacWord = await getRoDiacriticsWiktionary(cleanWord);
      if (diacWord) {
        try { const rDiac = await tryTranslateAsRo(diacWord, diacWord); if (rDiac) return rDiac; } catch (e) {}
      }
      if (fromLang === 'ro') {
        try { const rFrom = await tryTranslateAsRo(cleanWord, cleanWord); if (rFrom) return rFrom; } catch (e) {}
      }
      let inEn = false;
      if (!cleanWord.includes(' ')) {
        try {
          const r = await fetch('https://api.dictionaryapi' + '.dev/api/v2/entries/en/' + encodeURIComponent(cleanWord.toLowerCase()));
          inEn = !!(r && r.ok);
        } catch (e) { inEn = false; }
      }
      if (!inEn) {
        try { const r2 = await tryTranslateAsRo(cleanWord, cleanWord); if (r2) return r2; } catch (e) {}
      }
    }
    try { return await origGat(cleanWord); } catch (e) { return null; }
  };

  const origPhon = window.fetchPhoneticAPI;
  window.fetchPhoneticAPI = async function(enWord) {
    try { const raw = await origPhon(enWord); return window.formatDualPhonetic(enWord, raw); } catch (e) { return approxEnPhonetics(enWord); }
  };

  const origSaveEdit = window.saveEditedWord;
  window.saveEditedWord = function() {
    origSaveEdit();
    if (document.getElementById('fullListModal').style.display === 'flex') window.renderFullList();
  };

  window.exportTxtFile = async function() {
    if (!cards.length) { alert('Lista este goală!'); return; }
    const content = cards.map(c => `${c.en} (${c.phon || ''}) - ${c.ro}`).join('\n');
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
    const fileName = `flashcards_${stamp}.txt`;
    const st = document.getElementById('lastAddedUnderGreen');
    try {
      const cap = window.Capacitor;
      const fs = cap && cap.Plugins && cap.Plugins.Filesystem;
      if (fs && typeof fs.writeFile === 'function') {
        try {
          await fs.writeFile({ path: 'Download/' + fileName, data: content, directory: 'EXTERNAL_STORAGE', encoding: 'utf8', recursive: true });
          if (st) st.textContent = '✅ Salvat direct în Download/' + fileName + ' (' + cards.length + ' cuvinte)';
          return;
        } catch (errDl) {
          await fs.writeFile({ path: fileName, data: content, directory: 'DOCUMENTS', encoding: 'utf8' });
          if (st) st.textContent = '✅ Salvat în Documents/' + fileName + ' (' + cards.length + ' cuvinte)';
          return;
        }
      }
    } catch (e) {}
    try {
      const a = document.createElement('a');
      a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(content);
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (st) st.textContent = '✅ Descărcat: ' + fileName + ' (' + cards.length + ' cuvinte)';
    } catch (e) { alert('Nu s-a putut descărca fișierul.'); }
  };

  cards = cards.filter(c => c && !isGarbageText(c.en) && !isGarbageText(c.ro));
  cards.forEach(c => { if (c.en) c.phon = window.formatDualPhonetic(c.en, c.phon || ''); });
  saveDatabase(); rebuildQueue();
})();
      
