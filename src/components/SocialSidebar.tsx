import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, MessageSquare, X, Send, User as UserIcon, Loader2, Link as LinkIcon, UserPlus } from 'lucide-react';
import { supabase, getFriends, sendMessage, sendFriendRequest } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface SocialSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SocialSidebar: React.FC<SocialSidebarProps> = ({ isOpen, onClose }) => {
  const [user, setUser] = useState<User | null>(null);
  const [friends, setFriends] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChat, setActiveChat] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'links' | 'discover'>('links');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u && isOpen) {
        loadFriends(u.id);
        if (tab === 'discover') loadDiscover(u.id);
      }
    });
  }, [isOpen, tab]);

  useEffect(() => {
    if (user && isOpen) {
      const friendSub = supabase
        .channel('friends_realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, () => {
          loadFriends(user.id);
        })
        .subscribe();
      
      return () => { friendSub.unsubscribe(); };
    }
  }, [user, isOpen]);

  const loadFriends = async (uid: string) => {
    setLoading(true);
    const { data } = await getFriends(uid);
    if (data) {
      const formatted = data.map(f => {
        const isOutgoing = f.user_id === uid;
        return {
          id: isOutgoing ? f.friend_id : f.user_id,
          status: f.status,
          profile: isOutgoing ? f.receiver : f.sender,
          requestId: f.id,
          isIncoming: !isOutgoing
        };
      });
      setFriends(formatted);
    }
    setLoading(false);
  };

  const loadDiscover = async (uid: string) => {
    setLoading(true);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .neq('id', uid)
      .limit(10);
    
    if (profiles) {
      setSearchResults(profiles);
    }
    setLoading(false);
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim() || !user) return;
    
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .ilike('full_name', `%${query}%`)
      .neq('id', user.id)
      .limit(10);
    
    if (data) setSearchResults(data);
  };

  const handleAddFriend = async (targetId: string) => {
    if (!user) return;
    await sendFriendRequest(user.id, targetId);
    loadFriends(user.id);
  };

  useEffect(() => {
    if (activeChat && user) {
      loadMessages();
      const subscription = supabase
        .channel(`chat:${activeChat.id}`)
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `or(and(sender_id.eq.${user.id},receiver_id.eq.${activeChat.id}),and(sender_id.eq.${activeChat.id},receiver_id.eq.${user.id}))`
        }, payload => {
          setMessages(prev => [...prev, payload.new]);
        })
        .subscribe();
      return () => { subscription.unsubscribe(); };
    }
  }, [activeChat, user]);

  const loadMessages = async () => {
    if (!user || !activeChat) return;
    const { data } = await supabase
      .from('messages')
      .select('*')
      .or(`and(sender_id.eq.${user.id},receiver_id.eq.${activeChat.id}),and(sender_id.eq.${activeChat.id},receiver_id.eq.${user.id})`)
      .order('created_at', { ascending: true });
    if (data) setMessages(data);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeChat || !newMessage.trim()) return;
    const content = newMessage.trim();
    setNewMessage('');
    await sendMessage(user.id, activeChat.id, content);
  };

  const acceptFriend = async (requestId: string) => {
    if (!user) return;
    await supabase.from('friends').update({ status: 'accepted' }).eq('id', requestId);
    loadFriends(user.id);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex justify-end">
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
            className="relative w-full max-w-md h-full glass-dark border-l border-white/10 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-cyan-400/20 rounded-lg">
                    <Users size={20} className="text-cyan-400" />
                  </div>
                  <h2 className="text-xl font-bold text-white tracking-tight">Social</h2>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full text-white/50 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="flex bg-white/5 p-1 rounded-xl gap-1">
                <button 
                  onClick={() => setTab('links')}
                  className={`flex-1 py-2 text-[10px] font-mono font-bold uppercase tracking-widest rounded-lg transition-all ${
                    tab === 'links' ? 'bg-cyan-400 text-black shadow-lg shadow-cyan-400/20' : 'text-white/40 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Friends
                </button>
                <button 
                  onClick={() => setTab('discover')}
                  className={`flex-1 py-2 text-[10px] font-mono font-bold uppercase tracking-widest rounded-lg transition-all ${
                    tab === 'discover' ? 'bg-cyan-400 text-black shadow-lg shadow-cyan-400/20' : 'text-white/40 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Find
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
              {tab === 'discover' && (
                <div className="p-4 border-b border-white/5">
                  <div className="relative">
                    <input 
                      type="text" 
                      placeholder="Search_Explorers..."
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 pl-10 text-white text-xs font-mono focus:outline-none focus:border-cyan-400/50 transition-all"
                    />
                    <Users size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  </div>
                </div>
              )}

              {loading ? (
                <div className="flex-1 flex items-center justify-center">
                  <Loader2 className="animate-spin text-cyan-400" size={32} />
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                  {tab === 'links' ? (
                    friends.length === 0 ? (
                      <div className="text-center py-20 opacity-30">
                        <LinkIcon size={48} className="mx-auto mb-4" />
                        <p className="font-mono text-xs uppercase tracking-widest">No Friends</p>
                      </div>
                    ) : (
                      friends.map((f) => (
                        <div 
                          key={f.id}
                          className={`group p-3 rounded-2xl border transition-all flex items-center justify-between ${
                            activeChat?.id === f.id ? 'bg-cyan-400/10 border-cyan-400/30' : 'bg-white/5 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              {f.profile?.avatar_url ? (
                                <img src={f.profile.avatar_url} className="w-10 h-10 rounded-full border border-white/10" alt="" />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                                  <UserIcon size={16} className="text-white/40" />
                                </div>
                              )}
                              {f.status === 'accepted' && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-black" />}
                            </div>
                            <div>
                              <p className="text-white font-bold text-sm leading-none mb-1">{f.profile?.full_name || 'Anonymous'}</p>
                              <span className={`text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded ${
                                f.status === 'pending' ? 'bg-amber-500/10 text-amber-400' : 'text-cyan-400/60'
                              }`}>
                                {f.status === 'pending' ? (f.isIncoming ? 'Incoming_Signal' : 'Outgoing_Request') : 'Link_Established'}
                              </span>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            {f.status === 'pending' && f.isIncoming && f.requestId && (
                              <button 
                                onClick={() => acceptFriend(f.requestId)}
                                className="px-4 py-2 bg-green-500 text-black text-[10px] font-black rounded-lg uppercase tracking-wider hover:bg-white hover:scale-105 active:scale-95 transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)]"
                              >
                                Connect
                              </button>
                            )}
                            {f.status === 'accepted' && (
                              <button 
                                onClick={() => setActiveChat(f.profile)}
                                className="p-2 hover:bg-white/10 rounded-xl text-white/60 hover:text-white transition-colors"
                              >
                                <MessageSquare size={18} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )
                  ) : (
                    searchResults.length === 0 ? (
                      <div className="text-center py-20 opacity-30">
                        <p className="font-mono text-xs uppercase tracking-widest">No_Explorers_Nearby</p>
                      </div>
                    ) : (
                      searchResults.map((p) => {
                        const isFriend = friends.some(f => f.id === p.id);
                        return (
                          <div key={p.id} className="p-3 rounded-2xl border border-white/5 bg-white/5 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {p.avatar_url ? (
                                <img src={p.avatar_url} className="w-10 h-10 rounded-full border border-white/10" alt="" />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                                  <UserIcon size={16} className="text-white/40" />
                                </div>
                              )}
                              <p className="text-white font-bold text-sm">{p.full_name}</p>
                            </div>
                            
                            {!isFriend ? (
                              <button 
                                onClick={() => handleAddFriend(p.id)}
                                className="p-2 bg-cyan-400 text-black rounded-lg hover:bg-white transition-all"
                              >
                                <UserPlus size={16} />
                              </button>
                            ) : (
                              <div className="px-3 py-1 bg-white/5 rounded-lg text-[8px] font-mono uppercase text-white/40 border border-white/10">
                                Already_Contact
                              </div>
                            )}
                          </div>
                        );
                      })
                    )
                  )}
                </div>
              )}
            </div>

            {/* Chat Modal / Component */}
            <AnimatePresence>
              {activeChat && (
                <motion.div 
                  initial={{ y: '20%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: '20%', opacity: 0 }}
                  className="absolute inset-x-0 bottom-0 top-[88px] bg-[#0b1018] flex flex-col z-10"
                >
                  <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/40">
                    <button onClick={() => setActiveChat(null)} className="flex items-center gap-3 group">
                      <div className="w-8 h-8 rounded-full bg-cyan-400/20 flex items-center justify-center text-cyan-400 group-hover:bg-cyan-400 group-hover:text-black transition-colors">
                        <X size={14} />
                      </div>
                      <span className="text-white font-bold text-sm">{activeChat.full_name}</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                    {messages.map((m) => (
                      <div key={m.id} className={`flex ${m.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-4 rounded-2xl text-sm ${
                          m.sender_id === user?.id ? 'bg-cyan-500 text-black rounded-tr-none' : 'bg-white/10 text-white rounded-tl-none'
                        }`}>
                          {m.content}
                          <div className={`text-[8px] mt-1 opacity-50 ${m.sender_id === user?.id ? 'text-black' : 'text-white'}`}>
                            {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleSendMessage} className="p-6 bg-black/40 border-t border-white/5 flex gap-3">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Transmission_Input..."
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                    />
                    <button type="submit" className="p-3 bg-cyan-400 text-black rounded-xl hover:bg-white transition-colors">
                      <Send size={18} />
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
