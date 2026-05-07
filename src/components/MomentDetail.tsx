import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Heart, Star, Zap, Trash2, MapPin, Share2, Globe, Clock, Loader2, UserPlus, Check } from 'lucide-react';
import { Moment, ViewMode } from '../types';
import { supabase, sendFriendRequest } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface MomentDetailProps {
  moment: Moment | null;
  onClose: () => void;
  onLocate?: (moment: Moment) => void;
  viewMode?: ViewMode;
}

export const MomentDetail: React.FC<MomentDetailProps> = ({ moment, onClose, onLocate, viewMode = 'standard' }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [localGiftCount, setLocalGiftCount] = useState(moment?.giftCount || 0);
  const [friendStatus, setFriendStatus] = useState<'none' | 'pending' | 'accepted'>('none');

  const isOwner = user && moment ? user.id === moment.userId : false;

  useEffect(() => {
    // Auth check
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u && moment) checkFriendStatus(u.id, moment.userId);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [moment]);

  const checkFriendStatus = async (uid: string, targetId: string) => {
    if (uid === targetId) return;
    const { data } = await supabase
      .from('friends')
      .select('status')
      .or(`and(user_id.eq.${uid},friend_id.eq.${targetId}),and(user_id.eq.${targetId},friend_id.eq.${uid})`)
      .maybeSingle();
    
    if (data) setFriendStatus(data.status as any);
    else setFriendStatus('none');
  };

  const handleAddFriend = async () => {
    if (!user || !moment) return;
    setFriendStatus('pending');
    const { error } = await sendFriendRequest(user.id, moment.userId);
    if (error) {
      console.error(error);
      setFriendStatus('none');
    }
  };

  useEffect(() => {
    if (moment) setLocalGiftCount(moment.giftCount || 0);
  }, [moment]);

  const sendGift = async () => {
    if (!moment || !user) {
      console.log('Gift blocked: moment or user missing', { moment, user });
      return;
    }
    
    const newCount = localGiftCount + 1;
    setLocalGiftCount(newCount);
    
    try {
      const { error } = await supabase
        .from('moments')
        .update({ gift_count: newCount })
        .eq('id', moment.id);

      if (error) {
        console.error('Points increment failed:', error);
        setLocalGiftCount(prev => prev - 1);
        alert(`GIFT_ERROR: ${error.message}`);
      }
    } catch (err: any) {
      setLocalGiftCount(prev => prev - 1);
    }
  };

  const handleDelete = async () => {
    if (!moment || !user) {
      console.log('Delete blocked: moment or user missing', { moment, user });
      return;
    }
    
    if (!window.confirm("ARE YOU SURE YOU WANT TO TERMINATE THIS BEAM?")) return;

    setIsDeleting(true);
    console.log('Attempting to delete moment:', moment.id);

    try {
      const { error, data, status } = await supabase
        .from('moments')
        .delete()
        .eq('id', moment.id)
        .select();

      console.log('Delete Response:', { status, data, error });

      if (error) {
        console.error('Delete operation failed:', error);
        throw error;
      };
      
      // status 204 is normal for delete, but since we used .select(), we expect data
      if ((data && data.length > 0) || status === 204) {
        console.log('Delete success confirmed.');
        onClose();
        // Refresh page logic could go here if needed
        window.location.reload(); 
      } else {
        throw new Error(`Delete failed. Rows affected: 0. Status: ${status}. This usually means your Supabase RLS policy is missing or your User ID doesn't match.`);
      }
    } catch (err: any) {
      console.error('Full delete error object:', err);
      alert(`SYSTEM_ERROR: ${err.message || 'Check your Row Level Security (RLS) policies.'}`);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!moment) return null;

  return (
    <AnimatePresence>
      {moment && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 z-50 w-full sm:w-[480px] glass-dark shadow-2xl flex flex-col border-l border-white/10"
          >
            {/* Media Canvas */}
            <div className="relative aspect-[3/4] bg-black group overflow-hidden">
              {moment.mediaType === 'video' ? (
                <video 
                  src={moment.mediaUrl} 
                  className="w-full h-full object-cover" 
                  autoPlay 
                  loop 
                  muted 
                  playsInline
                />
              ) : (
                <img src={moment.mediaUrl || (moment as any).imageUrl} className="w-full h-full object-cover" alt="" />
              )}
              
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#010103] to-transparent" />
              <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#010103]/80 to-transparent" />

              <button 
                onClick={onClose}
                disabled={isDeleting}
                className="absolute top-8 right-8 w-12 h-12 bg-white/10 hover:bg-white text-white hover:text-black rounded-2xl backdrop-blur-xl transition-all border border-white/10 flex items-center justify-center disabled:opacity-50"
              >
                <X size={20} />
              </button>

              {/* Instant Like Button */}
              <div className="absolute bottom-28 right-8 z-20">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => sendGift()}
                  className="w-14 h-14 rounded-full bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-[0_0_20px_rgba(244,63,94,0.4)] border border-white/20 group"
                >
                  <Heart size={24} className="text-white fill-white group-hover:scale-125 transition-transform" />
                </motion.button>
              </div>

              <div className="absolute bottom-8 left-8 right-8 z-10">
                <div className="flex items-center gap-4 relative">
                  {viewMode === 'ethereal' && (
                    <div className="absolute left-1/2 top-11 -translate-x-1/2 -translate-y-1/2 w-48 h-48 pointer-events-none opacity-40">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                        className="w-full h-full border-2 border-dashed border-pink-400 rounded-full"
                      />
                      <motion.div
                        animate={{ rotate: -360 }}
                        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                        className="absolute inset-4 border border-purple-400 rounded-full"
                      />
                    </div>
                  )}
                  <img src={moment.userPhoto} className="w-11 h-11 rounded-full border-2 border-white shadow-2xl object-cover bg-slate-800 relative z-10" alt="" />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold text-lg tracking-tight leading-none drop-shadow-md">{moment.userName}</span>
                      {!isOwner && user && (
                        <button 
                          onClick={handleAddFriend}
                          disabled={friendStatus !== 'none'}
                          className={`px-3 py-1 rounded-full text-[9px] font-mono font-bold uppercase transition-all flex items-center gap-1.5 shadow-lg ${
                            friendStatus === 'accepted' ? 'bg-green-500/20 text-green-400 border border-green-500/30 backdrop-blur-md' :
                            friendStatus === 'pending' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 backdrop-blur-md' :
                            'bg-cyan-400 text-black hover:bg-white hover:scale-105 active:scale-95'
                          }`}
                        >
                          {friendStatus === 'accepted' ? <Check size={10} /> : <UserPlus size={10} />}
                          {friendStatus === 'accepted' ? 'Linked' : friendStatus === 'pending' ? 'Pending' : 'Link_Friend'}
                        </button>
                      )}
                    </div>
                    <span className="text-cyan-400 font-mono text-[10px] uppercase tracking-widest mt-1 opacity-90 drop-shadow-md">{moment.city || 'EARTH_COORDS'}</span>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {moment.tags?.map((tag, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded-full bg-white/10 border border-white/5 text-[8px] font-mono font-bold text-white/60 uppercase tracking-widest backdrop-blur-md">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-8">
              <div className="space-y-4">
                <div className="flex items-center gap-6 text-slate-500 font-mono text-[10px] uppercase tracking-[0.2em] border-b border-white/5 pb-4">
                  <div className="flex items-center gap-2">
                    <MapPin size={12} className="text-cyan-400" />
                    <span>ENCRYPTED_LOC</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={12} className="text-purple-400" />
                    <span>Active_Signal</span>
                  </div>
                </div>
                <p className="text-white/80 text-lg leading-relaxed font-light italic">
                  "{moment.caption}"
                </p>
              </div>

              {/* Data Visualization */}
              <div className="glass bg-white/[0.02] p-6 rounded-3xl space-y-4 border border-white/5">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Pulse_Intensity</p>
                    <h4 className="text-4xl font-bold text-white tracking-tighter">{localGiftCount}</h4>
                  </div>
                  <Globe size={32} className="text-cyan-400/20" />
                </div>
                <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(localGiftCount * 2, 100)}%` }}
                    className="h-full bg-gradient-to-r from-cyan-400 to-purple-500 shadow-[0_0_10px_rgba(34,211,238,0.5)]"
                  />
                </div>
              </div>
            </div>

            {/* Footer Footer */}
            <div className="p-8 border-t border-white/5 bg-black/40 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => onLocate?.(moment)}
                  className="p-3 hover:bg-white/5 rounded-xl text-cyan-400 hover:text-white transition-all"
                  title="Locate Signal"
                >
                  <Globe size={20} />
                </button>
                <button className="p-3 hover:bg-white/5 rounded-xl text-slate-400 hover:text-white transition-all">
                  <Share2 size={20} />
                </button>
                {isOwner && (
                  <button 
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="p-3 hover:bg-red-500/10 rounded-xl text-red-500/40 hover:text-red-500 transition-all disabled:opacity-50"
                  >
                    {isDeleting ? <Loader2 className="animate-spin" size={20} /> : <Trash2 size={20} />}
                  </button>
                )}
              </div>
              <span className="text-[10px] font-mono text-slate-600 uppercase tracking-widest">BEAM_SIGNAL_ID: {moment.id.slice(0, 8)}</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
