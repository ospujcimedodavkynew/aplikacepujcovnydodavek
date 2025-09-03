
import React, { useState } from 'react';
import { useCustomerAuth } from '../../hooks/useCustomerAuth';
import { LogoIcon } from '../../components/Icons';

const PortalLoginPage: React.FC = () => {
  const { loginWithMagicLink, loading } = useCustomerAuth();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    
    if (!email) {
        setError('Zadejte prosím svůj e-mail.');
        return;
    }

    const { error: authError } = await loginWithMagicLink(email);

    if (authError) {
      setError('Přihlášení se nezdařilo. Zkuste to prosím znovu.');
    } else {
      setMessage(`Přihlašovací odkaz byl odeslán na ${email}. Zkontrolujte si prosím svou e-mailovou schránku.`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl">
        <div className="text-center mb-8">
          <LogoIcon className="h-12 w-12 text-blue-600 mx-auto" />
          <h1 className="text-3xl font-bold text-gray-800 mt-2">Zákaznický Portál</h1>
          <p className="text-gray-500">Přihlaste se pro zobrazení svých pronájmů.</p>
        </div>

        {message ? (
          <div className="text-center p-4 bg-green-50 text-green-800 rounded-lg">
            <h3 className="font-semibold">Odkaz odeslán!</h3>
            <p>{message}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Váš e-mail
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
                placeholder="vas.email@domena.cz"
              />
            </div>
            {error && <p className="text-red-500 text-sm text-center font-semibold">{error}</p>}
            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-lg font-semibold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:bg-gray-400"
              >
                {loading ? 'Odesílání...' : 'Poslat přihlašovací odkaz'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default PortalLoginPage;