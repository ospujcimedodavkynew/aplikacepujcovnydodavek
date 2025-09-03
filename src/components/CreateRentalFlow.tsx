

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useData } from '../hooks/useDataContext';
import type { Customer, Vehicle } from '../types';
import { BUSINESS_INFO } from '../constants';
import SignaturePad from './SignaturePad';
import { CustomersIcon, FleetIcon, CalendarIcon, CheckCircleIcon } from './Icons';

interface CreateRentalFlowProps {
  isOpen: boolean;
  onClose: () => void;
  initialStartDate?: Date | null;
  initialEndDate?: Date | null;
}

const toDatetimeLocal = (date: Date | null) => {
  if (!date) return '';
  const tzoffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzoffset).toISOString().slice(0, 16);
};

export const CreateRentalFlow: React.FC<CreateRentalFlowProps> = ({ isOpen, onClose, initialStartDate, initialEndDate }) => {
  const { customers, vehicles, rentals, addCustomer, addRental, addNotification } = useData();
  const signaturePadRef = useRef<{ getSignatureData: () => string | null }>(null);

  // Flow State
  const [isConfirmed, setIsConfirmed] = useState(false);
  
  // Data State
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  // FIX: Updated newCustomer state to use snake_case properties.
  const [newCustomer, setNewCustomer] = useState({ full_name: '', email: '', phone: '', address: '', id_number: '', driving_license: '' });
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [startDate, setStartDate] = useState(toDatetimeLocal(initialStartDate || new Date()));
  const [endDate, setEndDate] = useState(toDatetimeLocal(initialEndDate));
  const [totalPrice, setTotalPrice] = useState(0);
  const [durationText, setDurationText] = useState('');
  
  const [hasAgreed, setHasAgreed] = useState(false);
  const [isSigned, setIsSigned] = useState(false);
  
  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return [];
    // FIX: Changed property access to full_name.
    return customers.filter(c => c.full_name.toLowerCase().includes(customerSearch.toLowerCase()));
  }, [customers, customerSearch]);

  const availableVehicles = useMemo(() => {
    if (!startDate || !endDate) return [];
    const requestedStart = new Date(startDate);
    const requestedEnd = new Date(endDate);
    if (requestedStart >= requestedEnd) return [];
    // FIX: Changed property access to snake_case (end_date, start_date).
    return vehicles.filter(v => !rentals.some(r => r.vehicle_id === v.id && r.status !== 'completed' && new Date(startDate) < new Date(r.end_date) && new Date(endDate) > new Date(r.start_date)));
  }, [vehicles, rentals, startDate, endDate]);

  useEffect(() => {
    if (!startDate || !endDate || !selectedVehicle) {
      setTotalPrice(0);
      setDurationText('');
      return;
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start >= end) {
      setTotalPrice(0);
      setDurationText('Neplatné období');
      return;
    }

    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    const diffDays = Math.ceil(diffHours / 24);

    let calculatedPrice = 0;
    if (diffHours <= 4) calculatedPrice = selectedVehicle.pricing.hour4;
    else if (diffHours <= 6) calculatedPrice = selectedVehicle.pricing.hour6;
    else if (diffHours <= 12) calculatedPrice = selectedVehicle.pricing.hour12;
    else calculatedPrice = diffDays * selectedVehicle.pricing.day;
    setTotalPrice(calculatedPrice);

    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    setDurationText(`${days > 0 ? `${days}d ` : ''}${hours > 0 ? `${hours}h` : ''}`);
  }, [startDate, endDate, selectedVehicle]);
  
  const resetState = () => {
    const now = new Date();
    const defaultStart = initialStartDate || now;
    let defaultEnd = initialEndDate;
    if (!defaultEnd && initialStartDate) {
        defaultEnd = new Date(initialStartDate);
        defaultEnd.setDate(defaultEnd.getDate() + 1);
    }
    setIsConfirmed(false);
    setSelectedCustomer(null);
    setNewCustomer({ full_name: '', email: '', phone: '', address: '', id_number: '', driving_license: '' });
    setIsCreatingCustomer(false);
    setCustomerSearch('');
    setSelectedVehicle(null);
    setStartDate(toDatetimeLocal(defaultStart));
    setEndDate(toDatetimeLocal(defaultEnd));
    setHasAgreed(false);
    setIsSigned(false);
  }

  useEffect(() => { if (isOpen) resetState(); }, [isOpen, initialStartDate, initialEndDate]);

  const handleNewCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // FIX: The newCustomer object now has snake_case properties, matching the expected type for addCustomer.
    const createdCustomer = await addCustomer(newCustomer);
    if (createdCustomer) {
        setSelectedCustomer(createdCustomer);
        setIsCreatingCustomer(false);
    }
  };

  const handleDurationSelect = (type: 'hours' | 'days', value: number) => {
    if (!startDate) return;
    const start = new Date(startDate);
    const end = new Date(start);
    
    if (type === 'hours') {
      end.setHours(end.getHours() + value);
    } else if (type === 'days') {
      end.setDate(end.getDate() + value);
    }
    
    setEndDate(toDatetimeLocal(end));
  };

  const ContractPreview = useMemo(() => {
    if (!selectedCustomer || !selectedVehicle) {
      return <p className="text-center text-gray-500">Vyberte zákazníka a vozidlo pro zobrazení smlouvy.</p>;
    }
    return (
        <div className="prose prose-sm max-w-none text-xs">
            <h4>Smlouva o nájmu dopravního prostředku</h4>
            <p>uzavřená dle § 2201 a násl. zákona č. 89/2012 Sb., občanský zákoník</p>
            <h5>1. Smluvní strany</h5>
            <p><strong>Pronajímatel:</strong> {BUSINESS_INFO.name}, {BUSINESS_INFO.address}, IČO: {BUSINESS_INFO.ico}</p>
            {/* FIX: Changed property access to snake_case (full_name, id_number). */}
            <p><strong>Nájemce:</strong> {selectedCustomer.full_name}, {selectedCustomer.address}, Č. OP: {selectedCustomer.id_number}</p>
            <h5>2. Předmět a účel nájmu</h5>
            <p>Pronajímatel přenechává nájemci do dočasného užívání motorové vozidlo (dále jen „vozidlo“), jehož specifikace bude uvedena v předávacím protokolu. Nájemce se zavazuje platit za užívání vozidla nájemné.</p>
            <h5>3. Nájemné a kauce</h5>
            <p>Výše nájemného je stanovena dohodou a bude uvedena v předávacím protokolu a faktuře. Nájemce je povinen složit vratnou kauci ve výši <strong>5.000 Kč</strong>. Kauce slouží k zajištění případných pohledávek pronajímatele a bude vrácena po řádném vrácení vozidla.</p>
            <h5>4. Práva a povinnosti</h5>
            <p>Nájemce je povinen užívat vozidlo s péčí řádného hospodáře, dodržovat pokyny výrobce a právní předpisy. Nájemce nesmí provádět na vozidle žádné úpravy. Veškeré opravy zajišťuje pronajímatel.</p>
            <h5>5. Odpovědnost za škodu a pojištění</h5>
            <p>Vozidlo je havarijně pojištěno. V případě pojistné události zaviněné nájemcem, nebo pokud viník není znám, hradí nájemce spoluúčast ve výši <strong>5.000 Kč až 10.000 Kč</strong> dle rozsahu poškození. Nájemce je povinen každou škodní událost neprodleně hlásit pronajímateli a Policii ČR.</p>
            <h5>6. Vrácení vozidla</h5>
            <p>Nájemce je povinen vrátit vozidlo ve stavu, v jakém ho převzal, s přihlédnutím k obvyklému opotřebení, s plnou nádrží pohonných hmot.
            <strong>Nájemce se tímto zavazuje a čestně prohlašuje, že při vrácení vozidla přizná veškeré závady a poškození (včetně drobných škrábanců), které na vozidle za dobu pronájmu způsobil.</strong></p>
            <h5>7. Závěrečná ustanovení</h5>
            <p>Tato smlouva nabývá platnosti a účinnosti dnem jejího podpisu oběma stranami. Nájemce svým podpisem potvrzuje, že se s podmínkami seznámil, rozumí jim a souhlasí s nimi.</p>
        </div>
    );
  }, [selectedCustomer, selectedVehicle]);

  const handleFinalSubmit = async () => {
    if (!selectedCustomer || !selectedVehicle || !startDate || !endDate) return;

    if (new Date(startDate) >= new Date(endDate)) {
      addNotification('Datum konce pronájmu musí být po datu začátku.', 'error');
      return;
    }

    const signatureData = signaturePadRef.current?.getSignatureData();
    if (!signatureData) {
      addNotification('Podpis se nepodařilo získat.', 'error');
      return;
    }
    
    // FIX: Changed property access to snake_case for customer and vehicle details.
    const contractHtml = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 20px auto; padding: 40px; border: 1px solid #eee;">
        <h1 style="text-align: center; color: #1a1a1a; margin-bottom: 40px;">Smlouva o nájmu dopravního prostředku</h1>
        <p style="font-size: 0.9em; color: #555;">uzavřená dle § 2201 a násl. zákona č. 89/2012 Sb., občanský zákoník</p>
        <h2 style="color: #0056b3; border-bottom: 2px solid #eee; padding-bottom: 5px; margin-top: 30px;">1. Smluvní strany</h2>
        <p><strong>Pronajímatel:</strong><br>${BUSINESS_INFO.name}<br>${BUSINESS_INFO.address}<br>IČO: ${BUSINESS_INFO.ico}</p>
        <p><strong>Nájemce:</strong><br>${selectedCustomer.full_name}<br>${selectedCustomer.address}<br>Č. OP: ${selectedCustomer.id_number}<br>Č. ŘP: ${selectedCustomer.driving_license}</p>
        <h2 style="color: #0056b3; border-bottom: 2px solid #eee; padding-bottom: 5px; margin-top: 30px;">2. Předmět a účel nájmu</h2>
        <p>Pronajímatel přenechává nájemci do dočasného užívání motorové vozidlo (dále jen „vozidlo“), jehož specifikace je:</p>
        <p><strong>Vozidlo:</strong> ${selectedVehicle.make} ${selectedVehicle.model} (SPZ: ${selectedVehicle.license_plate})</p>
        <p><strong>VIN:</strong> ${selectedVehicle.vin}</p>
        <h2 style="color: #0056b3; border-bottom: 2px solid #eee; padding-bottom: 5px; margin-top: 30px;">3. Doba a cena nájmu</h2>
        <p><strong>Období:</strong> od ${new Date(startDate).toLocaleString('cs-CZ')} do ${new Date(endDate).toLocaleString('cs-CZ')}</p>
        <p><strong>Celkové nájemné:</strong> ${totalPrice.toLocaleString('cs-CZ')} Kč</p>
        <h2 style="color: #0056b3; border-bottom: 2px solid #eee; padding-bottom: 5px; margin-top: 30px;">4. Platební a další podmínky</h2>
        <p><strong>Vratná kauce:</strong> 5.000 Kč, skládá se při podpisu smlouvy. Kauce slouží k zajištění případných pohledávek pronajímatele a bude vrácena po řádném vrácení vozidla.</p>
        <p><strong>Spoluúčast:</strong> V případě pojistné události zaviněné nájemcem, nebo pokud viník není znám, hradí nájemce spoluúčast ve výši <strong>5.000 Kč až 10.000 Kč</strong> dle rozsahu poškození. Nájemce je povinen každou škodní událost neprodleně hlásit pronajímateli a Policii ČR.</p>
        <p><strong>Vrácení vozidla:</strong> Nájemce je povinen vrátit vozidlo ve stavu, v jakém ho převzal, s přihlédnutím k obvyklému opotřebení, s plnou nádrží pohonných hmot. <strong>Nájemce se tímto zavazuje a čestně prohlašuje, že při vrácení vozidla přizná veškeré závady a poškození (včetně drobných škrábanců), které na vozidle za dobu pronájmu způsobil.</strong></p>
        <h2 style="color: #0056b3; border-bottom: 2px solid #eee; padding-bottom: 5px; margin-top: 30px;">5. Závěrečná ustanovení</h2>
        <p>Tato smlouva nabývá platnosti a účinnosti dnem jejího podpisu oběma stranami. Nájemce svým podpisem potvrzuje, že se s podmínkami seznámil, rozumí jim a souhlasí s nimi.</p>
        <div style="margin-top: 50px; display: flex; justify-content: space-between; align-items: flex-end;">
            <div style="width: 45%; text-align: center;">
                <p style="border-bottom: 1px solid #ccc; padding-bottom: 30px;"></p>
                <p><strong>Pronajímatel:</strong> ${BUSINESS_INFO.name}</p>
            </div>
            <div style="width: 45%; text-align: center;">
                <img src="${signatureData}" alt="Podpis" style="height: 60px; margin: 0 auto 5px auto; border-bottom: 1px solid #ccc; display: block;"/>
                <p><strong>Nájemce:</strong> ${selectedCustomer.full_name}</p>
            </div>
        </div>
      </div>
    `;

    // FIX: Changed object properties to snake_case to match the expected type for addRental.
    const newRental = await addRental({
      customer_id: selectedCustomer.id,
      vehicle_id: selectedVehicle.id,
      start_date: new Date(startDate).toISOString(),
      end_date: new Date(endDate).toISOString(),
      total_price: totalPrice,
      contract_details: contractHtml,
    });
    
    if (newRental) {
        setIsConfirmed(true);
    }
  };
  
  if (!isOpen) return null;

  const isReadyForSubmit = selectedCustomer && selectedVehicle && totalPrice > 0 && hasAgreed && isSigned;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col transform transition-all duration-300 scale-95 opacity-0 animate-fade-in-scale" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center p-5 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-800">Nový pronájem</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100">&times;</button>
        </div>
        
        {isConfirmed ? (
            <div className="flex-1 flex flex-col justify-center items-center text-center p-8 space-y-6">
                <CheckCircleIcon className="w-24 h-24 text-green-500"/>
                <h3 className="text-3xl font-bold text-gray-800">Pronájem úspěšně vytvořen!</h3>
                <p className="text-gray-600 max-w-md">Smlouva byla uložena do archivu. Zákazník si ji může kdykoliv zobrazit a stáhnout po přihlášení do svého zákaznického portálu.</p>
                <div className="flex items-center gap-4 pt-4">
                    <button onClick={onClose} className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700">
                      Zavřít
                    </button>
                </div>
            </div>
        ) : (
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 p-6 overflow-hidden">
                <main className="md:col-span-2 overflow-y-auto pr-4 space-y-6">
                    {/* Customer Section */}
                    <section>
                        <h3 className="text-xl font-semibold text-gray-700 mb-3">1. Zákazník</h3>
                        {!isCreatingCustomer ? (
                            <>
                                <input type="text" placeholder="Vyhledat existujícího zákazníka..." value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} className="w-full p-3 border rounded-lg mb-3" />
                                <div className="space-y-2 max-h-40 overflow-y-auto">
                                    {/* FIX: Changed property access to full_name. */}
                                    {filteredCustomers.map(c => <div key={c.id} onClick={() => { setSelectedCustomer(c); setCustomerSearch(''); }} className="p-3 border rounded-lg cursor-pointer hover:bg-blue-50 hover:border-blue-300"><p className="font-semibold">{c.full_name}</p></div>)}
                                </div>
                                <button onClick={() => setIsCreatingCustomer(true)} className="text-sm text-blue-600 hover:underline mt-2">... nebo vytvořit nového</button>
                            </>
                        ) : (
                            <form onSubmit={handleNewCustomerSubmit} className="space-y-3 p-4 bg-gray-50 rounded-lg border">
                                {/* FIX: Updated form field names and state handling to use snake_case. */}
                                <input name="full_name" value={newCustomer.full_name} onChange={e => setNewCustomer({...newCustomer, full_name: e.target.value})} placeholder="Jméno a příjmení" required className="w-full p-2 border rounded-md" />
                                <input name="address" value={newCustomer.address} onChange={e => setNewCustomer({...newCustomer, address: e.target.value})} placeholder="Adresa" required className="w-full p-2 border rounded-md" />
                                <div className="flex gap-3"><input name="email" value={newCustomer.email} onChange={e => setNewCustomer({...newCustomer, email: e.target.value})} type="email" placeholder="Email" required className="w-full p-2 border rounded-md" /><input name="phone" value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} placeholder="Telefon" required className="w-full p-2 border rounded-md" /></div>
                                <div className="flex gap-3"><input name="id_number" value={newCustomer.id_number} onChange={e => setNewCustomer({...newCustomer, id_number: e.target.value})} placeholder="Číslo OP" required className="w-full p-2 border rounded-md" /><input name="driving_license" value={newCustomer.driving_license} onChange={e => setNewCustomer({...newCustomer, driving_license: e.target.value})} placeholder="Číslo ŘP" required className="w-full p-2 border rounded-md" /></div>
                                <div className="flex justify-between"><button type="button" onClick={() => setIsCreatingCustomer(false)} className="px-4 py-2 bg-gray-200 rounded-md text-sm">Zrušit</button><button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm">Vytvořit a vybrat</button></div>
                            </form>
                        )}
                    </section>
                    
                    {/* Vehicle & Date Section */}
                    <section className={!selectedCustomer ? 'opacity-50 pointer-events-none' : ''}>
                        <h3 className="text-xl font-semibold text-gray-700 mb-3">2. Vozidlo a Termín</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="text-sm">Začátek pronájmu:</label><input type="datetime-local" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full p-2 border rounded-md" /></div>
                            <div><label className="text-sm">Konec pronájmu:</label><input type="datetime-local" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full p-2 border rounded-md" /></div>
                        </div>
                        <div className="mt-4">
                            <label className="text-sm text-gray-600 block mb-2">Rychlý výběr délky pronájmu:</label>
                            <div className="flex flex-wrap items-center gap-2">
                                <button type="button" onClick={() => handleDurationSelect('hours', 4)} className="px-3 py-1.5 text-sm border rounded-full hover:bg-gray-100 transition-colors">4 hodiny</button>
                                <button type="button" onClick={() => handleDurationSelect('hours', 6)} className="px-3 py-1.5 text-sm border rounded-full hover:bg-gray-100 transition-colors">6 hodin</button>
                                <button type="button" onClick={() => handleDurationSelect('hours', 12)} className="px-3 py-1.5 text-sm border rounded-full hover:bg-gray-100 transition-colors">12 hodin</button>
                                <select
                                    onChange={(e) => { handleDurationSelect('days', parseInt(e.target.value)); e.target.value = ''; }}
                                    className="p-1.5 border rounded-full bg-white text-sm text-gray-700"
                                >
                                    <option value="" disabled selected>Počet dní...</option>
                                    {Array.from({ length: 30 }, (_, i) => i + 1).map(day => (
                                        <option key={day} value={day}>{day} {day === 1 ? 'den' : (day < 5 ? 'dny' : 'dní')}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="space-y-2 max-h-48 overflow-y-auto mt-4">
                            {/* FIX: Changed property access to license_plate. */}
                            {availableVehicles.length > 0 ? availableVehicles.map(v => <div key={v.id} onClick={() => setSelectedVehicle(v)} className={`p-3 border rounded-lg cursor-pointer ${selectedVehicle?.id === v.id ? 'bg-blue-100 border-blue-400 ring-2 ring-blue-200' : 'hover:bg-gray-50'}`}><p className="font-semibold">{v.make} {v.model}</p><p className="text-sm text-gray-500">{v.license_plate} - {v.pricing.day.toLocaleString('cs-CZ')} Kč/den</p></div>) : <p className="p-4 text-center text-gray-500 bg-gray-50 rounded-lg">Pro vybrané období nejsou dostupná žádná vozidla.</p>}
                        </div>
                    </section>
                    
                    {/* Contract & Signature Section */}
                    <section className={!selectedVehicle || totalPrice <= 0 ? 'opacity-50 pointer-events-none' : ''}>
                        <h3 className="text-xl font-semibold text-gray-700 mb-3">3. Smlouva a Podpis</h3>
                        <div className="border bg-gray-50 p-3 rounded-md h-48 overflow-y-auto">
                            {ContractPreview}
                        </div>
                        <div className="mt-3"><SignaturePad ref={signaturePadRef} onDraw={() => setIsSigned(true)} onClear={() => setIsSigned(false)} /></div>
                        <div className="flex items-center mt-3"><input type="checkbox" id="agree" checked={hasAgreed} onChange={e => setHasAgreed(e.target.checked)} className="h-4 w-4"/><label htmlFor="agree" className="ml-2 text-sm">Zákazník souhlasí s podmínkami smlouvy.</label></div>
                    </section>
                </main>

                {/* Summary Sidebar */}
                <aside className="md:col-span-1 bg-gray-50 rounded-xl p-6 flex flex-col justify-between">
                    <div className="space-y-5">
                        <h3 className="text-2xl font-bold text-gray-800 border-b pb-3">Souhrn</h3>
                        <div>
                            <div className="flex items-center gap-3 text-gray-600"><CustomersIcon className="w-6 h-6"/> <span className="font-semibold">Zákazník</span></div>
                            {/* FIX: Changed property access to full_name. */}
                            {selectedCustomer ? <div className="p-3 bg-white mt-2 rounded-lg border"><p className="font-bold">{selectedCustomer.full_name}</p><p className="text-sm text-gray-500">{selectedCustomer.email}</p></div> : <p className="text-sm text-gray-500 mt-1">Nevybrán</p>}
                        </div>
                        <div>
                            <div className="flex items-center gap-3 text-gray-600"><FleetIcon className="w-6 h-6"/> <span className="font-semibold">Vozidlo</span></div>
                            {/* FIX: Changed property access to license_plate. */}
                            {selectedVehicle ? <div className="p-3 bg-white mt-2 rounded-lg border"><p className="font-bold">{selectedVehicle.make} {selectedVehicle.model}</p><p className="text-sm text-gray-500">{selectedVehicle.license_plate}</p></div> : <p className="text-sm text-gray-500 mt-1">Nevybráno</p>}
                        </div>
                         <div>
                            <div className="flex items-center gap-3 text-gray-600"><CalendarIcon className="w-6 h-6"/> <span className="font-semibold">Období</span></div>
                            {durationText ? <div className="p-3 bg-white mt-2 rounded-lg border"><p className="font-bold">{new Date(startDate).toLocaleString('cs-CZ')} - {new Date(endDate).toLocaleString('cs-CZ')}</p><p className="text-sm text-gray-500">Celková doba: {durationText}</p></div> : <p className="text-sm text-gray-500 mt-1">Nezvoleno</p>}
                        </div>
                    </div>
                    <div className="border-t pt-4">
                        <div className="flex justify-between items-center text-gray-600"><span className="font-semibold">Celková cena</span><span className="text-3xl font-bold text-gray-900">{totalPrice.toLocaleString('cs-CZ')} Kč</span></div>
                    </div>
                </aside>
            </div>
        )}
        
        {!isConfirmed && (
             <div className="flex justify-end items-center p-4 border-t border-gray-200 bg-gray-50 rounded-b-xl space-x-4">
                <button onClick={onClose} className="px-6 py-3 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Zrušit</button>
                <button onClick={handleFinalSubmit} disabled={!isReadyForSubmit} className="px-6 py-3 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed">
                    Potvrdit a vytvořit pronájem
                </button>
            </div>
        )}
      </div>
      <style>{`
          @keyframes fade-in-scale {
              from { opacity: 0; transform: scale(0.98); }
              to { opacity: 1; transform: scale(1); }
          }
          .animate-fade-in-scale { animation: fade-in-scale 0.2s ease-out forwards; }
          main::-webkit-scrollbar { width: 8px; }
          main::-webkit-scrollbar-track { background: #f1f1f1; border-radius: 10px; }
          main::-webkit-scrollbar-thumb { background: #ccc; border-radius: 10px; }
          main::-webkit-scrollbar-thumb:hover { background: #aaa; }
      `}</style>
    </div>
  );
};
