"use client";

import { useState } from 'react';
import { signup } from '../login/actions'; // Adjust this path if your actions.ts is in another folder!
import Link from 'next/link';

export default function SignupPage({
  searchParams,
}: {
  searchParams: { message: string }
}) {
  const [password, setPassword] = useState("");

  // A simple calculator: 0 = Weak, 4 = Very Strong
  const getPasswordStrength = (pw: string) => {
    let score = 0;
    if (!pw) return 0;
    if (pw.length >= 8) score += 1; // Length
    if (/[A-Z]/.test(pw)) score += 1; // Uppercase
    if (/[0-9]/.test(pw)) score += 1; // Number
    if (/[^A-Za-z0-9]/.test(pw)) score += 1; // Special Character
    return score;
  };

  const strength = getPasswordStrength(password);
  const strengthLabels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = ["bg-slate-200", "bg-red-500", "bg-orange-400", "bg-blue-400", "bg-emerald-500"];

  return (
    <div className="flex-1 flex flex-col w-full px-8 sm:max-w-md justify-center gap-2 mx-auto min-h-screen">
      <form className="animate-in flex-1 flex flex-col w-full justify-center gap-2 text-foreground">
        
        <h1 className="text-2xl font-bold mb-6 text-center text-slate-800">
          Create an Account
        </h1>
        
        <label className="text-md text-slate-600 font-medium" htmlFor="name">
          Full Name
        </label>
        <input
          className="rounded-md px-4 py-2 bg-inherit border mb-4 text-slate-900 border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
          name="name"
          placeholder="John Doe"
          required
        />

        <label className="text-md text-slate-600 font-medium" htmlFor="email">
          Email
        </label>
        <input
          className="rounded-md px-4 py-2 bg-inherit border mb-4 text-slate-900 border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
          name="email"
          placeholder="you@example.com"
          required
        />
        
        <label className="text-md text-slate-600 font-medium" htmlFor="password">
          Password
        </label>
        <div className="mb-6 w-full flex flex-col">
          <input
            className="rounded-md px-4 py-2 bg-inherit border text-slate-900 border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 w-full"
            type="password"
            name="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
          
          {/* ✨ Visual Strength Indicator */}
          {password && (
            <div className="mt-3 animate-in fade-in duration-300">
              <div className="flex gap-1 h-1.5 mb-1 w-full">
                {[1, 2, 3, 4].map((level) => (
                  <div 
                    key={level} 
                    className={`flex-1 rounded-full transition-colors duration-300 ${strength >= level ? strengthColors[strength] : 'bg-slate-200'}`} 
                  />
                ))}
              </div>
              <p className={`text-xs font-medium ${strength < 3 ? 'text-slate-500' : 'text-emerald-600'}`}>
                Password strength: {strengthLabels[strength]}
              </p>
            </div>
          )}
        </div>
        
        <button
          formAction={signup}
          disabled={password.length > 0 && strength < 2}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-md px-4 py-2 mb-2 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Create Account
        </button>

        {searchParams?.message && (
          <p className="mt-4 p-4 bg-red-50 text-red-600 text-center rounded-md border border-red-200">
            {searchParams.message}
          </p>
        )}

        <div className="mt-6 text-center text-sm text-slate-600">
          <p>
            Already have an account?{' '}
            <Link href="/login" className="text-blue-600 hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </form>
    </div>
  )
}