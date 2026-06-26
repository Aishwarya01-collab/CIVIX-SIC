import React, { useState, useEffect } from 'react';
import axios from 'axios';
import api from '../services/api';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { FaMapMarkedAlt, FaChartPie, FaCheckCircle, FaExclamationTriangle, FaFilter, FaChartBar, FaListAlt } from 'react-icons/fa';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';
import { indianStates } from '../utils/indianStates';
import { format } from 'date-fns';
import PlatformGuide from '../components/PlatformGuide';
import { useAuth } from '../context/AuthContext';

// Custom Map Recenter Component
const MapUpdater = ({ lat, lng, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) {
      map.flyTo([lat, lng], zoom);
    }
  }, [lat, lng, zoom, map]);
  return null;
};

const TransparencyDashboard = () => {
  const { user } = useAuth();
  const [heatmapData, setHeatmapData] = useState([]);
  const [stats, setStats] = useState({
    totalComplaints: 0,
    verifiedComplaints: 0,
    suspiciousComplaints: 0,
    pendingVerification: 0,
    resolvedComplaints: 0,
    unresolvedComplaints: 0
  });

  const [filters, setFilters] = useState({ 
    state: 'All', 
    district: 'All',
    department: 'All',
    status: 'All',
    sort: 'date_desc'
  });
  const [mapCenter, setMapCenter] = useState([22.5937, 78.9629]); // India center
  const [mapZoom, setMapZoom] = useState(4);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [complaintDetails, setComplaintDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [activeTab, setActiveTab] = useState('statistics');

  const tabs = [
    { id: 'statistics', label: 'Statistics', icon: <FaChartBar className="mr-2" /> },
    { id: 'chart', label: 'Pie Chart', icon: <FaChartPie className="mr-2" /> },
    { id: 'heatmap', label: 'Heatmap', icon: <FaMapMarkedAlt className="mr-2" /> },
    { id: 'list', label: 'Dashboard List', icon: <FaListAlt className="mr-2" /> }
  ];

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (filters.state && filters.state !== 'All') queryParams.append('state', filters.state);
      if (filters.district && filters.district !== 'All') queryParams.append('district', filters.district);
      if (filters.department && filters.department !== 'All') queryParams.append('department', filters.department);
      if (filters.status && filters.status !== 'All') queryParams.append('status', filters.status);
      if (filters.sort) queryParams.append('sort', filters.sort);

      const [mapRes, statsRes] = await Promise.all([
        axios.get(`http://localhost:5000/api/complaints?${queryParams.toString()}&includeMerged=true`), // Use main endpoint for sorting/filtering
        axios.get(`http://localhost:5000/api/complaints/statistics?${queryParams.toString()}`)
      ]);

      // Map the generic complaints response to map markers format
      const formattedMapData = mapRes.data.map(c => ({
         id: c._id,
         lat: c.location?.coordinates?.[1] || 0,
         lng: c.location?.coordinates?.[0] || 0,
         department: c.department,
         status: c.verification_status,
         resolvedStatus: c.status,
         title: c.title,
         description: c.description,
         state: c.state,
         district: c.district,
         weight: c.priorityScore || 1,
         createdAt: c.createdAt
      })).filter(p => p.lat && p.lng);

      setHeatmapData(formattedMapData);
      setStats(statsRes.data);

      // Adjust map center if data exists and filters are applied
      if (formattedMapData.length > 0 && filters.state !== 'All') {
         setMapCenter([formattedMapData[0].lat, formattedMapData[0].lng]);
         setMapZoom(filters.district !== 'All' ? 10 : 6);
      } else if (filters.state === 'All') {
         setMapCenter([22.5937, 78.9629]);
         setMapZoom(4);
      }

    } catch (err) {
      console.error("Failed to fetch dashboard data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [filters]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => {
       const newFilters = { ...prev, [name]: value };
       if (name === 'state') newFilters.district = 'All';
       return newFilters;
    });
  };

  const handleComplaintClick = async (complaintId) => {
    try {
      setSelectedComplaint(complaintId);
      setLoadingDetails(true);
      const res = await axios.get(`http://localhost:5000/api/complaints/${complaintId}`);
      setComplaintDetails(res.data);
    } catch (err) {
      console.error("Failed to load full complaint details", err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const closeModal = () => {
    setSelectedComplaint(null);
    setComplaintDetails(null);
  };

  const getMarkerColor = (resolvedStatus) => {
    // Green for resolved/closed, Red for everything else (unsolved)
    if (resolvedStatus === 'Resolved' || resolvedStatus === 'Closed') {
      return '#00ff00'; // Emerald-500
    }
    return '#ff003c'; // Red-500
  };


  const pieChartData = [
    { name: 'Resolved', value: stats.resolvedComplaints },
    { name: 'Unresolved', value: stats.unresolvedComplaints },
    { name: 'Pending', value: stats.pendingVerification },
    { name: 'Suspicious', value: stats.suspiciousComplaints }
  ];
  
  const PIE_COLORS = ['#00ff00', '#ff003c', '#ffea00', '#bc13fe'];

  return (
    <div className="space-y-6 animate-fade-in p-2 md:p-6">
      
      {/* Header */}
      <div className="bg-darkBg border border-neonPurple/30 rounded-2xl p-8 text-white shadow-[0_0_20px_rgba(176,38,255,0.2)] flex flex-col md:flex-row items-center justify-between relative overflow-hidden group">
         <div className="absolute inset-0 bg-neonPurple/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
         <div className="relative z-10">
           <h1 className="text-3xl font-bold flex items-center font-display tracking-wider drop-shadow-md"><FaMapMarkedAlt className="mr-3 text-neonPurple drop-shadow-[0_0_5px_rgba(176,38,255,0.8)]"/> National Transparency Dashboard</h1>
           <p className="mt-2 text-gray-300 max-w-2xl">
             Explore real-time civic issues across India. Our community verification system ensures data integrity by crowdsourcing complaint validation from nearby citizens.
           </p>
         </div>
      </div>

      {/* Platform Guide Section */}
      <PlatformGuide />

      {/* Modern Navigation Tabs */}
      <div className="flex overflow-x-auto justify-start md:justify-center bg-darkCard p-2 rounded-2xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder sticky top-4 z-40">
        <div className="flex space-x-2 md:space-x-4 min-w-max">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-6 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${
                activeTab === tab.id
                  ? 'bg-neonPurple/20 text-neonPurple shadow-[0_0_10px_rgba(176,38,255,0.4)] border border-neonPurple/50 transform scale-105 uppercase tracking-wider'
                  : 'text-gray-400 hover:bg-neonCyan/10 hover:text-neonCyan border border-transparent hover:border-neonCyan/30 uppercase tracking-widest'
              }`}
            >
              <span className={activeTab === tab.id ? "drop-shadow-[0_0_2px_rgba(176,38,255,0.8)]" : ""}>
                 {tab.icon}
              </span>
              <span className={activeTab === tab.id ? "drop-shadow-[0_0_2px_rgba(176,38,255,0.8)]" : ""}>
                 {tab.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="animate-fade-in relative min-h-[400px]">
          {/* Statistics Component */}
          {activeTab === 'statistics' && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-6">
               <div className="bg-darkCard rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder p-5 flex flex-col items-center justify-center text-center hover:border-gray-500 transition-colors">
                  <h3 className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-1">Total Complaints</h3>
                  <span className="text-4xl font-black text-white drop-shadow-md">{stats.totalComplaints}</span>
               </div>
               <div className="bg-darkCard rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder border-b-4 border-b-neonGreen p-5 flex flex-col items-center justify-center text-center hover:shadow-[0_0_15px_rgba(57,255,20,0.3)] transition-shadow">
                  <h3 className="text-neonGreen text-sm font-bold uppercase tracking-wider mb-1 flex items-center drop-shadow-[0_0_2px_rgba(57,255,20,0.8)]"><FaCheckCircle className="mr-1"/> Resolved</h3>
                  <span className="text-4xl font-black text-white drop-shadow-[0_0_5px_rgba(57,255,20,0.5)]">{stats.resolvedComplaints}</span>
               </div>
               <div className="bg-darkCard rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder border-b-4 border-b-neonRed p-5 flex flex-col items-center justify-center text-center hover:shadow-neon-red transition-shadow">
                  <h3 className="text-neonRed text-sm font-bold uppercase tracking-wider mb-1 flex items-center drop-shadow-[0_0_2px_rgba(239,68,68,0.8)]"><FaExclamationTriangle className="mr-1"/> Unresolved</h3>
                  <span className="text-4xl font-black text-white drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]">{stats.unresolvedComplaints}</span>
               </div>
               <div className="bg-darkCard rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder border-b-4 border-b-neonYellow p-5 flex flex-col items-center justify-center text-center hover:shadow-neon-amber transition-shadow">
                  <h3 className="text-neonYellow text-sm font-bold uppercase tracking-wider mb-1 flex items-center drop-shadow-[0_0_2px_rgba(245,158,11,0.8)]"><FaChartPie className="mr-1"/> Pending</h3>
                  <span className="text-4xl font-black text-white drop-shadow-[0_0_5px_rgba(245,158,11,0.5)]">{stats.pendingVerification}</span>
               </div>
               <div className="bg-darkCard rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder border-b-4 border-b-neonPink p-5 flex flex-col items-center justify-center text-center hover:shadow-[0_0_15px_rgba(255,10,120,0.3)] transition-shadow">
                  <h3 className="text-neonPink text-sm font-bold uppercase tracking-wider mb-1 flex items-center drop-shadow-[0_0_2px_rgba(255,10,120,0.8)]"><FaExclamationTriangle className="mr-1"/> Suspicious</h3>
                  <span className="text-4xl font-black text-white drop-shadow-[0_0_5px_rgba(255,10,120,0.5)]">{stats.suspiciousComplaints}</span>
               </div>
            </div>
         )}

         {/* Pie Chart Component */}
         {activeTab === 'chart' && (
            <div className="bg-darkCard rounded-2xl shadow-[0_0_20px_rgba(0,0,0,0.8)] border border-darkBorder p-6 mt-6">
               <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center justify-center"><FaChartPie className="mr-2 text-indigo-500"/> Complaint Status Overview</h2>
               <div className="h-[400px] w-full flex justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                     <PieChart>
                        <Pie
                           data={pieChartData}
                           cx="50%"
                           cy="50%"
                           innerRadius={80}
                           outerRadius={140}
                           paddingAngle={5}
                           dataKey="value"
                           label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                           {pieChartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                           ))}
                        </Pie>
                        <RechartsTooltip 
                           formatter={(value) => [value, 'Complaints']}
                           contentStyle={{ backgroundColor: '#151A2D', border: '1px solid #1E293B', borderRadius: '8px', color: '#fff' }}
                           itemStyle={{ color: '#fff' }}
                        />
                        <Legend wrapperStyle={{ paddingTop: '20px' }}/>
                     </PieChart>
                  </ResponsiveContainer>
               </div>
            </div>
         )}

         {/* Heatmap Component */}
         {activeTab === 'heatmap' && (
            <div className="mt-6">
               <h2 className="text-2xl font-bold text-white flex items-center mb-4 font-display tracking-wider"><FaMapMarkedAlt className="mr-2 text-neonPurple drop-shadow-[0_0_5px_rgba(176,38,255,0.8)]"/> Active Complaint Heatmap</h2>
               <div className="bg-darkCard rounded-2xl shadow-[0_0_20px_rgba(0,0,0,0.8)] border border-darkBorder overflow-hidden h-[600px] relative">
                  <div className="absolute top-4 right-4 z-[400] flex flex-col gap-4">
                     <div className="bg-darkCard/90 backdrop-blur-md p-4 rounded-xl border border-darkBorder shadow-[0_0_15px_rgba(0,0,0,0.5)] w-64">
                        <h4 className="text-xs font-bold text-neonCyan tracking-wider uppercase mb-3 flex items-center drop-shadow-md"><FaFilter className="mr-2"/> Filter Region</h4>
                        <div className="space-y-3">
                           <div>
                              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">State</label>
                              <select 
                                name="state" 
                                value={filters.state} 
                                onChange={handleFilterChange}
                                className="w-full rounded-lg bg-darkBg border border-darkBorder text-white shadow-inner focus:border-neonCyan focus:ring-1 focus:ring-neonCyan p-2 text-xs transition-colors"
                              >
                                <option value="All" className="bg-darkCard">All of India</option>
                                {Object.keys(indianStates).map(state => (
                                  <option key={state} value={state} className="bg-darkCard">{state}</option>
                                ))}
                              </select>
                           </div>
                           
                           <div>
                              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">District</label>
                              <select 
                                name="district" 
                                value={filters.district} 
                                onChange={handleFilterChange}
                                disabled={filters.state === 'All'}
                                className="w-full rounded-lg bg-darkBg border border-darkBorder text-white shadow-inner focus:border-neonCyan focus:ring-1 focus:ring-neonCyan p-2 text-xs disabled:opacity-50 disabled:bg-gray-800 transition-colors"
                              >
                                <option value="All" className="bg-darkCard">All Districts</option>
                                {filters.state !== 'All' && indianStates[filters.state]?.map(district => (
                                  <option key={district} value={district} className="bg-darkCard">{district}</option>
                                ))}
                              </select>
                           </div>
                        </div>
                     </div>

                     <div className="bg-darkCard/90 backdrop-blur-md p-4 rounded-xl border border-darkBorder shadow-[0_0_15px_rgba(0,0,0,0.5)]">
                        <h4 className="text-xs font-bold text-gray-500 tracking-wider uppercase mb-3 drop-shadow-md">Map Legend</h4>
                        <div className="space-y-3">
                           <div className="flex items-center text-sm font-medium text-gray-300"><span className="w-4 h-4 rounded-full bg-neonGreen mr-3 shadow-[0_0_8px_rgba(57,255,20,0.8)] border border-neonGreen border-opacity-50"></span> Resolved / Closed </div>
                           <div className="flex items-center text-sm font-medium text-gray-300"><span className="w-4 h-4 rounded-full bg-neonRed mr-3 shadow-[0_0_8px_rgba(239,68,68,0.8)] border border-neonRed border-opacity-50"></span> Unsolved / Open</div>
                        </div>
                     </div>
                  </div>

                  {/* Leaflet Map */}
                  <div className="h-full w-full relative z-0">
                     {loading && (
                        <div className="absolute inset-0 bg-darkBg/60 backdrop-blur-md z-50 flex items-center justify-center">
                           <div className="animate-spin rounded-full h-12 w-12 border-4 border-neonCyan border-t-transparent shadow-[0_0_15px_rgba(0,243,255,0.5)]"></div>
                        </div>
                     )}
                     <MapContainer 
                        center={mapCenter} 
                        zoom={mapZoom} 
                        style={{ height: '100%', width: '100%' }}
                        zoomControl={false}
                     >
                        <TileLayer
                           attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
                           url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                        />
                        <MapUpdater lat={mapCenter[0]} lng={mapCenter[1]} zoom={mapZoom} />
                        
                        {heatmapData.map((point) => (
                           <CircleMarker
                             key={point.id}
                             center={[point.lat, point.lng]}
                             radius={point.weight > 5 ? 12 : point.weight > 2 ? 8 : 6}
                             pathOptions={{ 
                                fillColor: getMarkerColor(point.resolvedStatus),
                                color: 'transparent',
                                weight: 2,
                                fillOpacity: 0.8
                             }}
                            >
                              <Popup className="dark-popup">
                                 <div className="p-2 cursor-pointer bg-darkCard text-white rounded-lg border border-darkBorder" onClick={() => handleComplaintClick(point.id)}>
                                    <h4 className="font-bold text-white text-base mb-1 whitespace-normal break-words hover:text-neonCyan transition-colors drop-shadow-md" style={{ maxWidth: "300px" }}>
                                      {point.title || point.department}
                                    </h4>
                                    <p className="text-xs text-gray-400 mb-2 truncate">
                                      {point.district}, {point.state}
                                    </p>
                                    <p className="text-xs text-neonPurple mb-2 font-bold bg-neonPurple/10 px-2 py-1 inline-block rounded border border-neonPurple/30 drop-shadow-[0_0_5px_rgba(176,38,255,0.5)]">Click to view full details &rarr;</p>
                                    <div className="flex gap-2 flex-wrap mt-2">
                                      <div className={`text-[10px] font-bold px-2 py-1 rounded inline-block uppercase tracking-wider ${
                                         point.status === 'Community Verified' ? 'bg-green-900/40 text-neonGreen border border-neonGreen/30' :
                                         point.status === 'Suspicious Complaint' ? 'bg-red-900/40 text-neonRed border border-neonRed/30' : 'bg-amber-900/40 text-neonYellow border border-neonYellow/30'
                                      }`}>
                                         {point.status}
                                      </div>
                                      <div className={`text-[10px] font-bold px-2 py-1 rounded inline-block uppercase tracking-wider ${
                                         ['Resolved', 'Closed'].includes(point.resolvedStatus) ? 'bg-green-900/40 text-neonGreen border border-neonGreen/30' : 'bg-red-900/40 text-neonRed border border-neonRed/30'
                                      }`}>
                                         {point.resolvedStatus || 'Pending'}
                                      </div>
                                    </div>
                                 </div>
                              </Popup>
                           </CircleMarker>
                        ))}
                     </MapContainer>
                  </div>
               </div>
            </div>
         )}

         {/* Complaint List Section */}
         {activeTab === 'list' && (
            <div className="mt-6">
               <h2 className="text-2xl font-bold text-white flex items-center mb-4 font-display tracking-wider"><FaListAlt className="mr-2 text-neonCyan drop-shadow-[0_0_5px_rgba(0,243,255,0.8)]"/> Full Complaint Dashboard</h2>
            <div className="flex flex-col lg:flex-row gap-6">
               {/* Filters Sidebar */}
               <div className="w-full lg:w-72 bg-darkCard border border-darkBorder rounded-2xl p-6 shrink-0 flex flex-col shadow-[0_0_15px_rgba(0,0,0,0.3)] z-10 h-max">
                  <h3 className="font-bold text-white text-lg mb-4 flex items-center drop-shadow-md"><FaFilter className="mr-2 text-neonCyan"/> Filter Dashboard</h3>
                  
                  <div className="space-y-4">
                     <div>
                        <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Sort By</label>
                        <select 
                          name="sort" 
                          value={filters.sort} 
                          onChange={handleFilterChange}
                          className="w-full rounded-lg bg-darkBg border border-darkBorder text-white shadow-inner focus:border-neonCyan focus:ring-1 focus:ring-neonCyan p-2.5 text-sm transition-colors"
                        >
                          <option value="date_desc" className="bg-darkCard">Newest First</option>
                          <option value="date_asc" className="bg-darkCard">Oldest First</option>
                          <option value="priority" className="bg-darkCard">Highest Priority</option>
                          <option value="status" className="bg-darkCard">Status</option>
                        </select>
                     </div>

                     <div>
                        <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Status</label>
                        <select 
                          name="status" 
                          value={filters.status} 
                          onChange={handleFilterChange}
                          className="w-full rounded-lg bg-darkBg border border-darkBorder text-white shadow-inner focus:border-neonCyan focus:ring-1 focus:ring-neonCyan p-2.5 text-sm transition-colors"
                        >
                           <option value="All" className="bg-darkCard">All Statuses</option>
                           <option value="Pending" className="bg-darkCard">Pending</option>
                           <option value="In Progress" className="bg-darkCard">In Progress</option>
                           <option value="Awaiting Citizen Confirmation" className="bg-darkCard">Awaiting Confirmation</option>
                           <option value="Resolved" className="bg-darkCard">Resolved</option>
                           <option value="Closed" className="bg-darkCard">Closed</option>
                        </select>
                     </div>

                     <div>
                        <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Department</label>
                        <select 
                          name="department" 
                          value={filters.department} 
                          onChange={handleFilterChange}
                          className="w-full rounded-lg bg-darkBg border border-darkBorder text-white shadow-inner focus:border-neonCyan focus:ring-1 focus:ring-neonCyan p-2.5 text-sm transition-colors"
                        >
                           <option value="All" className="bg-darkCard">All Departments</option>
                           <option value="Roads & Infrastructure" className="bg-darkCard">Roads & Infrastructure</option>
                           <option value="Electricity" className="bg-darkCard">Electricity</option>
                           <option value="Water Supply" className="bg-darkCard">Water Supply</option>
                           <option value="Waste Management" className="bg-darkCard">Waste Management</option>
                           <option value="Public Safety" className="bg-darkCard">Public Safety</option>
                           <option value="Others" className="bg-darkCard">Others</option>
                        </select>
                     </div>

                     <div>
                        <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">State</label>
                        <select 
                          name="state" 
                          value={filters.state} 
                          onChange={handleFilterChange}
                          className="w-full rounded-lg bg-darkBg border border-darkBorder text-white shadow-inner focus:border-neonCyan focus:ring-1 focus:ring-neonCyan p-2.5 text-sm transition-colors"
                        >
                          <option value="All" className="bg-darkCard">All of India</option>
                          {Object.keys(indianStates).map(state => (
                            <option key={state} value={state} className="bg-darkCard">{state}</option>
                          ))}
                        </select>
                     </div>
                     
                     <div>
                        <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">District</label>
                        <select 
                          name="district" 
                          value={filters.district} 
                          onChange={handleFilterChange}
                          disabled={filters.state === 'All'}
                          className="w-full rounded-lg bg-darkBg border border-darkBorder text-white shadow-inner focus:border-neonCyan focus:ring-1 focus:ring-neonCyan p-2.5 text-sm disabled:opacity-50 disabled:bg-gray-800 transition-colors"
                        >
                          <option value="All" className="bg-darkCard">All Districts</option>
                          {filters.state !== 'All' && indianStates[filters.state]?.map(district => (
                            <option key={district} value={district} className="bg-darkCard">{district}</option>
                          ))}
                        </select>
                     </div>
                  </div>
               </div>

               <div className="flex-1 bg-darkCard rounded-2xl shadow-[0_0_20px_rgba(0,0,0,0.8)] border border-darkBorder p-6 overflow-x-auto h-max">
               <table className="min-w-full divide-y divide-darkBorder">
                  <thead className="bg-darkCard">
                     <tr>
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Title</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Department</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Location</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Date Submitted</th>
                     </tr>
                  </thead>
                  <tbody className="bg-darkCard divide-y divide-darkBorder">
                     {heatmapData.map((complaint) => (
                        <tr key={complaint.id} className="hover:bg-darkBg cursor-pointer transition-colors" onClick={() => handleComplaintClick(complaint.id)}>
                           <td className="px-6 py-5">
                              <div className="text-sm font-bold text-white break-words max-w-md hover:text-neonCyan transition-colors leading-relaxed drop-shadow-sm">{complaint.title || 'Untitled Complaint'}</div>
                           </td>
                           <td className="px-6 py-5 whitespace-nowrap">
                              <div className="text-sm text-gray-300 font-medium">{complaint.department}</div>
                           </td>
                           <td className="px-6 py-5 whitespace-nowrap">
                              <div className="text-sm text-gray-400">{complaint.district}, {complaint.state}</div>
                           </td>
                           <td className="px-6 py-5 whitespace-nowrap">
                              <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full shadow-[0_0_5px_rgba(0,0,0,0.5)] border ${
                                 ['Resolved', 'Closed'].includes(complaint.resolvedStatus) ? 'bg-green-900/40 text-neonGreen border-neonGreen/30' : 'bg-red-900/40 text-neonRed border-neonRed/30'
                              }`}>
                                 {complaint.resolvedStatus || 'Pending'}
                              </span>
                           </td>
                           <td className="px-6 py-5 whitespace-nowrap text-sm text-gray-500 font-medium">
                              {complaint.createdAt ? format(new Date(complaint.createdAt), 'dd MMM yyyy') : 'Unknown Date'}
                           </td>
                        </tr>
                     ))}
                     {heatmapData.length === 0 && !loading && (
                        <tr>
                           <td colSpan="5" className="px-6 py-12 text-center text-gray-500 font-display tracking-widest uppercase">No complaints found for the selected region.</td>
                        </tr>
                     )}
                  </tbody>
               </table>
               </div>
            </div>
         </div>
         )}
      </div>

      {/* Complaint Details Modal */}
      {selectedComplaint && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-darkBg/80 backdrop-blur-md animate-fade-in">
            <div className="bg-darkCard border border-neonPurple/50 rounded-2xl shadow-[0_0_30px_rgba(176,38,255,0.3)] w-full max-w-4xl max-h-[90vh] overflow-y-auto overflow-x-hidden relative">
               {loadingDetails || !complaintDetails ? (
                  <div className="p-12 flex justify-center items-center">
                     <div className="animate-spin rounded-full h-12 w-12 border-4 border-neonCyan border-t-transparent shadow-[0_0_15px_rgba(0,243,255,0.5)]"></div>
                  </div>
               ) : (
                  <div>
                     {/* Modal Header */}
                     <div className="bg-darkBg border-b border-darkBorder p-6 flex justify-between items-start text-white sticky top-0 z-10 shadow-md">
                        <div>
                           <h2 className="text-2xl font-black break-words pr-8 font-display tracking-wider drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">{complaintDetails.title || 'Untitled Complaint'}</h2>
                           <p className="text-gray-400 mt-1 flex gap-4 text-sm">
                              <span>Submitted: {format(new Date(complaintDetails.createdAt), 'dd MMM yyyy, hh:mm a')}</span>
                              <span className="font-bold text-neonCyan px-2 py-0.5 rounded bg-neonCyan/10 border border-neonCyan/30">{complaintDetails.status}</span>
                           </p>
                        </div>
                        <button onClick={closeModal} className="text-gray-400 hover:text-neonPink transition-colors bg-darkBg border border-darkBorder hover:border-neonPink rounded-full p-2 absolute top-6 right-6 shadow-[0_0_10px_rgba(0,0,0,0.5)]">
                           <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                     </div>

                     {/* Modal Body */}
                     <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                        
                        {/* Left Column: Details */}
                        <div className="lg:col-span-2 space-y-6">
                           <div>
                              <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-2 font-display">Description</h3>
                              <div className="text-gray-300 whitespace-pre-wrap bg-darkBg p-4 rounded-xl border border-darkBorder text-sm md:text-base shadow-inner">
                                 {complaintDetails.description}
                              </div>
                           </div>

                           <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                              <div className="bg-darkBg p-3 flex flex-col rounded-lg border border-darkBorder shadow-inner transform hover:-translate-y-1 transition-transform">
                                 <span className="text-xs font-bold text-gray-500 uppercase">Department</span>
                                 <span className="font-semibold text-white">{complaintDetails.department}</span>
                              </div>
                              <div className="bg-darkBg p-3 flex flex-col rounded-lg border border-darkBorder shadow-inner transform hover:-translate-y-1 transition-transform">
                                 <span className="text-xs font-bold text-gray-500 uppercase">State</span>
                                 <span className="font-semibold text-white">{complaintDetails.state || 'N/A'}</span>
                              </div>
                              <div className="bg-darkBg p-3 flex flex-col rounded-lg border border-darkBorder shadow-inner transform hover:-translate-y-1 transition-transform">
                                 <span className="text-xs font-bold text-gray-500 uppercase">District</span>
                                 <span className="font-semibold text-white">{complaintDetails.district || 'N/A'}</span>
                              </div>
                              <div className="bg-green-900/20 p-3 flex flex-col rounded-lg border border-neonGreen/30 shadow-[0_0_10px_rgba(57,255,20,0.1)] transform hover:-translate-y-1 transition-transform">
                                 <span className="text-xs font-bold text-neonGreen uppercase mb-1 drop-shadow-[0_0_2px_rgba(57,255,20,0.8)]">Verification Status</span>
                                 <span className="font-bold text-white">{complaintDetails.verification_status}</span>
                              </div>
                              <div className="bg-purple-900/20 p-3 flex flex-col rounded-lg border border-neonPurple/30 shadow-[0_0_10px_rgba(176,38,255,0.1)] transform hover:-translate-y-1 transition-transform">
                                 <span className="text-xs font-bold text-neonPurple uppercase mb-1 drop-shadow-[0_0_2px_rgba(176,38,255,0.8)]">Confidence Score</span>
                                 <span className="font-bold text-white">{complaintDetails.confidence_score}</span>
                              </div>
                           </div>
                           
                           {complaintDetails.imageUrl && (
                              <div>
                                 <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-2 font-display">Attached Image</h3>
                                 <img src={complaintDetails.imageUrl} alt="Complaint Attachment" className="w-full max-h-80 object-cover rounded-xl border border-neonCyan/30 shadow-[0_0_15px_rgba(0,243,255,0.1)]" />
                              </div>
                           )}
                        </div>

                        {/* Right Column: Meta & Map */}
                        <div className="space-y-6">
                           {/* Mini Map */}
                           {complaintDetails.location && complaintDetails.location.coordinates && (
                              <div className="bg-darkBg rounded-xl overflow-hidden h-48 border border-darkBorder shadow-inner">
                                 <MapContainer 
                                    center={[complaintDetails.location.coordinates[1], complaintDetails.location.coordinates[0]]} 
                                    zoom={14} 
                                    style={{ height: '100%', width: '100%' }}
                                    zoomControl={false}
                                    dragging={false}
                                    scrollWheelZoom={false}
                                 >
                                    <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
                                    <CircleMarker 
                                       center={[complaintDetails.location.coordinates[1], complaintDetails.location.coordinates[0]]}
                                       radius={8}
                                       pathOptions={{ fillColor: getMarkerColor(complaintDetails.status), color: 'transparent', weight: 2, fillOpacity: 0.8 }}
                                    />
                                 </MapContainer>
                              </div>
                           )}

                           {/* Assignment Info */}
                           <div className="bg-darkBg rounded-xl p-5 border border-darkBorder shadow-inner">
                              <h3 className="font-bold text-gray-400 text-sm mb-3 border-b border-darkBorder pb-2 uppercase tracking-wide">Assigned Officer Details</h3>
                              {complaintDetails.assignedOfficer ? (
                                 <div className="space-y-2">
                                    <div className="flex justify-between items-center text-sm">
                                       <span className="text-gray-500">Name:</span>
                                       <span className="font-semibold text-white">{complaintDetails.assignedOfficer.name}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm">
                                       <span className="text-gray-500">Department:</span>
                                       <span className="font-semibold text-neonCyan">{complaintDetails.assignedOfficer.department}</span>
                                    </div>
                                 </div>
                              ) : (
                                 <div className="text-sm text-neonYellow bg-amber-900/20 p-2 rounded border border-neonYellow/30 font-bold text-center drop-shadow-[0_0_5px_rgba(245,158,11,0.5)]">
                                    Pending Assignment
                                 </div>
                              )}
                           </div>
                           
                           <div className="text-center pt-4 border-t border-darkBorder">
                             <span className="text-xs text-gray-500 font-mono tracking-widest bg-darkBg px-3 py-1 rounded-full border border-darkBorder shadow-inner">
                               ID: <span className="text-gray-400">{complaintDetails._id.slice(-8).toUpperCase()}</span>
                             </span>
                           </div>
                        </div>
                     </div>
                  </div>
               )}
            </div>
         </div>
      )}
    </div>
  );
};

export default TransparencyDashboard;
