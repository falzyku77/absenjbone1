import { supabase } from './supabase-config.js';

export async function signInWithEmail(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signInWithUsernameOrEmail(identifier, password) {
  const value = String(identifier || '').trim();
  if (!value) throw new Error('Username atau email wajib diisi.');

  if (value.includes('@')) {
    return signInWithEmail(value, password);
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('email, username')
    .ilike('username', value)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Gagal memeriksa data profil akun.');
  }

  if (!profile?.email) {
    throw new Error('Akun dengan username tersebut tidak ditemukan.');
  }

  return signInWithEmail(profile.email, password);
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function getMyProfile() {
  const { data: { user }, error: userErr } = await supabase.auth.getUser();
  if (userErr) throw userErr;
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) throw error;
  return data;
}