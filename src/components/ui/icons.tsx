import type { SVGProps } from "react";

const paths = {
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />,
  phone: (
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
  ),
  chat: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z" />,
  cart: (
    <>
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L22 7H6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  back: <path d="m15 18-6-6 6-6" />,
  send: <path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12 5 5L20 7" />,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
    </>
  ),
  rotate: (
    <>
      <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
      <path d="M21 3v5h-5" />
    </>
  ),
  expand: <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />,
  play: <path d="M8 5v14l11-7z" />,
  onePhase: (
    <>
      <rect x="4" y="3" width="16" height="17" rx="2.5" />
      <path d="M8 11a4 4 0 0 1 8 0zM12 11l1.5-2M8 15.5h4M16 15.5h.01M7 20v1.5M17 20v1.5" />
    </>
  ),
  threePhase: (
    <>
      <rect x="2" y="3" width="20" height="17" rx="2.5" />
      <path d="M8.7 3v17M15.3 3v17M5.3 7.5v3M12 7.5v3M18.7 7.5v3M5.3 15.5h.01M12 15.5h.01M18.7 15.5h.01" />
    </>
  ),
  oil: <path d="M12 2.5s6.5 7 6.5 12a6.5 6.5 0 0 1-13 0c0-5 6.5-12 6.5-12zM9 15a3 3 0 0 0 3 3" />,
  transformer: (
    <>
      <path d="M3 4h4a2.7 2.7 0 0 1 0 5.3 2.7 2.7 0 0 1 0 5.4A2.7 2.7 0 0 1 7 20H3" />
      <path d="M21 4h-4a2.7 2.7 0 0 0 0 5.3 2.7 2.7 0 0 0 0 5.4A2.7 2.7 0 0 0 17 20h4M12 4v16" />
    </>
  ),
  socket: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <circle cx="12" cy="12" r="5.5" />
      <path d="M10 11v2M14 11v2" />
    </>
  ),
  cable: <path d="M9 2v4M15 2v4M7 6h10v4a5 5 0 0 1-10 0zM12 15v2a3 3 0 0 0 3 3h5" />,
  tag: (
    <>
      <path d="M20 12 12 20 4 12V4h8z" />
      <circle cx="8.5" cy="8.5" r="1.5" />
    </>
  ),
  truck: (
    <>
      <path d="M2 5h12v12H2zM14 9h4l4 4v4h-8z" />
      <circle cx="7" cy="18" r="2" fill="currentColor" />
      <circle cx="17.5" cy="18" r="2" fill="currentColor" />
    </>
  ),
  wrench: <path d="M21 6.5a5 5 0 0 1-6.5 5.5L7 19.5A2.1 2.1 0 0 1 4 16.5L11.5 9A5 5 0 0 1 17 2.5L14 5.5 18 9.5z" />,
  shield: <path d="M12 2.5 4 5.5v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10v-6zM8.5 12l2.5 2.5 4.5-5" />,
  pin: (
    <>
      <path d="M12 21.5s7-6 7-11.5a7 7 0 0 0-14 0c0 5.5 7 11.5 7 11.5z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="m8.5 14-1.5 7.5 5-2.5 5 2.5-1.5-7.5" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  pulse: <path d="M3 12h4l3-8 4 16 3-8h4" />,
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  size = 20,
  filled = false,
  strokeWidth = 2,
  ...props
}: { name: IconName; size?: number; filled?: boolean } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
