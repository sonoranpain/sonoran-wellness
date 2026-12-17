/* global document, window */
/* The page bar: marks the section being read, and offers the consultation button once the opening has gone. */
(() => {
  "use strict";
  const bar = document.querySelector(".page-bar");
  if (!bar) return;
  const links = Array.from(bar.querySelectorAll("nav a"));
  const sections = links.map((a) => document.querySelector(a.hash));

  function mark() {
    bar.classList.toggle("is-stuck", bar.getBoundingClientRect().top <= 0);
    const line = window.innerHeight * 0.4;
    let current = -1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) current = i; });
    if (window.scrollY < 40) current = -1;
    // The last section has passed once the form takes over.
    if (document.querySelector("#consultation").getBoundingClientRect().top <= line) current = -1;
    links.forEach((a, i) => { if (i === current) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  }
  window.addEventListener("scroll", mark, { passive: true });
  window.addEventListener("resize", mark);
  mark();
})();
