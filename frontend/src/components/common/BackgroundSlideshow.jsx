import { useEffect, useState } from "react";

const SLIDES = [
  "/images/fst/campus-1.jpeg",
  "/images/fst/campus-2.jpeg",
  "/images/fst/campus-3.jpeg",
  "/images/fst/campus-4.jpeg",
  "/images/fst/campus-5.jpeg",
];

export default function BackgroundSlideshow({
  interval = 5000,
  veilClassName = "bg-surface/78",
}) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % SLIDES.length);
    }, interval);
    return () => window.clearInterval(timer);
  }, [interval]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-3xl max-[760px]:rounded-b-3xl"
    >
      {SLIDES.map((src, index) => (
        <img
          key={src}
          src={src}
          alt=""
          decoding="async"
          className={`absolute inset-0 size-full object-cover transition-opacity duration-[1200ms] ease-in-out ${
            index === active ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div className={`absolute inset-0 ${veilClassName}`} />
    </div>
  );
}
