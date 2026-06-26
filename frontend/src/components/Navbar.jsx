import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { FaUserCircle, FaSignOutAlt, FaChartBar, FaHome, FaGlobe } from 'react-icons/fa';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [currentLang, setCurrentLang] = useState('en');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const changeLanguage = (langCode) => {
    setCurrentLang(langCode);
    i18n.changeLanguage(langCode);
    
    // Trigger Google Translate
    const translateSelect = document.querySelector('.goog-te-combo');
    if (translateSelect) {
      translateSelect.value = langCode;
      translateSelect.dispatchEvent(new Event('change'));
    }
  };

  return (
    <nav className="bg-darkBg/90 backdrop-blur-md text-white shadow-[0_4px_30px_rgba(0,243,255,0.1)] border-b border-neonBlue/20 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center space-x-4">
            <Link to="/" className="flex items-center space-x-2 text-neonBlue font-display font-bold text-2xl tracking-wider transition-all duration-300 hover:text-neonCyan hover:drop-shadow-[0_0_8px_rgba(0,243,255,0.8)]">
              <FaHome className="text-neonBlue" />
              <span>CIVIX</span>
            </Link>
            <div className="hidden md:ml-6 md:flex md:space-x-4">
              <Link to="/public" className="relative group px-3 py-2 text-sm font-medium transition duration-300 text-gray-300 hover:text-white">
                <FaChartBar className="inline mr-1 text-neonPurple group-hover:text-neonPink transition-colors"/> Transparency
                <span className="absolute bottom-0 left-0 w-full h-0.5 bg-neonPurple scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300 shadow-neon-purple"></span>
              </Link>
              {user && user.role === 'Citizen' && (
                <Link to="/citizen" className="relative group px-3 py-2 text-sm font-medium transition duration-300 text-gray-300 hover:text-white">
                  Dashboard
                  <span className="absolute bottom-0 left-0 w-full h-0.5 bg-neonBlue scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300 shadow-neon-blue"></span>
                </Link>
              )}
              {user && user.role === 'Officer' && (
                <Link to="/officer" className="relative group px-3 py-2 text-sm font-medium transition duration-300 text-gray-300 hover:text-white">
                  Officer Panel
                  <span className="absolute bottom-0 left-0 w-full h-0.5 bg-neonGreen scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300 shadow-neon-green"></span>
                </Link>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1 text-gray-300 mr-2">
              <FaGlobe />
              <select 
                className="bg-transparent border-none text-sm focus:ring-0 cursor-pointer outline-none"
                onChange={(e) => changeLanguage(e.target.value)}
                value={currentLang}
              >
                <option value="en" className="text-black">EN</option>
                <option value="hi" className="text-black">हिन्दी</option>
                <option value="ta" className="text-black">தமிழ்</option>
                <option value="te" className="text-black">తెలుగు</option>
                <option value="kn" className="text-black">ಕನ್ನಡ</option>
                <option value="ml" className="text-black">മലയാളം</option>
                <option value="mr" className="text-black">मराठी</option>
                <option value="bn" className="text-black">বাংলা</option>
                <option value="gu" className="text-black">ગુજરાતી</option>
              </select>
            </div>

            {user ? (
              <div className="flex items-center space-x-4">
                <div className="hover:drop-shadow-[0_0_10px_rgba(255,255,255,0.5)] transition-all">
                   <NotificationBell />
                </div>
                <span className="text-sm font-medium hidden sm:block text-gray-400">
                  Welcome, <span className="text-neonBlue font-semibold tracking-wide drop-shadow-[0_0_5px_rgba(0,243,255,0.4)]">{user.name}</span>
                </span>
                <button 
                  onClick={handleLogout}
                  className="bg-neonRed/20 text-neonRed border border-neonRed/50 hover:bg-neonRed hover:text-white hover:shadow-neon-red p-2 rounded-full transition-all duration-300 flex items-center justify-center transform hover:scale-105"
                  title="Logout"
                >
                  <FaSignOutAlt />
                </button>
              </div>
            ) : (
              <div className="flex space-x-4 items-center">
                <Link to="/login" className="text-gray-300 hover:text-neonBlue hover:drop-shadow-[0_0_8px_rgba(0,243,255,0.8)] px-3 py-2 rounded-md text-sm font-medium transition-all duration-300">Login</Link>
                <Link to="/register" className="relative group overflow-hidden bg-transparent text-neonPurple border border-neonPurple px-5 py-2 rounded-md text-sm font-medium transition-all duration-300 hover:text-white hover:shadow-neon-purple">
                   <span className="absolute inset-0 w-full h-full bg-neonPurple group-hover:opacity-100 opacity-0 transition-opacity duration-300 -z-10"></span>
                   Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
