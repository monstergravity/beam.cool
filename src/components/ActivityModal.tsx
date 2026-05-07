import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, MapPin, Heart, Plus, Users, Clock, Search, Navigation } from 'lucide-react';
import Map, { Marker, NavigationControl, MapRef } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '';

interface ActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user: User | null;
  userPos: { lat: number; lng: number } | null;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({ isOpen, onClose, onSuccess, user, userPos }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'travel' | 'cosplay' | 'hiking' | 'other'>('travel');
  const [loading, setLoading] = useState(false);
  const [selectedPos, setSelectedPos] = useState<{ lat: number; lng: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const mapRef = useRef<MapRef | null>(null);

  useEffect(() => {
    if (userPos && !selectedPos) {
      setSelectedPos(userPos);
    }
  }, [userPos, selectedPos]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const resp = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?access_token=${MAPBOX_TOKEN}`);
      const data = await resp.json();
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        setSelectedPos({ lat, lng });
        
        // Fly to result
        if (mapRef.current) {
          mapRef.current.flyTo({
            center: [lng, lat],
            zoom: 12,
            duration: 2000
          });
        }
      }
    } catch (err) {
      console.error('Geocoding error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedPos) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('activities')
        .insert([{
          user_id: user.id,
          user_name: user.user_metadata?.full_name || user.email?.split('@')[0],
          user_photo: user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`,
          title,
          description,
          type,
          lat: selectedPos.lat,
          lng: selectedPos.lng
        }]);

      if (error) throw error;
      onSuccess();
      onClose();
      // Reset form
      setTitle('');
      setDescription('');
      setType('travel');
      setSearchQuery('');
    } catch (err) {
      console.error('Error posting activity:', err);
      alert('Failed to post activity');
    } finally {
      setLoading(false);
    }
  };

  const recenterToMe = () => {
    if (userPos) {
      setSelectedPos(userPos);
      if (mapRef.current) {
        mapRef.current.flyTo({
          center: [userPos.lng, userPos.lat],
          zoom: 14,
          duration: 1500
        });
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 sm:p-12 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-md"
          />
          
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-4xl bg-[#0A0C10] border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl my-auto"
          >
            <div className="p-8 border-b border-white/5 flex items-center justify-between bg-black/40">
              <div>
                <h3 className="text-white font-bold text-xl tracking-tight leading-none mb-1">Create Activity</h3>
                <p className="text-[10px] text-pink-400 font-mono uppercase tracking-widest opacity-60">Find your tribe</p>
              </div>
              <button 
                onClick={onClose} 
                className="p-2 hover:bg-white/5 rounded-full text-white/50 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex flex-col md:flex-row h-[80vh] md:h-[650px]">
              {/* Form Side */}
              <div className="flex-1 p-8 overflow-y-auto custom-scrollbar border-r border-white/5">
                <form onSubmit={handleSubmit} className="space-y-8">
                  <div className="space-y-6">
                    {/* Category */}
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { id: 'travel', label: 'Partner', icon: Heart, color: 'bg-rose-500' },
                        { id: 'cosplay', label: 'Cosplay', icon: Sparkles, color: 'bg-purple-600' },
                        { id: 'hiking', label: 'Hiking', icon: MapPin, color: 'bg-emerald-500' },
                        { id: 'other', label: 'Other', icon: Users, color: 'bg-blue-500' },
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setType(cat.id as any)}
                          className={`flex items-center gap-3 p-4 rounded-2xl transition-all border ${
                            type === cat.id 
                              ? `${cat.color} border-transparent text-white shadow-lg` 
                              : 'bg-white/5 border-white/5 text-slate-500 hover:bg-white/10'
                          }`}
                        >
                          <cat.icon size={16} />
                          <span className="text-[10px] font-bold uppercase tracking-widest">{cat.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] text-slate-400 font-mono uppercase tracking-[0.2em] ml-1">Title</label>
                        <input 
                          required
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="What's happening?"
                          className="w-full bg-white/[0.03] border border-white/5 rounded-2xl px-6 py-4 text-white font-mono text-xs focus:outline-none focus:border-pink-500/50 transition-all shadow-inner"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] text-slate-400 font-mono uppercase tracking-[0.2em] ml-1">Details</label>
                        <textarea 
                          required
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          rows={3}
                          placeholder="Details..."
                          className="w-full bg-white/[0.03] border border-white/5 rounded-2xl px-6 py-4 text-white font-mono text-xs focus:outline-none focus:border-pink-500/50 transition-all resize-none shadow-inner"
                        />
                      </div>
                    </div>
                  </div>

                  <button 
                    type="submit"
                    disabled={loading || !user || !selectedPos}
                    className="w-full py-5 bg-white text-black font-bold rounded-2xl text-[10px] uppercase tracking-[0.3em] transition-all hover:bg-pink-400 hover:scale-[0.99] active:scale-95 disabled:opacity-30 shadow-xl"
                  >
                    {loading ? 'Deploying...' : 'Launch Activity'}
                  </button>
                </form>
              </div>

              {/* Map Side */}
              <div className="flex-[1.2] relative bg-slate-900 overflow-hidden">
                <div className="absolute top-4 left-4 right-4 z-10">
                  <form onSubmit={handleSearch} className="relative group">
                    <input 
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search location (e.g. Paris, NYC...)"
                      className="w-full bg-black/80 backdrop-blur-xl border border-white/20 rounded-xl px-12 py-4 text-white text-xs font-mono focus:outline-none focus:border-pink-500 transition-all shadow-2xl"
                    />
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within:text-pink-400 transition-colors" />
                    <button 
                      type="submit"
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-pink-500 rounded-lg text-white hover:bg-pink-600 transition-colors"
                    >
                      {isSearching ? <Clock size={14} className="animate-spin" /> : <Search size={14} />}
                    </button>
                  </form>
                </div>

                <div className="w-full h-full">
                  {selectedPos && MAPBOX_TOKEN ? (
                    <Map
                      ref={mapRef}
                      initialViewState={{
                        latitude: selectedPos.lat,
                        longitude: selectedPos.lng,
                        zoom: 12
                      }}
                      mapStyle="mapbox://styles/mapbox/dark-v11"
                      mapboxAccessToken={MAPBOX_TOKEN}
                      onClick={(e) => setSelectedPos({ lat: e.lngLat.lat, lng: e.lngLat.lng })}
                    >
                      <NavigationControl position="bottom-right" />
                      <Marker 
                        latitude={selectedPos.lat} 
                        longitude={selectedPos.lng}
                        draggable
                        onDragEnd={(e) => setSelectedPos({ lat: e.lngLat.lat, lng: e.lngLat.lng })}
                      >
                        <div className="p-1 bg-pink-500 rounded-full border-2 border-white shadow-lg animate-bounce">
                          <MapPin size={24} className="text-white" />
                        </div>
                      </Marker>
                      
                      {/* Return to My Pos */}
                      <div className="absolute bottom-4 left-4 z-10">
                        <button 
                          onClick={recenterToMe}
                          className="p-4 bg-black/80 backdrop-blur-xl border border-white/20 rounded-xl text-white hover:bg-black transition-all flex items-center gap-2 group"
                          title="Recenter to Me"
                        >
                          <Navigation size={18} className="group-hover:text-pink-400 transition-colors" />
                        </button>
                      </div>
                    </Map>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 p-8 text-center space-y-4">
                      <div className="w-12 h-12 bg-pink-500/20 rounded-full flex items-center justify-center border border-pink-500/30">
                        <MapPin className="text-pink-500 animate-pulse" />
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono uppercase tracking-[0.3em]">
                        Initializing Satellite...
                      </p>
                    </div>
                  )}
                </div>
                
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 py-2 px-6 bg-black/90 backdrop-blur-md rounded-full border border-white/10 text-[9px] font-mono text-white/50 pointer-events-none shadow-2xl">
                  CLICK OR DRAG MARKER TO SET TARGET
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
