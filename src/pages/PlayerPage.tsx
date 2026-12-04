import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tv2, Menu, Maximize2 } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar } from '../components/Sidebar';
import { VideoPlayer } from '../components/VideoPlayer';
import { MobileDrawer } from '../components/MobileDrawer';
import { CorsErrorModal } from '../components/CorsErrorModal';
import { ChangePlaylistModal } from '../components/ChangePlaylistModal';
import { useProxy } from '../hooks/useProxy';
import { usePlaylist } from '../hooks/usePlaylist';
import { useEpg } from '../hooks/useEpg';

export const PlayerPage: React.FC = () => {
  const navigate = useNavigate();

  const proxy = useProxy();
  const epg = useEpg({
    applyProxy: proxy.applyProxy,
    proxyDeps: [proxy.useCorsProxy, proxy.corsProxyUrl],
  });
  const playlist = usePlaylist({
    applyProxy: proxy.applyProxy,
    onEpgDiscovered: epg.fetchEpg,
  });

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isMiniPlayer, setIsMiniPlayer] = useState(false);
  const [isChangeModalOpen, setIsChangeModalOpen] = useState(false);
  const [isRestored, setIsRestored] = useState(false);

  useEffect(() => {
    const restore = async () => {
      const hasData = await playlist.restorePlaylist();
      await epg.restoreEpg();
      setIsRestored(true);
      if (!hasData) {
        navigate('/', { replace: true });
      }
    };
    restore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectChannel = async (channel: typeof playlist.activeChannel & {}) => {
    if (!channel) return;
    await playlist.selectChannel(channel);
    setMobileDrawerOpen(false);
    setIsMiniPlayer(false);
  };

  const handleClearPlaylist = async () => {
    await playlist.clearPlaylist();
    navigate('/', { replace: true });
  };

  const handleCorsRetry = () => {
    if (playlist.corsError) {
      proxy.setUseCorsProxy(true);
      playlist.setCorsError(null);
      playlist.fetchPlaylist(playlist.corsError.url, true, true);
    }
  };

  if (!isRestored) return null;

  return (
    <div className="flex flex-col h-screen w-full mac-canvas text-zinc-100 overflow-hidden">
      {/* Top Toolbar */}
      <Navbar
        currentUrl={playlist.playlistUrl}
        hasPlaylist={playlist.hasPlaylist}
        useCorsProxy={proxy.useCorsProxy}
        currentEpgUrl={epg.epgUrl}
        isEpgLoading={epg.isEpgLoading}
        onChangePlaylist={() => setIsChangeModalOpen(true)}
        onClearPlaylist={handleClearPlaylist}
      />

      {/* Full-Width Split Workspace */}
      <div className="flex-1 flex flex-col md:flex-row relative overflow-hidden">
        {/* Desktop Sidebar */}
        <div className="hidden md:block w-84 lg:w-92 shrink-0 h-full">
          <Sidebar
            channels={playlist.channels}
            activeChannel={playlist.activeChannel}
            onSelectChannel={handleSelectChannel}
            playlistName={playlist.playlistName}
            epgData={epg.epgData}
            now={epg.now}
          />
        </div>

        {/* Video Stage */}
        <main className="flex-1 h-full flex flex-col bg-black relative overflow-hidden">
          {/* Mobile Channel Switcher Bar */}
          <div className="md:hidden flex items-center justify-between bg-[#15161A] border-b border-white/8 px-3.5 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <Tv2
                className={`h-4 w-4 shrink-0 ${
                  playlist.activeChannel ? 'text-[#0A84FF]' : 'text-zinc-500'
                }`}
              />
              <span className="text-xs text-white font-medium truncate">
                {playlist.activeChannel ? playlist.activeChannel.name : 'Select Channel'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="mac-control text-zinc-100 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Menu className="h-3.5 w-3.5 text-[#0A84FF]" />
              Channels
            </button>
          </div>

          {/* Video Viewport */}
          <div
            className={
              isMiniPlayer
                ? 'fixed bottom-5 right-5 w-80 md:w-96 aspect-video z-50 rounded-xl border border-white/15 shadow-[0_24px_56px_rgba(0,0,0,0.75)] overflow-hidden pointer-events-auto'
                : 'flex-1 relative overflow-hidden bg-black'
            }
          >
            <VideoPlayer
              channel={playlist.activeChannel}
              useCorsProxy={proxy.useCorsProxy}
              corsProxyUrl={proxy.corsProxyUrl}
              epgData={epg.epgData}
              now={epg.now}
              isMiniPlayer={isMiniPlayer}
              setIsMiniPlayer={setIsMiniPlayer}
            />
          </div>

          {/* Mini-Player Standby Sheet */}
          {isMiniPlayer && (
            <div className="flex-1 flex flex-col items-center justify-center mac-canvas p-6 text-center select-none">
              <div className="mac-surface rounded-2xl max-w-sm w-full p-6">
                <div className="w-11 h-11 rounded-xl mac-control flex items-center justify-center mx-auto mb-3.5">
                  <Tv2 className="h-5 w-5 text-[#0A84FF]" />
                </div>
                <h3 className="text-white font-semibold text-sm">Mini-Player Docked</h3>
                <p className="text-zinc-400 text-xs mt-1.5 leading-relaxed">
                  The stream continues in the floating window while you browse channels.
                </p>
                <button
                  type="button"
                  onClick={() => setIsMiniPlayer(false)}
                  className="w-full mac-btn-primary text-white font-medium text-xs py-2.5 rounded-lg mt-5 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Restore Main Viewport
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Mobile Channel Drawer */}
        <MobileDrawer
          isOpen={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          channels={playlist.channels}
          activeChannel={playlist.activeChannel}
          onSelectChannel={handleSelectChannel}
          playlistName={playlist.playlistName}
          epgData={epg.epgData}
          now={epg.now}
        />
      </div>

      {/* Change Playlist Modal */}
      {isChangeModalOpen && (
        <ChangePlaylistModal
          currentUrl={playlist.playlistUrl}
          currentEpgUrl={epg.epgUrl}
          isLoading={playlist.isLoading}
          useCorsProxy={proxy.useCorsProxy}
          setUseCorsProxy={proxy.setUseCorsProxy}
          corsProxyUrl={proxy.corsProxyUrl}
          setCorsProxyUrl={proxy.setCorsProxyUrl}
          onSubmit={(url, epgUrl, file) => {
            if (file) {
              playlist.loadLocalPlaylist(file);
            } else {
              playlist.fetchPlaylist(url, undefined, true);
            }
            if (epgUrl) epg.fetchEpg(epgUrl);
            setIsChangeModalOpen(false);
          }}
          onClose={() => setIsChangeModalOpen(false)}
        />
      )}

      {/* CORS Error Modal */}
      {playlist.corsError && (
        <CorsErrorModal
          url={playlist.corsError.url}
          useCorsProxy={proxy.useCorsProxy}
          onEnableProxy={handleCorsRetry}
          onClose={() => playlist.setCorsError(null)}
        />
      )}
    </div>
  );
};
