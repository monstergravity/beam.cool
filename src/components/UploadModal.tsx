import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MapPin, Loader2, Link2, Type, Upload, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  userPos?: { lat: number, lng: number };
}

export const UploadModal: React.FC<UploadModalProps> = ({ isOpen, onClose, onSuccess, userPos }) => {
  const [mediaUrl, setMediaUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'compressing' | 'uploading' | 'error'>('idle');
  const [uploadType, setUploadType] = useState<'file' | 'url'>('file');
  const [user, setUser] = useState<User | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });
  }, [isOpen]);

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let MAX_WIDTH = 1000;
          let MAX_HEIGHT = 1000;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Try different qualities until the size is acceptable (Firestore limit is 1MB)
          // We target 800KB to be safe with base64 overhead and other fields
          let quality = 0.8;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          
          while (dataUrl.length > 800000 && quality > 0.1) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          
          if (dataUrl.length > 1000000) {
             // If still too big, downscale even more
             const downscaleCanvas = document.createElement('canvas');
             downscaleCanvas.width = width * 0.7;
             downscaleCanvas.height = height * 0.7;
             const dsCtx = downscaleCanvas.getContext('2d');
             dsCtx?.drawImage(canvas, 0, 0, downscaleCanvas.width, downscaleCanvas.height);
             dataUrl = downscaleCanvas.toDataURL('image/jpeg', 0.5);
          }

          resolve(dataUrl);
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setStatus('compressing');
        const compressed = await compressImage(file);
        setMediaUrl(compressed);
        setStatus('idle');
      } catch (err) {
        console.error('Compression failed:', err);
        setStatus('error');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      alert('AUTHENTICATION_REQUIRED: Please sign in to broadcast your signal.');
      return;
    }

    if (!mediaUrl) {
      alert('MEDIA_REQUIRED: Attach a signal before initiating broadcast.');
      return;
    }

    setLoading(true);
    setStatus('uploading');
    console.log('Initiating broadcast to Supabase...');
    
    try {
      const rawLat = userPos?.lat || (Math.random() * 180 - 90);
      const rawLng = userPos?.lng || (Math.random() * 360 - 180);

      // Coordinate Blurring: Truncate to 2 decimal places (~1.1km precision)
      const lat = Math.round(rawLat * 100) / 100;
      const lng = Math.round(rawLng * 100) / 100;

      if (mediaUrl.length > 1000000) {
        throw new Error('FILE_TOO_LARGE: Signal exceeds maximum relay capacity (1MB)');
      }

      const { data, error } = await supabase
        .from('moments')
        .insert([{
          user_id: user.id,
          user_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Anonymous Explorer',
          user_photo: user.user_metadata?.avatar_url || null,
          media_url: mediaUrl,
          media_type: 'image',
          caption,
          tags: tagsInput.split(',').map(t => t.trim()).filter(t => t !== '').map(t => t.startsWith('#') ? t : `#${t}`),
          lat,
          lng,
          gift_count: 0,
          light_intensity: 1
        }])
        .select();

      if (error) throw error;
      
      console.log('Broadcast successful:', data);
      onSuccess?.();
      onClose();
      resetForm();
    } catch (err) {
      console.error('Broadcast failed:', err);
      alert('Broadcast_Failure: ' + (err instanceof Error ? err.message : 'Unknown error'));
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setMediaUrl('');
    setCaption('');
    setTagsInput('');
    setUploadType('file');
    setStatus('idle');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-2xl"
          />
          <motion.div 
            initial={{ scale: 0.95, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 30 }}
            className="relative w-full max-w-lg glass-dark rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col border border-white/10"
          >
            <div className="p-8 border-b border-white/5 flex items-center justify-between">
              <div>
                <h3 className="text-white font-bold text-xl tracking-tight">Post</h3>
                <p className="text-[10px] text-pink-400 font-mono uppercase tracking-widest mt-1 opacity-60">Global Sync</p>
              </div>
              <button 
                onClick={onClose} 
                className="p-3 bg-white/5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-all group"
              >
                <X size={20} className="group-hover:rotate-90 transition-transform duration-300" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-8">
              {/* Media Method Switcher */}
              <div className="flex p-1.5 bg-black/50 border border-white/5 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setUploadType('file')}
                  className={`flex-1 py-3 text-[10px] font-mono font-bold uppercase tracking-widest rounded-xl transition-all ${uploadType === 'file' ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Local_Photo
                </button>
                <button
                  type="button"
                  onClick={() => setUploadType('url')}
                  className={`flex-1 py-3 text-[10px] font-mono font-bold uppercase tracking-widest rounded-xl transition-all ${uploadType === 'url' ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Image_URL
                </button>
              </div>

              <div className="space-y-6">
                {uploadType === 'file' ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="relative aspect-video rounded-[1.25rem] border-2 border-dashed border-white/10 bg-white/[0.02] hover:bg-white/[0.05] transition-all cursor-pointer group overflow-hidden flex flex-col items-center justify-center gap-4"
                  >
                    {mediaUrl ? (
                      <>
                        <img src={mediaUrl} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-60" />
                        <div className="relative z-10 bg-black/60 px-4 py-2 rounded-full text-white text-[10px] font-mono font-bold uppercase tracking-widest backdrop-blur-md">
                          Click to Change
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-4 rounded-2xl bg-white/5 text-cyan-400 group-hover:scale-110 transition-transform duration-300">
                          <Upload size={24} />
                        </div>
                        <div className="text-center">
                          <span className="block text-[10px] text-white font-mono font-bold uppercase tracking-[0.2em]">Select_Photo</span>
                          <span className="block text-[8px] text-slate-500 font-mono mt-1">PNG, JPG, WEBP (MAX 5MB)</span>
                        </div>
                      </>
                    )}
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-slate-400 text-[10px] font-mono font-bold uppercase tracking-[0.2em] ml-1">
                      <Link2 size={12} className="text-cyan-400" />
                      <span>Media_Endpoint</span>
                    </div>
                    <input 
                      type="url" 
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      required={uploadType === 'url'}
                      className="w-full bg-white/[0.03] border border-white/5 rounded-[1.25rem] px-6 py-5 text-white font-mono text-xs placeholder:text-slate-700 focus:outline-none focus:border-cyan-400/50 focus:bg-white/[0.08] transition-all"
                    />
                  </div>
                )}

                {/* Caption Input */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-slate-400 text-[10px] font-mono font-bold uppercase tracking-[0.2em] ml-1">
                    <Type size={12} className="text-purple-400" />
                    <span>Say some vibes</span>
                  </div>
                  <textarea 
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="WAVEFORM DESCRIPTION..."
                    rows={3}
                    className="w-full bg-white/[0.03] border border-white/5 rounded-[1.25rem] px-6 py-5 text-white font-mono text-xs placeholder:text-slate-700 focus:outline-none focus:border-cyan-400/50 focus:bg-white/[0.08] transition-all resize-none"
                  />
                </div>

                {/* Tags Input */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-slate-400 text-[10px] font-mono font-bold uppercase tracking-[0.2em] ml-1">
                    <Sparkles size={12} className="text-pink-400" />
                    <span>Fandom Tags</span>
                  </div>
                  <input 
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Genshin, Cosplay, #Anime..."
                    className="w-full bg-white/[0.03] border border-white/5 rounded-[1.25rem] px-6 py-5 text-white font-mono text-xs placeholder:text-slate-700 focus:outline-none focus:border-cyan-400/50 focus:bg-white/[0.08] transition-all"
                  />
                  <p className="text-[8px] text-white/30 font-mono uppercase ml-1">Comma separated</p>
                </div>
              </div>

              {/* Status & Submit */}
              <div className="space-y-6 pt-2">
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-2 text-cyan-400/60 font-mono text-[10px] uppercase tracking-widest">
                    <MapPin size={14} />
                    <span>
                      {userPos ? `${userPos.lat.toFixed(4)} N , ${userPos.lng.toFixed(4)} E` : 'EXTRAPOLATING LOC...'}
                    </span>
                  </div>
                  <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]" />
                </div>

                <button 
                  type="submit"
                  disabled={loading || status === 'compressing'}
                  className="w-full py-5 bg-white hover:bg-pink-400 text-black font-bold rounded-2xl text-[10px] uppercase tracking-[0.3em] transition-all disabled:opacity-20 disabled:cursor-not-allowed hover:scale-[0.99] active:scale-95 shadow-xl group"
                >
                  {!user ? (
                    'Login_Required_To_Broadcast'
                  ) : loading || status === 'compressing' ? (
                    <div className="flex items-center justify-center gap-3">
                      <Loader2 className="animate-spin" size={16} />
                      <span>{status === 'compressing' ? 'Optimizing_Signal...' : 'Synchronizing...'}</span>
                    </div>
                  ) : (
                    'Initiate_Broadcast'
                  )}
                </button>
                {status === 'error' && (
                  <p className="text-center text-[8px] font-mono text-red-500 uppercase tracking-widest mt-2 animate-pulse">
                    Broadcast_Failure: Check signal strength or file size
                  </p>
                )}
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
