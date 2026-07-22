import { login, signup } from './actions'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { message: string }
}) {
  return (
    <div className="flex-1 flex flex-col w-full px-8 sm:max-w-md justify-center gap-2 mx-auto min-h-screen">
      <form className="animate-in flex-1 flex flex-col w-full justify-center gap-2 text-foreground">
        <h1 className="text-2xl font-bold mb-6 text-center text-slate-800">
          Welcome to Logframe Assistant
        </h1>
        
        <label className="text-md text-slate-600 font-medium" htmlFor="email">
          Email
        </label>
        <input
          className="rounded-md px-4 py-2 bg-inherit border mb-6 text-slate-900 border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
        
        <button
          formAction={login}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-md px-4 py-2 mb-2 transition-colors font-medium"
        >
          Sign In
        </button>
        <button
          formAction={signup}
          className="border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md px-4 py-2 mb-2 transition-colors font-medium"
        >
          Create Account
        </button>

        {searchParams?.message && (
          <p className="mt-4 p-4 bg-red-50 text-red-600 text-center rounded-md border border-red-200">
            {searchParams.message}
          </p>
        )}
      </form>
    </div>
  )
}