export const FST_LOGO_SRC = "/images/fst/logo-fst.jpeg";

export default function FstLogo({ className = "size-[46px]", decorative = true }) {
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-accent ${className}`}
    >
      <img
        src={FST_LOGO_SRC}
        alt={decorative ? "" : "Logo Fakultas Sains dan Teknologi"}
        aria-hidden={decorative ? "true" : undefined}
        width="96"
        height="96"
        decoding="async"
        className="size-full object-cover"
      />
    </span>
  );
}
