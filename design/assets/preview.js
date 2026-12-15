/* global document, window, URLSearchParams, IntersectionObserver */
/* The hash paths mirror the sitemap so the review folder works over file://.
   Only short excerpts of linked destinations are included in this homepage review. */
(() => {
  "use strict";

  const main = document.querySelector("#home-view");
  const destination = document.querySelector("#destination");
  const title = document.querySelector("#destination-title");
  const copy = document.querySelector("#destination-copy");
  const returnHome = document.querySelector("#return-home");
  const homeSlot = document.querySelector("#home-form");
  const destinationSlot = document.querySelector("#destination-form");
  const callback = document.querySelector("#callback-preview");
  const menu = document.querySelector(".mobile-menu");
  const homeTitle = document.title;
  const evidence = document.querySelector("#evidence-title").parentElement;
  const consultationRoute = "#/request-a-consultation";
  const guideLink = '<a class="text-link forward" href="#/stem-cell-therapy">Read the stem cell therapy guide</a>';
  const consultationLink = '<a class="button forward" href="#/request-a-consultation">Request a consultation</a>';
  const destinations = {
    "#/stem-cell-therapy": {
      title: "Considering stem cell therapy for joint pain?",
      content: `<p>A search for help with a painful knee or shoulder can turn up very different claims. In a private-pay consultation, Dr. Ruchir Gupta can help you sort through what the research says about your condition and which other options are worth discussing.</p>
        <h2>What does the evidence say?</h2>
        <p>${evidence.querySelector("p").textContent}</p>
        ${evidence.querySelector(".sources").outerHTML}
        <h2>Three questions to bring to Dr. Gupta</h2>
        <ol><li>What evidence applies to the product and my diagnosis?</li><li>What risks should I weigh, and what is the FDA status for this use?</li><li>What other options do I have, and what might each cost?</li></ol>
        <p><a href="#/patient-guide">Prepare for your visit</a></p>
        ${consultationLink}`
    },
    "#/regenerative-medicine": {
      title: "What is regenerative medicine?",
      content: `<p>At Sonoran Pain and Wellness, the first step is to talk through your diagnosis, the things pain makes difficult, and the evidence behind the options you are considering.</p>
        <h2>What would you like to work on?</h2>
        <p><strong>Recover</strong> · Start with the activity that has become difficult.</p>
        <p><strong>Rebuild</strong> · Look more closely at a functional goal.</p>
        <p><strong>Rise</strong> · Discuss the activities you want to keep in your life over time.</p>
        ${guideLink}`
    },
    "#/dr-ruchir-gupta": {
      title: "Meet Dr. Ruchir Gupta",
      content: `<p>Dr. Ruchir Gupta leads regenerative medicine consultations at Sonoran Pain and Wellness in North Phoenix. His starting point is your experience of pain, what you’ve tried, and which parts of daily life you would like to make easier.</p>
        <h2>What matters to you belongs in the conversation</h2>
        <p>Tell Dr. Gupta what you want to do more comfortably, whether that’s taking the stairs or walking the back nine. You can bring questions about the treatments you have read about, what the evidence means for you, and how the alternatives compare.</p>
        ${consultationLink}`
    },
    "#/patient-guide": {
      title: "Prepare for your visit",
      content: `<p>A good place to start is one activity you would like to do more comfortably. Write it down alongside your questions. It gives you and Dr. Ruchir Gupta something concrete to discuss when you meet.</p>
        <h2>Bring a short list</h2>
        <ul><li>Which movements or activities have changed for you?</li><li>Which treatments have you tried, and what happened afterward?</li><li>What would you like to know about the evidence, risks, alternatives, or costs?</li></ul>
        <p>${guideLink}</p>${consultationLink}`
    },
    [consultationRoute]: {
      title: "Request a consultation",
      content: "<p>Leave your name and phone number. The Sonoran Pain and Wellness team will call to discuss availability and the fee for a private-pay consultation with Dr. Ruchir Gupta in North Phoenix.</p>"
    },
    "#/privacy": {
      title: "Privacy",
      content: "<p>The consultation form asks for your name and phone number so the practice can contact you about scheduling. Please save medical details and records for your visit.</p><h2>Practice privacy notice</h2><p>This design preview uses sample entries only. The practice will supply its notice for the live website.</p>"
    }
  };

  let homePosition;
  let privacyReturn = "#consultation";

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      if (main.hidden === false && destinations[link.hash]) {
        homePosition = { hash: window.location.hash, scroll: window.scrollY, trigger: link };
      }
      if (link.hash === "#/privacy") {
        privacyReturn = window.location.hash === consultationRoute ? consultationRoute : "#consultation";
      }
      if (link.classList.contains("brand")) homePosition = undefined;
    }
    if (menu.open && (link || !menu.contains(event.target))) menu.open = false;
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  document.addEventListener("focusin", (event) => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });

  function showLocation(initial = false) {
    const hash = window.location.hash;
    const page = destinations[hash];
    const wasPreview = !destination.hidden;
    // Ordinary in-page links already scroll and focus their targets natively.
    if (!page && !wasPreview) return;
    const slot = hash === consultationRoute ? destinationSlot : homeSlot;
    if (callback.parentElement !== slot) slot.append(callback);
    main.hidden = Boolean(page);
    destination.hidden = !page;
    menu.open = false;

    for (const link of document.querySelectorAll("header nav a")) {
      if (link.hash === hash) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }

    if (page) {
      document.title = page.title + " | Sonoran Pain and Wellness";
      title.textContent = page.title;
      copy.innerHTML = page.content;
      if (hash === "#/privacy") {
        const back = document.createElement("a");
        back.className = "text-link forward";
        back.href = privacyReturn;
        back.textContent = "Return to the consultation form";
        copy.append(back);
      }
      returnHome.href = homePosition?.hash || "#top";
      window.scrollTo(0, 0);
      if (!initial) title.focus({ preventScroll: true });
      return;
    }

    document.title = homeTitle;
    if (wasPreview && homePosition && (hash === homePosition.hash || hash === (homePosition.hash || "#top"))) {
      const trigger = homePosition.trigger;
      const focusTarget = trigger.getClientRects().length ? trigger : menu.querySelector("summary");
      focusTarget.focus({ preventScroll: true });
      window.scrollTo(0, homePosition.scroll);
    } else if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        if (!initial && target.hasAttribute("tabindex")) target.focus({ preventScroll: true });
      }
    }
  }

  window.addEventListener("hashchange", () => showLocation());
  showLocation(true);

  const indexLinks = Array.from(document.querySelectorAll(".page-index a"));
  if (indexLinks.length && "IntersectionObserver" in window) {
    const sections = indexLinks.map((link) => document.getElementById(link.hash.slice(1)));
    const observer = new IntersectionObserver(() => {
      if (main.hidden) return;
      const current = sections.filter((section) => section.getBoundingClientRect().top < window.innerHeight * .45).at(-1);
      for (const link of indexLinks) {
        if (current && link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    }, { rootMargin: "0px 0px -55% 0px" });
    sections.forEach((section) => observer.observe(section));
  }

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
    deliveryError.hidden = true;
    submit.textContent = "Sending your request…";
    status.textContent = submit.textContent;
    form.setAttribute("aria-busy", "true");

    // Local review simulation. Values stay in these two controls for this page visit.
    window.setTimeout(() => {
      sending = false;
      submit.disabled = false;
      form.removeAttribute("aria-busy");
      if (failNext) {
        failNext = false;
        deliveryError.hidden = false;
        status.textContent = "";
        submit.textContent = "Try again";
        if (form.getClientRects().length) submit.focus();
        return;
      }
      form.hidden = true;
      receipt.hidden = false;
      status.textContent = "Request received. This is a preview receipt.";
      if (receipt.getClientRects().length) document.querySelector("#receipt-title").focus();
    }, 650);
  });
})();
