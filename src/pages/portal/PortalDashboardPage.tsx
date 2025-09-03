
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../hooks/useCustomerAuth';
import { supabase } from '../../services/supabaseClient';
import type { Rental, Invoice, Vehicle } from '../../types';

const PortalDashboardPage: React.FC = () => {
  const { customer } = useCustomerAuth();
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!customer) return;

      try {
        setLoading(true);
        // RLS ensures only the customer's own data is fetched
        // FIX: Changed order property from startDate to start_date.
        const { data: rentalsData, error: rentalsError } = await supabase
          .from('rentals')
          .select('*')
          .eq('customer_id', customer.id)
          .order('start_date', { ascending: false });
        
        if (rentalsError) throw rentalsError;
        setRentals(rentalsData || []);

        const rentalIds = (rentalsData || []).map(r => r.id);

        const [invoicesRes, vehiclesRes] = await Promise.all([
          rentalIds.length > 0
            ? supabase.from('invoices').select('*').in('rental_id', rentalIds)
            : Promise.resolve({ data: [], error: null }),
          supabase.from('vehicles').select('*'), // Fetch all vehicles to get details
        ]);

        if (invoicesRes.error) throw invoicesRes.error;
        if (vehiclesRes.error) throw vehiclesRes.error;
        
        setInvoices(invoicesRes.data || []);
        setVehicles(vehiclesRes.data || []);

      } catch (error) {
        console.error("Error fetching customer data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [customer]);

  const getVehicleInfo = (vehicleId: string) => {
    return vehicles.find(v => v.id === vehicleId);
  };
  
  const getStatusChip = (status: 'active' | 'upcoming' | 'completed') => {
    switch (status) {
      case 'active':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Aktivní</span>;
      case 'upcoming':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">Nadcházející</span>;
      case 'completed':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">Dokončený</span>;
      default:
        return null;
    }
  };

  const getInvoiceForRental = (rentalId: string) => {
    return invoices.find(inv => inv.rental_id === rentalId);
  }

  if (loading) {
    return (
        <div className="text-center p-8">
            <p className="text-lg font-semibold text-gray-700">Načítání vašich dat...</p>
        </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        {/* FIX: Changed property access to full_name. */}
        <h1 className="text-3xl font-bold text-gray-800">Vítejte, {customer?.full_name}!</h1>
        <p className="text-gray-600">Zde naleznete přehled vašich pronájmů a dokumentů.</p>
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <h2 className="text-xl font-semibold text-gray-700 p-6 border-b">Moje pronájmy</h2>
        {rentals.length > 0 ? (
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vozidlo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Období</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cena</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dokumenty</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rentals.map(rental => {
                const vehicle = getVehicleInfo(rental.vehicle_id);
                const invoice = getInvoiceForRental(rental.id);
                return (
                  <tr key={rental.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="font-semibold text-gray-800">{vehicle?.make} {vehicle?.model}</p>
                      {/* FIX: Changed property access to license_plate. */}
                      <p className="text-sm text-gray-500">{vehicle?.license_plate}</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {/* FIX: Changed property access to start_date and end_date. */}
                      {new Date(rental.start_date).toLocaleDateString('cs-CZ')} - {new Date(rental.end_date).toLocaleDateString('cs-CZ')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-800">
                      {/* FIX: Changed property access to total_price. */}
                      {rental.total_price.toLocaleString('cs-CZ')} Kč
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusChip(rental.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-4">
                      <Link to={`/portal/contract/${rental.id}`} className="text-blue-600 hover:underline font-medium">Smlouva</Link>
                      {invoice && <Link to={`/portal/invoice/${invoice.id}`} className="text-blue-600 hover:underline font-medium">Faktura</Link>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="text-center text-gray-500 py-10">Zatím nemáte žádné pronájmy.</p>
        )}
      </div>
    </div>
  );
};

export default PortalDashboardPage;
