import React, { useEffect } from 'react';
import { X, ListVideo } from 'lucide-react';
import { Sidebar } from './Sidebar';
import type { IPTVChannel } from '../utils/m3uParser';
import type { EPGMap } from '../utils/epgParser';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  channels: IPTVChannel[];
  activeChannel: IPTVChannel | null;
  onSelectChannel: (channel: IPTVChannel) => void;
  playlistName: string;
  epgData: EPGMap;
  now?: Date;
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  channels,
  activeChannel,
  onSelectChannel,
  playlistName,
  epgData,
  now,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Channel list"
    >
      <div
        className="w-80 max-w-[90vw] h-full mac-popover border-l border-white/10 flex flex-col overflow-hidden animate-mac-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-white/8 flex justify-between items-center">
          <span className="inline-flex items-center gap-2 font-medium text-xs text-white">
            <ListVideo className="h-4 w-4 text-[#0A84FF]" />
            Channels
          </span>
          <button
            type="button"
            onClick={onClose}
            className="mac-control text-zinc-400 hover:text-white p-1.5 rounded-lg cursor-pointer"
            aria-label="Close channel drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          <Sidebar
            channels={channels}
            activeChannel={activeChannel}
            onSelectChannel={onSelectChannel}
            playlistName={playlistName}
            epgData={epgData}
            now={now}
          />
        </div>
      </div>
    </div>
  );
};
