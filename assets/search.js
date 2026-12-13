// Search page: loads search-index.json once and searches it in the browser.
// Matching ignores case, accents (ō = o) and curly vs straight quotes. Several words must all appear;
// "quoted words" must appear together.
(() => {
  const input = document.getElementById("search-input");
  const status = document.getElementById("search-status");
  const list = document.getElementById("search-results");
  if (!input) return;

  // Same length in and out, so positions in the folded text line up with the original.
  const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').toLowerCase();
  const foldKeep = (s) => [...s.normalize("NFC")].map((ch) => fold(ch)[0] || ch).join("");
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // The index is downloaded once (it can be several MB), starting as soon as the page opens, so a
  // search typed while it's still on its way waits for that one download instead of starting more.
  let loading = null;
  function load() {
    loading ??= (async () => {
      const res = await fetch("search-index.json");
      const text = await res.text();
      // A login page instead of the index: the site's sign-in has run out since this page was opened.
      if (res.redirected && !/search-index\.json/.test(res.url)) throw new Error("signed-out");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      let data;
      try { data = JSON.parse(text); } catch (e) { throw new Error(/<html/i.test(text) ? "signed-out" : "unreadable"); }
      return data.map((d) => {
        const body = String(d.x || "").normalize("NFC");
        return { ...d, text: body, folded: foldKeep(body), foldedTitle: foldKeep(d.t || "") };
      });
    })().catch((e) => { loading = null; throw e; }); // a failed download can be tried again
    return loading;
  }

  function showLoadError(e) {
    const signedOut = e.message === "signed-out" || e instanceof TypeError; // TypeError: the request itself failed
    status.innerHTML = (signedOut
      ? "Couldn't load the search index. If this page has been open a while, your sign-in may have run out: reload the page to sign in again."
      : `Couldn't load the search index (${esc(e.message)}).`) + ' <button type="button" class="btn btn-ghost search-retry">Try again</button>';
    status.querySelector(".search-retry").addEventListener("click", run);
  }

  const terms = (q) => {
    const out = [];
    q.replace(/"([^"]+)"|(\S+)/g, (_, phrase, word) => { out.push(fold(phrase || word)); });
    return out.filter((t) => t.length > 1 || /\d/.test(t));
  };

  function snippet(entry, term) {
    const at = entry.folded.indexOf(term);
    if (at < 0) return esc(entry.text.slice(0, 160)) + "…";
    const start = Math.max(0, entry.text.lastIndexOf("\n", at) + 1, at - 90);
    const end = Math.min(entry.text.length, at + term.length + 110);
    const before = entry.text.slice(start, at), hit = entry.text.slice(at, at + term.length), after = entry.text.slice(at + term.length, end);
    return `${start > 0 ? "…" : ""}${esc(before.replace(/\n/g, " "))}<mark>${esc(hit)}</mark>${esc(after.replace(/\n/g, " "))}${end < entry.text.length ? "…" : ""}`;
  }

  function count(hay, term) {
    let n = 0;
    for (let i = hay.indexOf(term); i >= 0; i = hay.indexOf(term, i + term.length)) n++;
    return n;
  }

  let timer;
  async function run() {
    const q = input.value.trim();
    history.replaceState(null, "", q ? `?q=${encodeURIComponent(q)}` : location.pathname);
    const ts = terms(q);
    if (!ts.length) { list.innerHTML = ""; status.textContent = ""; return; }
    let data;
    const waiting = setTimeout(() => { status.textContent = "Loading the search index…"; }, 120);
    const slow = setTimeout(() => { status.textContent = "Still loading the search index. It's large, so this can take a moment on a slow connection…"; }, 6000);
    try {
      data = await load();
    } catch (e) {
      if (input.value.trim() === q) showLoadError(e);
      return;
    } finally {
      clearTimeout(waiting);
      clearTimeout(slow);
    }
    if (input.value.trim() !== q) return; // a newer search is on its way
    const hits = [];
    for (const e of data) {
      if (!ts.every((t) => e.folded.includes(t) || e.foldedTitle.includes(t))) continue;
      const n = ts.reduce((sum, t) => sum + count(e.folded, t), 0);
      const titleHit = ts.some((t) => e.foldedTitle.includes(t));
      hits.push({ e, n, score: (titleHit ? 1000 : 0) + (e.k === "wiki" ? 10 : 0) + n });
    }
    // Spoiler shield: leave out pages of characters the reader hasn't met yet.
    let shielded = 0;
    if (window.spoilerShield) {
      for (let i = hits.length - 1; i >= 0; i--) {
        if (hits[i].e.a && !(await window.spoilerShield.met(hits[i].e.a))) { hits.splice(i, 1); shielded++; }
      }
      if (input.value.trim() !== q) return;
    }
    hits.sort((a, b) => b.score - a.score);
    status.textContent = (hits.length ? `${hits.length} ${hits.length === 1 ? "page" : "pages"}` : "Nothing found. Try fewer or different words.") +
      (shielded ? ` · ${shielded} hidden by the spoiler shield (characters you haven't met yet)` : "");
    const find = encodeURIComponent(q);
    list.innerHTML = hits
      .slice(0, 100)
      .map(({ e, n }) => `
        <li><a class="search-hit" href="${e.u}${e.k === "chapter" ? `#find=${find}` : ""}">
          <span class="search-hit-head"><span class="search-hit-label">${esc(e.l)}</span><span class="search-hit-count">${n} match${n === 1 ? "" : "es"}</span></span>
          <span class="search-hit-title">${esc(e.t)}</span>
          <span class="search-hit-snippet">${snippet(e, ts[0])}</span>
        </a></li>`)
      .join("");
  }

  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 150); });
  load().catch(() => {}); // start downloading now; a search shows the error if it failed
  const q = new URLSearchParams(location.search).get("q");
  if (q) { input.value = q; run(); }
})();
