/**
 * Hình vẽ cho banner đầu trang chủ (SVG, không dùng ảnh chụp). Màu theo bảng màu của web:
 * đen xanh #0e1a2e, vàng điện #ffc400, đỏ LIOA #c9332f, trắng. Chuyển động nhẹ, tắt khi người dùng
 * bật "giảm chuyển động" (xem .hero-* trong globals.css).
 */

const COAL = "#0e1a2e";
const VOLT = "#ffc400";
const RED = "#c9332f";
const GREEN = "#12b76a";

/** Vầng sáng vàng phía sau hình; mỗi hình một id để không đụng nhau trong cùng trang */
function Glow({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={id} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={VOLT} stopOpacity="0.28" />
          <stop offset="100%" stopColor={VOLT} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="220" cy="180" r="175" fill={`url(#${id})`} />
    </>
  );
}

/** Máy ổn áp: dòng điện chập chờn đi vào, sóng đều đi ra, kim đồng hồ đứng ở 220V */
export function StabilizerArt() {
  return (
    <svg viewBox="0 0 440 360" className="h-auto w-full" aria-hidden="true">
      <Glow id="hero-glow-1" />
      <defs>
        <linearGradient id="hero-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e6edf6" />
        </linearGradient>
      </defs>

      {/* điện vào: chập chờn */}
      <polyline
        className="hero-flow"
        points="0,214 14,196 24,232 36,188 48,240 60,200 70,226 82,192 94,236 108,206"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeDasharray="10 8"
      />
      <text x="8" y="268" fill="#cfe0fb" fontSize="15" fontWeight="700">
        150–250V
      </text>

      {/* điện ra: sóng đều */}
      <path
        className="hero-flow"
        d="M332 214 q12 -26 24 0 t24 0 t24 0 t24 0 t24 0"
        fill="none"
        stroke={VOLT}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="10 8"
      />
      <text x="370" y="268" fill={VOLT} fontSize="15" fontWeight="800">
        220V
      </text>

      {/* bóng đổ */}
      <ellipse cx="220" cy="330" rx="118" ry="12" fill="#000" opacity="0.25" />

      {/* thân máy */}
      <g className="hero-float">
      <rect x="112" y="58" width="216" height="262" rx="22" fill="url(#hero-body)" />
      <rect x="112" y="58" width="216" height="34" rx="22" fill="#d6e0ec" />
      <rect x="112" y="76" width="216" height="16" fill="#d6e0ec" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={150 + i * 24} y="70" width="14" height="5" rx="2.5" fill="#b5c3d6" />
      ))}

      {/* đồng hồ kim */}
      <g transform="translate(220 160)">
        <circle r="56" fill="#fff" stroke={COAL} strokeWidth="5" />
        <path d="M-40 8 A41 41 0 0 1 -26 -32" fill="none" stroke={RED} strokeWidth="7" />
        <path d="M-26 -32 A41 41 0 0 1 26 -32" fill="none" stroke={GREEN} strokeWidth="7" />
        <path d="M26 -32 A41 41 0 0 1 40 8" fill="none" stroke={RED} strokeWidth="7" />
        {[-60, -30, 0, 30, 60].map((a) => (
          <line key={a} x1="0" y1="-30" x2="0" y2="-24" stroke={COAL} strokeWidth="2.5" transform={`rotate(${a})`} />
        ))}
        <g className="hero-needle">
          <line x1="0" y1="6" x2="0" y2="-38" stroke={COAL} strokeWidth="4" strokeLinecap="round" />
        </g>
        <circle r="7" fill={COAL} />
        <text y="34" textAnchor="middle" fill={COAL} fontSize="11" fontWeight="800">
          VOLT
        </text>
      </g>

      {/* màn hình số */}
      <rect x="150" y="236" width="140" height="40" rx="8" fill={COAL} />
      <text x="220" y="264" textAnchor="middle" fill={VOLT} fontSize="22" fontWeight="800" letterSpacing="2">
        220V
      </text>

      {/* đèn báo và công tắc */}
      <circle cx="146" cy="298" r="6" fill={GREEN} className="hero-blink" />
      <rect x="262" y="290" width="40" height="16" rx="8" fill={COAL} />
      <circle cx="292" cy="298" r="6" fill={VOLT} />

      </g>

      {/* tia sét */}
      <path className="hero-blink" d="M362 70 l-22 38 h18 l-12 32 l32 -44 h-18 l14 -26 z" fill={VOLT} />
      <path d="M80 92 l-12 20 h10 l-7 18 l18 -24 h-10 l8 -14 z" fill={VOLT} opacity="0.6" />
    </svg>
  );
}

