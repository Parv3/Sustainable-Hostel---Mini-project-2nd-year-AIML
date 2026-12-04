import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';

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
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError('Invalid email or password. Please verify your credentials and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#171916] text-[#F2F0E9] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Architectural Brand Column */}
      <div className="hidden lg:flex lg:col-span-7 bg-[#20231E] border-r border-[#2E332B] p-12 flex-col justify-between relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#A0AA87]" />
            <span className="font-display font-semibold text-base tracking-tight text-[#F2F0E9]">
              SmartHostel
            </span>
          </div>
          <span className="text-[11px] font-mono-tech uppercase tracking-widest text-[#7F8376]">
            Facility Resource Operations
          </span>
        </div>

        {/* Clean Architectural Isometric Cutaway Wireframe */}
        <div className="my-auto py-8 flex flex-col items-center">
          <svg
            viewBox="0 0 640 340"
            className="w-full max-w-xl h-auto"
            role="img"
            aria-label="Architectural isometric wireframe of SmartHostel campus blocks"
          >
            {/* Grid baseline */}
            <line x1="40" y1="280" x2="600" y2="280" stroke="#2E332B" strokeWidth="1" />
            <line x1="120" y1="305" x2="540" y2="62" stroke="#292D27" strokeWidth="1" strokeDasharray="4 4" />

            {/* Plinth */}
            <polygon
              points="130,235 360,102 520,194 290,327"
              fill="#171916"
              stroke="#3E4439"
              strokeWidth="1.2"
            />

            {/* Block A Volume */}
            <polygon points="150,210 230,164 230,96 150,142" fill="#242821" stroke="#A0AA87" strokeWidth="1.2" />
            <polygon points="230,164 290,198 290,130 230,96" fill="#1D201B" stroke="#858E6C" strokeWidth="1.2" />
            <polygon points="150,142 230,96 290,130 210,176" fill="#292D27" stroke="#A0AA87" strokeWidth="1.2" />
            {/* Floor divider */}
            <line x1="150" y1="176" x2="210" y2="210" stroke="#3E4439" strokeWidth="1" />
            <line x1="210" y1="210" x2="290" y2="164" stroke="#3E4439" strokeWidth="1" />

            {/* Block B Volume */}
            <polygon points="255,150 335,104 335,36 255,82" fill="#242821" stroke="#829D78" strokeWidth="1.2" />
            <polygon points="335,104 395,138 395,70 335,36" fill="#1D201B" stroke="#829D78" strokeWidth="1.2" />
            <polygon points="255,82 335,36 395,70 315,116" fill="#292D27" stroke="#829D78" strokeWidth="1.2" />
            <line x1="255" y1="116" x2="315" y2="150" stroke="#3E4439" strokeWidth="1" />
            <line x1="315" y1="150" x2="395" y2="104" stroke="#3E4439" strokeWidth="1" />

            {/* Block C Volume (Amber Accent Room) */}
            <polygon points="360,210 440,164 440,96 360,142" fill="#242821" stroke="#77776F" strokeWidth="1.2" />
            <polygon points="440,164 500,198 500,130 440,96" fill="#1D201B" stroke="#77776F" strokeWidth="1.2" />
            <polygon points="360,142 440,96 500,130 420,176" fill="#292D27" stroke="#77776F" strokeWidth="1.2" />
            {/* Highlighted room node */}
            <circle cx="230" cy="134" r="5" fill="#D7A75C" />
            <circle cx="230" cy="134" r="11" fill="none" stroke="#D7A75C" strokeWidth="1" strokeDasharray="3 2" />
            <circle cx="335" cy="70" r="4" fill="#829D78" />
          </svg>

          <div className="max-w-lg text-left mt-6 space-y-2">
            <h1 className="text-3xl font-semibold text-[#F2F0E9] leading-tight">
              Quiet visibility across every hostel room, floor and block.
            </h1>
            <p className="text-sm text-[#A4A69A] leading-relaxed">
              Monitor electricity and water patterns, surface unusual room consumption early, and coordinate
              conservation across residential facilities.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#7F8376] border-t border-[#2E332B] pt-4">
          <span>Blocks A · B · C</span>
          <span className="font-mono-tech">Electricity &amp; Water Operations</span>
        </div>
      </div>

      {/* Right Sign-In Surface */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-8">
          <div>
            <div className="lg:hidden flex items-center gap-2 mb-6">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#A0AA87]" />
              <span className="font-display font-semibold text-base text-[#F2F0E9]">SmartHostel</span>
            </div>
            <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#A0AA87]">
              Portal Access
            </p>
            <h2 className="text-2xl font-semibold text-[#F2F0E9] mt-1">Sign in to SmartHostel</h2>
            <p className="text-xs text-[#A4A69A] mt-1">
              Use your administrator or resident credentials to open your workspace.
            </p>
          </div>

          {error && (
            <div className="bg-[#C96B60]/12 border border-[#C96B60]/40 text-[#E5978E] px-3.5 py-2.5 rounded-md text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[#A4A69A] mb-1.5">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                className="w-full px-3.5 py-2.5 rounded-md bg-[#20231E] border border-[#2E332B] focus:border-[#A0AA87] outline-none text-sm text-[#F2F0E9] placeholder-[#6C7066] transition-colors"
                placeholder="admin@smarthostel.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-[#A4A69A] mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className="w-full px-3.5 py-2.5 rounded-md bg-[#20231E] border border-[#2E332B] focus:border-[#A0AA87] outline-none text-sm text-[#F2F0E9] placeholder-[#6C7066] transition-colors"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-md bg-[#A0AA87] hover:bg-[#858E6C] disabled:opacity-60 text-[#171916] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Discreet Demo Credentials Switcher */}
          <div className="pt-5 border-t border-[#2E332B] space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[#7F8376]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#858E6C]" />
              <span>Demo Workspace Accounts</span>
            </div>
            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="flex items-center justify-between px-3 py-2 rounded-md bg-[#20231E] border border-[#2E332B]">
                <div>
                  <p className="text-[#F2F0E9] font-medium">Hostel Administrator</p>
                  <p className="text-[11px] font-mono-tech text-[#7F8376]">admin@smarthostel.com / admin123</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@smarthostel.com');
                    setPassword('admin123');
                  }}
                  className="px-2.5 py-1 rounded bg-[#292D27] hover:bg-[#343931] border border-[#3E4439] text-[11px] text-[#A0AA87] font-medium cursor-pointer"
                >
                  Fill
                </button>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-md bg-[#20231E] border border-[#2E332B]">
                <div>
                  <p className="text-[#F2F0E9] font-medium">Resident (Room A-001)</p>
                  <p className="text-[11px] font-mono-tech text-[#7F8376]">student@smarthostel.com / student123</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('student@smarthostel.com');
                    setPassword('student123');
                  }}
                  className="px-2.5 py-1 rounded bg-[#292D27] hover:bg-[#343931] border border-[#3E4439] text-[11px] text-[#A0AA87] font-medium cursor-pointer"
                >
                  Fill
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
