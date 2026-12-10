import { useEffect, useState } from 'react';

export default function CountUp({ value, duration = 3000 }) {
  const [count, setCount] = useState(value);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    let start;

    function animate(timestamp) {
      start ??= timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      setCount(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = window.requestAnimationFrame(animate);
    }

    function finish() {
      if (!motionPreference.matches) return;
      window.cancelAnimationFrame(frame);
      setCount(value);
    }

    if (!motionPreference.matches && duration > 0) {
      setCount(0);
      frame = window.requestAnimationFrame(animate);
    } else {
      setCount(value);
    }

    motionPreference.addEventListener('change', finish);
    return () => {
      window.cancelAnimationFrame(frame);
      motionPreference.removeEventListener('change', finish);
    };
  }, [value, duration]);

  return (
    <>
      <span aria-hidden="true" className="inline-block min-w-[2ch] tabular-nums">
        {count}
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}
