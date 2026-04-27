import React, { useState, useEffect } from 'react';
import { UploadModal } from './components/UploadModal.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { apiClient } from './api/client';

function App() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const fetchTransactions = async () => {
    try {
      const res = await apiClient.get('/transactions');
      setTransactions(res.data);
    } catch (error) {
      console.error("Failed to fetch data", error);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleDelete = async (id: number) => {
    try {
      await apiClient.delete(`/transactions/${id}`);
      fetchTransactions();
    } catch (error) {
      console.error("Failed to delete", error);
    }
  };

  return (
    <div className="min-h-screen bg-[#1c1c1c] text-gray-200 font-sans selection:bg-indigo-500/30 pb-20">
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Dashboard 
          transactions={transactions} 
          onDelete={handleDelete} 
          onOpenUpload={() => setIsUploadOpen(true)} 
        />
      </main>

      {isUploadOpen && (
        <UploadModal 
          onClose={() => setIsUploadOpen(false)} 
          onUploadSuccess={() => {
            fetchTransactions();
            setIsUploadOpen(false);
          }} 
        />
      )}
    </div>
  );
}

export default App;
