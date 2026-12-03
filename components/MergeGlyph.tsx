export function MergeGlyph({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <path d="M7 6v12M7 8c0 5 10 3 10 9" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="7" cy="5" r="2.6" fill={color} />
      <circle cx="7" cy="19.5" r="2.6" fill={color} />
      <circle cx="17" cy="18.5" r="2.4" fill="none" stroke={color} strokeWidth="2.2" />
    </svg>
  );
}
