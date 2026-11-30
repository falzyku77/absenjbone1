// Konfigurasi Koneksi Supabase (Tanpa Node.js)
// Isi SUPABASE_URL dan SUPABASE_ANON_KEY dari Dashboard Supabase -> Project Settings -> API

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const SUPABASE_URL = 'https://useyxgbvamdylwmywjha.supabase.co   ';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ram1hc3BjcGRoaGZ1bGl6a3V6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NTg0MDcsImV4cCI6MjExMTUzNDQwN30.AdBIchdfb9RJ8Q-zGXmrE6dSOzsx8RN1tjs8-zZvYYI';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