/** Tem giá thanh lý, có số % giảm khi tính được */
export function ClearanceArt({ discount }: { discount: number }) {
  return (
    <svg viewBox="0 0 440 360" className="h-auto w-full" aria-hidden="true">
      <Glow id="hero-glow-2" />
      <g transform="rotate(-12 220 180)">
        <path d="M110 110 h170 l70 70 l-70 70 h-170 a18 18 0 0 1 -18 -18 v-104 a18 18 0 0 1 18 -18 z" fill="#fff" />
        <circle cx="300" cy="180" r="13" fill="#211a1c" />
        <path d="M300 167 q60 -70 110 -40" fill="none" stroke="#d6e0ec" strokeWidth="4" strokeLinecap="round" />
        <text x="190" y="146" textAnchor="middle" fill={COAL} fontSize="20" fontWeight="800" letterSpacing="2">
          {discount >= 5 ? "GIẢM ĐẾN" : "GIÁ"}
        </text>
        <text x="190" y="232" textAnchor="middle" fill={RED} fontSize="58" fontWeight="800">
          {discount >= 5 ? `-${discount}%` : "SỐC"}
        </text>
      </g>
      {[
        [70, 70, 1],
        [380, 290, 0.8],
        [90, 300, 0.6],
        [360, 60, 0.7],
      ].map(([x, y, s], i) => (
        <path
          key={i}
          className="hero-blink"
          style={{ animationDelay: `${i * 0.4}s` }}
          transform={`translate(${x} ${y}) scale(${s})`}
          d="M0 -18 C3 -4 4 -3 18 0 C4 3 3 4 0 18 C-3 4 -4 3 -18 0 C-4 -3 -3 -4 0 -18 Z"
          fill={VOLT}
        />
      ))}
    </svg>
  );
}

/** Máy cũ đổi sang máy mới, mũi tên vòng ở giữa */
export function TradeInArt() {
  const unit = (x: number, fill: string, dial: string, opacity = 1) => (
    <g transform={`translate(${x} 110)`} opacity={opacity}>
      <ellipse cx="60" cy="168" rx="62" ry="8" fill="#000" opacity="0.25" />
      <rect width="120" height="156" rx="16" fill={fill} />
      <rect width="120" height="22" rx="11" fill="#d6e0ec" />
      <circle cx="60" cy="72" r="30" fill="#fff" stroke={COAL} strokeWidth="4" />
      <line
        x1="60"
        y1="76"
        x2={dial === "ok" ? 60 : 42}
        y2={dial === "ok" ? 50 : 58}
        stroke={COAL}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="60" cy="76" r="5" fill={COAL} />
      <rect x="26" y="116" width="68" height="22" rx="6" fill={COAL} />
      <text x="60" y="132" textAnchor="middle" fill={dial === "ok" ? VOLT : "#b5c3d6"} fontSize="13" fontWeight="800">
        {dial === "ok" ? "220V" : "---"}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 440 360" className="h-auto w-full" aria-hidden="true">
      <Glow id="hero-glow-3" />
      {unit(24, "#b5c3d6", "old", 0.9)}
      {unit(296, "#ffffff", "ok")}
      <g className="hero-spin" style={{ transformOrigin: "220px 170px" }}>
        <path d="M184 150 a40 40 0 0 1 70 -12" fill="none" stroke={VOLT} strokeWidth="7" strokeLinecap="round" />
        <path d="M262 124 l-2 22 l-20 -8 z" fill={VOLT} />
        <path d="M256 190 a40 40 0 0 1 -70 12" fill="none" stroke={VOLT} strokeWidth="7" strokeLinecap="round" />
        <path d="M178 216 l2 -22 l20 8 z" fill={VOLT} />
      </g>
      <rect x="168" y="250" width="104" height="34" rx="17" fill={VOLT} />
      <text x="220" y="273" textAnchor="middle" fill={COAL} fontSize="15" fontWeight="800">
        ĐỔI MỚI
      </text>
    </svg>
  );
}

/** Tủ ổn áp 3 pha: ba đồng hồ, màn hình 380V */
export function CabinetArt() {
  return (
    <svg viewBox="0 0 440 360" className="h-auto w-full" aria-hidden="true">
      <Glow id="hero-glow-4" />
      <ellipse cx="220" cy="342" rx="124" ry="11" fill="#000" opacity="0.25" />
      <g className="hero-float">
        <rect x="112" y="22" width="216" height="312" rx="16" fill="#fff" />
        <path d="M112 38a16 16 0 0 1 16-16h184a16 16 0 0 1 16 16v14H112z" fill="#d6e0ec" />
        {[156, 220, 284].map((x, i) => (
          <g key={x} transform={`translate(${x} 98)`}>
            <circle r="27" fill="#fff" stroke={COAL} strokeWidth="4" />
            <path d="M-17 4a18 18 0 0 1 34 0" fill="none" stroke={GREEN} strokeWidth="5" />
            <g className="hero-needle" style={{ animationDelay: `${i * -0.7}s` }}>
              <path d="M0 5v-21" stroke={COAL} strokeWidth="3" strokeLinecap="round" />
            </g>
            <circle cy="4" r="4" fill={COAL} />
          </g>
        ))}
        <rect x="146" y="144" width="148" height="42" rx="8" fill={COAL} />
        <text x="220" y="173" textAnchor="middle" fill={VOLT} fontSize="24" fontWeight="800" letterSpacing="2">
          380V
        </text>
        {[RED, VOLT, GREEN].map((color, i) => (
          <circle
            key={color}
            cx={186 + i * 34}
            cy="210"
            r="8"
            fill={color}
            className="hero-blink"
            style={{ animationDelay: `${i * 0.4}s` }}
          />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x="150" y={240 + i * 15} width="140" height="6" rx="3" fill="#d6e0ec" />
        ))}
      </g>
      {[110, 140, 170].map((y) => (
        <g key={y} fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 8">
          <path className="hero-flow" d={`M14 ${y}h84`} stroke="#fff" />
          <path className="hero-flow" d={`M342 ${y}h84`} stroke={VOLT} />
        </g>
      ))}
    </svg>
  );
}
