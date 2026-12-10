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
      rail.scrollLeft = cycleWidth.current;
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
    const tick = (now) => {
      if (
        previous !== undefined &&
        !document.hidden &&
        now > manualUntil.current
      ) {
        position += Math.min(now - previous, 50) * 0.028;
        position = wrapCarouselPosition(position, cycleWidth.current);
        rail.scrollLeft = position;
      } else position = rail.scrollLeft;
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
    if (items.length >= 3)
      rail.scrollLeft = wrapCarouselPosition(
        rail.scrollLeft,
        cycleWidth.current,
      );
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
        if (rail && !focused && items.length >= 3 && cycleWidth.current > 0) {
          const next = wrapCarouselPosition(
            rail.scrollLeft,
            cycleWidth.current,
          );
          if (Math.abs(next - rail.scrollLeft) > 1) rail.scrollLeft = next;
        }
      },
    },
  };
}
