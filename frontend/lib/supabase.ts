import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://ytpaxuguulttpromgmoa.supabase.co";
const supabaseAnonKey = "sb_publishable_NJBLCfZMF-SsYAb2Ig3Ovw_7bQu2rzu";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});