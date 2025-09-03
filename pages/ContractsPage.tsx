


import React, { useState } from 'react';
import { useData } from '../hooks/useDataContext';
import type { Rental } from '../types';
import Modal from '../components/Modal';

const ContractsPage: React.FC = () => {
    const { rentals, customers, vehicles } = useData();
    const [selectedRental, setSelectedRental] = useState<Rental | null>(null);

    // FIX: Updated property access to snake_case.
    const rentalsWithContracts = rentals.sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime());

    return (
        <div className="space-y-6">
            <h1 className="text-4xl font-bold text-gray-800">Archiv Smluv</h1>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <table className="min-w-full">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Smlouva ID</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Zákazník</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vozidlo</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Datum Pronájmu</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Akce</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {rentalsWithContracts.map(rental => {
                            // FIX: Updated property access to snake_case to match database schema.
                            const customer = customers.find(c => c.id === rental.customer_id);
                            // FIX: Updated property access to snake_case to match database schema.
                            const vehicle = vehicles.find(v => v.id === rental.vehicle_id);

                            return (
                                <tr key={rental.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{`SML-${rental.id.toUpperCase()}`}</td>
                                    {/* FIX: Updated property access to snake_case. */}
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{customer?.full_name || '[Zákazník smazán]'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{vehicle ? `${vehicle.make} ${vehicle.model}` : '[Vozidlo smazáno]'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                        {/* FIX: Updated property access to snake_case. */}
                                        {new Date(rental.start_date).toLocaleDateString('cs-CZ')}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <button onClick={() => setSelectedRental(rental)} className="text-blue-600 hover:text-blue-900">Zobrazit Smlouvu</button>
                                    </td>
                                </tr>
                            );
                        })}
                         {rentalsWithContracts.length === 0 && (
                            <tr>
                                <td colSpan={5} className="text-center py-10 text-gray-500">
                                    Nebyly nalezeny žádné archivované smlouvy.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {selectedRental && (
                // FIX: Updated property access to snake_case.
                <Modal isOpen={!!selectedRental} onClose={() => setSelectedRental(null)} title={`Detail Smlouvy SML-${selectedRental.id.toUpperCase()}`}>
                   <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: selectedRental.contract_details || '' }} />
                </Modal>
            )}
        </div>
    );
};

export default ContractsPage;