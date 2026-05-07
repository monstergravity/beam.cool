import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Wallet, X, Clock, MapPin, Hash, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { CollectedGift } from '../types';

interface WalletPanelProps {
  collectedGifts: CollectedGift[];
  onRemove: (id: string) => void;
}

export const WalletPanel: React.FC<WalletPanelProps> = ({ collectedGifts, onRemove }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-6 left-6 z-[120]">
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 bg-black/80 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl group transition-all hover:border-cyan-400/50"
      >
        <div className="relative">
          <Wallet className="text-cyan-400" size={24} />
          {collectedGifts.length > 0 && (
            <span className="absolute -top-2 -right-2 bg-purple-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-black animate-pulse">
              {collectedGifts.length}
            </span>
          )}
        </div>
        <div className="flex flex-col items-start pr-2">
          <span className="text-white font-bold text-sm tracking-tight leading-none mb-1">Treasures</span>
          <span className="text-cyan-400/60 font-mono text-[9px] uppercase tracking-widest leading-none">Wallet</span>
        </div>
        {isOpen ? <ChevronDown size={14} className="text-white/30" /> : <ChevronUp size={14} className="text-white/30" />}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="absolute bottom-20 left-0 w-80 max-h-[500px] bg-black/90 backdrop-blur-2xl border border-white/10 rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(34,211,238,0.1)] flex flex-col"
          >
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-white font-bold tracking-tight">Items</h3>
              <span className="text-[10px] font-mono text-cyan-400/40 uppercase">v1.2.4</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {collectedGifts.length === 0 ? (
                <div className="text-center py-12 opacity-30">
                  <div className="w-12 h-12 rounded-full border-2 border-dashed border-white/40 flex items-center justify-center mx-auto mb-4">
                    <Wallet size={20} />
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-widest">No_Items_Detected</p>
                </div>
              ) : (
                collectedGifts.map((gift) => (
                  <motion.div
                    layout
                    key={`${gift.id}-${gift.collectedAt}`}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-3 bg-white/5 border border-white/5 rounded-2xl flex gap-3 relative group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400/10 to-purple-500/10 flex items-center justify-center border border-white/10 overflow-hidden shrink-0">
                      <img src={gift.textureUrl} className="w-8 h-8 object-contain" alt="" />
                    </div>
                    
                    <div className="flex-1 flex flex-col min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-white font-bold text-xs truncate uppercase tracking-tight">{gift.type}_Collector</span>
                        <span className="text-cyan-400 font-bold text-xs">+{gift.value}</span>
                      </div>
                      
                      <div className="flex flex-col gap-1 mt-2">
                        <div className="flex items-center gap-2 opacity-50">
                          <Clock size={10} className="text-white" />
                          <span className="text-[9px] text-white font-mono">{new Date(gift.collectedAt).toLocaleTimeString()}</span>
                        </div>
                        <div className="flex items-center gap-2 opacity-50">
                          <MapPin size={10} className="text-white" />
                          <span className="text-[9px] text-white font-mono truncate">{gift.lat.toFixed(2)}, {gift.lng.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={() => onRemove(gift.id)}
                      className="absolute top-2 right-2 p-1.5 bg-red-500/10 text-red-400 rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 hover:text-white"
                    >
                      <Trash2 size={12} />
                    </button>
                  </motion.div>
                ))
              )}
            </div>

            <div className="p-4 bg-white/5 border-t border-white/5 flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-[8px] text-white/40 uppercase font-mono tracking-widest">Total_Assets</span>
                <span className="text-white font-bold text-lg leading-none mt-1">
                  {collectedGifts.reduce((acc, g) => acc + g.value, 0)}
                </span>
              </div>
              <div className="px-3 py-1.5 bg-cyan-400/10 border border-cyan-400/30 rounded-lg">
                <span className="text-cyan-400 text-[10px] font-bold font-mono">STABLE_STATE</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
