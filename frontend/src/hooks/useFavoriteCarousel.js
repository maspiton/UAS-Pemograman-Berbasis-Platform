import { useEffect, useRef, useState } from "react";

const preferenceKey = "student-favorites-autoscroll";

export function wrapCarouselPosition(position, length) {
  if (length <= 0) return position;
  return (((position % length) + length) % length) + length;
}

export function useFavoriteCarousel(railRef, items, suspended) {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(preferenceKey) !== "off";
    } catch {
      return true;
    }
  });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const manualUntil = useRef(0);
  const lastAutoScrollLeft = useRef(null);
  const cycleWidth = useRef(0);
  const paused =
    !enabled || reducedMotion || hovered || focused || touching || suspended;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || items.length < 3) return undefined;
    const measure = () => {
      const start = rail.children[0];
      const repeat = rail.children[items.length];
      cycleWidth.current =
        repeat && start ? repeat.offsetLeft - start.offsetLeft : 0;
      lastAutoScrollLeft.current = 0;
      rail.scrollLeft = 0;
      manualUntil.current = 0;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [railRef, items, suspended]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || paused || items.length < 3) return undefined;
    let frame;
    let previous;
    let position = rail.scrollLeft;
    let wasPlaying = false;
    const tick = (now) => {
      const playing = !document.hidden && now > manualUntil.current;
      if (playing && !wasPlaying) position = rail.scrollLeft;
      if (playing && previous !== undefined) {
        position += Math.min(now - previous, 50) * 0.045;
        if (cycleWidth.current > 0 && position >= cycleWidth.current * 2) {
          position = cycleWidth.current;
        }
        lastAutoScrollLeft.current = position;
        rail.scrollLeft = position;
      } else if (!playing) {
        position = rail.scrollLeft;
      }
      wasPlaying = playing;
      previous = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [railRef, paused, items]);

  function move(direction) {
    const rail = railRef.current;
    if (!rail) return;
    manualUntil.current = performance.now() + 4000;
    const maxScroll = rail.scrollWidth - rail.clientWidth;
    if (direction < 0 && rail.scrollLeft <= 1) {
      lastAutoScrollLeft.current = null;
      rail.scrollTo({ left: maxScroll, behavior: reducedMotion ? "auto" : "smooth" });
      return;
    }
    if (direction > 0 && rail.scrollLeft >= maxScroll - 1) {
      lastAutoScrollLeft.current = null;
      rail.scrollTo({ left: 0, behavior: reducedMotion ? "auto" : "smooth" });
      return;
    }
    const step = rail.children[1]
      ? rail.children[1].offsetLeft - rail.children[0].offsetLeft
      : rail.clientWidth;
    rail.scrollBy({
      left: direction * step,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  function toggle() {
    setEnabled((value) => {
      if (!value) manualUntil.current = 0;
      try {
        localStorage.setItem(preferenceKey, value ? "off" : "on");
      } catch {
        /* Storage is optional. */
      }
      return !value;
    });
  }

  return {
    enabled,
    reducedMotion,
    move,
    toggle,
    handlers: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocusCapture: () => setFocused(true),
      onBlurCapture: (event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      },
      onTouchStart: () => setTouching(true),
      onTouchEnd: () => {
        manualUntil.current = performance.now() + 4000;
        setTouching(false);
      },
      onTouchCancel: () => setTouching(false),
      onWheel: () => {
        manualUntil.current = performance.now() + 4000;
      },
      onScroll: () => {
        const rail = railRef.current;
        const autoPosition = lastAutoScrollLeft.current;
        if (rail && autoPosition !== null && Math.abs(rail.scrollLeft - autoPosition) <= 2) {
          lastAutoScrollLeft.current = null;
          return;
        }
        lastAutoScrollLeft.current = null;
        manualUntil.current = performance.now() + 4000;
      },
    },
  };
}
