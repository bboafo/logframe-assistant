"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Lock, Loader2, ShieldCheck } from "lucide-react";

export default function SettingsPage() {
  const [newPassword, setNewPassword] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  const supabase = createClient();

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    setMessage({ text: "", type: "" });

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;
      
      setMessage({ text: "Password updated successfully!", type: "success" });
      setNewPassword(""); // Clear the input so they know it worked
    } catch (error: any) {
      setMessage({ text: error.message || "Failed to update password.", type: "error" });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-8 pb-20">
      
      {/* Page Header */}
      <div className="mb-8 border-b border-slate-100 pb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Account Settings</h1>
        <p className="text-slate-500 text-sm">Manage your security preferences and account details.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Left Sidebar (For future settings sections) */}
        <div className="md:col-span-1 space-y-2">
          <button className="w-full flex items-center gap-3 bg-blue-50 text-blue-700 px-4 py-3 rounded-lg font-medium text-sm text-left transition-colors">
            <ShieldCheck size={18} /> Security & Password
          </button>
          {/* You can add more tabs here later like "Profile" or "Billing" */}
        </div>

        {/* Right Content Area */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
              <Lock size={18} className="text-slate-500" /> Update Password
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              Ensure your account is using a long, random password to stay secure.
            </p>
            
            {message.text && (
              <div className={`p-4 rounded-lg text-sm font-medium mb-6 ${
                message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
              }`}>
                {message.text}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">New Password</label>
                <input 
                  type="password"
                  placeholder="Enter a new secure password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                  required 
                  minLength={6}
                />
              </div>
              
              <button 
                type="submit" 
                disabled={isUpdating || newPassword.length < 6}
                className="bg-slate-900 hover:bg-slate-800 text-white font-medium p-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mt-2 w-fit px-6"
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Saving...
                  </>
                ) : (
                  "Save New Password"
                )}
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}