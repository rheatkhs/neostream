import React from 'react';

export const Footer: React.FC = () => (
  <footer className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500 shrink-0 border-t border-white/8 pt-5 select-none">
    <span>Neostream © {new Date().getFullYear()} · Client-side IPTV &amp; XMLTV player</span>
    <span className="font-mono text-[11px] text-zinc-500">
      HLS.js · Web Worker · IndexedDB
    </span>
  </footer>
);
