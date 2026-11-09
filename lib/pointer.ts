"use client";

/**
 * One shared pointer tracker: position in px and normalized device coords,
 * plus a smoothed speed the HUD, cursor and Cortex all read. You are the signal.
 */
export const pointer = {
  x: -9999,
  y: -9999,
  ndcX: 0,
  ndcY: 0,
  /** smoothed speed in px per frame */
  speed: 0,
  active: false,
  isTouch: false,
  tapAt: 0,
};

let started = false;
let lastX = 0;
let lastY = 0;
let rawSpeed = 0;

export function startPointer() {
  if (started || typeof window === "undefined") return;
  started = true;

  const move = (e: PointerEvent) => {
    pointer.isTouch = e.pointerType === "touch";
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.ndcX = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
    if (!pointer.active) {
      lastX = e.clientX;
      lastY = e.clientY;
    }
    pointer.active = true;
  };
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener(
    "pointerdown",
    (e) => {
      move(e);
      if (e.pointerType === "touch") pointer.tapAt = performance.now();
    },
    { passive: true },
  );
  const release = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") pointer.active = false;
  };
  window.addEventListener("pointerup", release, { passive: true });
  window.addEventListener("pointercancel", release, { passive: true });
  document.addEventListener("pointerleave", () => (pointer.active = false));
  window.addEventListener("blur", () => (pointer.active = false));

  const tick = () => {
    const dx = pointer.x - lastX;
    const dy = pointer.y - lastY;
    lastX = pointer.x;
    lastY = pointer.y;
    rawSpeed = pointer.active ? Math.min(Math.hypot(dx, dy), 120) : 0;
    pointer.speed += (rawSpeed - pointer.speed) * 0.2;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
