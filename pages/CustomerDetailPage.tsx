


import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '../hooks/useDataContext';

const StatCard: React.FC<{ title: string; value: string | number; }> = ({ title, value }) => (
  <div className="p-4 bg-gray-50 rounded-lg shadow-sm text-center">
    <p className="text-sm text-gray-500">{title}</p>
    <p className="text-2xl font-bold text-gray-800">{value}</p>
  </div>
);

const CustomerDetailPage: React.FC = () => {
  const { customerId } = useParams<{ customerId: string }>();
  const { customers, rentals, vehicles } = useData();

  const customer = customers.find(c => c.id === customerId);
  const customerRentals = rentals
    // FIX: Updated property access to snake_case.
    .filter(r => r.customer_id === customerId)
    .sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime());
  
  // FIX: Updated property access to snake_case.
  const totalSpent = customerRentals.reduce((sum, r) => sum + r.total_price, 0);

  if (!customer) {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-bold text-red-600">Zákazník nenalezen</h1>
        <p className="text-gray-600">Tento zákazník neexistuje nebo byl smazán.</p>
        <Link to="/customers" className="mt-4 inline-block text-blue-600 hover:underline">Zpět na seznam zákazníků</Link>
      </div>
    );
  }

  const getStatusChip = (status: 'active' | 'upcoming' | 'completed') => {
    switch (status) {
      case 'active':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Aktivní</span>;
      case 'upcoming':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">Nadcházející</span>;
      case 'completed':
        return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">Dokončený</span>;
    }
  };


  return (
    <div className="space-y-8">
      <div>
        <Link to="/customers" className="text-blue-600 hover:underline mb-2 inline-block">&larr; Zpět na seznam zákazníků</Link>
        {/* FIX: Updated property access to snake_case. */}
        <h1 className="text-4xl font-bold text-gray-800">{customer.full_name}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-lg space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Kontaktní údaje</h3>
            <p><strong>Email:</strong> {customer.email}</p>
            <p><strong>Telefon:</strong> {customer.phone}</p>
            <p><strong>Adresa:</strong> {customer.address}</p>
            {/* FIX: Updated property access to snake_case. */}
            <p><strong>Číslo OP:</strong> {customer.id_number}</p>
            {/* FIX: Updated property access to snake_case. */}
            <p><strong>Číslo ŘP:</strong> {customer.driving_license}</p>
        </div>
         <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                 <StatCard title="Celková útrata" value={`${totalSpent.toLocaleString('cs-CZ')} Kč`} />
                 <StatCard title="Počet pronájmů" value={customerRentals.length} />
            </div>
             <div className="bg-white p-6 rounded-xl shadow-lg space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">Nahrané dokumenty</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <p className="font-medium text-gray-700">ŘP - Přední strana</p>
                        {/* FIX: Updated property access to snake_case. */}
                        {customer.driving_license_front_url ? <a href={customer.driving_license_front_url} target="_blank" rel="noopener noreferrer"><img src={customer.driving_license_front_url} alt="Přední strana ŘP" className="mt-2 rounded-lg border-2 border-gray-200 hover:border-blue-500 transition-all cursor-pointer" /></a> : <div className="mt-2 p-4 text-center bg-gray-50 rounded-lg"><p className="text-gray-500 text-sm">Chybí</p></div>}
                    </div>
                    <div>
                        <p className="font-medium text-gray-700">ŘP - Zadní strana</p>
                        {/* FIX: Updated property access to snake_case. */}
                        {customer.driving_license_back_url ? <a href={customer.driving_license_back_url} target="_blank" rel="noopener noreferrer"><img src={customer.driving_license_back_url} alt="Zadní strana ŘP" className="mt-2 rounded-lg border-2 border-gray-200 hover:border-blue-500 transition-all cursor-pointer" /></a> : <div className="mt-2 p-4 text-center bg-gray-50 rounded-lg"><p className="text-gray-500 text-sm">Chybí</p></div>}
                    </div>
                </div>
            </div>
        </div>
      </div>
      
      <div>
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">Historie pronájmů</h2>
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <table className="min-w-full">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vozidlo</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Od</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Do</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cena</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                    {customerRentals.map(rental => {
                        // FIX: Updated property access to snake_case to match database schema.
                        const vehicle = vehicles.find(v => v.id === rental.vehicle_id);
                        return (
                            <tr key={rental.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{vehicle?.make} {vehicle?.model}</td>
                                {/* FIX: Updated property access to snake_case. */}
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{new Date(rental.start_date).toLocaleDateString('cs-CZ')}</td>
                                {/* FIX: Updated property access to snake_case. */}
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{new Date(rental.end_date).toLocaleDateString('cs-CZ')}</td>
                                {/* FIX: Updated property access to snake_case. */}
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold">{rental.total_price.toLocaleString('cs-CZ')} Kč</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{getStatusChip(rental.status)}</td>
                            </tr>
                        )
                    })}
                     {customerRentals.length === 0 && (
                        <tr>
                            <td colSpan={5} className="text-center py-10 text-gray-500">
                                Tento zákazník zatím nemá žádnou historii pronájmů.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default CustomerDetailPage;