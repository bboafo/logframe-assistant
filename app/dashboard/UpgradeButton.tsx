"use client";

import React, { useState } from 'react';

export default function UpgradeButton({ priceLabel }: { priceLabel: string }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleUpgrade = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
      });
      const data = await response.json();

      if (data.url) {
        window.location.href = data.url; 
      } else {
        console.error("Checkout error:", data.error);
        alert("Could not start checkout. Check console for details.");
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Network error:", error);
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleUpgrade}
      disabled={isLoading}
      className={`font-bold py-2 px-4 rounded-lg shadow-md transition-colors ${
        isLoading 
          ? 'bg-slate-400 cursor-not-allowed text-slate-200' 
          : 'bg-purple-600 hover:bg-purple-700 text-white'
      }`}
    >
      {isLoading ? 'Loading...' : `🌟 Upgrade to Pro (${priceLabel}/mo)`}
    </button>
  );
}