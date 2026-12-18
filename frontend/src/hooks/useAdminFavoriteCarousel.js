import { useEffect, useRef, useState } from 'react';

const preferenceKey = 'admin-favorites-autoplay';

export function wrapFavoritePosition(position, width) {
  return width > 0 ? ((position % width + width) % width) + width : position;
}

export function useAdminFavoriteCarousel(railRef, items, suspended) {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(preferenceKey) !== 'off'; } catch { return true; }
  });
  const [reducedMotion, setReducedMotion] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const cycle = useRef(0);
  const drag = useRef(null);
  const cooldown = useRef(0);
  const suppressClick = useRef(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || items.length < 3) { cycle.current = 0; return; }
    const measure = () => {
      cycle.current = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
      // The first render and the first Play action must begin at the real first card.
      rail.scrollLeft = 0;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [railRef, items, suspended]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || items.length < 3 || !enabled || reducedMotion || hovered || focused || dragging || suspended) return;
    let frame;
    let previous;
    let position = rail.scrollLeft;
    const tick = now => {
      if (previous !== undefined && !document.hidden && now > cooldown.current) {
        position += Math.min(now - previous, 40) * .025;
        if (cycle.current > 0 && position >= cycle.current * 2) position = cycle.current;
        rail.scrollLeft = position;
      } else position = rail.scrollLeft;
      previous = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [railRef, items, enabled, reducedMotion, hovered, focused, dragging, suspended]);

  function move(direction) {
    const rail = railRef.current;
    if (!rail) return;
    cooldown.current = performance.now() + 4000;
    // Keep manual navigation in the measured loop, but do not initialize the
    // rail at the middle clone (that made the first card appear clipped).
    if (items.length >= 3 && rail.scrollLeft >= cycle.current * 2) rail.scrollLeft = cycle.current;
    const card = rail.querySelector('article');
    rail.scrollBy({ left: direction * ((card?.offsetWidth || 320) + 20), behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  function toggle() {
    setEnabled(current => {
      try { localStorage.setItem(preferenceKey, current ? 'off' : 'on'); } catch { /* Optional storage. */ }
      return !current;
    });
  }

  const finishDrag = event => {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    drag.current = null;
    setDragging(false);
    cooldown.current = performance.now() + 4000;
  };

  return { enabled, reducedMotion, dragging, move, toggle, handlers: {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocusCapture: () => setFocused(true),
    onBlurCapture: event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); },
    onPointerDown: event => {
      suppressClick.current = false;
      if (event.button !== 0 || event.target.closest('button, a')) return;
      drag.current = { id: event.pointerId, x: event.clientX, left: event.currentTarget.scrollLeft };
      setDragging(true);
    },
    onPointerMove: event => {
      if (!drag.current || drag.current.id !== event.pointerId) return;
      const distance = event.clientX - drag.current.x;
      if (Math.abs(distance) > 6) {
        suppressClick.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.scrollLeft = drag.current.left - distance;
      }
    },
    onPointerUp: finishDrag,
    onPointerCancel: finishDrag,
    onClickCapture: event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; } },
    onWheel: () => { cooldown.current = performance.now() + 4000; },
    onScroll: event => {
      // Native/manual scrolling should not be normalized to the middle clone.
      // The animation loop performs the seamless reset only after two cycles.
      if (!focused && !drag.current && items.length >= 3 && event.currentTarget.scrollLeft >= cycle.current * 2) {
        event.currentTarget.scrollLeft = cycle.current;
      }
    },
    onKeyDown: event => {
      if (event.target !== event.currentTarget) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1); }
    },
  } };
}
