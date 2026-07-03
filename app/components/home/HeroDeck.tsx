"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Minimum time between two accepted slide changes (backstop against noisy
// double-triggers; deliberate flicks spaced further apart than this register).
const MIN_STEP_GAP = 260;
// After this quiet period with no wheel events, reset the momentum tracker.
const IDLE_MS = 140;
// Ignore wheel events below this magnitude (jitter / sub-pixel).
const MIN_DELTA = 4;
// A new flick shows up as a delta at least this much larger than the trailing
// value (a "spike"); inertia only ever decays, so it never crosses this.
const SPIKE_RATIO = 1.25;
// Once the delta drops to this fraction of the running peak, momentum is easing
// and we re-arm so the next spike (a new flick) can advance again.
const REARM_RATIO = 0.82;
// Minimum vertical travel (px) before a touch swipe counts as a slide change.
const SWIPE_THRESHOLD = 40;
// Class toggled on <html> to lock document scroll while the hero is pinned.
const LOCK_CLASS = "hero-locked";

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * Pins the hero to the viewport and moves between slides by transforming an
 * inner track (translate3d), so the document does not scroll during the hero.
 * A deliberate gesture at the last slide releases the lock so the page scrolls
 * natively to the footer; scrolling back to the top re-pins the hero.
 *
 * Distinguishes an intentional flick (a spike in wheel delta) from the macOS
 * inertia tail (a smooth decay), so one flick advances exactly one slide while
 * repeated flicks stay responsive even while inertia is still trailing. Honors
 * prefers-reduced-motion by disabling the pin entirely.
 */
