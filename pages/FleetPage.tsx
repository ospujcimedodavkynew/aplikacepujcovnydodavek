

import React, { useState } from 'react';
import { useData } from '../hooks/useDataContext';
import Modal from '../components/Modal';
import type { Vehicle } from '../types';
import { FleetIcon } from '../components/Icons';
import VehiclePerformanceChart from '../components/VehiclePerformanceChart';

const FleetPage: React.FC = () => {
  const { vehicles, rentals, addVehicle, addServiceRecord, updateVehicle } = useData();
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  const getVehicleStatus = (vehicleId: string): { text: string; color: string } => {
    // FIX: Updated property access to snake_case to match database schema.
    const isActiveRental = rentals.some(r => r.vehicle_id === vehicleId && r.status === 'active');
    if (isActiveRental) {
      return { text: 'V pronájmu', color: 'bg-red-100 text-red-800' };
    }
    return { text: 'Dostupné', color: 'bg-green-100 text-green-800' };
  };
  
  const handleAddVehicle = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    // FIX: Corrected property names to snake_case for submission.
    const newVehicle = {
      make: formData.get('make') as Vehicle['make'],
      model: formData.get('model') as Vehicle['model'],
      license_plate: formData.get('licensePlate') as string,
      year: Number(formData.get('year')),
      vin: formData.get('vin') as string,
      stk_due_date: formData.get('stkDueDate') as string,
    };
    addVehicle(newVehicle);
    setAddModalOpen(false);
  };

  const handleAddServiceRecord = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedVehicle) return;

    const formData = new FormData(e.currentTarget);
    const newRecord = {
        date: formData.get('date') as string,
        description: formData.get('description') as string,
        cost: Number(formData.get('cost'))
    };
    addServiceRecord(selectedVehicle.id, newRecord);
    
    // FIX: Updated property access to snake_case.
    const updatedVehicle = { ...selectedVehicle, service_history: [...selectedVehicle.service_history, {...newRecord, id: `s${selectedVehicle.service_history.length + 1}`}]};
    setSelectedVehicle(updatedVehicle);
    e.currentTarget.reset();
  };
  
  const handlePriceUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingVehicle) return;
    const formData = new FormData(e.currentTarget);
    const updatedPricing = {
      hour4: Number(formData.get('price_hour4')),
      hour6: Number(formData.get('price_hour6')),
      hour12: Number(formData.get('price_hour12')),
      day: Number(formData.get('price_day')),
    };
    const updatedVehicle = { ...editingVehicle, pricing: updatedPricing };
    updateVehicle(updatedVehicle);
    setSelectedVehicle(updatedVehicle);
    setEditingVehicle(null);
  };


  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-4xl font-bold text-gray-800">Vozový park</h1>
        <button onClick={() => setAddModalOpen(true)} className="px-5 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75 transition-colors">
          + Přidat vozidlo
        </button>
      </div>

      {vehicles.length > 0 ? (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vozidlo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cena / den</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">STK do</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Akce</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {vehicles.map(vehicle => {
                const status = getVehicleStatus(vehicle.id);
                return (
                  <tr key={vehicle.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{vehicle.make} {vehicle.model}</div>
                      {/* FIX: Updated property access to snake_case. */}
                      <div className="text-sm text-gray-500">{vehicle.license_plate}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-700">{vehicle.pricing.day.toLocaleString('cs-CZ')} Kč</td>
                    {/* FIX: Updated property access to snake_case. */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{new Date(vehicle.stk_due_date).toLocaleDateString('cs-CZ')}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${status.color}`}>
                        {status.text}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button onClick={() => setSelectedVehicle(vehicle)} className="text-blue-600 hover:text-blue-900">Detail</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-xl shadow-lg">
          <FleetIcon className="mx-auto h-16 w-16 text-gray-400" />
          <h3 className="mt-4 text-xl font-semibold text-gray-800">Váš vozový park je prázdný</h3>
          <p className="mt-2 text-gray-500">Začněte tím, že přidáte své první vozidlo.</p>
          <div className="mt-6">
            <button onClick={() => setAddModalOpen(true)} className="px-6 py-3 bg-blue-600 text-white text-lg font-semibold rounded-lg shadow-lg hover:bg-blue-700 transition-transform transform hover:scale-105">
              + Přidat první vozidlo
            </button>
          </div>
        </div>
      )}
      
      <Modal isOpen={isAddModalOpen} onClose={() => setAddModalOpen(false)} title="Přidat nové vozidlo">
        <form onSubmit={handleAddVehicle} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input name="make" placeholder="Značka (např. Opel)" required className="p-2 border rounded-md" />
                <input name="model" placeholder="Model (např. Movano)" required className="p-2 border rounded-md" />
                <input name="licensePlate" placeholder="SPZ" required className="p-2 border rounded-md" />
                <input name="year" type="number" placeholder="Rok výroby" required className="p-2 border rounded-md" />
                <input name="vin" placeholder="VIN" required className="p-2 border rounded-md" />
                <div>
                    <label htmlFor="stkDueDate" className="block text-sm font-medium text-gray-700">Datum příští STK</label>
                    <input id="stkDueDate" name="stkDueDate" type="date" required className="p-2 border rounded-md w-full" />
                </div>
            </div>
            <div className="flex justify-end pt-4">
                <button type="submit" className="px-5 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700">Uložit vozidlo</button>
            </div>
        </form>
      </Modal>

      {selectedVehicle && (
        <Modal isOpen={!!selectedVehicle} onClose={() => { setSelectedVehicle(null); setEditingVehicle(null); }} title={`Detail vozidla: ${selectedVehicle.make} ${selectedVehicle.model}`}>
            <div className="space-y-6">
                 <div>
                    <div className="flex justify-between items-center border-b pb-2 mb-2">
                      <h3 className="text-lg font-semibold text-gray-800">Ceník</h3>
                      <button onClick={() => setEditingVehicle(selectedVehicle)} className="text-sm text-blue-600 hover:underline">Upravit</button>
                    </div>
                    {editingVehicle?.id === selectedVehicle.id ? (
                      <form onSubmit={handlePriceUpdate} className="space-y-3">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <label className="block">4 hodiny (Kč): <input type="number" name="price_hour4" defaultValue={selectedVehicle.pricing.hour4} className="w-full p-2 border rounded-md mt-1" /></label>
                          <label className="block">6 hodin (Kč): <input type="number" name="price_hour6" defaultValue={selectedVehicle.pricing.hour6} className="w-full p-2 border rounded-md mt-1" /></label>
                          <label className="block">12 hodin (Kč): <input type="number" name="price_hour12" defaultValue={selectedVehicle.pricing.hour12} className="w-full p-2 border rounded-md mt-1" /></label>
                          <label className="block">Den (Kč): <input type="number" name="price_day" defaultValue={selectedVehicle.pricing.day} className="w-full p-2 border rounded-md mt-1" /></label>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => setEditingVehicle(null)} className="px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg">Zrušit</button>
                          <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg">Uložit ceny</button>
                        </div>
                      </form>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                        <div><p className="text-sm text-gray-500">4 hodiny</p><p className="font-semibold text-lg">{selectedVehicle.pricing.hour4.toLocaleString('cs-CZ')} Kč</p></div>
                        <div><p className="text-sm text-gray-500">6 hodin</p><p className="font-semibold text-lg">{selectedVehicle.pricing.hour6.toLocaleString('cs-CZ')} Kč</p></div>
                        <div><p className="text-sm text-gray-500">12 hodin</p><p className="font-semibold text-lg">{selectedVehicle.pricing.hour12.toLocaleString('cs-CZ')} Kč</p></div>
                        <div><p className="text-sm text-gray-500">1 den</p><p className="font-semibold text-lg">{selectedVehicle.pricing.day.toLocaleString('cs-CZ')} Kč</p></div>
                      </div>
                    )}
                </div>

                <div>
                    <h3 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">Výkonnost za posledních 12 měsíců</h3>
                    <VehiclePerformanceChart vehicle={selectedVehicle} />
                </div>

                <div>
                    <h3 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-2">Servisní historie</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                        {/* FIX: Updated property access to snake_case. */}
                        {selectedVehicle.service_history.length > 0 ? selectedVehicle.service_history.map(r => (
                            <div key={r.id} className="bg-gray-50 p-2 rounded-md">
                                <p className="font-semibold">{new Date(r.date).toLocaleDateString('cs-CZ')} - {r.cost.toLocaleString('cs-CZ')} Kč</p>
                                <p className="text-sm text-gray-600">{r.description}</p>
                            </div>
                        )) : <p className="text-gray-500">Žádné servisní záznamy.</p>}
                    </div>
                </div>
                 <div>
                    <h3 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-2">Přidat servisní záznam</h3>
                    <form onSubmit={handleAddServiceRecord} className="flex items-end gap-4">
                        <input name="date" type="date" required className="p-2 border rounded-md" defaultValue={new Date().toISOString().split('T')[0]}/>
                        <input name="description" placeholder="Popis servisu" required className="p-2 border rounded-md flex-1" />
                        <input name="cost" type="number" placeholder="Cena" required className="p-2 border rounded-md w-28" />
                        <button type="submit" className="px-4 py-2 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600">+</button>
                    </form>
                 </div>
            </div>
        </Modal>
      )}
    </div>
  );
};

export default FleetPage;