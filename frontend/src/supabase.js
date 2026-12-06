import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// If the env vars are missing or invalid, export null instead of letting
// createClient throw at import time (which white-screens the whole app).
// Guests can still use the quiz and Learn pages; sign-in shows a notice.
function makeClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Tajwiz: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set. Sign-in is disabled.')
    return null
  }
  try {
    return createClient(supabaseUrl, supabaseAnonKey)
  } catch (err) {
    console.warn('Tajwiz: could not create the Supabase client. Sign-in is disabled.', err)
    return null
  }
}

export const supabase = makeClient()
export const supabaseConfigured = supabase !== null
