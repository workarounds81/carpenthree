/* Projects page: grid + filters, project view (projects.html#<slug>), full-screen photo viewer. */
(function () {
  const P = window.PROJECTS || [];
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const grid = $("#project-grid"), filters = $("#project-filters");
  if (!grid) return;

  /* ---------- Grid + filters ---------- */
  const order = ["HDB", "Condominium", "Landed", "Commercial"];
  const cats = ["All", ...order.filter((c) => P.some((p) => p.category === c))];
  let cat = "All";
  const meta = (p) => [p.unitType, p.location].filter(Boolean).join(" · ");

  function drawGrid() {
    filters.innerHTML = cats.map((c) =>
      `<button class="chip ${c === cat ? "active" : ""}" role="tab" aria-selected="${c === cat}" data-cat="${c}">${c}</button>`).join("");
    const list = P.filter((p) => cat === "All" || p.category === cat);
    grid.innerHTML = list.map((p) => `
      <a class="project-card" href="#${p.slug}" data-slug="${p.slug}">
        <div class="pc-img"><img src="${p.cover}" alt="${esc(p.title)}" width="720" height="540" loading="lazy" decoding="async"></div>
        <div class="pc-body">
          <span class="pc-cat">${esc(p.category)}</span>
          <h3>${esc(p.title)}</h3>
          ${meta(p) ? `<p class="pc-meta">${esc(meta(p))}</p>` : ""}
          <p class="pc-items">${p.items.slice(0, 3).map(esc).join(" · ")}</p>
          <span class="pc-link">View ${p.photos.length} photos <span aria-hidden="true">&rarr;</span></span>
        </div>
      </a>`).join("");
  }
  filters.addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) { cat = b.dataset.cat; drawGrid(); } });
  drawGrid();

  /* ---------- Project view ---------- */
  const view = $("#project-view"), scroller = view.querySelector(".pv-scroll");
  let current = null, lastFocus = null;

  function openProject(slug) {
    const i = P.findIndex((p) => p.slug === slug); if (i < 0) return closeProject(false);
    const p = P[i]; current = p;
    $("#pv-eyebrow").textContent = [p.category, meta(p)].filter(Boolean).join(" · ");
    $("#pv-title").textContent = p.title;
    $("#pv-summary").textContent = p.summary;
    $("#pv-items").innerHTML = p.items.map((t) => `<li>${esc(t)}</li>`).join("");
    $("#pv-gallery").innerHTML = p.photos.map((ph, n) => `
      <button class="pv-photo" data-n="${n}" style="aspect-ratio:${ph.w}/${ph.h}" aria-label="Open photo ${n + 1} of ${p.photos.length}">
        <img src="${ph.src}" alt="${esc(p.title)}, photo ${n + 1}" width="${ph.w}" height="${ph.h}" loading="lazy" decoding="async">
      </button>`).join("");
    const prev = P[(i - 1 + P.length) % P.length], next = P[(i + 1) % P.length];
    $("#pv-nav").innerHTML = `
      <a href="#${prev.slug}" class="pv-adj"><span>&larr; Previous project</span><strong>${esc(prev.title)}</strong></a>
      <a href="#${next.slug}" class="pv-adj pv-adj-next"><span>Next project &rarr;</span><strong>${esc(next.title)}</strong></a>`;
    if (view.hidden) lastFocus = document.activeElement;
    view.hidden = false; document.body.classList.add("pv-open");
    scroller.scrollTop = 0; view.querySelector(".pv-back").focus({ preventScroll: true });
    document.title = `${p.title} | Carpenthree Projects`;
  }
  function closeProject(updateHash = true) {
    if (view.hidden) return;
    view.hidden = true; document.body.classList.remove("pv-open"); current = null;
    document.title = "Projects | Carpenthree Bespoke Carpentry Singapore";
    if (updateHash && location.hash) history.pushState("", "", location.pathname + location.search);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  const route = () => { const slug = decodeURIComponent(location.hash.slice(1)); slug ? openProject(slug) : closeProject(false); };
  window.addEventListener("hashchange", route);
  view.addEventListener("click", (e) => {
    if (e.target.closest("[data-pv-close]")) closeProject();
    const ph = e.target.closest(".pv-photo"); if (ph) openLightbox(+ph.dataset.n);
  });
  route();

  /* ---------- Lightbox ---------- */
  const lb = $("#lightbox"), img = $("#lb-img"), count = $("#lb-count");
  let n = 0;
  function show(k) {
    const ph = current.photos; n = (k + ph.length) % ph.length;
    img.src = ph[n].src; img.alt = `${current.title}, photo ${n + 1}`;
    count.textContent = `${n + 1} / ${ph.length}`;
    [ph[(n + 1) % ph.length], ph[(n - 1 + ph.length) % ph.length]].forEach((x) => { new Image().src = x.src; }); // preload neighbours
  }
  function openLightbox(k) { lb.hidden = false; show(k); lb.querySelector(".lb-close").focus({ preventScroll: true }); }
  function closeLightbox() { lb.hidden = true; img.removeAttribute("src"); }
  lb.addEventListener("click", (e) => {
    if (e.target.closest("[data-lb-prev]")) return show(n - 1);
    if (e.target.closest("[data-lb-next]")) return show(n + 1);
    if (e.target.closest("[data-lb-close]") || e.target === lb) closeLightbox();
  });
  let x0 = null;
  lb.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(n + (dx < 0 ? 1 : -1)); x0 = null; });
  document.addEventListener("keydown", (e) => {
    if (!lb.hidden) { if (e.key === "ArrowRight") show(n + 1); else if (e.key === "ArrowLeft") show(n - 1); else if (e.key === "Escape") closeLightbox(); return; }
    if (!view.hidden && e.key === "Escape") closeProject();
  });
})();
