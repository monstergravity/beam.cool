import React, { useState, useMemo } from 'react';
import Map, { Marker, Popup, NavigationControl } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Moment, Activity, MapGift } from '../types';
import { Users, MapPin, Sparkles, X, Heart, MessageSquare, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '';
const hasValidKey = Boolean(MAPBOX_TOKEN) && MAPBOX_TOKEN !== 'YOUR_MAPBOX_TOKEN';

interface CityMapLayerProps {
  moments: Moment[];
  activities: Activity[];
  gifts: MapGift[];
  collectedGifts: string[];
  onMomentClick: (moment: Moment) => void;
  onGiftClick: (gift: MapGift) => void;
  onClose: () => void;
  center?: { lat: number; lng: number };
}

export const CityMapLayer: React.FC<CityMapLayerProps> = ({ 
  moments, 
  activities, 
  gifts,
  collectedGifts,
  onMomentClick, 
  onGiftClick,
  onClose,
  center = { lat: 35.6762, lng: 139.6503 } // Tokyo default
}) => {
  const [popCount, setPopCount] = useState(0);
  const [mapStyle, setMapStyle] = useState('mapbox://styles/mapbox/dark-v11');

  const STYLES = {
    standard: 'mapbox://styles/mapbox/dark-v11',
    streets: 'mapbox://styles/mapbox/streets-v12',
    satellite: 'mapbox://styles/mapbox/satellite-v9',
    outdoors: 'mapbox://styles/mapbox/outdoors-v12'
  };

  if (!hasValidKey) {
    return (
      <div className="fixed inset-0 z-[200] bg-slate-900 flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-6">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto">
            <MapPin className="text-red-500" size={40} />
          </div>
          <h2 className="text-2xl font-bold text-white">Mapbox Token Required</h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            To view city street details, please add your Mapbox Access Token in 
            <strong> Settings → Secrets → VITE_MAPBOX_ACCESS_TOKEN</strong>.
          </p>
          <button 
            onClick={onClose}
            className="px-8 py-3 bg-white text-black font-bold rounded-xl uppercase tracking-widest text-[10px]"
          >
            Back to Globe
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[150] bg-black">
      <Map
        initialViewState={{
          latitude: center.lat,
          longitude: center.lng,
          zoom: 15
        }}
        mapStyle={mapStyle}
        mapboxAccessToken={MAPBOX_TOKEN}
        style={{ width: '100%', height: '100%' }}
        onRender={(evt) => {
          const map = evt.target;
          const bounds = map.getBounds();
          if (bounds) {
            const count = moments.filter(m => 
              m.lng >= bounds.getWest() && 
              m.lng <= bounds.getEast() && 
              m.lat >= bounds.getSouth() && 
              m.lat <= bounds.getNorth()
            ).length;
            setPopCount(count);
          }
        }}
      >
        <NavigationControl position="bottom-left" />

        {/* Controls */}
        <div className="absolute top-6 left-6 z-[160] flex flex-col gap-4">
          <div className="px-6 py-4 bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-cyan-400/20 flex items-center justify-center text-cyan-400 border border-cyan-400/20">
              <Users size={18} />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest leading-none mb-1">Local_Pop</span>
              <span className="text-xl font-bold text-white tracking-tighter leading-none">{popCount}</span>
            </div>
          </div>

          {/* Map Style Toggle */}
          <div className="flex items-center gap-2 p-1.5 bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl self-start">
            {Object.entries(STYLES).map(([name, url]) => (
              <button
                key={name}
                onClick={() => setMapStyle(url)}
                className={`px-4 py-2 rounded-xl text-[9px] font-bold uppercase tracking-widest transition-all ${
                  mapStyle === url ? 'bg-white text-black' : 'text-white/40 hover:text-white'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Branding Bottom Right */}
        <div className="absolute bottom-10 right-10 z-[160] pointer-events-none">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-white flex items-center justify-center rounded-xl rotate-12 shadow-2xl">
              <Zap size={20} className="text-black fill-black" />
            </div>
            <div className="text-right">
              <h1 className="text-white font-bold text-xl tracking-tighter leading-none">BEAM.COOL</h1>
              <p className="text-[10px] text-cyan-400 font-mono tracking-widest uppercase opacity-70 leading-tight">Live in the moment</p>
            </div>
          </div>
        </div>

        {/* User Moments */}
        {moments.map(m => (
          <Marker
            key={m.id}
            latitude={m.lat}
            longitude={m.lng}
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              onMomentClick(m);
            }}
          >
            <div className="group relative cursor-pointer">
              <div className="w-12 h-12 rounded-2xl border-4 border-white shadow-2xl overflow-hidden transform group-hover:scale-125 transition-all duration-300 bg-slate-800">
                <img src={m.mediaUrl} className="w-full h-full object-cover" alt="" />
              </div>
              <div className="absolute inset-0 -m-1 rounded-2xl border-2 border-cyan-400/50 animate-pulse pointer-events-none"></div>
            </div>
          </Marker>
        ))}

        {/* Activities */}
        {activities.map(a => (
          <ActivityMarker key={a.id} activity={a} />
        ))}

        {/* Gifts */}
        {gifts.map(gift => (
          <Marker
            key={gift.id}
            latitude={gift.lat}
            longitude={gift.lng}
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              onGiftClick(gift);
            }}
          >
            <motion.div
              animate={{ 
                y: [0, -10, 0],
                rotate: [0, 5, -5, 0]
              }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className={`cursor-pointer transform hover:scale-125 transition-transform ${
                collectedGifts.includes(gift.id) ? 'opacity-30 grayscale' : 'opacity-100'
              }`}
            >
              <div className="relative">
                <img src={gift.textureUrl} className="w-10 h-10 object-contain drop-shadow-xl" alt="" />
                {!collectedGifts.includes(gift.id) && (
                  <div className="absolute inset-0 bg-cyan-400/20 blur-xl animate-pulse rounded-full" />
                )}
              </div>
            </motion.div>
          </Marker>
        ))}
      </Map>
    </div>
  );
};

const ActivityMarker: React.FC<{ activity: Activity }> = ({ activity }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <>
      <Marker
        latitude={activity.lat}
        longitude={activity.lng}
        onClick={(e) => {
          e.originalEvent.stopPropagation();
          setIsOpen(true);
        }}
      >
        <div className="flex flex-col items-center">
          <motion.div 
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-10 h-10 rounded-full bg-pink-500 flex items-center justify-center text-white shadow-lg border-2 border-white cursor-pointer relative z-20"
          >
            {activity.type === 'cosplay' && <Sparkles size={18} />}
            {activity.type === 'hiking' && <MapPin size={18} />}
            {activity.type === 'travel' && <Heart size={18} />}
          </motion.div>
        </div>
      </Marker>

      {isOpen && (
        <Popup
          latitude={activity.lat}
          longitude={activity.lng}
          offset={25}
          closeButton={false}
          onClose={() => setIsOpen(false)}
          anchor="bottom"
          className="z-[200] rounded-2xl overflow-hidden shadow-2xl"
        >
          <div className="p-1 min-w-[200px] bg-white">
            <div className="flex items-center gap-2 mb-3">
              <img src={activity.userPhoto} className="w-8 h-8 rounded-full" alt="" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-900">{activity.userName}</span>
                <span className="text-[8px] text-slate-500 uppercase font-mono">{activity.type} Activity</span>
              </div>
            </div>
            <h4 className="font-bold text-sm text-slate-900 mb-1">{activity.title}</h4>
            <p className="text-[10px] text-slate-600 leading-relaxed mb-3">
              {activity.description}
            </p>
            <div className="flex gap-2">
              <button className="flex-1 py-2 bg-pink-500 text-white rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center justify-center gap-2">
                <Heart size={12} fill="currentColor" /> Join
              </button>
              <button className="p-2 bg-slate-100 text-slate-600 rounded-lg">
                <MessageSquare size={12} />
              </button>
            </div>
          </div>
        </Popup>
      )}
    </>
  );
};
