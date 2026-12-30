/** NextSafar Global Search — NS-FIX-v1 (delegation-based, injection-safe) */
(function () {
  "use strict";
  var IN = "#nextsafar-global-search", BOX = "#nextsafar-search-results";
  var timer = null, ctrl = null, cache = {};
  function cfg() {
    var c = window.nextsafarSearch || {}, a = window.nextsafarAdmin || {};
    return { url: c.ajaxUrl || a.ajaxUrl || window.ajaxurl, nonce: c.nonce || a.dashboardNonce };
  }
  function box() { return document.querySelector(BOX); }
  function esc(t) { var d = document.createElement("div"); d.textContent = t == null ? "" : String(t); return d.innerHTML; }
  function show(html) { var b = box(); if (b) { b.innerHTML = html; b.style.display = "block"; } }
  function hide() { var b = box(); if (b) b.style.display = "none"; }
  var ICONS = { post:"📝", page:"📄", hotel:"🏨", destination:"🗺️", restaurant:"🍽️", airport:"✈️",
    hospital:"🏥", visa:"🛂", travelguide:"📖", travelnews:"📰", tour:"🧳", ship:"🚢", train:"🚆",
    attachment:"🖼️", term:"▧", category:"▧", user:"👤" };
  function render(items) {
    if (!items || !items.length) return show('<div class="search-results-empty">نتیجه‌ای یافت نشد</div>');
    var h = '<div class="search-results-header">نتایج جستجو</div>';
    items.forEach(function (it) {
      h += '<a href="' + esc(it.url) + '" class="search-result-item"><div class="search-result-icon">' +
(ICONS[it.type] || "📋") + '</div><div class="search-result-content"><strong>' +
        esc(it.title) + '</strong><small>' + esc(it.type_label || it.type) + '</small></div></a>';
    });
    show(h);
  }
  function run(q) {
    if (cache[q]) return render(cache[q]);
    var c = cfg();
    if (!c.url || !c.nonce) return show('<div class="search-results-empty">پیکربندی جستجو ناقص است</div>');
    show('<div class="search-results-empty">در حال جستجو...</div>');
    if (ctrl) ctrl.abort();
    ctrl = new AbortController();
    var fd = new FormData();
    fd.append("action", "nextsafar_global_search"); fd.append("nonce", c.nonce); fd.append("query", q);
    fetch(c.url, { method: "POST", body: fd, credentials: "same-origin", signal: ctrl.signal })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.success) throw new Error("fail");
        cache[q] = j.data.results || []; render(cache[q]);
      })
      .catch(function (e) { if (e.name !== "AbortError") show('<div class="search-results-empty">خطا در جستجو</div>'); });
  }
  document.addEventListener("input", function (e) {
    if (!e.target || !e.target.matches || !e.target.matches(IN)) return;
    var q = e.target.value.trim(); clearTimeout(timer);
    if (q.length < 2) return hide();
    timer = setTimeout(function () { run(q); }, 300);
  });
  document.addEventListener("focusin", function (e) {
    if (e.target.matches && e.target.matches(IN) && e.target.value.trim().length >= 2) run(e.target.value.trim());
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".topbar-search")) hide(); });
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
      var i = document.querySelector(IN); if (i) { e.preventDefault(); i.focus(); i.select(); }
    }
    if (e.key === "Escape") hide();
  });
})();
