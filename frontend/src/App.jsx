import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import CitizenDashboard from './pages/CitizenDashboard';
import OfficerDashboard from './pages/OfficerDashboard';
import TransparencyDashboard from './pages/TransparencyDashboard';
import ComplaintDetails from './pages/ComplaintDetails';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';

// Safe Route Wrapper
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;
  return children;
};

// Main Home Redirect Component
const HomeRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/public" />;
  if (user.role === 'Officer') return <Navigate to="/officer" />;
  return <Navigate to="/citizen" />;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <div className="min-h-screen flex flex-col bg-darkBg text-slate-100 font-sans relative overflow-hidden">
             {/* Global background neon glow gradient */}
             <div className="absolute top-0 left-0 w-full h-96 bg-neonBlue/5 filter blur-[100px] pointer-events-none rounded-full -translate-y-1/2"></div>
            <Navbar />
            <main className="flex-grow w-full max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
              <Routes>
                <Route path="/" element={<HomeRedirect />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/public" element={<TransparencyDashboard />} />
                
                <Route path="/citizen" element={
                  <ProtectedRoute allowedRoles={['Citizen']}>
                    <CitizenDashboard />
                  </ProtectedRoute>
                } />
                
                <Route path="/officer" element={
                  <ProtectedRoute allowedRoles={['Officer']}>
                    <OfficerDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/complaint/:id" element={<ComplaintDetails />} />
              </Routes>
            </main>
            
            <footer className="bg-darkCard/80 backdrop-blur-md border-t border-darkBorder text-gray-400 py-6 text-center text-sm shadow-[0_-5px_20px_rgba(0,0,0,0.5)] mt-auto relative z-10">
              <p>&copy; 2026 <span className="text-neonBlue font-display tracking-wider font-bold">CIVIX</span> - Digital Grievance Redressal System. All rights reserved.</p>
            </footer>
          </div>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