export function HeroDeck({
  children,
  labels,
}: {
  children: React.ReactNode;
  labels: string[];
}) {
  const count = labels.length;

  const slidesRef = useRef<HTMLElement[]>([]);
  const reducedRef = useRef(false);
  const phaseRef = useRef<"hero" | "released">("hero");
  const indexRef = useRef(0);
  const lastStepRef = useRef(0);
  const lastAbsRef = useRef(0);
  const armedRef = useRef(true);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartRef = useRef<number | null>(null);

  const [index, setIndexState] = useState(0);
  const [phase, setPhaseState] = useState<"hero" | "released">("hero");
  const [reduced, setReduced] = useState(false);

  const lock = useCallback((locked: boolean) => {
    document.documentElement.classList.toggle(LOCK_CLASS, locked);
  }, []);

  const setIndex = useCallback((next: number) => {
    const clamped = clamp(next, 0, Math.max(0, slidesRef.current.length - 1));
    indexRef.current = clamped;
    setIndexState(clamped);
  }, []);

  const goTo = useCallback(
    (target: number) => {
      lastStepRef.current = performance.now();
      setIndex(target);
    },
    [setIndex],
  );

  const enterReleased = useCallback(() => {
    phaseRef.current = "released";
    setPhaseState("released");
    armedRef.current = false;
    lock(false);
  }, [lock]);

  const enterHero = useCallback(() => {
    phaseRef.current = "hero";
    setPhaseState("hero");
    // Absorb the tail of the gesture that re-pinned us.
    armedRef.current = false;
    lastStepRef.current = performance.now();
    lock(true);
  }, [lock]);

  useEffect(() => {
    slidesRef.current = Array.from(
      document.querySelectorAll<HTMLElement>("[data-hero-slide]"),
    );

    // The hero always mounts in the "hero" phase showing slide 0. Prevent the
    // browser from restoring a previous scroll position (e.g. the footer) and
    // then locking the page there, which would freeze it mid-page on reload.
    const prevRestoration = history.scrollRestoration;
    try {
      history.scrollRestoration = "manual";
    } catch {}
    window.scrollTo(0, 0);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyReduced = (value: boolean) => {
      reducedRef.current = value;
      setReduced(value);
      if (value) lock(false);
      else if (phaseRef.current === "hero") lock(true);
    };
    applyReduced(motionQuery.matches);
    const onMotionChange = (e: MediaQueryListEvent) => applyReduced(e.matches);
    motionQuery.addEventListener("change", onMotionChange);

    const canStep = () => performance.now() - lastStepRef.current >= MIN_STEP_GAP;

    const resetMomentum = () => {
      lastAbsRef.current = 0;
      armedRef.current = true;
    };

    const onWheel = (e: WheelEvent) => {
      if (reducedRef.current) return;

      if (phaseRef.current === "released") {
        // Re-pin only on a deliberate upward gesture at the very top.
        if (window.scrollY <= 0 && e.deltaY < 0 && canStep()) {
          const absd = Math.abs(e.deltaY);
          const isPush = lastAbsRef.current === 0 || absd >= lastAbsRef.current * SPIKE_RATIO;
          lastAbsRef.current = absd;
          if (isPush) {
            e.preventDefault();
            enterHero();
          }
        } else {
          lastAbsRef.current = Math.abs(e.deltaY);
        }
        return; // otherwise let the footer scroll natively
      }

      // Pinned: the document never scrolls here.
      e.preventDefault();

      const d = e.deltaY;
      const absd = Math.abs(d);

      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(resetMomentum, IDLE_MS);

      if (absd < MIN_DELTA) {
        lastAbsRef.current = absd;
        return;
      }

      // Momentum easing -> ready to accept the next flick.
      if (absd <= lastAbsRef.current * REARM_RATIO) armedRef.current = true;
      const isPush = lastAbsRef.current === 0 || absd >= lastAbsRef.current * SPIKE_RATIO;
      lastAbsRef.current = absd;

      if (!armedRef.current || !isPush || !canStep()) return;

      const dir = d > 0 ? 1 : -1;
      const idx = indexRef.current;
      armedRef.current = false;

      if (dir > 0 && idx >= count - 1) {
        enterReleased(); // tail flows into native footer scroll
        return;
      }
      if (dir < 0 && idx <= 0) return; // nothing above
      goTo(idx + dir);
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (reducedRef.current || touchStartRef.current === null) return;
      // Swipe up (delta > 0) advances; swipe down (< 0) goes back.
      const delta = touchStartRef.current - (e.touches[0]?.clientY ?? 0);

      if (phaseRef.current === "released") {
        if (window.scrollY <= 0 && delta < 0) {
          if (e.cancelable) e.preventDefault();
          enterHero();
        }
        return; // let the footer scroll natively
      }
      if (e.cancelable) e.preventDefault(); // block native rubber-banding
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (reducedRef.current || touchStartRef.current === null) return;
      const delta = touchStartRef.current - (e.changedTouches[0]?.clientY ?? 0);
      touchStartRef.current = null;
      if (phaseRef.current !== "hero") return;
      if (Math.abs(delta) < SWIPE_THRESHOLD || !canStep()) return;

      const dir = delta > 0 ? 1 : -1;
      const idx = indexRef.current;
      if (dir > 0 && idx >= count - 1) enterReleased();
      else if (dir < 0 && idx <= 0) return;
      else goTo(idx + dir);
    };

    const DOWN_KEYS = new Set(["ArrowDown", "PageDown", " ", "Spacebar"]);
    const UP_KEYS = new Set(["ArrowUp", "PageUp"]);

    const onKeyDown = (e: KeyboardEvent) => {
      if (reducedRef.current) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      if (phaseRef.current === "released") {
        if (window.scrollY <= 0 && UP_KEYS.has(e.key)) {
          e.preventDefault();
          enterHero();
        }
        return;
      }

      const idx = indexRef.current;
      if (DOWN_KEYS.has(e.key)) {
        if (idx >= count - 1) {
          enterReleased();
          return;
        }
        e.preventDefault();
        if (canStep()) goTo(idx + 1);
      } else if (UP_KEYS.has(e.key)) {
        e.preventDefault();
        if (idx > 0 && canStep()) goTo(idx - 1);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    if (!reducedRef.current) lock(true);

    return () => {
      motionQuery.removeEventListener("change", onMotionChange);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      lock(false);
      try {
        history.scrollRestoration = prevRestoration;
      } catch {}
    };
  }, [count, lock, goTo, enterHero, enterReleased]);

  const onDotClick = useCallback(
    (target: number) => {
      if (reducedRef.current) {
        slidesRef.current[target]?.scrollIntoView({ behavior: "auto" });
        return;
      }
      if (phaseRef.current === "released") enterHero();
      goTo(target);
    },
    [goTo, enterHero],
  );

  return (
    <div className="hero-viewport">
      <div
        className="hero-track"
        style={{ transform: `translate3d(0, ${-(index * 100)}dvh, 0)` }}
      >
        {children}
      </div>

      <nav
        aria-label="Slides"
        className={`fixed right-4 top-1/2 z-20 -translate-y-1/2 flex-col items-center gap-3 transition-opacity duration-300 sm:right-6 ${
          phase === "hero" && !reduced ? "flex opacity-100" : "pointer-events-none hidden opacity-0"
        }`}
      >
        {labels.map((label, i) => {
          const active = i === index;
          return (
            <button
              key={i}
              type="button"
              aria-label={`Go to slide ${i + 1}: ${label}`}
              aria-current={active ? "true" : undefined}
              onClick={() => onDotClick(i)}
              className="group grid h-5 w-5 cursor-pointer place-items-center"
            >
              <span
                className={`block rounded-full bg-white shadow-[0_0_4px_rgba(0,0,0,0.5)] transition-all duration-300 ${
                  active ? "h-5 w-1.5" : "h-1.5 w-1.5 opacity-70 group-hover:opacity-100"
                }`}
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
