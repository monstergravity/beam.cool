import React, { useEffect, useState } from 'react';
import { supabase, logout } from '../lib/supabase';
import { LogIn, LogOut, User as UserIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { User } from '@supabase/supabase-js';
import { AuthModal } from './AuthModal';

export const AuthButton: React.FC<{ className?: string }> = ({ className }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <div className="animate-pulse w-8 h-8 rounded-full bg-slate-700" />;

  if (user) {
    const avatar = user.user_metadata?.avatar_url || '';
    const name = user.user_metadata?.full_name || user.email?.split('@')[0];
    
    return (
      <div className={cn("flex flex-col gap-2", className)}>
        <div className="flex items-center gap-3 bg-white/5 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
          {avatar ? (
            <img src={avatar} alt="" className="w-8 h-8 rounded-lg border border-white/20" />
          ) : (
            <div className="w-8 h-8 rounded-lg border border-white/20 flex items-center justify-center bg-cyan-400/10">
              <UserIcon size={16} className="text-cyan-400" />
            </div>
          )}
          <div className="flex flex-col">
            <span className="text-[8px] text-slate-500 font-mono uppercase tracking-widest leading-none mb-1">Authenticated</span>
            <span className="text-white text-[10px] font-mono font-bold uppercase tracking-tight">{name}</span>
          </div>
        </div>
        <button 
          onClick={logout} 
          className="flex items-center justify-center gap-2 w-full py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl font-mono text-[10px] uppercase font-bold tracking-[0.2em] transition-all"
        >
          <LogOut size={14} />
          <span>Logout</span>
        </button>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <button 
        onClick={() => setIsAuthModalOpen(true)}
        className="flex items-center justify-center gap-2 bg-cyan-500 text-black px-6 py-4 rounded-xl font-mono text-[10px] uppercase font-bold tracking-[0.2em] transition-all shadow-[0_0_20px_rgba(34,211,238,0.3)] border border-cyan-400"
      >
        <LogIn size={16} />
        <span>Login</span>
      </button>

      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </div>
  );
};
