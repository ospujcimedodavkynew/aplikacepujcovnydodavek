
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { LogoIcon } from '../components/Icons';
import type { Invoice } from '../types';
import { useCustomerAuth } from '../hooks/useCustomerAuth';

const InvoiceViewerPage: React.FC = () => {
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { session } = useCustomerAuth();

  useEffect(() => {
    const fetchInvoice = async () => {
      if (!invoiceId || !session) {
        setLoading(false);
        setError("Pro zobrazení faktury musíte být přihlášen.");
        return;
      }

      try {
        setLoading(true);
        // RLS ensures only the correct user can fetch this
        const { data, error: fetchError } = await supabase
          .from('invoices')
          .select('*')
          .eq('id', invoiceId)
          .single();
        
        if (fetchError) throw fetchError;
        setInvoice(data);
      } catch (e: any) {
        setError("Faktura nenalezena nebo nemáte oprávnění ji zobrazit.");
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    if(session !== undefined) { // Wait until session state is determined
        fetchInvoice();
    }
  }, [invoiceId, session]);

  if (loading) {
    return <div className="p-8 text-center">Načítání faktury...</div>;
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="w-full max-w-lg bg-white p-8 rounded-xl shadow-lg text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Chyba</h1>
          <p className="text-gray-700">{error || "Faktura nebyla nalezena."}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gray-100 p-4 md:p-8 font-sans">
        <div id="invoice-viewer-to-print" className="max-w-4xl mx-auto bg-white shadow-2xl rounded-lg">
          <header className="p-6 bg-gray-800 text-white rounded-t-lg flex justify-between items-center no-print">
            <div className="flex items-center gap-3">
              <LogoIcon className="w-8 h-8 text-blue-400" />
              <h1 className="text-xl font-bold">Detail Faktury</h1>
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-colors"
            >
              Tisk / Uložit jako PDF
            </button>
          </header>
          <main className="p-8 text-gray-800">
            <header className="flex justify-between items-start pb-6 border-b-2 border-gray-800">
                <div>
                    <h1 className="text-4xl font-bold text-gray-900">FAKTURA</h1>
                    <p className="text-gray-600">Daňový doklad</p>
                </div>
                <div className="text-right">
                    <h2 className="text-xl font-semibold">{invoice.supplier.name}</h2>
                    <p>{invoice.supplier.address}</p>
                    <p>IČO: {invoice.supplier.idNumber}</p>
                </div>
            </header>
            <section className="grid grid-cols-2 gap-8 my-6">
                <div>
                    <h3 className="text-sm font-semibold uppercase text-gray-500 mb-2">Odběratel</h3>
                    <p className="font-bold">{invoice.customer.name}</p>
                    <p>{invoice.customer.address}</p>
                    <p>IČO: {invoice.customer.idNumber}</p>
                </div>
                <div className="text-right">
                    <p><strong className="text-gray-600">Číslo faktury:</strong> {invoice.id.toUpperCase()}</p>
                    {/* FIX: Updated property access to snake_case. */}
                    <p><strong className="text-gray-600">Datum vystavení:</strong> {new Date(invoice.issue_date).toLocaleDateString('cs-CZ')}</p>
                    {/* FIX: Updated property access to snake_case. */}
                    <p><strong className="text-gray-600">Datum splatnosti:</strong> {new Date(invoice.due_date).toLocaleDateString('cs-CZ')}</p>
                    {/* FIX: Updated property access to snake_case. */}
                    <p><strong className="text-gray-600">Variabilní symbol:</strong> {invoice.variable_symbol}</p>
                </div>
            </section>
            <section>
                <table className="w-full text-left">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="p-3 text-sm font-semibold uppercase text-gray-600">Popis položky</th>
                            <th className="p-3 text-sm font-semibold uppercase text-gray-600 text-right">Cena celkem</th>
                        </tr>
                    </thead>
                    <tbody>
                        {invoice.items.map((item, index) => (
                            <tr key={index} className="border-b">
                                <td className="p-3">{item.description}</td>
                                <td className="p-3 text-right">{item.total.toLocaleString('cs-CZ')} Kč</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
            <section className="flex justify-end mt-6">
                <div className="w-full md:w-1/2">
                    <div className="flex justify-between items-center bg-gray-100 p-4 rounded-lg">
                        <span className="text-xl font-bold">Celkem k úhradě</span>
                        <span className="text-2xl font-bold">{invoice.amount.toLocaleString('cs-CZ')} Kč</span>
                    </div>
                </div>
            </section>
            <footer className="mt-8 pt-6 border-t">
                <h3 className="text-sm font-semibold uppercase text-gray-500 mb-2">Platební údaje</h3>
                <p><strong className="text-gray-600">Číslo účtu:</strong> {invoice.supplier.bankAccount}</p>
                 {invoice.status === 'paid' && (
                    <div className="mt-4 text-center">
                        <p className="text-2xl font-bold text-green-600 uppercase">UHRAZENO</p>
                        <p className="text-sm text-gray-500">Děkujeme za Vaši platbu.</p>
                    </div>
                )}
            </footer>
          </main>
        </div>
      </div>
    </>
  );
};

export default InvoiceViewerPage;
