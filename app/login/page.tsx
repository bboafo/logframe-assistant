import { login } from './actions'
import Link from 'next/link'

export default async function LoginPage({
  searchParams,
}: {
  // 1. Update the type so Next.js knows it's a Promise
  searchParams: Promise<{ message?: string }> 
}) {
  // 2. Await the params before trying to read the message
  const resolvedParams = await searchParams
  const message = resolvedParams?.message

  return (
    <div className="flex-1 flex flex-col w-full px-8 sm:max-w-md justify-center gap-2 mx-auto min-h-screen">
      {/* 3. Move the action here to the form tag */}
      <form action={login} className="animate-in flex-1 flex flex-col w-full justify-center gap-2 text-foreground">
        <h1 className="text-2xl font-bold mb-6 text-center text-slate-800">
          Welcome to Northspark
        </h1>
        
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
        <input
          className="rounded-md px-4 py-2 bg-inherit border mb-6 text-slate-900 border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
          type="password"
          name="password"
          placeholder="••••••••"
          required
        />
        
        {/* 4. Change to a standard submit button */}
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-md px-4 py-2 mb-2 transition-colors font-medium"
        >
          Sign In
        </button>

        {/* 5. Use the resolved message variable (and removed the duplicate) */}
        {message && (
          <p className="mt-4 p-3 bg-red-50 text-red-600 text-sm text-center rounded-md border border-red-200">
            {message}
          </p>
        )}

        <div className="mt-6 text-center text-sm text-slate-600">
          <p>
            Don't have an account?{' '}
            <Link href="/signup" className="text-blue-600 hover:underline font-medium">
              Sign up
            </Link>
          </p>
        </div>
      </form>
    </div>
  )
}