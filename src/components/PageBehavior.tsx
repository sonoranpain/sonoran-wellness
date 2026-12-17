"use client";

import { useEffect, useRef } from "react";
import type { ServicePath, PagePath } from "@/components/FirstLightPage";
import { en } from "@/i18n/en";

function navigation(root: HTMLElement, service: boolean, signal: AbortSignal) {
  const header = root.querySelector<HTMLElement>(".site-header")!;
  const menu = header.querySelector("details")!;
  menu.addEventListener("focusout", event => {
    if (event.relatedTarget instanceof Node && !menu.contains(event.relatedTarget)) menu.open = false;
  }, { signal });
  window.matchMedia("(max-width: 70rem)").addEventListener("change", () => { menu.open = false; }, { signal });
  document.addEventListener("click", event => {
    if (event.target instanceof Element && (!menu.contains(event.target) || event.target.closest("a"))) menu.open = false;
  }, { signal });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary")?.focus();
    }
  }, { signal });

  if (header.classList.contains("is-compact")) return;
  if (service) {
    const bar = root.querySelector<HTMLElement>(".page-bar")!;
    const links = Array.from(bar.querySelectorAll("nav a")) as HTMLAnchorElement[];
    const sections = links.map(link => root.querySelector(link.hash)!);
    const consultation = root.querySelector("#consultation")!;
    function mark() {
      const line = window.innerHeight * 0.4;
      const current = window.scrollY < 40 || consultation.getBoundingClientRect().top <= line
        ? -1 : sections.filter(section => section.getBoundingClientRect().top <= line).length - 1;
      bar.classList.toggle("is-stuck", bar.getBoundingClientRect().top <= 0);
      links.forEach((link, i) => {
        if (i === current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    mark();
    window.addEventListener("scroll", mark, { signal, passive: true });
    window.addEventListener("resize", mark, { signal });
    return;
  }

  let lastY = window.scrollY;
  function placeHeader() {
    const y = window.scrollY;
    const top = y < 40;
    if (Math.abs(y - lastY) > 6 || top) {
      header.classList.toggle("is-away", !top && y > lastY && !menu.open && !header.contains(document.activeElement));
      lastY = y;
    }
    if (top) header.classList.remove("is-bar");
    else if (!header.classList.contains("is-away")) header.classList.add("is-bar");
  }
  placeHeader();
  window.addEventListener("scroll", placeHeader, { signal, passive: true });
  header.addEventListener("focusin", () => { header.classList.remove("is-away"); placeHeader(); }, { signal });
}

const pageScenes = {
  "/": { id: "scene", load: () => import("@/components/scenes/scene") },
  "/stem-cell-therapy": { id: "cells", load: () => import("@/components/scenes/divide") },
  "/regenerative-medicine": { id: "knee", load: () => import("@/components/scenes/knee") },
};

async function illustrations(root: HTMLElement, service: ServicePath | undefined, signal: AbortSignal, reduced: boolean) {
  function addCanvas(host: string, id: string) {
    const canvas = document.createElement("canvas");
    canvas.id = id;
    canvas.setAttribute("aria-hidden", "true");
    root.querySelector(host)!.append(canvas);
    signal.addEventListener("abort", () => canvas.remove(), { once: true });
    return canvas;
  }

  if (!service) {
    const motion = await import("@/components/scenes/motion");
    if (signal.aborted) return;
    const figure = addCanvas(".study", "motion");
    figure.removeAttribute("aria-hidden");
    figure.setAttribute("role", "img");
    const selected = root.querySelector<HTMLElement>("[data-activity][aria-pressed=true]");
    figure.setAttribute("aria-label", selected?.dataset.label ?? en.home.activities[0].description);
    motion.start(root, signal);
  }
  if (reduced) return;
  const animation = pageScenes[service ?? "/"];
  const scene = await animation.load();
  if (signal.aborted) return;
  addCanvas(service ? ".intro" : ".scene-frame", animation.id);
  scene.start(root, signal);
}

export function PageBehavior({ path }: { path: PagePath }) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = marker.current!.closest<HTMLElement>(".first-light")!;
    const lifecycle = new AbortController();
    const signal = lifecycle.signal;
    navigation(root, path === "/stem-cell-therapy" || path === "/regenerative-medicine", signal);
    const arrivals = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        arrivals.unobserve(entry.target);
      }
    });
    root.querySelectorAll("[data-arrive], [data-lines]").forEach(node => arrivals.observe(node));
    root.classList.add("js");
    return () => {
      lifecycle.abort();
      arrivals.disconnect();
      root.classList.remove("js");
    };
  }, [path]);

  useEffect(() => {
    if (path !== "/" && path !== "/stem-cell-therapy" && path !== "/regenerative-medicine") return;
    const service = path === "/" ? undefined : path;
    const root = marker.current!.closest<HTMLElement>(".first-light")!;
    const lifecycle = new AbortController();
    const signal = lifecycle.signal;
    const pause = root.querySelector<HTMLButtonElement>("#pause-motion")!;
    const label = pause.querySelector("span")!;
    pause.addEventListener("click", () => {
      const paused = pause.classList.toggle("is-paused");
      label.textContent = paused ? en.play : en.pause;
      root.dispatchEvent(new CustomEvent("motion:toggle", { detail: { paused } }));
    }, { signal });

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let graphics: AbortController;
    function start() {
      graphics?.abort();
      graphics = new AbortController();
      pause.classList.remove("is-paused");
      label.textContent = en.pause;
      void illustrations(root, service, graphics.signal, preference.matches).catch(() => {
        root.classList.remove("live-scene");
        root.querySelector(".intro")?.classList.remove("is-live");
      });
    }
    start();
    preference.addEventListener("change", start, { signal });
    return () => {
      lifecycle.abort();
      graphics.abort();
    };
  }, [path]);
  return <span ref={marker} hidden />;
}
