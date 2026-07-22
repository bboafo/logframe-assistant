import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const requestUrl = new URL(request.url);
  
  // 1. Initialize the secure server-side Supabase client
  const supabase = await createClient();

  // 2. Tell Supabase to destroy the active user session
  await supabase.auth.signOut();

  // 3. Redirect the user back to the home page (or /login)
  return NextResponse.redirect(new URL('/', requestUrl.origin), {
    status: 302,
  });
}