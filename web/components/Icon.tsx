// Small line icons (24x24, currentColor) used instead of emoji across the UI.
const P: Record<string, string> = {
  lock: "M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3 M12 14.5v2.5",
  seal: "M5 6h14v12H5z M5 7l7 6 7-6 M12 15.5a2.2 2.2 0 1 0 0 .01",
  scale: "M12 4v16 M7 20h10 M5 8h14 M5 8l-2.5 6a2.5 2.5 0 0 0 5 0z M19 8l-2.5 6a2.5 2.5 0 0 0 5 0z",
  pen: "M4 20l4-1 10-10-3-3L5 16z M13.5 7.5l3 3",
  signal: "M12 12a1.5 1.5 0 1 0 0 .01 M8.5 8.5a5 5 0 0 0 0 7 M15.5 8.5a5 5 0 0 1 0 7 M5.6 5.6a9 9 0 0 0 0 12.8 M18.4 5.6a9 9 0 0 1 0 12.8",
  blocks: "M3 14h7v6H3z M14 14h7v6h-7z M8.5 6h7v6h-7z",
  vault: "M4 5h16v14H4z M12 12a3 3 0 1 0 0 .01 M12 9v-1 M15 12h1 M7 19v1.5 M17 19v1.5",
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6 6l12 12 M18 6L6 18",
  clock: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z M12 7.5V12l3 2",
  mail: "M4 6h16v12H4z M4 7l8 6 8-6",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M15.5 15.5L20 20",
  chain: "M9.5 14.5l5-5 M8 11l-2 2a3.5 3.5 0 0 0 5 5l2-2 M16 13l2-2a3.5 3.5 0 0 0-5-5l-2 2",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z",
  user: "M12 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z M5 20a7 7 0 0 1 14 0",
  store: "M4 9l1.5-4h13L20 9 M4 9h16v2a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0A2.7 2.7 0 0 1 4 11z M5.5 13v7h13v-7",
  mask: "M3 9c3-1.5 6-1.5 9 0 3-1.5 6-1.5 9 0-.5 4.5-3 7-5.5 7-1.6 0-2.7-1.3-3.5-2.5-.8 1.2-1.9 2.5-3.5 2.5C6 16 3.5 13.5 3 9z M7.5 10.5h2 M14.5 10.5h2",
  coins: "M12 5c4 0 6 1 6 2.2S16 9.5 12 9.5 6 8.4 6 7.2 8 5 12 5z M6 7.2v4c0 1.2 2 2.2 6 2.2s6-1 6-2.2v-4 M6 11.2v4c0 1.2 2 2.3 6 2.3s6-1 6-2.3v-4",
  timer: "M12 7a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M12 10.5V14 M10 3h4",
  ban: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z M6 6l12 12",
  chat: "M4 5h16v11H9l-5 4z",
  shield: "M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z M8.8 12l2.3 2.3 4.3-4.6",
  smile: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z M8.5 14a4.5 4.5 0 0 0 7 0 M9 9.5v.5 M15 9.5v.5",
  file: "M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6",
  refund: "M4 12a8 8 0 1 0 2.5-5.8 M4 4v4h4 M12 8v8 M9.5 10.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.5-1 1.3-2.5 1.5-2.5.5-2.5 1.5 1 1.5 2.5 1.5 2.5-.5 2.5-1.5",
  gavel: "M14 4l6 6 M11.5 6.5l6 6 M12.7 5.3l-4.4 4.4 6 6 4.4-4.4 M10.5 12.5L4 19",
  wallet: "M4 7h14a2 2 0 0 1 2 2v9H4z M4 7l11-3v3 M16 12.5h2",
};

export type IconName = keyof typeof P;

export default function Icon({ name, size = 20, className = "", stroke = 2.2 }: { name: IconName; size?: number; className?: string; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={`inline-block shrink-0 ${className}`} aria-hidden="true">
      <path d={P[name]} />
    </svg>
  );
}
