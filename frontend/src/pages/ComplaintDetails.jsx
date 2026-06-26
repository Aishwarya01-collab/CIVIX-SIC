import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import ChatBox from '../components/ChatBox';
import { useAuth } from '../context/AuthContext';
import { FaArrowLeft, FaComments, FaMapMarkerAlt, FaClock, FaExchangeAlt } from 'react-icons/fa';

const ComplaintDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    const fetchComplaint = async () => {
      try {
        const { data } = await api.get(`/complaints/${id}`);
        setComplaint(data);
      } catch (error) {
        console.error("Error fetching complaint details", error);
      } finally {
        setLoading(false);
      }
    };
    fetchComplaint();
  }, [id]);

  if (loading) return <div className="p-10 text-center text-gray-400 font-display tracking-widest uppercase animate-pulse">Loading details...</div>;
  if (!complaint) return <div className="p-10 text-center text-neonRed drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]">Complaint not found.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-10">
      <Link to={user?.role === 'Officer' ? "/officer" : user?.role === 'Citizen' ? "/citizen" : "/public"} className="inline-flex items-center text-neonCyan hover:text-white transition-colors drop-shadow-[0_0_5px_rgba(0,243,255,0.5)]">
        <FaArrowLeft className="mr-2" /> Back to Dashboard
      </Link>

      <div className="bg-darkBg p-8 rounded-2xl shadow-[0_0_20px_rgba(0,0,0,0.8)] border border-neonPurple/30 relative overflow-hidden group">
        <div className="absolute inset-0 bg-neonPurple/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
        
        <div className="flex justify-between items-start mb-6 align-top border-b border-darkBorder pb-6 relative z-10">
          <div>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border border-neonCyan/50 bg-neonCyan/10 text-neonCyan uppercase tracking-widest mb-3 shadow-[0_0_10px_rgba(0,243,255,0.2)]">
              {complaint.department}
            </span>
            <h1 className="text-3xl font-bold text-white mb-2 font-display tracking-wider drop-shadow-md">{complaint.title}</h1>
            <div className="flex flex-wrap items-center text-gray-400 text-sm gap-4">
              <span className="flex items-center"><FaMapMarkerAlt className="mr-1 text-neonPink p-0.5"/> {complaint.locationAddress || 'Unknown Location'}</span>
              <span className="flex items-center"><FaClock className="mr-1 text-neonPink p-0.5"/> {complaint.createdAt ? new Date(complaint.createdAt).toLocaleDateString() : 'Recently'}</span>
              <span className="bg-darkBg px-2 py-0.5 rounded border border-darkBorder">By: <span className="text-gray-300">{complaint.user?.name || 'Anonymous'}</span></span>
            </div>
          </div>
          
          <div className="flex flex-col items-end">
             <span className="text-xs text-gray-500 font-bold tracking-widest uppercase mb-1 drop-shadow-sm">Status</span>
             <span className="px-4 py-1.5 rounded-full font-bold text-sm bg-darkBg text-white border border-darkBorder shadow-inner tracking-wide">
               {complaint.status}
             </span>
             <span className="mt-4 text-xs text-gray-500">Priority: <strong className="text-neonYellow font-black drop-shadow-[0_0_5px_rgba(245,158,11,0.5)]">{complaint.priorityScore || 0}</strong></span>
          </div>
        </div>

        <div className="prose prose-invert max-w-none mb-8 relative z-10">
          <h3 className="text-lg font-bold text-neonPurple font-display tracking-widest uppercase mb-3 border-b border-darkBorder pb-2 drop-shadow-[0_0_5px_rgba(176,38,255,0.5)]">Description</h3>
          <p className="text-gray-300 leading-relaxed whitespace-pre-wrap bg-darkBg p-5 rounded-xl border border-darkBorder shadow-inner">{complaint.description}</p>
        </div>

        {complaint.imageUrl && (
          <div className="mb-8 relative z-10">
            <h3 className="text-lg font-bold text-neonPurple font-display tracking-widest uppercase mb-3 border-b border-darkBorder pb-2 drop-shadow-[0_0_5px_rgba(176,38,255,0.5)]">Attached Evidence</h3>
            <img src={complaint.imageUrl} alt="Evidence" className="max-w-full h-auto rounded-xl shadow-[0_0_15px_rgba(0,243,255,0.1)] border border-neonCyan/30 max-h-96 object-contain bg-darkBg" />
          </div>
        )}

        {complaint.resolution_comment && (
          <div className="mb-8 relative z-10">
            <h3 className="text-lg font-bold text-neonGreen font-display tracking-widest uppercase mb-3 border-b border-darkBorder pb-2 drop-shadow-[0_0_5px_rgba(57,255,20,0.5)]">Resolution Details</h3>
            <div className="bg-green-900/20 p-5 rounded-xl border border-neonGreen/30 text-gray-200 shadow-[0_0_15px_rgba(57,255,20,0.1)]">
              <p className="whitespace-pre-wrap mb-2"><strong className="text-neonGreen tracking-wide uppercase text-sm drop-shadow-[0_0_2px_rgba(57,255,20,0.8)]">Officer's Comment:</strong><br/><span className="text-gray-300 bg-darkBg/50 p-3 rounded block mt-2 border border-darkBorder">{complaint.resolution_comment}</span></p>
              {complaint.citizen_confirmation_status && (
                <div className="mt-4 pt-4 border-t border-neonGreen/20 text-sm flex items-center">
                  <span className="font-bold mr-3 text-gray-400 uppercase tracking-wider text-xs">Citizen Confirmation:</span>
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider border shadow-sm ${
                    complaint.citizen_confirmation_status === 'Accepted' ? 'bg-green-900/40 text-neonGreen border-neonGreen/50' :
                    complaint.citizen_confirmation_status === 'Rejected' ? 'bg-red-900/40 text-neonRed border-neonRed/50' :
                    'bg-amber-900/40 text-neonYellow border-neonYellow/50'
                  }`}>
                    {complaint.citizen_confirmation_status}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Timeline */}
        <div className="mb-8 relative z-10">
          <h3 className="text-lg font-bold text-neonPurple font-display tracking-widest uppercase mb-4 border-b border-darkBorder pb-2 drop-shadow-[0_0_5px_rgba(176,38,255,0.5)]">Status History Timeline</h3>
          {complaint.statusHistory && Array.isArray(complaint.statusHistory) && complaint.statusHistory.length > 0 ? (
            <div className="space-y-4">
              {complaint.statusHistory.map((history, idx) => (
                <div key={idx} className="flex space-x-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 bg-neonCyan rounded-full mt-1.5 shadow-[0_0_8px_rgba(0,243,255,0.8)]"></div>
                    {idx !== complaint.statusHistory.length - 1 && <div className="w-0.5 h-full bg-darkBorder mt-1"></div>}
                  </div>
                  <div className="bg-darkBg px-4 py-2 rounded-lg border border-darkBorder shadow-inner flex-1 transform transition-transform hover:translate-x-1">
                    <p className="font-bold text-white text-sm tracking-wide">{history.status}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{new Date(history.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
             <p className="text-gray-500 text-sm italic bg-darkBg p-3 rounded border border-darkBorder">No status updates yet. Current status: <span className="font-bold text-white tracking-wide">{complaint.status}</span></p>
          )}
        </div>

        {/* Transfer History Log */}
        {complaint.transfers && complaint.transfers.length > 0 && (
          <div className="mb-8 relative z-10">
            <h3 className="text-lg font-bold text-neonYellow font-display tracking-widest uppercase mb-4 border-b border-darkBorder pb-2 flex items-center drop-shadow-[0_0_5px_rgba(245,158,11,0.5)]"><FaExchangeAlt className="mr-2"/> Transfer History Log</h3>
            <div className="space-y-4">
              {complaint.transfers.map((transfer) => (
                <div key={transfer._id} className="bg-darkCard p-4 rounded-xl border border-neonYellow/30 flex flex-col gap-2 shadow-neon-amber">
                  <div className="flex justify-between items-start">
                     <div>
                       <p className="font-bold text-white text-sm tracking-wide border-b border-darkBorder pb-1 inline-block mb-1">Transfer to <span className="text-neonCyan">{transfer.toDepartment}</span></p>
                       <p className="text-xs text-gray-500">Requested by <span className="text-gray-300">{transfer.requestedBy?.name}</span> ({transfer.fromDepartment}) on {new Date(transfer.createdAt).toLocaleString()}</p>
                     </div>
                     <span className={`text-xs px-2 py-1 rounded font-bold uppercase tracking-wider border shadow-sm ${transfer.status === 'Accepted' ? 'bg-green-900/40 text-neonGreen border-neonGreen/50' : transfer.status === 'Rejected' ? 'bg-red-900/40 text-neonRed border-neonRed/50' : 'bg-amber-900/40 text-neonYellow border-neonYellow/50'}`}>
                        {transfer.status}
                     </span>
                  </div>
                  <div className="text-sm text-gray-300 bg-darkBg p-3 rounded-lg border border-darkBorder italic shadow-inner mt-1">
                     Reason: {transfer.transferReason}
                  </div>
                  {transfer.status === 'Rejected' && transfer.rejectionReason && (
                    <div className="text-sm text-neonRed bg-red-900/10 p-3 rounded-lg border border-neonRed/30 mt-1 shadow-inner">
                      <strong className="tracking-wide uppercase text-xs">Rejection Reason:</strong> {transfer.rejectionReason}
                      <p className="text-xs mt-1 text-gray-500 pt-2 border-t border-red-900/30">Rejected by: <span className="text-gray-300">{transfer.handledBy?.name}</span></p>
                    </div>
                  )}
                  {transfer.status === 'Accepted' && (
                    <div className="text-xs text-neonGreen mt-1 font-bold bg-green-900/20 inline-block px-3 py-1.5 rounded-lg border border-neonGreen/20">
                      Accepted by: <span className="text-white">{transfer.handledBy?.name}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action / Blockchain Logging Area */}
        <div className="bg-darkBg p-6 rounded-xl border border-darkBorder flex flex-col md:flex-row justify-between items-center gap-6 relative z-10 shadow-inner">
          <div className="flex-1 overflow-hidden w-full">
             <p className="text-xs font-bold text-neonPurple uppercase tracking-widest mb-2 drop-shadow-[0_0_2px_rgba(176,38,255,0.8)]">Blockchain Tracking Hash</p>
             <p className="font-mono text-xs text-neonCyan truncate bg-darkBg p-3 rounded-lg border border-neonCyan/20 shadow-[0_0_10px_rgba(0,243,255,0.1)] hover:border-neonCyan/60 transition-colors">
               {complaint.blockchainHash || "Pending Hash Generation..."}
             </p>
          </div>
          {user && (
            <button 
              onClick={() => setIsChatOpen(true)}
              className="px-6 py-3 bg-transparent border border-neonPurple text-neonPurple hover:bg-neonPurple/20 hover:text-white rounded-xl font-bold transition-all flex items-center shadow-[0_0_15px_rgba(176,38,255,0.3)] uppercase tracking-wider text-sm whitespace-nowrap shrink-0"
            >
              <FaComments className="mr-2" /> Discussion Room
            </button>
          )}
        </div>
      </div>

      {isChatOpen && (
        <ChatBox complaintId={complaint._id} onClose={() => setIsChatOpen(false)} />
      )}
    </div>
  );
};

export default ComplaintDetails;
