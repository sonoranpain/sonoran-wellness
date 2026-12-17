/* global window, document, ResizeObserver, IntersectionObserver */
export function displayDensity() {
  return Math.min(window.devicePixelRatio || 1, 2);
}

export function observeSize(canvas, resize, signal) {
  const observer = new ResizeObserver(resize);
  try { observer.observe(canvas, { box: "device-pixel-content-box" }); }
  catch { observer.observe(canvas); }
  window.addEventListener("resize", resize, { signal });
  signal.addEventListener("abort", () => observer.disconnect(), { once: true });
}

// Keep the foreground at display density. Large allocations use the prerendered artwork.
export function sizeScene(canvas, gl) {
  const ratio = displayDensity();
  const width = Math.round(canvas.clientWidth * ratio), height = Math.round(canvas.clientHeight * ratio);
  if (!width || !height || width * height > 12000000) return 0;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return gl.drawingBufferWidth === width && gl.drawingBufferHeight === height ? ratio : 0;
}

export function framePacer() {
  let interval = 1000 / 30, late = 0;
  return elapsed => {
    if (elapsed && elapsed < interval - 1) return "wait";
    late = elapsed > interval * 1.8 ? late + 1 : Math.max(0, late - 1);
    if (late >= 8) {
      if (interval >= 1000 / 15) return "still";
      interval = 1000 / 15;
      late = 0;
    }
    return "draw";
  };
}

export function runServiceScene(canvas, gl, signal, advance, draw) {
  const intro = canvas.closest(".intro");
  const pace = framePacer();
  let ratio = 1, frame = 0, last = 0, paused = false, visible = true, stopped = false;

  function stop() {
    stopped = true;
    window.cancelAnimationFrame(frame);
    intro.classList.remove("is-live", "is-drawn");
  }
  function showStill() {
    stop();
    if (!gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  function resize() {
    if (stopped) return;
    ratio = sizeScene(canvas, gl);
    if (ratio) draw(ratio);
    else showStill();
  }
  function run() {
    if (!stopped && !paused && visible && !document.hidden && !frame) frame = window.requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    if (paused || stopped || !visible || document.hidden) { last = 0; return; }
    const elapsed = last ? now - last : 0;
    const decision = pace(elapsed);
    if (decision === "still") { showStill(); return; }
    if (decision === "draw") {
      advance(Math.min(elapsed || 16, 100) / 1000);
      last = now;
      draw(ratio);
    }
    run();
  }

  resize();
  if (stopped) return;
  intro.classList.add("is-live");
  observeSize(canvas, resize, signal);
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; last = 0; run(); });
  visibility.observe(canvas);
  document.addEventListener("visibilitychange", () => { last = 0; run(); }, { signal });
  canvas.addEventListener("webglcontextlost", stop, { signal });
  intro.closest(".first-light").addEventListener("motion:toggle", event => { paused = event.detail.paused; last = 0; run(); }, { signal });
  signal.addEventListener("abort", () => { visibility.disconnect(); showStill(); }, { once: true });
  run();
}
