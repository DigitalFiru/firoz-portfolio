(() => {
  "use strict";
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cards = $$(".case-card"), modal = $("#case-dialog"), body = $("#case-detail");
  let platform = "all", limit = 9, active = -1, oldHash = "", lastFocus = null, toastTimer = 0;
  const nav = $("#navigation"), toggleMenu = $("#menu-toggle");
  let theme = null;
  try { theme = localStorage.getItem("firoz-portfolio-v2-theme"); } catch (_) {}
  function setTheme(light) {
    document.body.classList.toggle("light", light);
    $("#theme-toggle").setAttribute("aria-pressed", String(light));
    $("#theme-toggle").setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    $(".theme-icon").textContent = light ? "☾" : "☀";
    document.querySelector('meta[name="theme-color"]').setAttribute("content", light ? "#f4f5eb" : "#111513");
  }
  setTheme(theme === "light");
  $("#theme-toggle").addEventListener("click", () => {
    const isLight = !document.body.classList.contains("light");
    setTheme(isLight);
    try { localStorage.setItem("firoz-portfolio-v2-theme", isLight ? "light" : "dark"); } catch (_) {}
  });
  toggleMenu.addEventListener("click", () => {
    const opened = nav.classList.toggle("open");
    toggleMenu.setAttribute("aria-expanded", String(opened));
  });
  $$("#navigation a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("open"); toggleMenu.setAttribute("aria-expanded", "false");
  }));
  // Case-explorer state. Search never excludes matching results behind pagination.
  function applyFilters(reset = false) {
    if (reset) limit = 9;
    const q = $("#case-search").value.trim().toLowerCase();
    const industry = $("#industry-filter").value;
    const eligible = cards.filter(card =>
      (platform === "all" || card.dataset.platform === platform) &&
      (industry === "all" || card.dataset.industry === industry) &&
      (!q || (card.dataset.search + " " + card.textContent.toLowerCase()).includes(q))
    );
    const visible = eligible.slice(0, limit);
    const shown = new Set(visible);
    cards.forEach(card => {
      card.hidden = !shown.has(card);
      if (!card.hidden && (!motionObserver || reduced)) card.classList.add("visible");
    });
    $("#results-count").textContent = eligible.length
      ? "Showing " + visible.length + " of " + eligible.length + " case studies"
      : "0 matching case studies";
    $("#empty-state").hidden = eligible.length !== 0;
    $("#load-more").hidden = visible.length >= eligible.length;
  }
  $$(".filter").forEach(button => button.addEventListener("click", () => {
    platform = button.dataset.filter;
    $$(".filter").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    applyFilters(true);
  }));
  $("#case-search").addEventListener("input", () => applyFilters(true));
  $("#industry-filter").addEventListener("change", () => applyFilters(true));
  $("#load-more").addEventListener("click", () => { limit += 9; applyFilters(); });
  $("#clear-filters").addEventListener("click", () => {
    $("#case-search").value = ""; $("#industry-filter").value = "all";
    $(".filter[data-filter='all']").click(); $("#case-search").focus();
  });
  // Evidence viewer includes original assets, keyboard-friendly controls and shareable case links.
  function displayCase(index) {
    if (index < 0 || index >= cards.length) return;
    active = index;
    const id = cards[index].dataset.case, t = $("#case-template-" + id);
    body.replaceChildren(t.content.cloneNode(true));
    $("#modal-position").textContent = "CASE STUDY " + id + " / " + String(cards.length).padStart(2, "0");
    $("#prev-case").disabled = index === 0;
    $("#next-case").disabled = index === cards.length - 1;
    modal.scrollTop = 0;
    try { history.replaceState(null, "", "#case-" + id); } catch (_) {}
  }
  function openCase(id) {
    const ix = cards.findIndex(c => c.dataset.case === String(id).padStart(2, "0"));
    if (ix < 0) return;
    if (!modal.open) {
      lastFocus = document.activeElement;
      oldHash = /^#case-\d+$/.test(location.hash) ? "#work" : location.hash;
      modal.showModal();
      document.body.style.overflow = "hidden";
    }
    displayCase(ix);
    $("#close-case").focus({preventScroll:true});
  }
  $$("[data-open-case]").forEach(b => b.addEventListener("click", () => openCase(b.dataset.openCase)));
  $("#close-case").addEventListener("click", () => modal.close());
  modal.addEventListener("click", e => { if (e.target !== modal) return; const r = modal.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close(); });
  modal.addEventListener("close", () => {
    document.body.style.overflow = "";
    try { history.replaceState(null, "", oldHash || location.pathname + location.search); } catch (_) {}
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus({preventScroll:true});
  });
  $("#prev-case").addEventListener("click", () => displayCase(active - 1));
  $("#next-case").addEventListener("click", () => displayCase(active + 1));
  modal.addEventListener("keydown", e => {
    if (e.target.matches("input,textarea,select")) return;
    if (e.key === "ArrowLeft") displayCase(active - 1);
    if (e.key === "ArrowRight") displayCase(active + 1);
  });
  function showToast(text) {
    const t = $("#toast"); t.textContent = text; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }
  $("#copy-case-link").addEventListener("click", async () => {
    const url = location.href;
    try {
      if (!navigator.clipboard) throw Error("clipboard unavailable");
      await navigator.clipboard.writeText(url); showToast("Case link copied.");
    } catch (_) {
      const field = document.createElement("input"); field.value = url; field.setAttribute("readonly",""); Object.assign(field.style,{position:"fixed",left:"-1000px"});
      modal.appendChild(field); field.select(); const success = document.execCommand("copy"); field.remove(); showToast(success ? "Case link copied." : "Copy the case link from your address bar.");
      $("#copy-case-link").focus();
    }
  });
  const caseHash = /^#case-(\d+)$/.exec(location.hash);
  if (caseHash) openCase(caseHash[1]);

  // Motion is progressive and respects reduced-motion. Without JS, all content stays visible.
  let motionObserver = null;
  const fmt = (n, digits) => n.toLocaleString("en-US", {minimumFractionDigits: digits, maximumFractionDigits: digits});
  function animateNumber(el) {
    const end = Number(el.dataset.count), digits = Number(el.dataset.decimals || "0");
    if (!Number.isFinite(end) || reduced) return;
    const duration = 1050, start = performance.now();
    function step(now) {
      const p = Math.min((now - start) / duration, 1), ease = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(end * ease, digits);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(end, digits);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window && !reduced) {
    document.documentElement.classList.add("motion");
    motionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        motionObserver.unobserve(entry.target);
      });
    }, {threshold:0.07, rootMargin:"0px 0px -15px 0px"});
    $$(".reveal").forEach(node => motionObserver.observe(node));
    const numberObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) {animateNumber(entry.target); numberObserver.unobserve(entry.target);} });
    }, {threshold:0.25});
    $$("[data-count]").forEach(n => numberObserver.observe(n));
  }
  // Scroll progress and the active section update in one animation frame, keeping scrolling smooth.
  let queued = false;
  const navLinks = $$("#navigation a"), sections = navLinks.map(a => $(a.getAttribute("href"))).filter(Boolean);
  function syncScroll() {
    const top = window.scrollY, span = document.documentElement.scrollHeight - innerHeight;
    $("#scroll-progress").style.width = (span > 0 ? Math.min(100, top / span * 100) : 0) + "%";
    let current = null;
    sections.forEach(s => {if (s.getBoundingClientRect().top <= 145) current = s.id;});
    navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + current));
    queued = false;
  }
  window.addEventListener("scroll", () => { if (!queued) {queued = true; requestAnimationFrame(syncScroll);} }, {passive:true});
  window.addEventListener("resize", () => { if (!queued) {queued = true; requestAnimationFrame(syncScroll);} });
  syncScroll();
  if (!reduced && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
    const visual = $("#hero-visual");
    visual.addEventListener("pointermove", e => {
      const r = visual.getBoundingClientRect(), x = (e.clientX - r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      visual.style.transform = "perspective(1100px) rotateX(" + (-y*4).toFixed(2) + "deg) rotateY(" + (x*4).toFixed(2) + "deg)";
    });
    visual.addEventListener("pointerleave", () => visual.style.transform = "");
  }
  applyFilters();
})();
