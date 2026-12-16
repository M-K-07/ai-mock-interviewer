export default function BrandLogo({ size = "md" }) {
  const iconSize = size === "sm" ? 12 : 14;
  const fontSize = size === "sm" ? "text-[15px]" : "text-[16px]";

  return (
    <span className={`inline-flex items-center gap-2.5 font-semibold tracking-tight text-white ${fontSize}`}>
      <span
        aria-hidden="true"
        className="inline-block shrink-0 rounded-[3px] bg-[#7064f2] rotate-45 shadow-[0_0_16px_rgba(112,100,242,0.55)]"
        style={{ width: iconSize, height: iconSize }}
      />
      <span>Mock Mate</span>
    </span>
  );
}
