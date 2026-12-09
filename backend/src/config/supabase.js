// Cliente único de Supabase con service_role (RNF-04). Solo lo usa data/supabase.js.
import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

export const supabase =
  env.supabaseUrl && env.supabaseServiceRoleKey
    ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, { auth: { persistSession: false } })
    : null;
