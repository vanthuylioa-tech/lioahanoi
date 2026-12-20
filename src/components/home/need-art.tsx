/** Hình vẽ cho ba thẻ "Chọn công suất theo nhu cầu" */
const RED = "#c9332f";
const DEEP = "#a62825";
const PINK = "#ffc9c3";
const VOLT = "#ffc400";
const COAL = "#211a1c";

const frame = { viewBox: "0 0 320 150", className: "h-auto w-full", "aria-hidden": true } as const;
const ground = <path d="M0 132h320" stroke={PINK} strokeWidth="3" />;
const bolt = (x: number, y: number) => (
  <path className="hero-blink" transform={`translate(${x} ${y})`} d="M12 0 0 18h9l-5 15L20 12h-9l5-12z" fill={VOLT} />
);

export function HouseArt() {
  return (
    <svg {...frame}>
      {ground}
      <circle cx="262" cy="36" r="15" fill={PINK} />
      <path d="M92 70h136v62H92z" fill="#fff" />
      <path d="M78 74 160 18l82 56z" fill={RED} />
      <path d="M200 26h16v28l-16-11z" fill={DEEP} />
      <path d="M144 92h32v40h-32z" fill={DEEP} />
      <circle cx="169" cy="113" r="2.5" fill={VOLT} />
      <path d="M104 86h28v24h-28zM188 86h28v24h-28z" fill={VOLT} />
      <path d="M118 86v24M104 98h28M202 86v24M188 98h28" stroke="#fff" strokeWidth="3" />
      <circle cx="52" cy="104" r="18" fill={PINK} />
      <path d="M52 100v32" stroke={DEEP} strokeWidth="4" />
      {bolt(262, 78)}
    </svg>
  );
}

export function ShopArt() {
  return (
    <svg {...frame}>
      {ground}
      <path d="M76 22h168v110H76z" fill="#fff" />
      <path d="M76 22h168v20H76z" fill={COAL} />
      <path d="M128 32h64" stroke={VOLT} strokeWidth="5" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${70 + i * 30} 42h30v18a15 13 0 0 1-30 0z`} fill={i % 2 ? PINK : RED} />
      ))}
      <path d="M90 84h74v36H90z" fill="#ffe9a8" />
      <path d="M100 120v-20h14v20M122 120v-28h14v28M144 120v-15h12v15" fill={RED} />
      <path d="M180 84h46v48h-46z" fill={DEEP} />
      <path d="M203 84v48M197 106v8M209 106v8" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      {bolt(268, 70)}
      {bolt(32, 84)}
    </svg>
  );
}

export function FactoryArt() {
  return (
    <svg {...frame}>
      {ground}
      <path d="M216 30h20v60h-20zM246 42h18v50h-18z" fill={DEEP} />
      <g fill={PINK} className="hero-float">
        <circle cx="230" cy="16" r="9" />
        <circle cx="246" cy="10" r="7" />
        <circle cx="262" cy="24" r="8" />
      </g>
      <path d="M56 132V76l44-26v26l44-26v26l44-26v26h92v56z" fill={RED} />
      {[72, 116, 160, 204, 244].map((x) => (
        <path key={x} d={`M${x} 92h22v16h-22z`} fill={VOLT} />
      ))}
      <path d="M130 116h34v16h-34z" fill={COAL} />
      {bolt(20, 72)}
    </svg>
  );
}
