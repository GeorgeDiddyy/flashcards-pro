async function speakText(t, l) {
  if (!t || t === "...") return;
  const c = String(t).replace(/\([^)]*\)/g, "").replace(/\/[^\/]*\//g, "").trim();
  if (!c) return;
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech) {
    try {
      await window.Capacitor.Plugins.TextToSpeech.stop();
      await window.Capacitor.Plugins.TextToSpeech.speak({ text: c, lang: l, rate: 0.95 });
      return;
    } catch (e) {}
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(c);
    u.lang = l; u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }
}
window.speakText = speakText;

window.addEventListener("DOMContentLoaded", () => {
  document.body.insertAdjacentHTML("beforeend", `
    <div id="flM" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:9999;padding:42px 12px 12px;overflow:auto">
      <div style="background:#1e293b;color:#fff;max-width:520px;margin:0 auto;border-radius:14px;padding:14px">
        <div id="flEdBox" style="display:none;background:#0f172a;padding:10px;border-radius:10px;border:1px solid #38bdf8;margin-bottom:10px">
          <input id="edEn" placeholder="Engleză" style="width:100%;box-sizing:border-box;padding:8px;margin-bottom:6px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#fff">
          <input id="edRo" placeholder="Română" style="width:100%;box-sizing:border-box;padding:8px;margin-bottom:8px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#fff">
          <div style="display:flex;gap:6px">
            <button id="edSwap" style="background:#8b5cf6;color:#fff;border:none;border-radius:8px;padding:8px 10px;font-weight:bold">⇄ Inversează</button>
            <button id="edSave" style="flex:1;background:#10b981;color:#fff;border:none;border-radius:8px;padding:8px;font-weight:bold">Salvează</button>
            <button id="edCancel" style="background:#475569;color:#fff;border:none;border-radius:8px;padding:8px 10px">Anulează</button>
          </div>
        </div>
        <div style="position:relative;margin-bottom:8px">
          <input id="flS" placeholder="Caută (RO / EN)..." style="width:100%;box-sizing:border-box;padding:10px 36px 10px 10px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#fff">
          <button id="flClr" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:#475569;color:#fff;border:none;border-radius:50%;width:24px;height:24px">✕</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
          <b id="flC" style="font-size:12px;flex:1">Toată lista</b>
          <button id="flFixAll" style="background:#f59e0b;color:#000;border:none;border-radius:8px;padding:6px 10px;font-weight:bold;font-size:12px">✨ Repară</button>
          <button id="flX" style="background:#ef4444;color:#fff;border:none;border-radius:8px;padding:6px 12px;font-weight:bold;font-size:12px">Închide</button>
        </div>
        <div id="flB" style="max-height:64vh;overflow-y:auto"></div>
      </div>
    </div>
  `);

  const m = document.getElementById("flM"), s = document.getElementById("flS"), b = document.getElementById("flB"), cnt = document.getElementById("flC");
  const edBox = document.getElementById("flEdBox"), edEn = document.getElementById("edEn"), edRo = document.getElementById("edRo");
  let curEdit = null, showLimit = 200, curFiltered = [];

  const rowHtml = c => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 4px;border-bottom:1px solid #334155;gap:6px">
      <div style="flex:1"><b>${c.en}</b> <small style="color:#94a3b8">${c.phon || ""}</small><br><span style="color:#cbd5e1">${c.ro}</span></div>
      <button data-sw="${c.id}" style="background:#8b5cf6;color:#fff;border:none;border-radius:6px;padding:6px 8px">⇄</button>
      <button data-e="${c.id}" style="background:#3b82f6;color:#fff;border:none;border-radius:6px;padding:6px 8px">✏️</button>
      <button data-d="${c.id}" style="background:#dc2626;color:#fff;border:none;border-radius:6px;padding:6px 8px">🗑</button>
    </div>`;

  const draw = (reset = true) => {
    if (reset) { showLimit = 200; b.scrollTop = 0; }
    const q = normStr(s.value);
    curFiltered = (q ? cards.filter(c => normStr(c.en).includes(q) || normStr(c.ro).includes(q)) : cards).slice().sort((a, b) => (b.id || 0) - (a.id || 0));
    cnt.textContent = Math.min(curFiltered.length, showLimit) + " / " + curFiltered.length + " (Total: " + cards.length + ")";
    b.innerHTML = curFiltered.slice(0, showLimit).map(rowHtml).join("");
  };

  b.onscroll = () => {
    if (showLimit < curFiltered.length && b.scrollTop + b.clientHeight >= b.scrollHeight - 120) {
      const next = curFiltered.slice(showLimit, showLimit + 200);
      showLimit += 200;
      cnt.textContent = Math.min(curFiltered.length, showLimit) + " / " + curFiltered.length + " (Total: " + cards.length + ")";
      b.insertAdjacentHTML("beforeend", next.map(rowHtml).join(""));
    }
  };

  b.onclick = e => {
    const btn = e.target.closest("button"); if (!btn) return;
    const sw = btn.getAttribute("data-sw"), ed = btn.getAttribute("data-e"), dl = btn.getAttribute("data-d");
    if (sw) { const c = cards.find(x => String(x.id) === sw); if (!c) return; const tmp = c.en; c.en = c.ro; c.ro = tmp; saveDatabase(); renderCurrentCard(); draw(false); }
    if (ed) { const c = cards.find(x => String(x.id) === ed); if (!c) return; curEdit = c; edEn.value = c.en; edRo.value = c.ro; edBox.style.display = "block"; }
    if (dl) { const idx = cards.findIndex(x => String(x.id) === dl); if (idx !== -1 && confirm("Ștergi cuvântul?")) { cards.splice(idx, 1); if (typeof rebuildQueue === "function") rebuildQueue(); saveDatabase(); renderCurrentCard(); draw(false); } }
  };

  document.getElementById("flFixAll").onclick = async () => {
    const btn = document.getElementById("flFixAll");
    btn.textContent = "⏳ Verific...";
    let fixed = 0; const suspects = [];
    cards.forEach(c => {
      const enHasRo = /[ăâîșțĂÂÎȘȚ]/.test(c.en || ""), roHasRo = /[ăâîșțĂÂÎȘȚ]/.test(c.ro || "");
      if (enHasRo && !roHasRo) { const tmp = c.en; c.en = c.ro; c.ro = tmp; fixed++; }
      else if (!enHasRo && !roHasRo && !c.phon) suspects.push(c);
    });
    for (let i = 0; i < suspects.length; i += 8) {
      await Promise.all(suspects.slice(i, i + 8).map(async c => {
        try {
          const r = await fetch("https://googleapis.com" + encodeURIComponent(c.en.split(",")[0].trim()));
          if (r.ok) { const d = await r.json(); if (d && d[2] === "ro") { const tmp = c.en; c.en = c.ro; c.ro = tmp; fixed++; } }
        } catch (e) {}
      }));
    }
    btn.textContent = "✨ Repară";
    if (fixed > 0) { saveDatabase(); renderCurrentCard(); draw(); }
    alert(fixed > 0 ? "Reparate automat: " + fixed + " cuvinte!" : "Toate cuvintele sunt în limba corectă!");
  };

  document.getElementById("edSwap").onclick = () => { const t = edEn.value; edEn.value = edRo.value; edRo.value = t; };
  document.getElementById("edCancel").onclick = () => { edBox.style.display = "none"; curEdit = null; };
  document.getElementById("edSave").onclick = () => { if (!curEdit) return; curEdit.en = edEn.value.trim(); curEdit.ro = edRo.value.trim(); edBox.style.display = "none"; curEdit = null; saveDatabase(); renderCurrentCard(); draw(false); };
  document.getElementById("flX").onclick = () => { edBox.style.display = "none"; m.style.display = "none"; };
  document.getElementById("flClr").onclick = () => { s.value = ""; draw(); s.focus(); };
  s.oninput = () => draw(true);

  document.querySelectorAll("button").forEach(btn => {
    if (btn.textContent.includes("Descarcă lista")) {
      const ob = document.createElement("button");
      ob.textContent = "📋 Toată lista (Caută / Editează)";
      ob.className = btn.className;
      ob.style.cssText = btn.style.cssText + ";background:#0284c7;margin-bottom:8px;width:100%";
      ob.onclick = () => { m.style.display = "block"; draw(); };
      btn.parentNode.insertBefore(ob, btn);

      const nb = btn.cloneNode(true); nb.removeAttribute("onclick"); btn.replaceWith(nb);
      nb.onclick = () => {
        const lines = cards.map(c => c.phon ? c.en + " " + c.phon + " - " + c.ro : c.en + " - " + c.ro);
        const d = new Date(), fn = "flashcards_backup_" + String(d.getDate()).padStart(2, "0") + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + d.getFullYear() + ".txt";
        if (window.NativeDownloader) alert(window.NativeDownloader.saveToDownloads(fn, lines.join("\n")));
      };
    }
  });
});
    
