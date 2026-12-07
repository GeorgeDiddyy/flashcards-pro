(function() {
  const style = document.createElement('style');
  style.textContent = `.btn-syn { background: #f3e8ff; color: #7c3aed; }`;
  document.head.appendChild(style);

  function isGarbageText(s) {
    if (!s) return true;
    if (s.includes('\uFFFD') || s.includes('QUERY LENGTH LIMIT') || s.length > 140) return true;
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
    return '/' + w + '/ (' + ro + ')';
  }

  window.formatDualPhonetic = function(en, rawIpa) {
    if (rawIpa && rawIpa.includes('(') && rawIpa.includes('/')) return rawIpa.trim();
    if (rawIpa) {
      let cleanIpa = rawIpa.replace(/[()]/g, '').trim();
      if (!cleanIpa.startsWith('/')) cleanIpa = '/' + cleanIpa + '/';
      const ro = ipaToRo(cleanIpa);
      return ro ? cleanIpa + ' (' + ro + ')' : cleanIpa;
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
  if (fileRow && exportBtn && !document.getElementById('lastAddedUnderGreen')) {
    const lastDiv = document.createElement('div');
    lastDiv.id = 'lastAddedUnderGreen';
    lastDiv.style.cssText = 'font-size:13px; color:var(--primary); font-weight:700; min-height:18px; text-align:center; word-break:break-word;';
    exportBtn.insertAdjacentElement('afterend', lastDiv);
  }

  window.addSynonymsToCard = async function(id) {
    const c = cards.find(x => x.id === id);
    if (!c) return;
    const b2 = document.getElementById('synSearch_' + id);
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
    box.innerHTML = found.map(c => `<div class="search-item"><div><strong>${escapeHtml(c.en)}</strong> ${c.phon ? `<span style="color:var(--muted); font-size:12px;">${escapeHtml(c.phon)}</span>` : ''}<div style="color:var(--primary); font-size:13px;">${escapeHtml(c.ro)}</div></div><div class="search-item-actions"><button class="btn-icon btn-syn" id="synSearch_${c.id}" onclick="addSynonymsToCard(${c.id})" title="Adaugă sinonime">✨</button><button class="btn-icon btn-edit" onclick="openEditModal(${c.id})">✏️</button><button class="btn-icon btn-del" onclick="deleteCardById(${c.id})">✕</button></div></div>`).join('');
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

  const origGat = window.googleAutoTranslate;
  window.googleAutoTranslate = async function(word) {
    const cleanWord = word.trim();
    if (isGarbageText(cleanWord)) return null;
    const hasRo = /[ăâîșțĂÂÎȘȚ]/.test(cleanWord);
    if (!hasRo) {
      let inEn = false;
      if (!cleanWord.includes(' ')) {
        try {
          const r = await fetch('https://api.dictionaryapi' + '.dev/api/v2/entries/en/' + encodeURIComponent(cleanWord.toLowerCase()));
          inEn = !!(r && r.ok);
        } catch (e) { inEn = false; }
      }
      if (!inEn) {
        try {
          const resRo = await fetch('https://translate.googleapis' + '.com/translate_a/single?client=gtx&sl=ro&tl=en&dt=t&dt=bd&q=' + encodeURIComponent(cleanWord));
          if (resRo && resRo.ok) {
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
            if (fullEn && normStr(fullEn) !== normStr(cleanWord)) return { lang: 'ro', en: fullEn, ro: cleanWord };
          }
        } catch (e) {}
      }
    }
    try { return await origGat(cleanWord); } catch (e) { return null; }
  };

  const origPhon = window.fetchPhoneticAPI;
  window.fetchPhoneticAPI = async function(enWord) {
    try {
      const raw = await origPhon(enWord);
      return window.formatDualPhonetic(enWord, raw);
    } catch (e) { return approxEnPhonetics(enWord); }
  };

  cards = cards.filter(c => c && !isGarbageText(c.en) && !isGarbageText(c.ro));
  cards.forEach(c => { if (c.en && (!c.phon || !c.phon.includes('('))) c.phon = window.formatDualPhonetic(c.en, c.phon || ''); });
  saveDatabase(); rebuildQueue();
})();
    
