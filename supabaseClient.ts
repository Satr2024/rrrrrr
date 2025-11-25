
import { createClient } from '@supabase/supabase-js';

// ---------------------------------------------------------------------------
// CONFIGURATION SUPABASE
// ---------------------------------------------------------------------------

// 1. URL DU PROJET
// Vous avez fourni cette URL :
const supabaseUrl: string = 'https://kdrurxsrjcedwmhtlfnv.supabase.co';

// 2. CLÉ PUBLIQUE
// Vous avez fourni cette clé :
const supabaseKey: string = 'sb_publishable_Mh016NvTsbqwZk59OId6AQ_x_onMFwy';

// Vérification automatique que les valeurs par défaut ont été changées
export const isSupabaseConfigured = 
  supabaseUrl !== 'https://votre-url-projet.supabase.co' && 
  supabaseUrl.length > 0 &&
  supabaseKey.length > 0;

// Création du client
export const supabase = createClient(supabaseUrl, supabaseKey);
