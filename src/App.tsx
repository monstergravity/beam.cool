/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from './lib/supabase';
import { GlobeLayer } from './components/GlobeLayer';
import { AuthButton } from './components/AuthButton';
import { SocialSidebar } from './components/SocialSidebar';
import { Users, Package, CheckCircle2, PackageCheck } from 'lucide-react';
import { UploadModal } from './components/UploadModal';
import { MomentDetail } from './components/MomentDetail';
import { GalleryModal } from './components/GalleryModal';
import { CityMapLayer } from './components/CityMapLayer';
import { ActivityModal } from './components/ActivityModal';
import { Moment, MapGift, CollectedGift, ViewMode, MapMode, Activity } from './types';
import { Plus, Compass, Globe as GlobeIcon, Zap, Play, Pause, Sparkles, Wallet } from 'lucide-react';
import { triggerFireworks, triggerBigBurst } from './lib/effects';
import { User } from '@supabase/supabase-js';
import { testSupabaseConnection, syncProfile, getWallet, collectGiftToDB, removeFromWalletDB } from './lib/supabase';
import { WalletPanel } from './components/WalletPanel';
import { STATIC_GIFTS } from './constants/gifts';

const Atmosphere = () => (
  <div className="atmosphere-root">
    <div className="atmosphere-blob w-[500px] h-[500px] bg-cyan-500/20 top-[-10%] left-[-10%] animate-float-slow" />
    <div className="atmosphere-blob w-[600px] h-[600px] bg-purple-500/10 bottom-[-20%] right-[-10%] animate-float-slow" style={{ animationDelay: '-10s' }} />
    <div className="atmosphere-blob w-[400px] h-[400px] bg-blue-500/10 top-[20%] right-[10%] animate-float-slow" style={{ animationDelay: '-15s' }} />
  </div>
);

