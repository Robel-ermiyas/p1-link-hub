export function Monogram({ initials = 'AT', size = 44 }: { initials?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="50" cy="50" r="46" fill="#211d17" stroke="#e0a95a" strokeWidth="2.2" />
      <circle cx="50" cy="50" r="41" fill="none" stroke="#e0a95a" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="2 4" />
      <text
        x="50"
        y="57"
        textAnchor="middle"
        fill="#f1ebe0"
        fontSize="30"
        fontFamily="Georgia, serif"
        letterSpacing="2"
      >
        {initials}
      </text>
      <circle cx="50" cy="4" r="3" fill="#e0a95a" />
    </svg>
  );
}
