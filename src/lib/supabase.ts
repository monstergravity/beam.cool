import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials missing. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
);

export const loginWithGoogle = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  if (error) throw error;
  return data;
};

export const signUpWithEmail = async (email: string, password: string, fullName: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      }
    }
  });
  if (error) throw error;
  return data;
};

export const signInWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const logout = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

// --- Social Features ---

export const syncProfile = async (user: any) => {
  if (!user) return;
  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      full_name: user.user_metadata?.full_name || user.email?.split('@')[0],
      avatar_url: user.user_metadata?.avatar_url,
      updated_at: new Date().toISOString(),
    });
  if (error) console.error('Profile sync error:', error);
};

export const sendFriendRequest = async (userId: string, friendId: string) => {
  const { error } = await supabase
    .from('friends')
    .insert([{ user_id: userId, friend_id: friendId, status: 'pending' }]);
  return { error };
};

export const getFriends = async (userId: string) => {
  const { data, error } = await supabase
    .from('friends')
    .select(`
      *,
      sender:user_id (id, full_name, avatar_url),
      receiver:friend_id (id, full_name, avatar_url)
    `)
    .or(`user_id.eq.${userId},friend_id.eq.${userId}`);
  return { data, error };
};

export const sendMessage = async (senderId: string, receiverId: string, content: string) => {
  const { error } = await supabase
    .from('messages')
    .insert([{ sender_id: senderId, receiver_id: receiverId, content }]);
  return { error };
};

// --- Wallet Sync ---

export const getWallet = async (userId: string) => {
  return await supabase
    .from('user_wallet')
    .select('*')
    .eq('user_id', userId)
    .order('collected_at', { ascending: false });
};

export const collectGiftToDB = async (userId: string, gift: any) => {
  const { data, error } = await supabase
    .from('user_wallet')
    .insert([{
      user_id: userId,
      gift_id: gift.id,
      gift_type: gift.type,
      value: gift.value,
      texture_url: gift.textureUrl,
      lat: gift.lat,
      lng: gift.lng
    }]);
  return { data, error };
};

export const removeFromWalletDB = async (userId: string, giftId: string) => {
  return await supabase
    .from('user_wallet')
    .delete()
    .eq('user_id', userId)
    .eq('gift_id', giftId);
};

export const testSupabaseConnection = async () => {
  try {
    const { data, error } = await supabase.from('moments').select('id').limit(1);
    if (error) throw error;
    console.log('✅ Supabase Connection Successful:', data);
    return { success: true, message: 'Connected to Supabase moments table.' };
  } catch (err) {
    console.error('❌ Supabase Connection Failed:', err);
    return { success: false, message: err instanceof Error ? err.message : 'Unknown connection error' };
  }
};

export type DbMoment = {
  id: string;
  user_id: string;
  user_name: string;
  user_photo: string | null;
  media_url: string;
  media_type: 'image' | 'video';
  caption: string;
  lat: number;
  lng: number;
  created_at: string;
  gift_count: number;
  light_intensity: number;
};
