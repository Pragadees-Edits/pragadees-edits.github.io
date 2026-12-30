(function () {
  "use strict";
  var works = window.PM_WORKS, cats = window.PM_CATS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hoverable = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var byId = {}, order = [];
  works.forEach(function (w) { byId[w.id] = w; order.push(w.id); w.cuts.forEach(function (c) { byId[c.id] = w; }); });
  var catLabel = {}; cats.forEach(function (c) { catLabel[c.id] = c.label; });

  function fmt(s) { s = Math.round(s); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // Nav background on scroll
  var nav = $("#nav");
  function onScroll() { nav.classList.toggle("solid", scrollY > 40); }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // Filters
  var filters = $("#filters");
  cats.forEach(function (c, i) {
    var n = c.id === "all" ? works.length : works.filter(function (w) { return w.cat === c.id; }).length;
    var b = el("button", "chip", esc(c.label) + " <b>" + n + "</b>");
    b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", i === 0 ? "true" : "false"); b.dataset.cat = c.id;
    b.addEventListener("click", function () { setFilter(c.id); });
    filters.appendChild(b);
  });

  // Cards
  var grid = $("#grid");
  var wideSet = { "sea-road-to-calicut": 1, "uruthi": 1, "winter-showcase": 1, "monsoon-road": 1, "every-shadow": 1, "palm-residences": 1 };
  works.forEach(function (w) {
    var c0 = w.cuts[0], vert = c0.ratio === "9:16";
    var total = w.cuts.reduce(function (a, c) { return a + c.dur; }, 0);
    var card = el("div", "card" + (wideSet[w.id] ? " wide" : "") + (w === works[works.length - 1] ? " end" : ""));
    card.setAttribute("role", "button"); card.tabIndex = 0; card.dataset.id = w.id; card.dataset.cat = w.cat;
    card.setAttribute("aria-label", "Play " + w.title + ", " + w.style);
    var badges = '<span class="badge">' + esc(catLabel[w.cat]) + "</span>";
    var seen = {}; w.cuts.forEach(function (c) { if (seen[c.ratio]) return; seen[c.ratio] = 1; badges += '<span class="badge">' + esc(c.ratio) + "</span>"; });
    badges += '<span class="badge">' + fmt(total) + "</span>";
    card.innerHTML =
      '<div class="tilt"><div class="media' + (vert ? " vert" : "") + '" style="--poster:url(/posters/' + c0.id + '.webp)">' +
      '<img src="/posters/' + c0.id + '.webp" alt="" loading="lazy" decoding="async">' +
      '<video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></div>' +
      '<div class="glare"></div><div class="badges">' + badges + "</div>" +
      '<div class="info"><div><span class="num">' + w.n + "</span><h3>" + esc(w.title) + '</h3><span class="st">' + esc(w.style) + "</span></div>" +
      '<span class="play" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 1.5v13L14 8z" fill="currentColor"/></svg></span></div></div>';
    card.addEventListener("click", function () { open(w.id); });
    card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(w.id); } });
    grid.appendChild(card);
    var v = $("video", card), started = false;
    function play() {
      if (reduced) return;
      if (!started) { v.src = "/media/" + c0.id + "-preview.mp4"; started = true; }
      var p = v.play(); if (p && p.then) p.then(function () { card.classList.add("playing"); }).catch(function () {});
    }
    function stop() { if (started) { v.pause(); } card.classList.remove("playing"); }
    card._play = play; card._stop = stop;
    if (hoverable) {
      card.addEventListener("mouseenter", play);
      card.addEventListener("mouseleave", function () { stop(); var t = $(".tilt", card); t.style.transform = ""; });
      card.addEventListener("mousemove", function (e) {
        if (reduced) return;
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        var t = $(".tilt", card);
        t.style.transform = "rotateX(" + ((0.5 - y) * 9).toFixed(2) + "deg) rotateY(" + ((x - 0.5) * 11).toFixed(2) + "deg) translateZ(10px)";
        t.style.setProperty("--gx", (x * 100).toFixed(1) + "%"); t.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      });
    }
  });

  // Reveal cards as they enter, staggered
  var cards = Array.prototype.slice.call(grid.children);
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (ents) {
      var k = 0;
      ents.forEach(function (en) {
        if (en.isIntersecting) { var c = en.target; setTimeout(function () { c.classList.add("in"); }, (k++) * 90); io.unobserve(c); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    cards.forEach(function (c) { io.observe(c); });
  } else cards.forEach(function (c) { c.classList.add("in"); });

  // On touch screens, play the preview of the card most in view
  if (!hoverable && "IntersectionObserver" in window && !reduced) {
    var ratios = new Map(), current = null;
    var io2 = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { ratios.set(en.target, en.intersectionRatio); });
      var best = null, br = 0.6;
      ratios.forEach(function (r, c) { if (r > br && !c.classList.contains("hide")) { best = c; br = r; } });
      if (best !== current) { if (current) current._stop(); current = best; if (best) best._play(); }
    }, { threshold: [0, 0.6, 0.8, 1] });
    cards.forEach(function (c) { io2.observe(c); });
  }

  function setFilter(id) {
    Array.prototype.forEach.call(filters.children, function (b) { b.setAttribute("aria-selected", b.dataset.cat === id ? "true" : "false"); });
    cards.forEach(function (c, i) {
      var show = id === "all" || c.dataset.cat === id;
      if (show) {
        var was = c.classList.contains("hide");
        c.classList.remove("hide");
        if (was && !reduced) { c.classList.remove("in"); void c.offsetWidth; setTimeout(function () { c.classList.add("in"); }, 40 * (i % 6)); }
      } else { c.classList.add("hide"); c._stop(); }
    });
  }

  // Styles marquee and list
  var styles = works.map(function (w) { return w.style; });
  ["#track1", "#track2"].forEach(function (sel, k) {
    var t = $(sel), list = k ? styles.slice().reverse() : styles, html = "";
    for (var r = 0; r < 2; r++) list.forEach(function (s) { html += "<span>" + esc(s) + "</span>"; });
    t.innerHTML = html;
  });
  var sl = $("#styleList");
  works.forEach(function (w) {
    var li = el("li", null, "<span>" + w.n + '</span><button type="button">' + esc(w.style) + "</button>");
    $("button", li).addEventListener("click", function () { open(w.id); });
    sl.appendChild(li);
  });

  // Credits
  var cr = $("#credits");
  works.forEach(function (w) {
    if (w.credit) cr.appendChild(el("li", null, "<b>" + esc(w.title) + "</b> · " + esc(w.credit)));
  });
  cr.appendChild(el("li", null, "<b>Licence links</b> · CC BY 4.0: creativecommons.org/licenses/by/4.0"));

  // Count-up stats
  var statEls = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && !reduced) {
    var io3 = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        var b = en.target, n = +b.dataset.count, t0 = performance.now();
        (function step(t) { var p = Math.min(1, (t - t0) / 1200); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
        io3.unobserve(b);
      });
    }, { threshold: 0.6 });
    statEls.forEach(function (b) { b.textContent = "0"; io3.observe(b); });
  }

  // Player
  var player = $("#player"), video = $("#video"), screen = $("#screen"), lastFocus = null, curWork = null;
  function setCut(w, c) {
    var vert = c.ratio === "9:16";
    screen.classList.toggle("vert", vert);
    video.poster = "/posters/" + c.id + ".webp";
    video.src = "/media/" + c.id + ".mp4";
    var p = video.play(); if (p && p.catch) p.catch(function () {});
    Array.prototype.forEach.call($("#pCuts").children, function (b) { b.setAttribute("aria-selected", b.dataset.id === c.id ? "true" : "false"); });
    if (location.hash !== "#" + c.id) history.replaceState(null, "", "#" + c.id);
  }
  function open(id) {
    var w = byId[id]; if (!w) return;
    var cut = w.cuts.filter(function (c) { return c.id === id; })[0] || w.cuts[0];
    curWork = w;
    if (player.hidden) { lastFocus = document.activeElement; }
    $("#pNum").textContent = w.n + " / " + String(works.length).padStart(2, "0") + " · " + catLabel[w.cat];
    $("#pTitle").textContent = w.title;
    $("#pStyle").textContent = w.style;
    $("#pText").textContent = w.text;
    $("#pMade").textContent = w.made;
    $("#pCredit").textContent = w.credit || "";
    var cutsBox = $("#pCuts"); cutsBox.innerHTML = "";
    if (w.cuts.length > 1) w.cuts.forEach(function (c) {
      var b = el("button", null, esc(c.label) + " · " + esc(c.ratio)); b.type = "button"; b.dataset.id = c.id; b.setAttribute("role", "tab");
      b.addEventListener("click", function () { setCut(w, c); });
      cutsBox.appendChild(b);
    });
    player.hidden = false; document.body.classList.add("locked");
    requestAnimationFrame(function () { player.classList.add("open"); });
    setCut(w, cut);
    $(".close", player).focus({ preventScroll: true });
  }
  function close() {
    player.classList.remove("open");
    video.pause();
    setTimeout(function () { player.hidden = true; video.removeAttribute("src"); video.load(); }, 350);
    document.body.classList.remove("locked");
    history.replaceState(null, "", location.pathname);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function step(d) { var i = order.indexOf(curWork.id); open(order[(i + d + order.length) % order.length]); }
  player.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) close(); });
  $("#prev").addEventListener("click", function () { step(-1); });
  $("#next").addEventListener("click", function () { step(1); });
  video.addEventListener("ended", function () { if (curWork) step(1); });
  addEventListener("keydown", function (e) {
    if (player.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight" && e.target.tagName !== "VIDEO") step(1);
    else if (e.key === "ArrowLeft" && e.target.tagName !== "VIDEO") step(-1);
    else if (e.key === "Tab") {
      var f = player.querySelectorAll("button, video, [href]"), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  $("#playReel").addEventListener("click", function () { open(order[Math.floor(Math.random() * order.length)]); });
  window.PMOpen = open;
  if (location.hash.length > 1 && byId[location.hash.slice(1)]) open(location.hash.slice(1));
})();
