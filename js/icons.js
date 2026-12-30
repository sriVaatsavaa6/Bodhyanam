// Crisp 1.8px rounded-stroke geometric vector icons (zero emojis)
const S = (paths, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:middle;flex-shrink:0;">${paths}</svg>`;

export const icons = {
  arrowRight: (sz = 15) => S(`<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>`, sz),
  bell: (sz = 17) => S(`<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>`, sz),
  calendar: (sz = 15) => S(`<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>`, sz),
  video: (sz = 15) => S(`<rect x="2" y="6" width="14" height="12" rx="3"/><path d="m16 10 6-3v10l-6-3z"/>`, sz),
  lock: (sz = 15) => S(`<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`, sz),
  check: (sz = 15) => S(`<path d="M20 6 9 17l-5-5"/>`, sz),
  share: (sz = 15) => S(`<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>`, sz),
  download: (sz = 15) => S(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>`, sz),
  trash: (sz = 15) => S(`<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>`, sz),
  users: (sz = 15) => S(`<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`, sz),
  award: (sz = 15) => S(`<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>`, sz),
  trophy: (sz = 15) => S(`<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>`, sz),
  flame: (sz = 15) => S(`<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>`, sz),
  sparkles: (sz = 15) => S(`<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>`, sz),
  zap: (sz = 15) => S(`<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>`, sz),
  sun: (sz = 15) => S(`<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`, sz),
  moon: (sz = 15) => S(`<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`, sz),
  target: (sz = 15) => S(`<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>`, sz),
  play: (sz = 14) => S(`<polygon points="6 4 20 12 6 20 6 4"/>`, sz),
  close: (sz = 15) => S(`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`, sz),
  external: (sz = 14) => S(`<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>`, sz),
  chevronDown: (sz = 15) => S(`<path d="m6 9 6 6 6-6"/>`, sz),
  chevronUp: (sz = 15) => S(`<path d="m18 15-6-6-6 6"/>`, sz),
  refresh: (sz = 15) => S(`<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>`, sz),
  dashboard: (sz = 15) => S(`<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/>`, sz),
  barChart: (sz = 15) => S(`<path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>`, sz),
  wind: (sz = 15) => S(`<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>`, sz),
  user: (sz = 15) => S(`<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>`, sz),
};

const AVATAR_PALETTES = [
  { bg: "#EEF0FF", color: "#4338CA" },
  { bg: "#E6FAF3", color: "#059669" },
  { bg: "#FFF4DE", color: "#B45309" },
  { bg: "#FFEAE8", color: "#DC2626" },
  { bg: "#E0F2FE", color: "#0284C7" },
  { bg: "#F3E8FF", color: "#7E22CE" },
];

export function getAvatarStyle(name = "") {
  let hash = 0;
  const str = String(name || "B");
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

export function getInitials(name = "") {
  const parts = String(name || "B").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "B";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
