import React, { useState, useRef, useEffect } from 'react';
import { Link2, Trash2, HelpCircle, RefreshCw, Radio, FolderOpen, Wifi, ShieldCheck } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { Badge } from '../ui/Badge';

interface NavbarProps {
  currentUrl: string;
  hasPlaylist: boolean;
  useCorsProxy: boolean;
  currentEpgUrl: string;
  isEpgLoading: boolean;
  onChangePlaylist: () => void;
  onClearPlaylist: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUrl,
  hasPlaylist,
  useCorsProxy,
  currentEpgUrl,
  isEpgLoading,
  onChangePlaylist,
  onClearPlaylist,
}) => {
  const [showHelp, setShowHelp] = useState(false);
  const helpRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showHelp) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) {
        setShowHelp(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showHelp]);

  const isLocalFile = currentUrl === 'local-file';

  return (
    <header className="w-full bg-[#15161A]/85 backdrop-blur-xl border-b border-white/8 px-4 sm:px-6 h-13 flex items-center justify-between gap-3 shrink-0 z-40">
      <Logo size="sm" />

      {hasPlaylist && (
        <div className="hidden lg:flex flex-1 items-center gap-3 mac-recess px-3 py-1 rounded-lg text-xs max-w-4xl mx-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {isLocalFile ? (
              <FolderOpen className="h-3.5 w-3.5 text-[#30D158] shrink-0" />
            ) : (
              <Wifi className="h-3.5 w-3.5 text-[#30D158] shrink-0" />
            )}
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-400 shrink-0">
              Feed
            </span>
            <span className="font-mono text-[11px] text-zinc-100 truncate" title={currentUrl}>
              {isLocalFile ? 'Local M3U File' : currentUrl}
            </span>
          </div>

          {currentEpgUrl && (
            <div className="flex items-center gap-2 border-l border-white/10 pl-3 min-w-0 max-w-[38%]">
              {isEpgLoading ? (
                <RefreshCw className="h-3.5 w-3.5 text-[#0A84FF] animate-spin shrink-0" />
              ) : (
                <Radio className="h-3.5 w-3.5 text-[#30D158] shrink-0" />
              )}
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-400 shrink-0">
                EPG
              </span>
              <span className="font-mono text-[11px] text-zinc-300 truncate" title={currentEpgUrl}>
                {currentEpgUrl}
              </span>
            </div>
          )}

          {useCorsProxy && (
            <div className="border-l border-white/10 pl-3 shrink-0">
              <Badge variant="danger" className="gap-1">
                <ShieldCheck className="h-3 w-3" />
                Proxy On
              </Badge>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        {hasPlaylist && (
          <button
            type="button"
            onClick={onChangePlaylist}
            className="mac-control text-zinc-100 rounded-lg px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5 text-[#0A84FF]" />
            <span className="hidden sm:inline">Change Source</span>
            <span className="inline sm:hidden">Source</span>
          </button>
        )}

        {hasPlaylist && (
          <button
            type="button"
            onClick={onClearPlaylist}
            className="mac-control hover:border-[#FF453A]/40 hover:text-[#FF6961] text-zinc-400 rounded-lg p-1.5 cursor-pointer"
            title="Clear current playlist"
            aria-label="Clear current playlist"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}

        <div className="relative" ref={helpRef}>
          <button
            type="button"
            onClick={() => setShowHelp((prev) => !prev)}
            className={`mac-control rounded-lg p-1.5 cursor-pointer ${
              showHelp ? 'border-[#0A84FF]/60 text-[#0A84FF]' : 'text-zinc-400 hover:text-zinc-100'
            }`}
            title="Connection & CORS info"
            aria-label="Connection & CORS info"
            aria-expanded={showHelp}
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          {showHelp && (
            <div className="absolute right-0 top-full mt-2 w-72 mac-popover text-zinc-300 text-xs p-4 rounded-xl z-50 leading-relaxed animate-mac-sheet">
              <h4 className="font-semibold text-white mb-1.5 flex items-center gap-2 text-xs">
                <ShieldCheck className="h-4 w-4 text-[#0A84FF]" />
                CORS &amp; Playback Info
              </h4>
              <p className="mb-2">
                Some IPTV servers block direct browser requests with strict{' '}
                <span className="font-mono text-white bg-white/10 px-1.5 py-0.5 rounded text-[11px]">
                  CORS
                </span>{' '}
                headers.
              </p>
              <p>
                Open <strong className="text-white">Change Source</strong> and enable{' '}
                <strong className="text-white">Route via CORS Proxy</strong> to relay restricted feeds.
              </p>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
