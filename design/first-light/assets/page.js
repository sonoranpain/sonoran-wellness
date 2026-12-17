/* global document, window, URLSearchParams, CustomEvent */
/* Header, pathway drawings, links to pages that come later, and the callback form.
   The form is a local simulation. Nothing typed into it leaves the page. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);

  /* ---------- Header: rests in the corner notch, hides going down, returns going up ---------- */

  const header = $(".site-header");
  const menu = $(".mobile-menu");
  let lastY = window.scrollY;
  function placeHeader() {
    const y = window.scrollY;
    const top = y < 40;
    if (Math.abs(y - lastY) > 6 || top) {
      header.classList.toggle("is-away", !top && y > lastY && !menu.open && !header.contains(document.activeElement));
      lastY = y;
    }
    // Take the bar form on the way back in, so leaving the top never flashes it.
    if (top) header.classList.remove("is-bar");
    else if (!header.classList.contains("is-away")) header.classList.add("is-bar");
  }
  // Service pages keep the header in the page, so it never moves there.
  if (!header.hasAttribute("data-static")) {
    window.addEventListener("scroll", placeHeader, { passive: true });
    header.addEventListener("focusin", () => header.classList.remove("is-away"));
    placeHeader();
  }

  document.addEventListener("click", (e) => {
    if (menu.open && (e.target.closest(".mobile-menu a") || !menu.contains(e.target))) menu.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
  });

  /* ---------- Pages planned for later sessions ---------- */

  const note = $("#page-note");
  let noteTimer;
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-page]");
    if (!link) return;
    e.preventDefault();
    note.textContent = `The ${link.dataset.page} page comes in a later review.`;
    note.classList.add("is-shown");
    window.clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => note.classList.remove("is-shown"), 4500);
  });

  /* ---------- Pause control for the opening scene ---------- */

  const pause = $("#pause-motion");
  let paused = false;
  pause?.addEventListener("click", () => {
    paused = !paused;
    pause.querySelector("span").textContent = paused ? "Play motion" : "Pause motion";
    pause.classList.toggle("is-paused", paused);
    window.dispatchEvent(new CustomEvent("motion:toggle", { detail: { paused } }));
  });

  /* ---------- Pathway drawings: one repeated line per motif, like the motion study above ---------- */

  const mix = (a, b, t) => a + (b - a) * t;
  const motifs = {
    // a seedling opening
    recover(k) {
      const a = mix(8, 92, k), side = [];
      for (const d of [-1, 1]) {
        const reach = d < 0 ? 104 : 126, tip = d < 0 ? 62 : 26;
        side.push(`M160 176 C160 ${mix(150, 118, k)} ${160 + d * a * 0.5} ${mix(132, d < 0 ? 46 : 10, k)} ${160 + d * reach} ${tip}`);
      }
      return side.join(" ");
    },
    // strata
    rebuild(k) {
      const y = mix(40, 138, k), w = 118 - 8 * Math.sin(k * 9), h = 34;
      return `M${160 - w} ${y} L160 ${y - h} L${160 + w} ${y} L160 ${y + h} Z`;
    },
    // a ridge lifting out of the plain
    rise(k) {
      const pts = [[14, 0], [56, 26], [82, 20], [132, 92], [152, 78], [192, 138], [222, 88], [244, 96], [306, 0]];
      return pts.map(([x, h], i) => `${i ? "L" : "M"}${x} ${174 - h * (0.06 + 1.02 * k) - 2 * k}`).join(" ");
    }
  };
  for (const svg of document.querySelectorAll("[data-motif]")) {
    const n = 15;
    for (let i = 0; i < n; i++) {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const k = i / (n - 1);
      p.setAttribute("d", motifs[svg.dataset.motif](k));
      p.style.setProperty("--k", k.toFixed(3));
      p.style.setProperty("--i", i);
      svg.append(p);
    }
  }

  /* ---------- Sections settle in once ---------- */

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Number the rows and columns that follow one another, for their stagger.
  for (const set of document.querySelectorAll('[data-arrive="rules"], [data-arrive="group"]')) {
    Array.from(set.children).forEach((child, i) => child.style.setProperty("--n", i));
  }

  // Raise a heading into place one line at a time, then put the original text back so it can rewrap.
  function raise(el, delay = 0) {
    el.classList.add("is-in");
    if (calm || !el.animate) return;
    const original = Array.from(el.childNodes, (n) => n.cloneNode(true));
    const words = [];
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType !== 3) continue;
      const parts = node.textContent.split(/([ \n]+)/).map((part) => {
        if (!part.trim()) return document.createTextNode(part);
        const word = document.createElement("span"), inner = document.createElement("span");
        word.className = "word";
        inner.textContent = part;
        word.append(inner);
        words.push(word);
        return word;
      });
      node.replaceWith(...parts);
    }
    let line = -1, top = null;
    const moves = words.map((word) => {
      if (top === null || Math.abs(word.offsetTop - top) > 4) { line++; top = word.offsetTop; }
      return word.firstChild.animate(
        [{ transform: "translateY(112%) rotate(2.5deg)" }, { transform: "none" }],
        { duration: 1200, delay: delay + line * 110, easing: "cubic-bezier(.16, 1, .3, 1)", fill: "backwards" }
      ).finished;
    });
    Promise.all(moves).then(() => el.replaceChildren(...original), () => el.replaceChildren(...original));
  }
  function arrive(el) {
    if (el.hasAttribute("data-lines")) raise(el); else el.classList.add("is-in");
  }

  const title = $("#hero-title");
  const fonts = !title ? null : document.fonts ? document.fonts.load('460 1em "Mona Sans"') : Promise.resolve();
  if (title) Promise.race([fonts, new Promise((done) => window.setTimeout(done, 700))]).then(() => raise(title, 120), () => raise(title));

  const arrivals = Array.from(document.querySelectorAll("[data-arrive], [data-lines]")).filter((el) => el !== title);
  if ("IntersectionObserver" in window) {
    const seen = new window.IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { arrive(e.target); seen.unobserve(e.target); }
    }, { rootMargin: "0px 0px -11% 0px" });
    arrivals.forEach((el) => seen.observe(el));
  } else arrivals.forEach((el) => el.classList.add("is-in"));

  /* ---------- Callback form ---------- */

  const form = $("#callback-form");
  const name = $("#full-name");
  const phone = $("#phone");
  const submit = $("#send-request");
  const status = $("#form-status");
  const failure = $("#delivery-error");
  const receipt = $("#receipt");
  let failNext = new URLSearchParams(window.location.search).get("demo") === "retry";
  let sending = false;

  const checks = new Map([
    [name, (v) => (v.trim() ? "" : "Enter your name.")],
    [phone, (v) => {
      const raw = v.trim();
      if (!raw) return "Enter a phone number where we can reach you.";
      const digits = raw.replace(/\D/g, "").length;
      const ok = /^\+?[\d\s().-]+$/.test(raw) && digits >= (raw.startsWith("+") ? 7 : 10) && digits <= 15;
      return ok ? "" : "Check the number, including the area code or country code.";
    }]
  ]);
  function check(input) {
    const message = checks.get(input)(input.value);
    const slot = document.getElementById(input.getAttribute("aria-describedby"));
    slot.textContent = message;
    slot.hidden = !message;
    if (message) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    return !message;
  }
  for (const input of checks.keys()) {
    input.addEventListener("input", () => { if (input.hasAttribute("aria-invalid")) check(input); });
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (sending) return;
    const invalid = [...checks.keys()].filter((input) => !check(input));
    if (invalid.length) { invalid[0].focus(); return; }
    sending = true;
    failure.hidden = true;
    submit.setAttribute("aria-disabled", "true");
    submit.textContent = "Sending your request…";
    status.textContent = "Sending your request…";
    window.setTimeout(() => {
      sending = false;
      submit.removeAttribute("aria-disabled");
      if (failNext) {
        failNext = false;
        failure.hidden = false;
        status.textContent = "";
        submit.textContent = "Try again";
        return;
      }
      form.hidden = true;
      receipt.hidden = false;
      status.textContent = "Request received.";
      $("#receipt-title").focus();
    }, 900);
  });
})();