export default function App() {
  const [moments, setMoments] = useState<Moment[]>([]);
  const [selectedMoment, setSelectedMoment] = useState<Moment | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isSocialOpen, setIsSocialOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [collectedGifts, setCollectedGifts] = useState<CollectedGift[]>([]);
  const [selectedGift, setSelectedGift] = useState<MapGift | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('standard');
  const [privacy, setPrivacy] = useState<'precise' | 'city'>('precise');
  const [mapMode, setMapMode] = useState<MapMode>('city');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number } | null>({ lat: 35.6762, lng: 139.6503 }); // Default Tokyo

  // Sync wallet
  useEffect(() => {
    const loadWallet = async () => {
      if (user) {
        // Load from DB
        const { data, error } = await getWallet(user.id);
        if (!error && data) {
          const mapped: CollectedGift[] = data.map(item => ({
            id: item.gift_id,
            lat: item.lat,
            lng: item.lng,
            type: item.gift_type,
            value: item.value,
            textureUrl: item.texture_url,
            collectedAt: item.collected_at
          }));
          setCollectedGifts(mapped);
          localStorage.setItem('collected_gifts', JSON.stringify(mapped));
        }
      } else {
        // Load from LocalStorage for guests
        const saved = localStorage.getItem('collected_gifts');
        if (saved) {
          try {
            setCollectedGifts(JSON.parse(saved));
          } catch (e) {
            console.error('Failed to load wallet:', e);
          }
        }
      }
    };

    loadWallet();
  }, [user]);

  const handleCollectGift = async () => {
    if (!selectedGift) return;
    if (collectedGifts.some(g => g.id === selectedGift.id)) return;
    
    const newCollected: CollectedGift = {
      ...selectedGift,
      collectedAt: new Date().toISOString()
    };

    if (user) {
      await collectGiftToDB(user.id, selectedGift);
    }

    const updated = [...collectedGifts, newCollected];
    setCollectedGifts(updated);
    localStorage.setItem('collected_gifts', JSON.stringify(updated));
    setSelectedGift(null);
    triggerBigBurst();
  };

  const removeGift = async (id: string) => {
    if (user) {
      await removeFromWalletDB(user.id, id);
    }
    const updated = collectedGifts.filter(g => g.id !== id);
    setCollectedGifts(updated);
    localStorage.setItem('collected_gifts', JSON.stringify(updated));
  };

  const updatePendingCount = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('friends')
      .select('id')
      .eq('friend_id', user.id)
      .eq('status', 'pending');
    setPendingCount(data?.length || 0);
  };

  useEffect(() => {
    if (user) {
      updatePendingCount();
      const sub = supabase
        .channel('global_friends')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, () => {
          updatePendingCount();
        })
        .subscribe();
      return () => { sub.unsubscribe(); };
    }
  }, [user]);

  const [userPos, setUserPos] = useState<{ lat: number, lng: number } | undefined>(undefined);
  const [centerPos, setCenterPos] = useState<{ lat: number, lng: number } | undefined>(undefined);
  const [isRotating, setIsRotating] = useState(true);
  const [showFootprints, setShowFootprints] = useState(false);

  // Fetch moments from Supabase
  const fetchMoments = async () => {
    console.log('Fetching moments from Supabase...');
    const { data, error } = await supabase
      .from('moments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40); // Reduce limit for faster initial load

    if (error) {
      console.error('Error fetching moments:', error);
      setLoading(false);
      return;
    }

    if (data) {
      const mapped = data.map(item => ({
        id: item.id,
        userId: item.user_id,
        userName: item.user_name || 'Explorer',
        userPhoto: item.user_photo,
        mediaUrl: item.media_url,
        mediaType: item.media_type || 'image',
        caption: item.caption || '',
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lng),
        createdAt: item.created_at,
        giftCount: Number(item.gift_count || 0),
        lightIntensity: Number(item.light_intensity || 1),
        tags: item.tags || []
      })) as Moment[];
      setMoments(mapped);
    }
    setLoading(false);
  };

  const fetchActivities = async () => {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) {
      const mapped = data.map(a => ({
        id: a.id,
        userId: a.user_id,
        userName: a.user_name,
        userPhoto: a.user_photo,
        title: a.title,
        description: a.description,
        type: a.type,
        lat: parseFloat(a.lat),
        lng: parseFloat(a.lng),
        createdAt: a.created_at
      })) as Activity[];
      setActivities(mapped);
    }
  };

  useEffect(() => {
    fetchMoments();
    fetchActivities();

    // Check Supabase connection
    testSupabaseConnection().then(res => {
      if (!res.success) {
        console.error('Supabase Setup Issue:', res.message);
      }
    });

    // Set up auth state
    supabase.auth.getSession().then(({ data: { session } }) => {
      const user = session?.user ?? null;
      setUser(user);
      if (user) syncProfile(user);
    });

    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setUser(user);
      if (user) syncProfile(user);
    });

    // Real-time updates
    const channel = supabase
      .channel('moments-all')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'moments' }, () => {
        fetchMoments();
      })
      .subscribe();

    return () => {
      authSub.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  // Filtered moments for Footprints and Timing (10-minute timeout)
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000); // Update every minute
    return () => clearInterval(timer);
  }, []);

  const activeMoments = React.useMemo(() => {
    const tenMinutesAgo = currentTime - 10 * 60 * 1000;
    
    const filtered = moments.filter(m => {
      const createdTime = new Date(m.createdAt).getTime();
      const isActive = createdTime > tenMinutesAgo;
      
      // If user is logged in, they are ALWAYS active on the map
      if (user && m.userId === user.id) return true;

      if (showFootprints) {
        return isActive && m.userId === user?.id;
      }
      return isActive;
    });

    const latestByUser = new Map<string, any>();
    filtered.forEach(m => {
      // Apply City Blur if needed
      const finalLat = privacy === 'city' ? m.lat + (Math.random() - 0.5) * 0.1 : m.lat;
      const finalLng = privacy === 'city' ? m.lng + (Math.random() - 0.5) * 0.1 : m.lng;
      
      const processed = { ...m, lat: finalLat, lng: finalLng };

      if (!latestByUser.has(m.userId)) {
        latestByUser.set(m.userId, processed);
      }
    });

    return Array.from(latestByUser.values());
  }, [moments, currentTime, showFootprints, user, privacy]);

  // Calculate Popular Sectors (Regions with highest density) based on ACTIVE moments
  const popularSectors = React.useMemo(() => {
    const sectors: Record<string, { lat: number, lng: number, count: number, name: string }> = {};
    activeMoments.forEach(m => {
      // Sector quantization: 10 degree blocks (~1000km)
      const latS = Math.floor(m.lat / 10) * 10;
      const lngS = Math.floor(m.lng / 10) * 10;
      const sectorKey = `${latS},${lngS}`;
      if (!sectors[sectorKey]) {
        sectors[sectorKey] = { 
            lat: latS + 5, 
            lng: lngS + 5, 
            count: 0, 
            name: `Sector_${latS}_${lngS}` 
          };
      }
      sectors[sectorKey].count++;
    });
    return Object.values(sectors).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [activeMoments]);

  // Handle Geolocation
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserPos(location);
          setCenterPos(location);
        },
        (err) => console.warn("Geolocation failed", err)
      );
    }
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden font-sans">
      <Atmosphere />
      
      {/* Navigation Rail */}
      <nav className="fixed top-0 left-0 right-0 z-40 px-6 py-6 flex justify-between items-start pointer-events-none">
        <div className="flex flex-col gap-4 pointer-events-auto invisible">
          {/* Branding removed */}
        </div>
        
        <div className="flex flex-col items-end gap-3 pointer-events-auto">
          <div className="flex flex-col gap-2 w-full min-w-[180px] items-end">
            <AuthButton className="w-full" />
            <button 
              onClick={() => setIsSocialOpen(true)}
              className="relative w-full p-4 bg-black/60 hover:bg-black/80 text-white rounded-xl backdrop-blur-md border border-white/10 transition-all group flex items-center justify-center gap-3"
              title="Social"
            >
              <Users size={18} className="text-cyan-400 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest">Network</span>
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[9px] font-black flex items-center justify-center rounded-full animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.8)] border border-black">
                  {pendingCount}
                </span>
              )}
            </button>
          </div>
          
          {mapMode === 'globe' && (
            <button 
              onClick={() => setShowFootprints(!showFootprints)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold tracking-[0.2em] uppercase transition-all shadow-xl group border ${
                showFootprints 
                ? 'bg-cyan-500 text-black border-cyan-400 shadow-cyan-500/20' 
                : 'bg-white/5 text-white border-white/10 hover:bg-white/10'
              }`}
            >
              <Compass size={14} className={showFootprints ? 'animate-spin' : ''} />
              {showFootprints ? 'My Beams' : 'Global'}
            </button>
          )}
        </div>
      </nav>

      {/* Main Connection Interface */}
      <main className="w-full h-full relative z-10">
        {mapMode === 'globe' ? (
          <GlobeLayer 
            moments={activeMoments} 
            gifts={STATIC_GIFTS}
            collectedGifts={collectedGifts.map(g => g.id)}
            onMomentClick={setSelectedMoment}
            onGiftClick={setSelectedGift}
            centerPos={centerPos}
            isRotating={isRotating}
            viewMode={viewMode}
            selectedMoment={selectedMoment}
            onZoomToCity={(pos) => {
              setMapCenter(pos);
              setMapMode('city');
            }}
          />
        ) : (
          <CityMapLayer 
            moments={activeMoments}
            activities={activities}
            gifts={STATIC_GIFTS}
            collectedGifts={collectedGifts.map(g => g.id)}
            onMomentClick={setSelectedMoment}
            onGiftClick={setSelectedGift}
            onClose={() => setMapMode('globe')}
            center={mapCenter || undefined}
          />
        )}
      </main>

      {/* Theme & Privacy HUD */}
      {mapMode === 'globe' && (
        <div className="fixed top-24 left-6 z-[120] flex flex-col gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              const modes: ViewMode[] = ['standard', 'ethereal', 'cyber'];
              const nextIndex = (modes.indexOf(viewMode) + 1) % modes.length;
              setViewMode(modes[nextIndex]);
            }}
            className={`p-4 rounded-2xl border transition-all flex flex-col items-start gap-1 backdrop-blur-xl ${
              viewMode === 'ethereal' 
                ? 'bg-purple-600/20 border-purple-400/50 shadow-[0_0_20px_rgba(192,132,252,0.3)]' 
                : viewMode === 'cyber'
                ? 'bg-cyan-600/20 border-cyan-400/50 shadow-[0_0_20px_rgba(34,211,238,0.3)]'
                : 'bg-black/40 border-white/10'
            }`}
          >
            <div className="flex items-center gap-2">
              <Sparkles size={16} className={viewMode !== 'standard' ? 'text-pink-400' : 'text-white/40'} />
              <span className="text-white font-bold text-xs uppercase tracking-widest">Dimension</span>
            </div>
            <span className="text-[9px] font-mono opacity-50 uppercase">{viewMode} Mode</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setPrivacy(prev => prev === 'precise' ? 'city' : 'precise')}
            className={`p-4 rounded-2xl border transition-all flex flex-col items-start gap-1 backdrop-blur-xl ${
              privacy === 'city' 
                ? 'bg-cyan-400/20 border-cyan-400/50' 
                : 'bg-black/40 border-white/10'
            }`}
          >
            <div className="flex items-center gap-2">
              <Zap size={16} className={privacy === 'city' ? 'text-cyan-400' : 'text-white/40'} />
              <span className="text-white font-bold text-xs uppercase tracking-widest">Cloak</span>
            </div>
            <span className="text-[9px] font-mono opacity-50 uppercase">{privacy}</span>
          </motion.button>
        </div>
      )}

      <WalletPanel
        collectedGifts={collectedGifts}
        onRemove={removeGift}
      />

      {/* Interface Overlays */}
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-6 w-full max-w-md px-6">
        <div className="glass-dark rounded-3xl p-2 flex gap-2 w-full shadow-2xl pointer-events-auto">
          <button 
            onClick={() => setIsRotating(!isRotating)}
            className={`px-4 rounded-2xl transition-all flex items-center justify-center ${isRotating ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-white text-black hover:bg-white/80'}`}
            title={isRotating ? "Stop Rotation" : "Start Rotation"}
          >
            {isRotating ? <Pause size={16} /> : <Play size={16} />}
          </button>

          <button 
            onClick={() => setIsActivityModalOpen(true)}
            className="flex-1 py-4 bg-pink-500 text-white rounded-2xl text-[8px] font-bold uppercase tracking-widest hover:bg-pink-600 transition-all flex items-center justify-center gap-1 shadow-[0_0_20px_rgba(236,72,153,0.2)] border border-pink-400/20"
          >
            <Sparkles size={14} />
            Lobby
          </button>

          <button 
            onClick={() => setIsUploadOpen(true)}
            className="flex-1 py-4 bg-white text-black rounded-2xl text-[8px] font-bold uppercase tracking-widest hover:scale-[0.98] transition-all flex items-center justify-center gap-1"
          >
            <Plus size={14} />
            Post
          </button>
          <button 
            onClick={() => setIsGalleryOpen(true)}
            className="px-6 py-4 bg-white/5 text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex-1"
          >
            Archive
          </button>
        </div>

        <div className="flex items-center gap-8 text-[10px] font-mono text-white/40 uppercase tracking-[0.3em]">
          <button 
            onClick={fetchMoments}
            className="flex items-center gap-2 hover:text-cyan-400 transition-colors pointer-events-auto"
          >
            <GlobeIcon size={12} className={loading ? 'animate-spin' : ''} />
            <span>Pulse: {moments.length}</span>
          </button>
          <div className="flex items-center gap-2">
            <Zap size={12} className="text-purple-400" />
            <span>Sys_Stable</span>
          </div>
        </div>
      </div>

      {/* Panels */}
      <ActivityModal 
        isOpen={isActivityModalOpen}
        onClose={() => setIsActivityModalOpen(false)}
        onSuccess={() => fetchActivities()}
        user={user as any}
        userPos={userPos || null}
      />

      <MomentDetail 
        moment={selectedMoment} 
        onClose={() => setSelectedMoment(null)} 
        onLocate={(m) => {
          setCenterPos({ lat: m.lat, lng: m.lng });
        }}
        viewMode={viewMode}
      />
      
      <GalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        moments={moments}
        onSelectMoment={(m) => {
          setSelectedMoment(m);
          setCenterPos({ lat: m.lat, lng: m.lng });
          setIsGalleryOpen(false);
        }}
        onLocateMoment={(m) => {
          setCenterPos({ lat: m.lat, lng: m.lng });
          setIsGalleryOpen(false);
          // Optional: also select it to show details
          setSelectedMoment(m);
        }}
      />
      
      <UploadModal 
        isOpen={isUploadOpen} 
        onClose={() => setIsUploadOpen(false)}
        onSuccess={() => {
          setTimeout(() => fetchMoments(), 1000);
          triggerFireworks();
          triggerBigBurst();
        }}
        userPos={userPos}
      />

      {loading && (
        <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center">
          <div className="flex flex-col items-center gap-6">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 border-2 border-white/10 rounded-full" />
              <div className="absolute inset-0 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin shadow-[0_0_20px_rgba(34,211,238,0.5)]" />
            </div>
            <p className="text-white font-mono text-xs font-bold uppercase tracking-[0.4em] animate-pulse">Initializing_Earth</p>
          </div>
        </div>
      )}

      <SocialSidebar isOpen={isSocialOpen} onClose={() => setIsSocialOpen(false)} />

      {/* Gift Collection Popup */}
      <AnimatePresence>
        {selectedGift && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 sm:p-0">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
              onClick={() => setSelectedGift(null)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm glass-dark p-8 rounded-[40px] border border-white/10 shadow-2xl flex flex-col items-center text-center overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-cyan-400 via-purple-500 to-cyan-400 animate-gradient-x" />
              
              <div className="w-32 h-32 rounded-full bg-cyan-400/10 flex items-center justify-center mb-6 relative">
                <div className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-400/30 animate-spin-slow" />
                <motion.img 
                  animate={{ y: [-10, 10, -10], rotate: [0, 5, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  src={selectedGift.textureUrl} 
                  className="w-20 h-20 object-contain drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]" 
                  alt="" 
                />
              </div>

              <h2 className="text-white font-black text-2xl tracking-tighter uppercase mb-1">Signal_Detected!</h2>
              <p className="text-cyan-400 font-bold text-lg uppercase tracking-tight mb-2">{selectedGift.label || 'Unknown Asset'}</p>
              <p className="text-white/40 font-mono text-[10px] uppercase tracking-widest mb-8">Payload: {selectedGift.type}_Module v{selectedGift.value}</p>

              <div className="grid grid-cols-2 gap-4 w-full mb-8">
                <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                  <span className="block text-[8px] font-mono text-white/30 uppercase tracking-widest mb-1">Energy_Yield</span>
                  <span className="text-white font-bold text-lg leading-none">{selectedGift.value} λ</span>
                </div>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                  <span className="block text-[8px] font-mono text-white/30 uppercase tracking-widest mb-1">Type_Class</span>
                  <span className="text-white font-bold text-lg leading-none uppercase">{selectedGift.type}</span>
                </div>
              </div>

              <div className="flex flex-col w-full gap-3">
                {collectedGifts.some(g => g.id === selectedGift.id) ? (
                  <div className="w-full py-4 bg-white/10 text-white/40 font-black uppercase tracking-[0.2em] rounded-2xl border border-white/5 flex items-center justify-center gap-2">
                    <CheckCircle2 size={20} className="text-green-500" />
                    Already_Collected
                  </div>
                ) : (
                  <button
                    onClick={handleCollectGift}
                    className="w-full py-4 bg-white text-black font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-cyan-400 transition-all flex items-center justify-center gap-2 group"
                  >
                    <PackageCheck size={20} className="group-hover:scale-125 transition-transform" />
                    Initialize_Transfer
                  </button>
                )}
                <button
                  onClick={() => setSelectedGift(null)}
                  className="w-full py-3 bg-white/5 text-white/40 font-bold uppercase tracking-widest text-[10px] rounded-xl hover:bg-white/10 transition-all"
                >
                  Close_Archive
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
