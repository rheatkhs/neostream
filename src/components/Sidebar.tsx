import React, { useMemo, useState, useRef, useEffect, useDeferredValue } from 'react';
import {
  Search,
  Tv,
  Play,
  Folder,
  ChevronDown,
  Star,
  History,
  X,
  ListVideo,
  CalendarClock,
  Layers,
} from 'lucide-react';
import type { IPTVChannel } from '../utils/m3uParser';
import { getChannelPrograms, getCurrentProgram } from '../utils/epgParser';
import type { EPGMap } from '../utils/epgParser';
import { dbGet, dbSet } from '../utils/db';

interface SidebarProps {
  channels: IPTVChannel[];
  activeChannel: IPTVChannel | null;
  onSelectChannel: (channel: IPTVChannel) => void;
  playlistName: string;
  epgData?: EPGMap;
}

const CAT_ALL = 'All';
const CAT_FAV = '__favorites__';
const CAT_RECENT = '__recent__';

export const Sidebar: React.FC<SidebarProps> = ({
  channels,
  activeChannel,
  onSelectChannel,
  playlistName,
  epgData = {},
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [selectedCategory, setSelectedCategory] = useState<string>(CAT_ALL);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [logoErrors, setLogoErrors] = useState<Record<string, boolean>>({});

  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);

  useEffect(() => {
    const loadSavedData = async () => {
      try {
        const savedFavs = await dbGet<string[]>('neostream_favorites');
        if (savedFavs) setFavorites(savedFavs);

        const savedRecents = await dbGet<string[]>('neostream_recent');
        if (savedRecents) setRecentIds(savedRecents);
      } catch (err) {
        console.warn('Failed to load favorites/recents', err);
      }
    };
    loadSavedData();
  }, []);

  useEffect(() => {
    if (!activeChannel) return;

    setRecentIds((prev) => {
      const next = [activeChannel.id, ...prev.filter((id) => id !== activeChannel.id)].slice(0, 15);
      dbSet('neostream_recent', next).catch((err) => console.warn('Failed to save recents', err));
      return next;
    });
  }, [activeChannel]);

  const toggleFavorite = async (channelId: string) => {
    const isFav = favorites.includes(channelId);
    const next = isFav ? favorites.filter((id) => id !== channelId) : [...favorites, channelId];

    setFavorites(next);
    try {
      await dbSet('neostream_favorites', next);
    } catch (err) {
      console.warn('Failed to save favorites', err);
    }
  };

  const isFavorited = (channelId: string) => favorites.includes(channelId);

  const validFavorites = useMemo(() => {
    const idSet = new Set(channels.map((c) => c.id));
    return favorites.filter((id) => idSet.has(id));
  }, [channels, favorites]);

  const validRecentIds = useMemo(() => {
    const idSet = new Set(channels.map((c) => c.id));
    return recentIds.filter((id) => idSet.has(id));
  }, [channels, recentIds]);

  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const categories = useMemo(() => {
    const list = new Set<string>();
    channels.forEach((ch) => {
      if (ch.group) {
        list.add(ch.group);
      }
    });

    const result = [CAT_ALL];
    if (validFavorites.length > 0) result.unshift(CAT_FAV);
    if (validRecentIds.length > 0) result.unshift(CAT_RECENT);

    return [...result, ...Array.from(list).sort()];
  }, [channels, validFavorites, validRecentIds]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    counts[CAT_ALL] = channels.length;
    counts[CAT_FAV] = validFavorites.length;
    counts[CAT_RECENT] = validRecentIds.length;

    channels.forEach((ch) => {
      if (ch.group) {
        counts[ch.group] = (counts[ch.group] || 0) + 1;
      }
    });
    return counts;
  }, [channels, validFavorites, validRecentIds]);

  const getCategoryLabel = (cat: string) => {
    if (cat === CAT_ALL) return 'All Categories';
    if (cat === CAT_FAV) return 'Favorites';
    if (cat === CAT_RECENT) return 'Recent';
    return cat;
  };

  const filteredChannels = useMemo(() => {
    let list = channels;

    if (selectedCategory === CAT_FAV) {
      const favSet = new Set(validFavorites);
      list = channels.filter((ch) => favSet.has(ch.id));
    } else if (selectedCategory === CAT_RECENT) {
      const recentSet = new Set(validRecentIds);
      const matched = channels.filter((ch) => recentSet.has(ch.id));
      const orderMap = new Map(validRecentIds.map((id, index) => [id, index]));
      list = matched.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
    } else if (selectedCategory !== CAT_ALL) {
      list = channels.filter((ch) => ch.group === selectedCategory);
    }

    return list.filter((ch) =>
      ch.name.toLowerCase().includes(deferredSearchTerm.toLowerCase())
    );
  }, [channels, deferredSearchTerm, selectedCategory, validFavorites, validRecentIds]);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    setScrollTop(0);
  }, [searchTerm, selectedCategory]);

  const hasEPG = useMemo(() => Object.keys(epgData).length > 0, [epgData]);
  const itemHeight = hasEPG ? 76 : 60;
  const buffer = 15;

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  const clientHeight = containerRef.current ? containerRef.current.clientHeight : 800;
  const startIndex = Math.floor(scrollTop / itemHeight);
  const endIndex = Math.ceil((scrollTop + clientHeight) / itemHeight);

  const offsetStart = Math.max(0, startIndex - buffer);
  const offsetEnd = Math.min(filteredChannels.length, endIndex + buffer);

  const visibleChannels = useMemo(() => {
    return filteredChannels.slice(offsetStart, offsetEnd);
  }, [filteredChannels, offsetStart, offsetEnd]);

  const paddingTop = offsetStart * itemHeight;
  const paddingBottom = Math.max(0, (filteredChannels.length - offsetEnd) * itemHeight);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const calculateProgress = (start: Date, stop: Date) => {
    const now = Date.now();
    const startMs = start.getTime();
    const stopMs = stop.getTime();
    if (stopMs === startMs) return 0;
    const percentage = ((now - startMs) / (stopMs - startMs)) * 100;
    return Math.min(100, Math.max(0, percentage));
  };

  return (
    <aside className="w-full h-full flex flex-col bg-[#16171B]/85 backdrop-blur-xl border-r border-white/8 select-none">
      {/* Sidebar Header */}
      <div className="p-3.5 border-b border-white/8 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ListVideo className="h-4 w-4 text-[#0A84FF] shrink-0" />
            <span className="text-xs font-semibold text-zinc-100 truncate" title={playlistName}>
              {playlistName}
            </span>
          </div>
          <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums bg-white/6 border border-white/8 text-zinc-300 px-2 py-0.5 rounded-md">
            {filteredChannels.length} / {channels.length}
          </span>
        </div>

        {/* Search Input */}
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400 group-focus-within:text-[#0A84FF] transition-colors">
            <Search className="h-3.5 w-3.5" />
          </div>
          <input
            type="text"
            placeholder="Search channels..."
            className="w-full mac-input rounded-lg pl-9 pr-8 py-1.5 text-xs text-zinc-100 placeholder-zinc-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Category Popover */}
        {categories.length > 1 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className={`w-full flex items-center justify-between mac-control text-xs rounded-lg px-3 py-1.5 cursor-pointer ${
                isDropdownOpen ? 'border-[#0A84FF]/60' : ''
              }`}
              aria-expanded={isDropdownOpen}
            >
              <div className="flex items-center gap-2 min-w-0">
                {selectedCategory === CAT_FAV ? (
                  <Star className="h-3.5 w-3.5 text-[#FFD60A] shrink-0 fill-[#FFD60A]" />
                ) : selectedCategory === CAT_RECENT ? (
                  <History className="h-3.5 w-3.5 text-[#0A84FF] shrink-0" />
                ) : selectedCategory === CAT_ALL ? (
                  <Layers className="h-3.5 w-3.5 text-[#0A84FF] shrink-0" />
                ) : (
                  <Folder className="h-3.5 w-3.5 text-[#0A84FF] shrink-0" />
                )}
                <span className="truncate font-medium text-zinc-100 text-xs">
                  {getCategoryLabel(selectedCategory)}
                </span>
                <span className="font-mono text-[10px] tabular-nums text-zinc-400 bg-white/8 px-1.5 py-0.5 rounded">
                  {categoryCounts[selectedCategory] || 0}
                </span>
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 text-zinc-400 shrink-0 transition-transform duration-150 ${
                  isDropdownOpen ? 'rotate-180 text-[#0A84FF]' : ''
                }`}
              />
            </button>

            {isDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />
                <div className="absolute left-0 right-0 mt-1.5 max-h-64 overflow-y-auto mac-popover rounded-xl z-50 custom-scrollbar p-1 flex flex-col gap-0.5 animate-mac-sheet">
                  {categories.map((category) => {
                    const isFavCategory = category === CAT_FAV;
                    const isRecentCategory = category === CAT_RECENT;
                    const isAllCategory = category === CAT_ALL;
                    const CatIcon = isFavCategory
                      ? Star
                      : isRecentCategory
                      ? History
                      : isAllCategory
                      ? Layers
                      : Folder;
                    const isSelected = selectedCategory === category;

                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(category);
                          setIsDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 text-left text-xs rounded-lg transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#0A84FF] text-white font-medium'
                            : 'text-zinc-200 hover:bg-white/8'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CatIcon
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isFavCategory
                                ? 'text-[#FFD60A] fill-[#FFD60A]'
                                : isSelected
                                ? 'text-white'
                                : 'text-[#0A84FF]'
                            }`}
                          />
                          <span className="truncate">{getCategoryLabel(category)}</span>
                        </div>
                        <span
                          className={`font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-white/8 text-zinc-400'
                          }`}
                        >
                          {categoryCounts[category] || 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Virtualized Channel List */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto custom-scrollbar p-2"
      >
        {filteredChannels.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <Tv className="h-8 w-8 text-zinc-600 mb-2.5" />
            <p className="text-zinc-200 text-xs font-medium">No matching channels</p>
            <p className="text-zinc-500 text-[11px] mt-1">
              Adjust your search filter or category selection.
            </p>
          </div>
        ) : (
          <div style={{ paddingTop, paddingBottom }} className="space-y-1">
            {visibleChannels.map((channel) => {
              const isActive = activeChannel?.id === channel.id;
              const programs = epgData ? getChannelPrograms(epgData, channel) : undefined;
              const currentProg = programs ? getCurrentProgram(programs) : null;
              const fav = isFavorited(channel.id);

              return (
                <div
                  key={channel.id}
                  style={{ height: `${itemHeight - 4}px` }}
                  onClick={() => onSelectChannel(channel)}
                  onKeyDown={(e) => {
                    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onSelectChannel(channel);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className={`w-full flex items-center gap-3 px-2.5 rounded-lg text-left transition-colors group relative shrink-0 overflow-hidden border cursor-pointer ${
                    isActive
                      ? 'bg-[#0A84FF]/20 border-[#0A84FF]/45 text-white'
                      : 'bg-transparent border-transparent text-zinc-200 hover:bg-white/6 hover:border-white/8'
                  }`}
                >
                  {/* Channel Icon */}
                  <div
                    className={`relative shrink-0 w-9 h-9 rounded-lg flex items-center justify-center overflow-hidden border ${
                      isActive
                        ? 'bg-black/40 border-white/15'
                        : 'bg-black/30 border-white/8'
                    }`}
                  >
                    {channel.logo && !logoErrors[channel.id] ? (
                      <img
                        src={channel.logo}
                        alt={channel.name}
                        loading="lazy"
                        className="w-full h-full object-contain p-1 opacity-0 transition-opacity duration-200"
                        onLoad={(e) => {
                          e.currentTarget.classList.remove('opacity-0');
                          e.currentTarget.classList.add('opacity-100');
                        }}
                        onError={() => {
                          setLogoErrors((prev) => ({ ...prev, [channel.id]: true }));
                        }}
                      />
                    ) : (
                      <Tv className="h-4 w-4 text-zinc-500" />
                    )}
                  </div>

                  {/* Title & EPG */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xs font-medium text-zinc-100 truncate">
                      {channel.name}
                    </h3>

                    {currentProg ? (
                      <div className="flex flex-col mt-1 space-y-1">
                        <div className="flex items-center justify-between gap-1.5 min-w-0">
                          <span
                            className={`text-[11px] truncate ${
                              isActive ? 'text-[#82C3FF]' : 'text-[#52A9FF]'
                            }`}
                          >
                            {currentProg.title}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] shrink-0 font-mono tabular-nums text-zinc-400">
                            <CalendarClock className="h-2.5 w-2.5" />
                            {formatTime(currentProg.start)}
                          </span>
                        </div>
                        <div className="w-full rounded-full h-1 overflow-hidden bg-white/10">
                          <div
                            className="bg-[#0A84FF] h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${calculateProgress(currentProg.start, currentProg.stop)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-[11px] truncate block mt-0.5 text-zinc-500">
                        {channel.group || 'General'}
                      </span>
                    )}
                  </div>

                  {/* Star Toggle & Equalizer */}
                  <div className="shrink-0 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(channel.id);
                      }}
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        fav
                          ? 'text-[#FFD60A]'
                          : 'text-zinc-500 opacity-60 group-hover:opacity-100 hover:text-[#FFD60A] hover:bg-white/8'
                      }`}
                      title={fav ? 'Remove from Favorites' : 'Add to Favorites'}
                      aria-label={fav ? 'Remove from Favorites' : 'Add to Favorites'}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          fav ? 'fill-[#FFD60A] text-[#FFD60A]' : 'fill-transparent'
                        }`}
                      />
                    </button>

                    <div className="w-5 h-5 flex items-center justify-center">
                      {isActive ? (
                        <div className="flex items-end gap-0.5 h-3.5 w-3.5" aria-label="Playing">
                          <span
                            className="w-0.5 bg-[#0A84FF] rounded-full animate-equalizer-1"
                            style={{ height: '60%' }}
                          />
                          <span
                            className="w-0.5 bg-[#0A84FF] rounded-full animate-equalizer-2"
                            style={{ height: '100%' }}
                          />
                          <span
                            className="w-0.5 bg-[#0A84FF] rounded-full animate-equalizer-3"
                            style={{ height: '40%' }}
                          />
                        </div>
                      ) : (
                        <Play className="h-3 w-3 text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity fill-current" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
