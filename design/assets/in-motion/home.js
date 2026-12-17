/* global document, window, URLSearchParams */
(() => {
  "use strict";

  const menu = document.querySelector(".menu");
  const menuToggle = menu.querySelector("summary");

  function closeOutsideMenu(event) {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  }

  document.addEventListener("click", closeOutsideMenu);
  document.addEventListener("focusin", closeOutsideMenu);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menuToggle.focus();
    }
  });

  // Use the sticky navigation to show the current reading position.
  const header = document.querySelector(".masthead");
  const nav = [...document.querySelectorAll(".desktop-nav a")];
  if ("IntersectionObserver" in window) {
    const fixed = new window.IntersectionObserver(([entry]) => {
      header.classList.toggle("floating", !entry.isIntersecting);
    });
    fixed.observe(document.querySelector(".eyebrow"));

    const current = new window.IntersectionObserver((entries) => {
      for (const entry of entries) {
        const link = nav.find((anchor) => anchor.hash === "#" + entry.target.id);
        if (entry.isIntersecting) {
          nav.forEach((item) => item.removeAttribute("aria-current"));
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      }
    }, { rootMargin: "-18% 0px -63% 0px" });
    nav.forEach((link) => current.observe(document.querySelector(link.hash)));

    const entrance = new window.IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("arrived");
        observer.unobserve(entry.target);
      }
    }, { threshold: .12 });
    document.querySelectorAll(".cell-figure, .paths h2, .discussion, .request-inner h2").forEach((el) => entrance.observe(el));
  }

  // The private-pay and privacy links open their answers on arrival.
  function revealAnswer(hash) {
    if (hash !== "#fees" && hash !== "#privacy") return;
    const answer = document.getElementById(hash.slice(1));
    answer.open = true;
    answer.querySelector("summary").focus({ preventScroll: true });
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    menu.open = false;
    revealAnswer(link.hash);
  });
  window.addEventListener("hashchange", () => revealAnswer(window.location.hash));
  revealAnswer(window.location.hash);

  // Each marker is a disclosure. The questions never travel into the form.
  const targets = document.querySelector(".targets");
  const joints = [...targets.querySelectorAll("button")];
  targets.hidden = false;

  function selectJoint(active) {
    joints.forEach((button) => {
      const id = button.getAttribute("aria-controls");
      const show = button === active;
      button.setAttribute("aria-expanded", String(show));
      document.getElementById(id).hidden = !show;
      if (show) {
        button.setAttribute("aria-describedby", id);
        const question = document.getElementById(id);
        question.scrollIntoView({ block: "nearest", inline: "nearest" });
      } else button.removeAttribute("aria-describedby");
    });
  }
  for (const joint of joints) {
    joint.addEventListener("click", () => {
      selectJoint(joint.getAttribute("aria-expanded") === "true" ? null : joint);
    });
  }

  function dismissQuestion(event) {
    if (!targets.contains(event.target)) selectJoint(null);
  }
  document.addEventListener("click", dismissQuestion);
  document.addEventListener("focusin", dismissQuestion);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") selectJoint(null);
  });

  // Short bursts of light follow the printed filaments. No continuous render loop.
  const canvas = document.querySelector(".fibers");
  function setupFibers() {
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let context, tracks;
    const paths = [
      [[356,244, 430,210, 396,133, 580,173], [580,173, 633,183, 653,122, 742,140]],
      [[365,519, 510,519, 479,406, 578,396], [578,396, 647,397, 658,315, 742,343]],
      [[127,543, 79,390, 248,518, 365,519], [365,519, 470,519, 453,417, 555,432]]
    ];
    const buildTracks = () => paths.map((curves) => curves.flatMap((c) =>
      Array.from({length: 180}, (_, i) => {
        const t = i / 180, u = 1 - t;
        const at = (d) => u**3*c[d] + 3*u*u*t*c[d+2] + 3*u*t*t*c[d+4] + t**3*c[d+6];
        return [at(0),at(1)];
      })
    ));
    let frame;
    function stop() {
      if (!context) return;
      window.cancelAnimationFrame(frame);
      context.clearRect(0,0,740,592);
    }
    function illuminate(first) {
      if (!motion.matches || document.hidden) return;
      context ??= canvas.getContext("2d");
      if (!context) return;
      tracks ??= buildTracks();
      stop();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const {clientWidth, clientHeight} = canvas;
      canvas.width = Math.round(clientWidth * dpr);
      canvas.height = Math.round(clientHeight * dpr);
      context.scale(canvas.width / 740, canvas.height / 592);
      const start = window.performance.now();
      let lastDraw = 0;
      const particles = Array.from({length: clientWidth < 540 ? 95 : 175}, (_, i) => ({
        line: first ?? i % 3,
        delay: 950 * Math.random() + (first == null ? (i % 3) * 375 : 0),
        speed: 1000 + 760 * Math.random(),
        y: (Math.random() - .5) * 30,
        size: .55 + Math.random() * 1.12,
        color: i % 3 ? "#e71b2b" : "#ffffff"
      }));
      function draw(now) {
        if (now - lastDraw < 22) {
          frame = window.requestAnimationFrame(draw);
          return;
        }
        lastDraw = now;
        context.clearRect(0,0,740,592);
        let done = true;
        for (const dot of particles) {
          const t = (now - start - dot.delay) / dot.speed;
          if (t >= 1) continue;
          done = false;
          if (t <= 0) continue;
          const track = tracks[dot.line];
          const [x,y] = track[Math.floor(t * track.length)];
          const spread = Math.sin(t * Math.PI);
          context.globalAlpha = spread * .88;
          context.fillStyle = dot.color;
          context.beginPath();
          context.arc(x, y + dot.y * (.24 + spread), dot.size, 0, 2*Math.PI);
          context.fill();
        }
        if (!done) frame = window.requestAnimationFrame(draw);
      }
      frame = window.requestAnimationFrame(draw);
    }
    motion.addEventListener("change", stop);
    document.addEventListener("visibilitychange", stop);
    joints.forEach((joint, index) => {
      joint.addEventListener("pointerenter", () => illuminate(index));
      joint.addEventListener("focus", () => {
        if (joint.matches(":focus-visible")) illuminate(index);
      });
    });
    const runner = document.querySelector(".study img");
    if ("IntersectionObserver" in window) {
      const view = new window.IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) stop();
      });
      view.observe(canvas);
    }
    function startStudy() {
      if (runner.getBoundingClientRect().bottom > 0) illuminate();
    }
    // Touchscreens animate on selection so the first paint stays inexpensive.
    if (!motion.matches || !window.matchMedia("(hover: hover)").matches) return;
    const queueStudy = () => window.requestAnimationFrame(startStudy);
    if (runner.complete) queueStudy();
    else runner.addEventListener("load", queueStudy, { once: true });
  }

  setupFibers();

  const figure = document.querySelector(".cell-figure");
  const lens = figure.querySelector("button");
  lens.hidden = false;
  lens.addEventListener("click", () => {
    const active = figure.classList.toggle("magnified");
    lens.setAttribute("aria-pressed", String(active));
    figure.style.removeProperty("--x");
    figure.style.removeProperty("--y");
  });
  lens.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && figure.classList.contains("magnified")) lens.click();
  });
  figure.addEventListener("pointermove", (event) => {
    if (!figure.classList.contains("magnified") || event.pointerType !== "mouse") return;
    const bounds = figure.getBoundingClientRect();
    figure.style.setProperty("--x", (20 + 60 * (event.clientX - bounds.left) / bounds.width) + "%");
    figure.style.setProperty("--y", (20 + 60 * (event.clientY - bounds.top) / bounds.height) + "%");
  });

  // All three pathways remain readable in the absence of JavaScript.
  const switcher = document.querySelector(".switcher");
  const tabs = [...switcher.querySelectorAll("button")];
  const scenes = document.querySelectorAll(".scene");
  function showPath(selected) {
    tabs.forEach((tab, index) => {
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      const current = index === selected;
      tab.tabIndex = current ? 0 : -1;
      tab.setAttribute("aria-selected", String(current));
      panel.hidden = !current;
      scenes[index].classList.toggle("selected", current);
    });
  }
  tabs.forEach((tab,index) => {
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    tab.addEventListener("click", () => showPath(index));
    tab.addEventListener("keydown", (event) => {
      const destination = {
        Home: 0, End: tabs.length - 1,
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length
      }[event.key];
      if (destination === undefined) return;
      event.preventDefault();
      showPath(destination);
      tabs[destination].focus();
    });
  });
  showPath(0);
  switcher.hidden = false;

  // Match the existing callback mockups, including the optional ?demo=retry simulation.
  const form = document.querySelector("#callback-form");
  const name = document.querySelector("#full-name");
  const phone = document.querySelector("#phone");
  const submit = document.querySelector("#send-request");
  const status = document.querySelector("#form-status");
  const deliveryError = document.querySelector("#delivery-error");
  const receipt = document.querySelector("#receipt");
  let failNext = new URLSearchParams(window.location.search).get("demo") === "retry";
  let sending = false;
  submit.disabled = false;

  function phoneMessage(value) {
    const raw = value.trim();
    if (!raw) return "Enter a phone number where we can reach you.";
    const digits = raw.replace(/\D/g, "");
    const minimum = raw.startsWith("+") ? 7 : 10;
    if (!/^\+?[\d\s().-]+$/.test(raw) || digits.length < minimum || digits.length > 15) {
      return "Check the number, including the area code or country code.";
    }
    return "";
  }

  function setError(input, message) {
    const error = document.getElementById(input.getAttribute("aria-describedby"));
    error.textContent = message;
    error.hidden = !message;
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  function validate(input) {
    const message = input === name ? (name.value.trim() ? "" : "Enter your name.") : phoneMessage(phone.value);
    setError(input, message);
    return !message;
  }

  for (const input of [name, phone]) {
    input.addEventListener("input", () => {
      if (input.hasAttribute("aria-invalid")) validate(input);
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (sending || form.hidden) return;
    const invalid = [name, phone].filter((input) => !validate(input));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    sending = true;
    submit.disabled = true;
    name.readOnly = phone.readOnly = true;
    deliveryError.hidden = true;
    submit.textContent = "Sending your request…";
    status.textContent = submit.textContent;
    form.setAttribute("aria-busy", "true");

    // Local review simulation. Values stay in these two controls for this page visit.
    window.setTimeout(() => {
      sending = false;
      submit.disabled = false;
      name.readOnly = phone.readOnly = false;
      form.removeAttribute("aria-busy");
      if (failNext) {
        failNext = false;
        deliveryError.hidden = false;
        status.textContent = "";
        submit.textContent = "Try again";
        submit.focus();
        return;
      }
      form.hidden = true;
      receipt.hidden = false;
      status.textContent = "Request received. This is a preview receipt.";
      document.querySelector("#receipt-title").focus();
    }, 650);
  });
})();
