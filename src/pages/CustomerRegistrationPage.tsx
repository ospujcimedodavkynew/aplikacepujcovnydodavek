

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { useData } from '../hooks/useDataContext';
import type { CustomerInvitation } from '../types';
import SignaturePad from '../components/SignaturePad';
import { LogoIcon } from '../components/Icons';
import QRCodeDisplay from '../components/QRCodeDisplay';

const StepIndicator: React.FC<{ currentStep: number, totalSteps: number }> = ({ currentStep, totalSteps }) => (
    <div className="flex justify-center items-center space-x-2">
        {Array.from({ length: totalSteps }).map((_, i) => {
            const step = i + 1;
            const isCompleted = step < currentStep;
            const isActive = step === currentStep;
            return (
                <React.Fragment key={step}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${isCompleted ? 'bg-green-500 text-white' : isActive ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                        {isCompleted ? '✓' : step}
                    </div>
                    {step < totalSteps && <div className="flex-1 h-1 bg-gray-200"></div>}
                </React.Fragment>
            );
        })}
    </div>
);


const CustomerRegistrationPage: React.FC = () => {
    const { invitationId } = useParams<{ invitationId: string }>();
    const { getInvitationById, registerCustomerFromInvitation, billingInfo } = useData();
    
    const [invitation, setInvitation] = useState<CustomerInvitation | null | undefined>(undefined);
    const [step, setStep] = useState(1);
    const [error, setError] = useState('');
    // FIX: Updated state to use snake_case properties.
    const [formData, setFormData] = useState({
        full_name: '', email: '', phone: '', address: '', id_number: '', driving_license: '',
        driving_license_front_url: '', driving_license_back_url: ''
    });
    const [isSigned, setIsSigned] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'qr'>('cash');
    const signaturePadRef = useRef<{ getSignatureData: () => string | null }>(null);

    useEffect(() => {
        const fetchInvitation = async () => {
            if (invitationId) {
                const inv = await getInvitationById(invitationId);
                setInvitation(inv);
            }
        };
        fetchInvitation();
    }, [invitationId, getInvitationById]);
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'driving_license_front_url' | 'driving_license_back_url') => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ ...prev, [field]: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const validateStep = () => {
        setError('');
        if (step === 1) {
            // FIX: Updated property names to snake_case.
            const required = ['full_name', 'email', 'phone', 'address', 'id_number', 'driving_license'];
            if (required.some(field => !(formData as any)[field])) {
                setError('Všechny osobní údaje jsou povinné.');
                return false;
            }
        }
        if (step === 2) {
            // FIX: Updated property names to snake_case.
            if (!formData.driving_license_front_url || !formData.driving_license_back_url) {
                setError('Prosím, nahrajte přední i zadní stranu řidičského průkazu.');
                return false;
            }
        }
         if (step === 3) {
            if (!isSigned) {
                setError('Pro pokračování je nutné smlouvu podepsat.');
                return false;
            }
        }
        return true;
    };

    const nextStep = () => {
        if (validateStep()) {
            setStep(s => s + 1);
        }
    };
    
    const handleSubmit = async () => {
        if (!validateStep() || !invitationId) return;
        
        const signature = signaturePadRef.current?.getSignatureData();
        if(!signature) {
            setError('Podpis se nepodařilo uložit. Zkuste to prosím znovu.');
            return;
        }

        await registerCustomerFromInvitation(invitationId, formData);
        setStep(5); // Success step
    };

    const qrCodeValue = useMemo(() => {
        if (!billingInfo.bankAccount) return '';
        const amount = 5000;
        const vs = invitationId?.replace(/\D/g, '').slice(-10) || '0000';
        return `SPD*1.0*ACC:${billingInfo.bankAccount}*AM:${amount}*MSG:KAUCEDODAVKA*X-VS:${vs}`;
    }, [billingInfo.bankAccount, invitationId]);

    if (invitation === undefined) return <div className="p-8 text-center">Načítání...</div>;
    if (!invitation || invitation.status === 'completed') {
        return (
             <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
                <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-lg text-center">
                    <h1 className="text-2xl font-bold text-red-600 mb-4">Odkaz je neplatný</h1>
                    <p className="text-gray-700">Tento registrační odkaz je neplatný nebo již byl použit. Pokud se jedná o chybu, kontaktujte prosím pronajímatele.</p>
                </div>
            </div>
        );
    }
    
    const contract = (
        <div className="prose prose-sm max-w-none border bg-gray-50 p-4 rounded-md h-64 overflow-y-auto text-xs">
            <h4>Smlouva o nájmu dopravního prostředku</h4>
            <p>uzavřená dle § 2201 a násl. zákona č. 89/2012 Sb., občanský zákoník</p>
            <h5>1. Smluvní strany</h5>
            <p><strong>Pronajímatel:</strong> {billingInfo.name}, {billingInfo.address}, IČO: {billingInfo.ico}</p>
            {/* FIX: Updated property access to snake_case. */}
            <p><strong>Nájemce:</strong> {formData.full_name}, {formData.address}, Č. OP: {formData.id_number}</p>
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

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
            <div className="w-full max-w-2xl bg-white p-6 md:p-8 rounded-2xl shadow-xl">
                 <div className="text-center mb-6">
                    <LogoIcon className="h-12 w-12 text-blue-600 mx-auto" />
                    <h1 className="text-3xl font-bold text-gray-800 mt-2">Registrace zákazníka</h1>
                    <p className="text-gray-500">Vyplňte prosím následující údaje.</p>
                </div>
                
                <div className="mb-8">
                    <StepIndicator currentStep={step} totalSteps={4} />
                </div>
                
                {error && <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4 rounded-md" role="alert"><p>{error}</p></div>}

                {step === 1 && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold text-gray-700">1. Osobní údaje</h2>
                        {/* FIX: Updated form fields to use snake_case. */}
                        <input value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} placeholder="Jméno a příjmení" required className="w-full p-3 border rounded-md" />
                        <input value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Adresa bydliště" required className="w-full p-3 border rounded-md" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} type="email" placeholder="Email" required className="p-3 border rounded-md" />
                            <input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="Telefon" required className="p-3 border rounded-md" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <input value={formData.id_number} onChange={e => setFormData({...formData, id_number: e.target.value})} placeholder="Číslo OP" required className="p-3 border rounded-md" />
                            <input value={formData.driving_license} onChange={e => setFormData({...formData, driving_license: e.target.value})} placeholder="Číslo ŘP" required className="p-3 border rounded-md" />
                        </div>
                    </div>
                )}
                
                {step === 2 && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold text-gray-700">2. Doklady</h2>
                        <p className="text-sm text-gray-600">Nafotografujte prosím obě strany vašeho řidičského průkazu. Ujistěte se, že jsou fotografie ostré a dobře čitelné.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-lg">
                               <label htmlFor="front" className="cursor-pointer text-center">
                                   <span className="block font-semibold text-blue-600">Přední strana ŘP</span>
                                   {/* FIX: Updated property access to snake_case. */}
                                   {formData.driving_license_front_url ? <img src={formData.driving_license_front_url} className="h-24 mt-2 rounded-md" alt="Přední strana ŘP" /> : <span className="block mt-1 text-xs text-gray-500">Klikněte pro nahrání</span>}
                               </label>
                               <input id="front" type="file" accept="image/*" capture="environment" onChange={(e) => handleFileChange(e, 'driving_license_front_url')} className="hidden" />
                           </div>
                           <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-lg">
                               <label htmlFor="back" className="cursor-pointer text-center">
                                   <span className="block font-semibold text-blue-600">Zadní strana ŘP</span>
                                   {/* FIX: Updated property access to snake_case. */}
                                   {formData.driving_license_back_url ? <img src={formData.driving_license_back_url} className="h-24 mt-2 rounded-md" alt="Zadní strana ŘP" /> : <span className="block mt-1 text-xs text-gray-500">Klikněte pro nahrání</span>}
                               </label>
                               <input id="back" type="file" accept="image/*" capture="environment" onChange={(e) => handleFileChange(e, 'driving_license_back_url')} className="hidden" />
                           </div>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-4">
                         <h2 className="text-xl font-semibold text-gray-700">3. Smlouva a podpis</h2>
                         {contract}
                         <label className="block text-sm font-medium text-gray-700 mt-4">Váš podpis:</label>
                         <SignaturePad ref={signaturePadRef} onDraw={() => setIsSigned(true)} onClear={() => setIsSigned(false)} />
                    </div>
                )}
                
                {step === 4 && (
                    <div className="space-y-4">
                         <h2 className="text-xl font-semibold text-gray-700">4. Platba kauce (5.000 Kč)</h2>
                         <div className="space-y-2">
                            <div onClick={() => setPaymentMethod('cash')} className={`flex items-center p-3 border rounded-lg cursor-pointer ${paymentMethod === 'cash' ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-200' : 'bg-white hover:bg-gray-50'}`}>
                                <p>Zaplatím hotově při převzetí vozidla</p>
                            </div>
                             <div onClick={() => setPaymentMethod('qr')} className={`flex items-center p-3 border rounded-lg cursor-pointer ${paymentMethod === 'qr' ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-200' : 'bg-white hover:bg-gray-50'}`}>
                                <p>Zaplatím nyní přes QR kód</p>
                            </div>
                         </div>
                         {paymentMethod === 'qr' && (
                             <div className="text-center p-4 bg-gray-50 rounded-lg">
                                <p className="font-semibold mb-2">Naskenujte kód vaší bankovní aplikací</p>
                                <QRCodeDisplay text={qrCodeValue} />
                                <p className="text-xs text-gray-600 mt-2">Částka: 5.000 Kč, VS: {invitationId?.replace(/\D/g, '').slice(-10)}</p>
                             </div>
                         )}
                    </div>
                )}

                {step === 5 && (
                    <div className="text-center space-y-4 py-8">
                         <h2 className="text-2xl font-bold text-green-600">Registrace dokončena!</h2>
                         <p className="text-gray-700">Děkujeme za vyplnění údajů. Váš profil byl úspěšně vytvořen. Ohledně detailů převzetí vozidla vás budeme brzy kontaktovat.</p>
                         <p className="text-sm text-gray-500">Toto okno můžete nyní zavřít.</p>
                    </div>
                )}

                {step < 5 && (
                     <div className="flex justify-between items-center mt-8 pt-4 border-t">
                        <button onClick={() => setStep(s => s - 1)} disabled={step === 1} className="px-5 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300 disabled:opacity-50">Zpět</button>
                        {step < 4 && <button onClick={nextStep} className="px-5 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">Pokračovat</button>}
                        {step === 4 && <button onClick={handleSubmit} className="px-5 py-2 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700">Dokončit registraci</button>}
                    </div>
                )}

            </div>
        </div>
    );
};

export default CustomerRegistrationPage;
