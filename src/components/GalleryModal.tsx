import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Grid, Trash2, ExternalLink, Loader2 } from 'lucide-react';
import { Moment } from '../types';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface GalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  moments: Moment[];
  onSelectMoment: (moment: Moment) => void;
  onLocateMoment: (moment: Moment) => void;
}

export const GalleryModal: React.FC<GalleryModalProps> = ({ 
  isOpen, 
  onClose, 
  moments, 
  onSelectMoment,
  onLocateMoment 
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const userMoments = moments.filter(m => m.userId === user?.id);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user));
  }, [isOpen]);

  const handleDelete = async (e: React.MouseEvent, moment: Moment) => {
    e.stopPropagation();
    if (!window.confirm("CONFIRM_TERMINATION: ARE YOU SURE?")) return;

    setDeletingId(moment.id);
    try {
      const { error } = await supabase
        .from('moments')
        .delete()
        .eq('id', moment.id);

      if (error) {
        console.error('Archive delete error details:', error);
        throw error;
      }
    } catch (err: any) {
      console.error('Archive deletion error:', err);
      alert(`DELETION_FAILURE: ${err.message || 'Permission denied or network issue.'}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-end">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-xl h-full glass-dark border-l border-white/10 shadow-2xl flex flex-col"
          >
            <div className="p-8 border-b border-white/5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-pink-400 flex items-center justify-center text-black">
                    <Grid size={18} />
                  </div>
                  <h3 className="text-white font-bold text-xl tracking-tight">Archive</h3>
                </div>
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-[0.2em] mt-1 ml-1">{userMoments.length} Signals</p>
              </div>
              <button 
                onClick={onClose} 
                className="p-3 bg-white/5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-all group"
              >
                <X size={20} className="group-hover:rotate-90 transition-transform duration-300" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              {userMoments.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center">
                  <div className="w-20 h-20 rounded-full border-2 border-dashed border-white/10 flex items-center justify-center text-white/10 mb-6">
                    <Grid size={32} />
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">No local signals detected in archive.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-6">
                  {userMoments.map(m => (
                    <motion.div 
                      key={m.id} 
                      layout
                      onClick={() => onSelectMoment(m)}
                      className="group relative aspect-[3/4] rounded-3xl overflow-hidden border border-white/10 cursor-pointer hover:border-cyan-400/50 transition-all bg-black shadow-lg"
                    >
                      {m.mediaType === 'video' ? (
                        <video src={m.mediaUrl} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all duration-700" />
                      ) : (
                        <img src={m.mediaUrl || (m as any).imageUrl} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all duration-700" alt="" />
                      )}
                      
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col items-center justify-center gap-4">
                        <div className="flex gap-4 transform translate-y-4 group-hover:translate-y-0 transition-transform">
                          <button 
                            onClick={(e) => handleDelete(e, m)}
                            disabled={deletingId === m.id}
                            className="p-3 bg-red-500 text-white rounded-2xl hover:bg-red-600 transition-all shadow-xl disabled:opacity-50"
                          >
                            {deletingId === m.id ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              onLocateMoment(m);
                            }}
                            className="p-3 bg-cyan-400 text-black rounded-2xl hover:bg-white transition-all shadow-xl hover:scale-110 active:scale-95"
                            title="Locate Signal"
                          >
                            <ExternalLink size={18} />
                          </button>
                        </div>
                      </div>

                      <div className="absolute bottom-4 left-4 right-4">
                        <div className="flex justify-between items-center mb-2">
                           <span className="text-[8px] font-mono text-cyan-400 uppercase tracking-widest leading-none">Signal_Strength</span>
                           <span className="text-[10px] font-mono text-white leading-none">{m.giftCount}</span>
                        </div>
                        <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-400" style={{ width: `${Math.min(m.giftCount * 2, 100)}%` }} />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-8 border-t border-white/5 bg-black/40">
              <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
                <span className="uppercase tracking-widest">Global_Status: ACTIVE</span>
                <span className="text-cyan-400/50 font-bold">BEAM_PROTOCOL_SECURED</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
