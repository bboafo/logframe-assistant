'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    console.error("Supabase Login Error:", error); 
    redirect(`/login?message=${error.message}`); 
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard') 
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  console.log("Attempting to sign up user:", email)

  const { error } = await supabase.auth.signUp({
    email,
    password,
  })

  if (error) {
    console.error("Supabase Signup Error:", error); 
    redirect(`/login?message=${error.message}`); 
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}