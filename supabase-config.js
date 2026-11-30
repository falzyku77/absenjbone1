// Konfigurasi Koneksi Supabase (Tanpa Node.js)
// Pastikan URL dan Anon Key berasal dari proyek Supabase yang sama (Project Settings -> API)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const SUPABASE_URL = 'https://useyxgbvamdylwmywjha.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_5IVvFnVdpXbIBqv2NIGQHg_c7noEt8k';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);