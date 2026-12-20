import { useId } from "react";

/** Robot của trợ lý là chiếc ổn áp LIOA: vỏ nâu, mặt trắng, quai xách, mắt là hai đồng hồ vôn kim dao động */
export function Robot({ size = 40, className = "" }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4c8be0" />
          <stop offset="0.55" stopColor="#1b54a8" />
          <stop offset="1" stopColor="#0f3268" />
        </linearGradient>
        <linearGradient id={`${id}-case`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8714f" />
          <stop offset="1" stopColor="#6f452f" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="24" fill={`url(#${id}-bg)`} />
      {/* Quai xách và tia điện */}
      <path d="M15.5 14.5v-2.2c0-1.3 1-2.3 2.3-2.3h12.4c1.3 0 2.3 1 2.3 2.3v2.2" fill="none" stroke="#2a1a22" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M25.6 2.6l-5 6.6h3.2l-1.2 5 5.2-7h-3.3z" fill="#ffc400" stroke="#2a1a22" strokeWidth="0.7" strokeLinejoin="round" />
      {/* Chân máy, vỏ, mặt trước */}
      <path d="M13.5 39h5v2h-5zM29.5 39h5v2h-5z" fill="#2a1a22" />
      <rect x="7.5" y="14" width="33" height="25.5" rx="4.5" fill={`url(#${id}-case)`} />
      <rect x="10" y="16.3" width="28" height="20.9" rx="2.8" fill="#fffaf6" />
      {[17.3, 30.7].map((x) => (
        <g key={x}>
          <circle cx={x} cy="22.9" r="5.3" fill="#fff" stroke="#2a1a22" strokeWidth="1.6" />
          <path d={`M${x - 3.2} 22.4a3.2 3.2 0 0 1 6.4 0`} fill="none" stroke="#1f9d63" strokeWidth="1.3" strokeLinecap="round" />
          <g className="robot-needle" style={{ transformOrigin: `${x}px 24.6px` }}>
            <path d={`M${x} 24.6v-4`} stroke="#c9332f" strokeWidth="1.3" strokeLinecap="round" />
          </g>
          <circle cx={x} cy="24.6" r="1.5" fill="#2a1a22" />
        </g>
      ))}
      <text x="24" y="35.6" textAnchor="middle" fontSize="7.6" fontWeight="900" letterSpacing="0.2" fill="#d2322d" fontFamily="Georgia, 'Times New Roman', serif">
        LiOA
      </text>
    </svg>
  );
}
