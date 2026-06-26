import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaUser, FaLock, FaEnvelope, FaIdBadge, FaMapMarkerAlt, FaCity } from 'react-icons/fa';
import { indianStates } from '../utils/indianStates';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Citizen',
    department: '',
    state: '',
    district: '',
    lat: null,
    lng: null,
  });
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [error, setError] = useState(null);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
       const updated = { ...prev, [name]: value };
       if (name === 'state') {
          updated.district = ''; // Reset district when state changes
       }
       return updated;
    });
  };

  const handleGetLocation = () => {
    setIsLocating(true);
    setLocationError(null);
    if (!navigator.geolocation) {
       setLocationError('Geolocation is not supported by your browser');
       setIsLocating(false);
       return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData(prev => ({
          ...prev,
          lat: position.coords.latitude,
          lng: position.coords.longitude
        }));
        setIsLocating(false);
      },
      (error) => {
        setLocationError('Unable to retrieve your location. Please allow location access.');
        setIsLocating(false);
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    
    if (formData.role === 'Citizen' && (!formData.lat || !formData.lng)) {
       setError('Citizens must provide their location for community verification to work. Please click "Get Location".');
       return;
    }

    const result = await register(formData);
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-transparent px-4 py-8">
      <div className="max-w-md w-full space-y-6 bg-darkCard p-10 rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.5)] border border-darkBorder relative group">
        <div className="absolute inset-0 border border-neonPurple/30 rounded-xl group-hover:border-neonPurple/80 transition-colors duration-500 shadow-[0_0_15px_rgba(176,38,255,0.1)] group-hover:shadow-[0_0_20px_rgba(176,38,255,0.3)] pointer-events-none"></div>
        <div className="text-center relative z-10">
          <h2 className="mt-2 text-3xl font-extrabold text-white font-display tracking-wider drop-shadow-md">
            Create an Account
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Join <span className="text-neonPurple font-bold">CIVIX</span> and start reporting
          </p>
        </div>
        
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 text-red-700 text-sm animate-pulse">
            <p>{error}</p>
          </div>
        )}

        <form className="mt-6 space-y-5 relative z-10" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300">Full Name</label>
              <div className="mt-1 relative rounded-md shadow-sm group/input">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaUser className="text-gray-500 group-focus-within/input:text-neonPurple transition-colors" />
                </div>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="pl-10 appearance-none rounded-lg relative block w-full px-3 py-3 bg-darkBg border border-darkBorder placeholder-gray-600 text-white focus:outline-none focus:ring-1 focus:ring-neonPurple focus:border-neonPurple sm:text-sm transition-all duration-300 shadow-inner"
                  placeholder="John Doe"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300">Email Address</label>
              <div className="mt-1 relative rounded-md shadow-sm group/input">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaEnvelope className="text-gray-500 group-focus-within/input:text-neonPurple transition-colors" />
                </div>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="pl-10 appearance-none rounded-lg relative block w-full px-3 py-3 bg-darkBg border border-darkBorder placeholder-gray-600 text-white focus:outline-none focus:ring-1 focus:ring-neonPurple focus:border-neonPurple sm:text-sm transition-all duration-300 shadow-inner"
                  placeholder="you@example.com"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300">Password</label>
              <div className="mt-1 relative rounded-md shadow-sm group/input">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaLock className="text-gray-500 group-focus-within/input:text-neonPurple transition-colors" />
                </div>
                <input
                  type="password"
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="pl-10 appearance-none rounded-lg relative block w-full px-3 py-3 bg-darkBg border border-darkBorder placeholder-gray-600 text-white focus:outline-none focus:ring-1 focus:ring-neonPurple focus:border-neonPurple sm:text-sm transition-all duration-300 shadow-inner"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300">Account Type</label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="mt-1 block w-full pl-3 pr-10 py-3 text-base bg-darkBg border-darkBorder text-white focus:outline-none focus:ring-neonPurple focus:border-neonPurple sm:text-sm rounded-lg"
              >
                <option value="Citizen" className="bg-darkCard">Citizen</option>
                <option value="Officer" className="bg-darkCard">Government Officer</option>
              </select>
            </div>

            {formData.role === 'Citizen' && (
              <div className="animate-fade-in-up bg-blue-900/10 p-4 rounded-lg border border-blue-500/30">
                <label className="block text-sm font-medium text-neonBlue mb-2 drop-shadow-[0_0_5px_rgba(0,243,255,0.4)]">
                  <FaMapMarkerAlt className="inline mr-1" /> Home Location Required
                </label>
                <p className="text-xs text-blue-300 mb-3">
                  To participate in Community Verification and vote on local issues, we need to securely log your coordinates.
                </p>
                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={isLocating || (formData.lat && formData.lng)}
                  className={`w-full py-2.5 px-4 rounded-md text-sm font-bold transition-all duration-300 flex items-center justify-center border ${
                     (formData.lat && formData.lng) 
                      ? 'bg-green-900/20 text-electricGreen border-green-500/30 shadow-[0_0_10px_rgba(57,255,20,0.3)]' 
                      : 'bg-transparent text-neonBlue border-neonBlue hover:bg-neonBlue/10 shadow-[0_0_10px_rgba(0,243,255,0.2)] hover:shadow-[0_0_15px_rgba(0,243,255,0.5)]'
                  }`}
                >
                  {isLocating ? 'Locating...' : (formData.lat && formData.lng) ? '✓ Location Secured' : 'Get My Location'}
                </button>
                {locationError && <p className="text-xs text-neon-red mt-2 font-medium">{locationError}</p>}
                {(formData.lat && formData.lng) && (
                   <div className="mt-2 text-[10px] text-electricGreen font-mono text-center drop-shadow-[0_0_3px_rgba(57,255,20,0.5)]">
                      Lat: {formData.lat.toFixed(4)}, Lng: {formData.lng.toFixed(4)}
                   </div>
                )}
              </div>
            )}

            {formData.role === 'Officer' && (
              <div className="animate-fade-in-up">
                <label className="block text-sm font-medium text-gray-300">Department</label>
                <div className="mt-1 relative rounded-md shadow-sm group/select">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaIdBadge className="text-gray-500 group-focus-within/select:text-neonPurple transition-colors" />
                  </div>
                  <select
                    name="department"
                    required
                    value={formData.department}
                    onChange={handleChange}
                    className="pl-10 appearance-none rounded-lg relative block w-full px-3 py-3 bg-darkBg border border-darkBorder placeholder-gray-600 text-white focus:outline-none focus:ring-1 focus:ring-neonPurple focus:border-neonPurple sm:text-sm transition bg-white"
                  >
                    <option value="" disabled className="bg-darkCard">Select Department</option>
                    <option value="Roads & Infrastructure" className="bg-darkCard">Road</option>
                    <option value="Electricity" className="bg-darkCard">Electricity</option>
                    <option value="Water Supply" className="bg-darkCard">Water</option>
                    <option value="Sanitation" className="bg-darkCard">Sanitation</option>
                    <option value="Waste Management" className="bg-darkCard">Waste Management</option>
                    <option value="Public Safety" className="bg-darkCard">Public Safety</option>
                    <option value="Others" className="bg-darkCard">Others</option>
                  </select>
                </div>
                
                <label className="block text-sm font-medium text-gray-300 mt-4">State</label>
                <div className="mt-1 relative rounded-md shadow-sm group/select">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaMapMarkerAlt className="text-gray-500 group-focus-within/select:text-neonPurple transition-colors" />
                  </div>
                  <select
                    name="state"
                    required
                    value={formData.state}
                    onChange={handleChange}
                    className="pl-10 appearance-none rounded-lg relative block w-full px-3 py-3 bg-darkBg border border-darkBorder placeholder-gray-600 text-white focus:outline-none focus:ring-1 focus:ring-neonPurple focus:border-neonPurple sm:text-sm transition bg-white"
                  >
                    <option value="" disabled className="bg-darkCard">Select State</option>
                    {Object.keys(indianStates).map(state => (
                      <option key={state} value={state} className="bg-darkCard">{state}</option>
                    ))}
                  </select>
                </div>

                <label className="block text-sm font-medium text-gray-300 mt-4">District</label>
                <div className="mt-1 relative rounded-md shadow-sm group/select">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaCity className="text-gray-500 group-focus-within/select:text-neonPurple transition-colors" />
                  </div>
                  <select
                    name="district"
                    required
                    value={formData.district}
                    onChange={handleChange}
                    disabled={!formData.state}
                    className="pl-10 appearance-none rounded-lg relative block w-full px-3 py-3 bg-darkBg border border-darkBorder placeholder-gray-600 text-white focus:outline-none focus:ring-1 focus:ring-neonPurple focus:border-neonPurple sm:text-sm transition bg-white disabled:opacity-50"
                  >
                    <option value="" disabled className="bg-darkCard">Select District</option>
                    {formData.state && indianStates[formData.state].map(district => (
                      <option key={district} value={district} className="bg-darkCard">{district}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <div>
            <button
              type="submit"
              className="group relative w-full flex justify-center py-3 px-4 text-sm font-bold uppercase tracking-wider rounded-lg text-neonPurple bg-transparent border border-neonPurple hover:bg-neonPurple/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-darkBg focus:ring-neonPurple transition-all duration-300 shadow-[0_0_10px_rgba(176,38,255,0.2)] hover:shadow-[0_0_20px_rgba(176,38,255,0.6)]"
            >
              Sign Up
            </button>
          </div>
        </form>
        
        <div className="text-center text-sm relative z-10">
          <p className="text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-neonCyan hover:text-white hover:drop-shadow-[0_0_5px_rgba(0,243,255,0.8)] transition duration-150">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
