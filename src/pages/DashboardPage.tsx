
import React, { useState, useMemo } from 'react';
import { useData } from '../hooks/useDataContext';
import { Link } from 'react-router-dom';
import type { Rental, Vehicle } from '../types';
import { CreateRentalFlow } from '../components/CreateRentalFlow';
import QuickHandoverModal from '../components/QuickHandoverModal';
import { WarningIcon, FleetIcon, RentalsIcon, FinancesIcon, TrendingUpIcon, ArrowRightIcon, ArrowLeftIcon } from '../components/Icons';
import HandoverProtocolModal from '../components/HandoverProtocolModal';

const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: string | number; color: string }> = ({ icon, title, value, color }) => (
  <div className="bg-white p-5 rounded-xl shadow-lg flex items-center space-x-4">
    <div className={`p-3 rounded-full ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm text-gray-500 font-medium">{title}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
  </div>
);

const FleetStatusList: React.FC<{ vehicles: Vehicle[], rentals: Rental[] }> = ({ vehicles, rentals }) => {
    const activeVehicleIds = new Set(rentals.filter(r => r.status === 'active').map(r => r.vehicle_id));

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-xl font-semibold text-gray-700 mb-4">Stav vozového parku</h3>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                {vehicles.map(vehicle => {
                    const isActive = activeVehicleIds.has(vehicle.id);
                    return (
                        <div key={vehicle.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div>
                                <p className="font-semibold text-gray-800">{vehicle.make} {vehicle.model}</p>
                                {/* FIX: Updated property access to snake_case. */}
                                <p className="text-sm text-gray-500">{vehicle.license_plate}</p>
                            </div>
                            <div className={`flex items-center text-xs font-bold px-2 py-1 rounded-full ${isActive ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>
                                <span className={`h-2 w-2 rounded-full mr-2 ${isActive ? 'bg-blue-500' : 'bg-green-500'}`}></span>
                                {isActive ? 'V pronájmu' : 'Dostupné'}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const TodayAgenda: React.FC<{
    title: string,
    rentals: Rental[],
    type: 'departure' | 'arrival',
    onAction: (rental: Rental) => void,
}> = ({ title, rentals, type, onAction }) => {
    const { customers, vehicles } = useData();

    return (
        <div>
            <h3 className="text-xl font-semibold text-gray-700 mb-4">{title} ({rentals.length})</h3>
            {rentals.length > 0 ? (
                <div className="space-y-4">
                    {rentals.map(rental => {
                        const customer = customers.find(c => c.id === rental.customer_id);
                        const vehicle = vehicles.find(v => v.id === rental.vehicle_id);
                        const isDeparture = type === 'departure';

                        return (
                            <div key={rental.id} className="bg-white p-4 rounded-xl shadow-lg flex flex-col sm:flex-row justify-between sm:items-center">
                                <div className="mb-3 sm:mb-0">
                                    <p className="font-bold text-gray-800">{vehicle?.make} {vehicle?.model}</p>
                                    {/* FIX: Updated property access to snake_case. */}
                                    <p className="text-sm text-gray-600">pro <span className="font-medium">{customer?.full_name}</span></p>
                                </div>
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-semibold text-gray-700">
                                        {/* FIX: Updated property access to snake_case. */}
                                        v {new Date(isDeparture ? rental.start_date : rental.end_date).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                    <button
                                        onClick={() => onAction(rental)}
                                        className={`ml-4 flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg shadow-md ${isDeparture ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'}`}>
                                        {isDeparture ? 'Zahájit' : 'Ukončit'}
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            ) : (
                <div className="bg-white p-6 rounded-xl shadow-lg text-center text-gray-500">
                    <p>Žádné plánované {type === 'departure' ? 'odjezdy' : 'příjezdy'} pro dnešní den.</p>
                </div>
            )}
        </div>
    )
};


const DashboardPage: React.FC = () => {
    const { rentals, vehicles, customers, invoices } = useData();
    const [isFlowOpen, setFlowOpen] = useState(false);
    const [quickHandoverRental, setQuickHandoverRental] = useState<Rental | null>(null);
    const [returnProtocolRental, setReturnProtocolRental] = useState<Rental | null>(null);

    const activeRentals = useMemo(() => rentals.filter(r => r.status === 'active'), [rentals]);
    
    const isToday = (dateString: string) => {
        const date = new Date(dateString);
        const today = new Date();
        return date.getDate() === today.getDate() &&
               date.getMonth() === today.getMonth() &&
               date.getFullYear() === today.getFullYear();
    };

    // FIX: Updated property access to snake_case.
    const departuresToday = useMemo(() => rentals.filter(r => r.status === 'upcoming' && isToday(r.start_date)).sort((a,b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime()), [rentals]);
    // FIX: Updated property access to snake_case.
    const arrivalsToday = useMemo(() => rentals.filter(r => r.status === 'active' && isToday(r.end_date)).sort((a,b) => new Date(a.end_date).getTime() - new Date(b.end_date).getTime()), [rentals]);
    
    const occupancyRate = useMemo(() => (vehicles.length > 0 ? (activeRentals.length / vehicles.length) * 100 : 0).toFixed(0), [activeRentals, vehicles]);
    
    const monthlyRevenue = useMemo(() => {
        const now = new Date();
        return invoices
            .filter(i => {
                // FIX: Updated property access to snake_case.
                const issueDate = new Date(i.issue_date);
                return i.status === 'paid' && issueDate.getMonth() === now.getMonth() && issueDate.getFullYear() === now.getFullYear();
            })
            .reduce((sum, i) => sum + i.amount, 0);
    }, [invoices]);

    const importantAlerts = useMemo(() => {
        const alerts = [];
        const now = new Date();
        
        // FIX: Updated property access to snake_case.
        const overdueInvoices = invoices.filter(i => i.status === 'unpaid' && new Date(i.due_date) < now);
        if (overdueInvoices.length > 0) {
            alerts.push({
                type: 'invoice',
                message: `Máte ${overdueInvoices.length} ${overdueInvoices.length === 1 ? 'fakturu' : overdueInvoices.length < 5 ? 'faktury' : 'faktur'} po splatnosti.`,
                link: '/finances'
            });
        }

        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(now.getDate() + 30);
        const upcomingStk = vehicles.filter(v => {
            // FIX: Updated property access to snake_case.
            const dueDate = new Date(v.stk_due_date);
            return dueDate > now && dueDate <= thirtyDaysFromNow;
        });
        if (upcomingStk.length > 0) {
            alerts.push({
                type: 'stk',
                message: `${upcomingStk.length} ${upcomingStk.length === 1 ? 'vozidlu' : upcomingStk.length < 5 ? 'vozidlům' : 'vozidlům'} se blíží termín STK.`,
                link: '/fleet'
            });
        }
        return alerts;
    }, [invoices, vehicles]);

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-4xl font-bold text-gray-800">Nástěnka</h1>
                <button
                    onClick={() => setFlowOpen(true)}
                    className="px-6 py-3 bg-blue-600 text-white text-lg font-semibold rounded-lg shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75 transition-transform transform hover:scale-105"
                >
                    + Vytvořit nový pronájem
                </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard icon={<FinancesIcon className="w-6 h-6 text-green-600" />} title="Příjmy (měsíc)" value={`${monthlyRevenue.toLocaleString('cs-CZ')} Kč`} color="bg-green-100" />
                <StatCard icon={<TrendingUpIcon className="w-6 h-6 text-purple-600" />} title="Vytíženost vozidel" value={`${occupancyRate} %`} color="bg-purple-100" />
                <StatCard icon={<RentalsIcon className="w-6 h-6 text-blue-600" />} title="Aktivní pronájmy" value={activeRentals.length} color="bg-blue-100" />
                <StatCard icon={<ArrowRightIcon className="w-6 h-6 text-yellow-600" />} title="Dnešní odjezdy" value={departuresToday.length} color="bg-yellow-100" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <TodayAgenda title="Dnešní odjezdy" rentals={departuresToday} type="departure" onAction={(rental) => setQuickHandoverRental(rental)} />
                    <TodayAgenda title="Dnešní příjezdy" rentals={arrivalsToday} type="arrival" onAction={(rental) => setReturnProtocolRental(rental)} />
                </div>
                
                <div className="space-y-6">
                    {importantAlerts.length > 0 && (
                        <div className="bg-white p-6 rounded-xl shadow-lg">
                             <h3 className="text-xl font-semibold text-gray-700 mb-4">Upozornění</h3>
                             <div className="space-y-3">
                                {importantAlerts.map((alert, index) => (
                                <Link to={alert.link} key={index} className="flex items-center p-3 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-800 rounded-lg hover:bg-yellow-200 transition-colors">
                                    <WarningIcon className="h-5 w-5 mr-3 flex-shrink-0" />
                                    <span className="font-semibold text-sm">{alert.message}</span>
                                </Link>
                                ))}
                            </div>
                        </div>
                    )}
                    <FleetStatusList vehicles={vehicles} rentals={rentals}/>
                </div>
            </div>

            {isFlowOpen && <CreateRentalFlow isOpen={isFlowOpen} onClose={() => setFlowOpen(false)} />}
            
            {quickHandoverRental && (
                <QuickHandoverModal
                    rental={quickHandoverRental}
                    onClose={() => setQuickHandoverRental(null)}
                />
            )}
            
            {returnProtocolRental && (
                <HandoverProtocolModal
                    isOpen={!!returnProtocolRental}
                    onClose={() => setReturnProtocolRental(null)}
                    rental={returnProtocolRental}
                    type="return"
                />
            )}
        </div>
    );
};

export default DashboardPage;
