import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Zap, Droplets } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError('Invalid credentials. Try admin@smarthostel.com / admin123');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 transform transition-all duration-300">
        <div className="flex justify-center space-x-2 mb-6">
          <Zap className="w-8 h-8 text-yellow-500" />
          <Droplets className="w-8 h-8 text-blue-500" />
        </div>
        <h2 className="text-3xl font-bold text-center text-slate-800 mb-2 font-sans">SmartHostel</h2>
        <p className="text-center text-slate-500 text-sm mb-6">AI Electricity & Water Anomaly Monitor</p>

        {error && (
          <div className="bg-red-50 text-red-500 p-3 rounded-lg text-sm mb-6 text-center border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all outline-none text-slate-700"
              placeholder="admin@smarthostel.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all outline-none text-slate-700"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold rounded-xl shadow-md transition-colors cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 space-y-2">
          <p className="font-semibold text-slate-600">Demo Accounts:</p>
          <div className="flex justify-between items-center bg-slate-50 px-3 py-2 rounded-lg">
            <span>Admin: admin@smarthostel.com / admin123</span>
            <button
              type="button"
              onClick={() => { setEmail('admin@smarthostel.com'); setPassword('admin123'); }}
              className="text-emerald-600 font-semibold hover:underline cursor-pointer"
            >
              Fill
            </button>
          </div>
          <div className="flex justify-between items-center bg-slate-50 px-3 py-2 rounded-lg">
            <span>Student: student@smarthostel.com / student123</span>
            <button
              type="button"
              onClick={() => { setEmail('student@smarthostel.com'); setPassword('student123'); }}
              className="text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              Fill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
