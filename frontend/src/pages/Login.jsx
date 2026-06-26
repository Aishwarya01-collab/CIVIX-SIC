import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaLock, FaEnvelope, FaEye, FaEyeSlash } from 'react-icons/fa';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const result = await login(email, password);
    if (result.success) {
      navigate('/'); // Or redirect based on role later
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-transparent px-4">
      <div className="max-w-md w-full space-y-8 bg-darkCard p-10 rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.5)] border border-darkBorder relative group">
        <div className="absolute inset-0 border border-neonBlue/30 rounded-xl group-hover:border-neonBlue/80 transition-colors duration-500 shadow-[0_0_15px_rgba(0,243,255,0.1)] group-hover:shadow-[0_0_20px_rgba(0,243,255,0.3)] pointer-events-none"></div>
        <div className="text-center relative z-10">
          <h2 className="mt-2 text-3xl font-extrabold text-white font-display tracking-wider drop-shadow-md">
            Welcome Back to <span className="text-neonCyan">CIVIX</span>
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Sign in to access your civic dashboard
          </p>
        </div>
        
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 text-red-700 text-sm animate-pulse">
            <p>{error}</p>
          </div>
        )}

        <form className="mt-8 space-y-6 relative z-10" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300">Email Address</label>
              <div className="mt-1 relative rounded-md shadow-sm group/input">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaEnvelope className="text-gray-500 group-focus-within/input:text-neonBlue transition-colors" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 appearance-none rounded-lg relative block w-full px-3 py-3 bg-darkBg border border-darkBorder placeholder-gray-600 text-white focus:outline-none focus:ring-1 focus:ring-neonBlue focus:border-neonBlue sm:text-sm transition-all duration-300 shadow-inner"
                  placeholder="you@example.com"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300">Password</label>
              <div className="mt-1 relative rounded-md shadow-sm group/input">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaLock className="text-gray-500 group-focus-within/input:text-neonBlue transition-colors" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 appearance-none rounded-lg relative block w-full px-3 py-3 bg-darkBg border border-darkBorder placeholder-gray-600 text-white focus:outline-none focus:ring-1 focus:ring-neonBlue focus:border-neonBlue sm:text-sm transition-all duration-300 shadow-inner"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-neonCyan focus:outline-none z-20 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="group relative w-full flex justify-center py-3 px-4 text-sm font-bold uppercase tracking-wider rounded-lg text-neonCyan bg-transparent border border-neonCyan hover:bg-neonCyan/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-darkBg focus:ring-neonCyan transition-all duration-300 shadow-[0_0_10px_rgba(0,243,255,0.2)] hover:shadow-[0_0_20px_rgba(0,243,255,0.6)]"
            >
              Sign In
            </button>
          </div>
        </form>
        
        <div className="text-center text-sm relative z-10">
          <p className="text-gray-400">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-neonPurple hover:text-neonPink hover:drop-shadow-[0_0_5px_rgba(255,0,255,0.8)] transition-all">
              Sign up now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
