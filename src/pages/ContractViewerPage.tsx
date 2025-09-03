

import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { LogoIcon } from '../components/Icons';
import type { Rental } from '../types';
import { useCustomerAuth } from '../hooks/useCustomerAuth';

const ContractViewerPage: React.FC = () => {
  const { rentalId } = useParams<{ rentalId: string }>();
  const [rental, setRental] = useState<Rental | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { session } = useCustomerAuth();

  useEffect(() => {
    const fetchRental = async () => {
      if (!rentalId) return;

      if (!session) {
          setLoading(false);
          setError("Pro zobrazení smlouvy musíte být přihlášen v zákaznickém portálu.");
          return;
      }

      try {
        setLoading(true);
        // RLS will ensure the logged-in user can only fetch their own rental
        const { data, error: fetchError } = await supabase
          .from('rentals')
          .select('*')
          .eq('id', rentalId)
          .single();
        
        if (fetchError) throw fetchError;
        setRental(data);
      } catch (e: any) {
        setError("Smlouva nenalezena nebo nemáte oprávnění ji zobrazit.");
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    
    // Wait until the session state is resolved before fetching
    if(session !== undefined) {
      fetchRental();
    }
  }, [rentalId, session]);

  if (loading) {
    return <div className="p-8 text-center">Načítání smlouvy...</div>;
  }

  if (error || !rental) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="w-full max-w-lg bg-white p-8 rounded-xl shadow-lg text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Chyba</h1>
          <p className="text-gray-700">{error || "Smlouva nebyla nalezena."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8 font-sans">
      <div className="printable-area max-w-4xl mx-auto bg-white shadow-2xl rounded-lg">
        <header className="p-6 bg-gray-800 text-white rounded-t-lg flex justify-between items-center no-print">
          <div className="flex items-center gap-3">
              <LogoIcon className="w-8 h-8 text-blue-400" />
              <h1 className="text-xl font-bold">Detail Smlouvy</h1>
          </div>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-colors"
          >
            Tisk / Uložit jako PDF
          </button>
        </header>
        <main className="p-6 md:p-10">
          {/* FIX: Updated property access to snake_case. */}
          <div dangerouslySetInnerHTML={{ __html: rental.contract_details }} />
        </main>
      </div>
    </div>
  );
};

export default ContractViewerPage;
