import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import ComplaintCard from '../components/ComplaintCard';
import { FaChartLine, FaCheckCircle, FaExclamationCircle, FaSpinner } from 'react-icons/fa';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const PublicDashboard = () => {
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    resolved: 0,
    pending: 0,
    inProgress: 0,
    totalImpacted: 0
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchComplaintsAndStats = async () => {
      try {
         const { data } = await api.get('/complaints?includeMerged=true');
         setComplaints(data);

         const total = data.length;
         const resolved = data.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;
         const pending = data.filter(c => c.status === 'Pending').length;
         const inProgress = data.filter(c => c.status === 'In Progress').length;
         
         const totalImpacted = data.reduce((acc, curr) => acc + (curr.totalAffected || 1), 0);

         setStats({ total, resolved, pending, inProgress, totalImpacted });
      } catch (error) {
         console.error("Error fetching stats:", error);
      } finally {
         setLoading(false);
      }
    };
    fetchComplaintsAndStats();
  }, []);

  const pieData = [
    { name: 'Resolved / Closed', value: stats.resolved, color: '#00ff00' }, // neonGreen
    { name: 'Pending', value: stats.pending, color: '#ffea00' }, // neonYellow
    { name: 'In Progress', value: stats.inProgress, color: '#00f3ff' }, // neonBlue
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      <div className="text-center space-y-4 py-10 bg-darkBg border border-neonPurple/30 text-white rounded-2xl shadow-neon-purple relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-full opacity-5 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] z-0 group-hover:opacity-10 transition-opacity"></div>
        <div className="absolute inset-0 bg-neonPurple/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
        <div className="relative z-10 p-6">
           <h1 className="text-4xl md:text-5xl font-display font-extrabold tracking-wider drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">Public Transparency Dashboard</h1>
           <p className="text-xl text-gray-300 mt-4 max-w-2xl mx-auto font-light">Real-time insights into civic governance, tracking every reported issue from submission to resolution.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-500 font-display tracking-widest uppercase animate-pulse">Loading civic data...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <StatCard 
              title="Total Unique Issues" 
              value={stats.total} 
              icon={<FaChartLine />} 
              color="text-neonBlue" 
              shadow="shadow-neon-blue" 
              borderColor="border-neonBlue"
            />
            <StatCard 
              title="Citizens Impacted" 
              value={stats.totalImpacted} 
              icon={<FaExclamationCircle />} 
              color="text-neonPurple" 
              shadow="shadow-neon-purple"
              borderColor="border-neonPurple" 
            />
            <StatCard 
              title="Resolved" 
              value={stats.resolved} 
              icon={<FaCheckCircle />} 
              color="text-neonGreen" 
              shadow="shadow-neon-green"
              borderColor="border-neonGreen"
            />
            <StatCard 
              title="In Progress" 
              value={stats.inProgress} 
              icon={<FaSpinner className="animate-spin" />} 
              color="text-neonCyan" 
              shadow="shadow-neon-blue"
              borderColor="border-neonCyan"
            />
            <StatCard 
              title="Pending" 
              value={stats.pending} 
              icon={<FaExclamationCircle />} 
              color="text-neonYellow" 
              shadow="shadow-neon-amber"
              borderColor="border-neonYellow"
            />
          </div>

          {/* Charts Section */}
          <div className="bg-darkCard p-6 rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder hover:border-neonPurple/50 transition-colors">
            <h2 className="text-xl font-bold text-white mb-6 font-display tracking-wider">Status Distribution</h2>
            <div className="h-80 w-full overflow-hidden">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ color: '#fff' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                 <div className="h-full flex items-center justify-center text-gray-500 font-display uppercase tracking-widest">No data available for chart.</div>
              )}
            </div>
          </div>

          {/* List of Complaints */}
          <div className="bg-darkCard p-6 rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder hover:border-neonCyan/50 transition-colors">
            <h2 className="text-xl font-bold text-white mb-6 font-display tracking-wider">Recent Public Issues</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {complaints.length === 0 ? (
                 <div className="col-span-full py-10 text-center text-gray-500 font-display tracking-widest uppercase">No issues reported yet.</div>
              ) : (
                complaints.map(complaint => (
                  <div key={complaint._id}>
                    <ComplaintCard 
                      complaint={complaint} 
                      isOfficer={false}
                      onUpvote={() => alert("Please login as Citizen to upvote")}
                      onViewDetails={(id) => navigate(`/complaint/${id}`)}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon, color, shadow, borderColor }) => (
  <div className={`bg-darkCard p-6 rounded-xl border border-darkBorder flex items-center justify-between transition-all duration-300 transform hover:-translate-y-1 hover:${shadow} hover:border-${borderColor.split('-')[1]}/50`}>
    <div>
      <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">{title}</p>
      <p className={`text-3xl font-black mt-2 ${color} drop-shadow-md`}>{value}</p>
    </div>
    <div className={`p-4 rounded-full border border-${borderColor.split('-')[1]}/30 bg-darkBg ${color} text-2xl shadow-inner`}>
      {icon}
    </div>
  </div>
);

export default PublicDashboard;
