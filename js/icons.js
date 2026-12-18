// Minimalist 1.5px stroke geometric SVG line icons (zero emojis, zero illustrative graphics)
const S = (paths, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:middle;flex-shrink:0;">${paths}</svg>`;

export const icons = {
  arrowRight: (sz = 15) => S(`<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>`, sz),
  bell: (sz = 17) => S(`<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>`, sz),
  calendar: (sz = 15) => S(`<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>`, sz),
  video: (sz = 15) => S(`<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3z"/>`, sz),
  lock: (sz = 15) => S(`<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`, sz),
  check: (sz = 15) => S(`<path d="M20 6 9 17l-5-5"/>`, sz),
  share: (sz = 15) => S(`<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>`, sz),
  download: (sz = 15) => S(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>`, sz),
  trash: (sz = 15) => S(`<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>`, sz),
  users: (sz = 15) => S(`<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`, sz),
  award: (sz = 15) => S(`<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>`, sz),
  sun: (sz = 15) => S(`<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`, sz),
  close: (sz = 15) => S(`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`, sz),
  external: (sz = 14) => S(`<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>`, sz),
  chevronDown: (sz = 15) => S(`<path d="m6 9 6 6 6-6"/>`, sz),
  chevronUp: (sz = 15) => S(`<path d="m18 15-6-6-6 6"/>`, sz),
  refresh: (sz = 15) => S(`<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>`, sz),
  dashboard: (sz = 15) => S(`<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>`, sz),
  barChart: (sz = 15) => S(`<path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>`, sz),
};
