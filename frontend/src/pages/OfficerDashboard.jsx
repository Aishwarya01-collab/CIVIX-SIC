import React, { useState, useEffect } from 'react';
import api from '../services/api';
import ComplaintCard from '../components/ComplaintCard';
import ChatBox from '../components/ChatBox';
import { useAuth } from '../context/AuthContext';
import { FaFilter, FaCheckDouble, FaExchangeAlt } from 'react-icons/fa';

const OfficerDashboard = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [chatComplaintId, setChatComplaintId] = useState(null);
  const [incomingTransfers, setIncomingTransfers] = useState([]);

  const fetchComplaints = async () => {
    try {
      // Pass department filter if officer wants to only see their department
      const { data } = await api.get(`/complaints?department=${encodeURIComponent(user.department)}`);
      setComplaints(data);
      
      try {
        const transfersRes = await api.get('/complaints/transfers/incoming');
        setIncomingTransfers(transfersRes.data);
      } catch(e) { console.error("Could not fetch transfers", e) }
    } catch (error) {
      console.error("Failed to fetch complaints", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleUpdateStatus = async (complaintId, status, isProgressUpdate = false, resolution_comment = '') => {
    try {
      await api.put(`/complaints/${complaintId}/status`, { status, isProgressUpdate, resolution_comment });
      fetchComplaints();
    } catch (error) {
      console.error(error);
      alert('Failed to update status');
    }
  };

  const handleUpdateDepartment = async (complaintId, department) => {
    try {
      await api.put(`/complaints/${complaintId}`, { department });
      fetchComplaints();
    } catch (error) {
      console.error(error);
      alert('Failed to update department');
    }
  };

  const handleRequestTransfer = async (complaintId, targetDepartment, reason) => {
    try {
      await api.post(`/complaints/${complaintId}/transfer`, { toDepartment: targetDepartment, transferReason: reason });
      alert('Transfer requested successfully');
      fetchComplaints();
    } catch (error) {
       alert(error.response?.data?.message || 'Failed to request transfer');
    }
  };

  const handleAcceptTransfer = async (complaintId, transferId) => {
    try {
      await api.post(`/complaints/${complaintId}/transfer/${transferId}/accept`);
      fetchComplaints();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to accept transfer');
    }
  };

  const handleRejectTransfer = async (complaintId, transferId, reason) => {
    try {
      await api.post(`/complaints/${complaintId}/transfer/${transferId}/reject`, { rejectionReason: reason });
      fetchComplaints();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to reject transfer');
    }
  };

  if (loading) return <div className="p-10 text-center animate-pulse text-gray-400 font-display tracking-widest uppercase">Loading complaints...</div>;

  const filteredComplaints = complaints.filter(c => {
    if (filter === 'All') return true;
    if (filter === 'Pending') return c.status === 'Pending';
    if (filter === 'In Progress') return c.status === 'In Progress';
    if (filter === 'Resolved') return c.status === 'Resolved';
    return true;
  });

  const getOverdueComplaints = () => {
    return filteredComplaints.filter(complaint => {
      if (complaint.status === 'Resolved' || complaint.status === 'Closed' || complaint.status === 'Awaiting Citizen Confirmation') return false;
      const created = new Date(complaint.createdAt).getTime();
      const now = new Date().getTime();
      const hoursSinceCreation = (now - created) / (1000 * 60 * 60);

      // Pending > 24h
      if (complaint.status === 'Pending' && hoursSinceCreation > 24) return true;
      
      // In Progress SLA checks
      if (complaint.status === 'In Progress') {
        const daysSinceCreation = hoursSinceCreation / 24;
        if (daysSinceCreation > 7) return true; // Resolve within 7 days
        
        let lastUpdateTime = created;
        if (complaint.statusHistory && complaint.statusHistory.length > 0) {
          lastUpdateTime = new Date(complaint.statusHistory[complaint.statusHistory.length - 1].timestamp).getTime();
        }
        const hoursSinceLastUpdate = (now - lastUpdateTime) / (1000 * 60 * 60);
        if (hoursSinceLastUpdate > 48) return true; // Update within 48h
      }
      return false;
    });
  };

  const overdueComplaints = getOverdueComplaints();

  return (
    <div className="space-y-6 animate-fade-in relative z-10">
      {overdueComplaints.length > 0 && (
        <div className="bg-neonRed/10 border-l-4 border-neonRed p-4 rounded-r-lg shadow-neon-red backdrop-blur-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-neonRed/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-bold text-neonRed tracking-wider drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]">Action Required: Overdue SLAs</h3>
              <div className="mt-1 text-sm text-gray-300">
                <p>You have <span className="font-bold text-white drop-shadow-[0_0_5px_rgba(239,68,68,0.8)] px-1">{overdueComplaints.length}</span> complaint(s) that have breached their Service Level Agreements. Please take immediate action to acknowledge or update them.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {incomingTransfers.length > 0 && (
        <div className="bg-darkCard border-l-4 border-neonYellow p-4 rounded-r-lg shadow-neon-amber">
           <h3 className="text-lg font-bold text-neonYellow mb-3 flex items-center drop-shadow-[0_0_5px_rgba(245,158,11,0.5)]"><FaExchangeAlt className="mr-2"/> Incoming pending transfers</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {incomingTransfers.map(transfer => (
                <div key={transfer._id} className="bg-darkCard p-4 rounded-lg shadow-inner border border-neonYellow/30 hover:border-neonYellow/60 transition-colors">
                   <div className="flex justify-between items-start mb-2">
                     <h4 className="font-bold text-white line-clamp-1" title={transfer.complaint.title}>{transfer.complaint.title}</h4>
                     <span className="text-xs bg-darkBg border border-darkBorder text-gray-400 px-2 py-1 rounded whitespace-nowrap ml-2">From: <span className="text-neonPurple">{transfer.fromDepartment}</span></span>
                   </div>
                   <div className="bg-darkBg p-3 rounded text-sm mb-4 border border-darkBorder shadow-inner">
                     <span className="font-semibold text-gray-300 block mb-1">Transfer Reason:</span> 
                     <span className="italic text-gray-400 min-h-[40px] block">"{transfer.transferReason}"</span>
                     <div className="text-xs text-gray-500 mt-2 border-t border-darkBorder pt-2">Requested by {transfer.requestedBy?.name || 'Unknown'} from {transfer.fromDepartment}</div>
                   </div>
                   <div className="flex space-x-2">
                     <button onClick={() => handleAcceptTransfer(transfer.complaint._id, transfer._id)} className="flex-1 bg-green-900/40 text-electricGreen border border-electricGreen/50 font-bold py-2 rounded hover:bg-green-800/60 shadow-[0_0_10px_rgba(57,255,20,0.2)] transition text-sm">Accept Issue</button>
                     <button onClick={() => {
                        const reason = prompt("Reason for sending it back:");
                        if (reason !== null) {
                           if (!reason.trim()) return alert("Rejection reason is required.");
                           handleRejectTransfer(transfer.complaint._id, transfer._id, reason);
                        }
                     }} className="flex-1 bg-red-900/40 text-neonRed border border-neonRed/50 font-bold py-2 rounded hover:bg-red-800/60 shadow-neon-red transition text-sm">Send Back</button>
                   </div>
                </div>
             ))}
           </div>
        </div>
      )}

      <div className="bg-darkCard p-6 rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-display tracking-wider drop-shadow-md">Officer Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">Managing issues for: <span className="font-bold text-neonCyan drop-shadow-[0_0_5px_rgba(0,243,255,0.3)] px-1">{user.department}</span></p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-400 font-display tracking-widest uppercase animate-pulse">Loading assignments...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredComplaints.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400 bg-darkCard rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder">
               <FaCheckDouble className="text-5xl text-electricGreen/70 mb-4 drop-shadow-[0_0_10px_rgba(57,255,20,0.4)]" />
               <p className="text-lg font-bold text-white font-display tracking-wider">All caught up!</p>
               <p className="text-sm mt-1">No {filter !== 'All' ? filter.toLowerCase() : ''} complaints in your department.</p>
            </div>
          ) : (
            filteredComplaints.map(complaint => (
              <div key={complaint._id} className="relative group">
                <ComplaintCard 
                  complaint={complaint} 
                  isOfficer={true}
                  onUpdateStatus={handleUpdateStatus}
                  onViewChat={(id) => setChatComplaintId(id)}
                  onRequestTransfer={handleRequestTransfer}
                />
              </div>
            ))
          )}
        </div>
      )}

      {/* ChatBox Modal */}
      {chatComplaintId && (
        <ChatBox complaintId={chatComplaintId} onClose={() => setChatComplaintId(null)} />
      )}
    </div>
  );
};

export default OfficerDashboard;
