
import React, { useState } from 'react';
import { useData } from '../hooks/useDataContext';
import { Navigate } from 'react-router-dom';
import { LogoIcon } from '../components/Icons';

const LoginPage: React.FC = () => {
  const { isAuthenticated, login } = useData();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { error: loginError } = await login(email, password);
    if (loginError) {
      setError('Nesprávné přihlašovací údaje.');
      setTimeout(() => setError(''), 3000);
    }
    setLoading(false);
  };

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white p-8 rounded-2xl shadow-xl">
        <div className="text-center mb-8">
          <LogoIcon className="h-12 w-12 text-blue-600 mx-auto" />
          <h1 className="text-3xl font-bold text-gray-800 mt-2">Přihlášení</h1>
          <p className="text-gray-500">Administrace Půjčovny</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="sr-only">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
              placeholder="Email"
            />
          </div>
          <div>
            <label htmlFor="password" className="sr-only">Heslo</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
              placeholder="Heslo"
            />
          </div>
          {error && <p className="text-red-500 text-sm text-center font-semibold">{error}</p>}
          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-lg font-semibold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:bg-gray-400"
            >
              {loading ? 'Přihlašování...' : 'Přihlásit se'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
