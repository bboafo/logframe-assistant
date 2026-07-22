'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ImportIndicatorsButton({ projectId }: { projectId: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleImport = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/indicators/import`, {
        method: 'POST',
      });
      
      if (!response.ok) {
        throw new Error('Failed to import indicators');
      }
      
      const data = await response.json();
      alert(`Success! Automatically imported ${data.count} indicators.`);
      
      // Refresh the current route to fetch the newly created database rows
      router.refresh(); 
      
    } catch (error) {
      console.error('Import error:', error);
      alert('There was an error importing the indicators. Check the console.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button 
      onClick={handleImport} 
      disabled={isLoading}
      className={`px-4 py-2 rounded font-medium text-white transition-colors
        ${isLoading 
          ? 'bg-gray-400 cursor-not-allowed' 
          : 'bg-blue-600 hover:bg-blue-700'
        }`}
    >
      {isLoading ? 'Extracting...' : 'Import Indicators'}
    </button>
  );
}