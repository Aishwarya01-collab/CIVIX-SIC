import React, { useState } from 'react';
import { aiApi } from '../services/api';
import { FaThumbsUp, FaMapMarkerAlt, FaComments, FaRegCheckCircle, FaCheckCircle, FaExclamationTriangle, FaClock, FaIdBadge, FaLanguage, FaExchangeAlt, FaTimes } from 'react-icons/fa';

const ComplaintCard = ({ complaint, onUpvote, onViewChat, isOfficer, onUpdateStatus, onViewDetails, onRequestTransfer }) => {
  const [translatedText, setTranslatedText] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferData, setTransferData] = useState({ department: '', reason: '' });

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'bg-amber-500/10 text-neonYellow border-amber-500/30 shadow-[0_0_5px_rgba(245,158,11,0.3)]';
      case 'In Progress': return 'bg-blue-500/10 text-neonBlue border-blue-500/30 shadow-[0_0_5px_rgba(0,243,255,0.3)]';
      case 'Awaiting Citizen Confirmation': return 'bg-purple-500/10 text-neonPurple border-purple-500/30 animate-pulse shadow-[0_0_5px_rgba(176,38,255,0.3)]';
      case 'Resolved': return 'bg-green-500/10 text-neonGreen border-green-500/30 shadow-[0_0_5px_rgba(57,255,20,0.3)]';
      case 'Rejected': return 'bg-red-500/10 text-neonRed border-red-500/30 shadow-[0_0_5px_rgba(239,68,68,0.3)]';
      case 'Closed': return 'bg-gray-800 text-gray-400 border-gray-700';
      default: return 'bg-gray-800 text-gray-400 border-gray-700';
    }
  };

  const getSLAIndicator = () => {
    if (complaint.status === 'Resolved' || complaint.status === 'Closed' || complaint.status === 'Awaiting Citizen Confirmation') return null;
    
    const created = new Date(complaint.createdAt).getTime();
    const now = new Date().getTime();
    const hoursSinceCreation = (now - created) / (1000 * 60 * 60);

    // Rule 1: Acknowledge within 24h (Pending -> In Progress)
    if (complaint.status === 'Pending') {
      if (hoursSinceCreation > 24) return <span className="flex items-center text-xs ml-2 text-red-600 bg-red-100 px-2 rounded-full font-bold animate-pulse"><FaClock className="mr-1"/> SLA Breach: Unacknowledged (&gt;24h)</span>;
      if (hoursSinceCreation > 18) return <span className="flex items-center text-xs ml-2 text-yellow-600 bg-yellow-100 px-2 rounded-full font-bold"><FaClock className="mr-1"/> Warning: Acknowledge Soon</span>;
      return <span className="flex items-center text-xs ml-2 text-green-600 bg-green-100 px-2 rounded-full font-bold"><FaClock className="mr-1"/> On Track</span>;
    }

    // Rule 2 & 3 (In Progress logic)
    if (complaint.status === 'In Progress') {
      const daysSinceCreation = hoursSinceCreation / 24;
      
      // Feature 3 requirement: Resolve within 7 days
      if (daysSinceCreation > 7) return <span className="flex items-center text-xs ml-2 text-red-600 bg-red-100 px-2 rounded-full font-bold animate-pulse"><FaClock className="mr-1"/> SLA Breach: Unresolved (&gt;7d)</span>;
      
      // Feature 3 requirement: Update progress within 48h
      let lastUpdateTime = created;
      if (complaint.statusHistory && complaint.statusHistory.length > 0) {
        lastUpdateTime = new Date(complaint.statusHistory[complaint.statusHistory.length - 1].timestamp).getTime();
      }
      const hoursSinceLastUpdate = (now - lastUpdateTime) / (1000 * 60 * 60);

      if (hoursSinceLastUpdate > 48) return <span className="flex items-center text-xs ml-2 text-red-600 bg-red-100 px-2 rounded-full font-bold animate-pulse"><FaClock className="mr-1"/> SLA Breach: No Update (&gt;48h)</span>;
      if (hoursSinceLastUpdate > 36) return <span className="flex items-center text-xs ml-2 text-yellow-600 bg-yellow-100 px-2 rounded-full font-bold"><FaClock className="mr-1"/> Warning: Update Needed</span>;
      
      return <span className="flex items-center text-xs ml-2 text-green-600 bg-green-100 px-2 rounded-full font-bold"><FaClock className="mr-1"/> On Track</span>;
    }
    return null;
  };

  const getVerificationBadge = () => {
    if (!complaint.verification_status) return null;
    if (complaint.verification_status === 'Community Verified') {
       return <span className="flex items-center text-[10px] font-bold px-2 py-0.5 rounded border border-green-500/30 bg-green-500/10 text-neonGreen shadow-[0_0_5px_rgba(57,255,20,0.2)]" title="High confidence score (>=30)"><FaCheckCircle className="mr-1 text-neonGreen" /> Verified</span>;
    }
    if (complaint.verification_status === 'Suspicious Complaint') {
       return <span className="flex items-center text-[10px] font-bold px-2 py-0.5 rounded border border-red-500/30 bg-red-500/10 text-red-400 shadow-[0_0_5px_rgba(239,68,68,0.2)]" title="Negative confidence score (< -20)"><FaExclamationTriangle className="mr-1 text-red-400" /> Suspicious</span>;
    }
    return <span className="flex items-center text-[10px] font-bold px-2 py-0.5 rounded border border-amber-500/30 bg-amber-500/10 text-amber-400 shadow-[0_0_5px_rgba(245,158,11,0.2)]" title="Waiting for nearby citizens to verify."><FaRegCheckCircle className="mr-1 text-amber-400" /> Pending Verification</span>;
  };

  return (
    <div className="bg-darkCard rounded-xl shadow-lg border border-darkBorder overflow-hidden flex flex-col h-full transition-all duration-300 transform hover:-translate-y-1 hover:shadow-neon-blue group relative">
      <div className="absolute inset-0 bg-gradient-to-br from-neonBlue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
      {/* Header */}
      <div className="p-5 border-b border-darkBorder bg-darkBg/50 flex justify-between items-start z-10">
        <div>
          <h3 className="font-display font-bold text-white text-lg mb-1 line-clamp-1 group-hover:text-neonCyan transition-colors">{complaint.title}</h3>
          <div className="flex items-center flex-wrap gap-y-2">
            <span className={`text-xs px-2.5 py-0.5 rounded-full border border-blue-500/30 bg-blue-500/10 text-neonBlue mr-2`}>
              {complaint.department}
            </span>
            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${getStatusColor(complaint.status)} mr-2`}>
              {complaint.status}
            </span>
            {getVerificationBadge()}
            {isOfficer && getSLAIndicator()}
          </div>
        </div>
        <div className="flex flex-col items-end z-10">
          <div className="flex flex-col items-center mb-1 group/score relative cursor-help">
            <span className="text-2xl font-black text-neonPink bg-pink-500/10 border border-pink-500/30 px-3 py-1 rounded-lg text-center min-w-[3rem] shadow-[0_0_10px_rgba(255,0,255,0.2)]">
              {complaint.priorityScore + (complaint.confidence_score || 0)}
            </span>
            <span className="text-[9px] font-bold uppercase text-gray-500 mt-1 tracking-wider group-hover/score:text-neonPink transition-colors">Score</span>
            
            {/* Tooltip */}
            <div className="absolute top-full mt-1 w-32 bg-gray-900 border border-darkBorder text-white text-xs rounded p-2 opacity-0 group-hover/score:opacity-100 transition pointer-events-none z-20 text-center shadow-xl">
               Base: {complaint.priorityScore} <br/> Conf: {complaint.confidence_score || 0}
            </div>
          </div>
          {isOfficer && (complaint.status !== 'Resolved' && complaint.status !== 'Closed') && (() => {
            const created = new Date(complaint.createdAt).getTime();
            const now = new Date().getTime();
            const deadline = created + (7 * 24 * 60 * 60 * 1000); // 7 days in ms
            const remainingMs = deadline - now;
            
            if (remainingMs <= 0) {
              return <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-1 rounded-md animate-pulse">Time Expired</span>;
            }
            
            const daysLeft = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
            const hoursLeft = Math.floor((remainingMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            
            let timeColor = "text-green-700 bg-green-100";
            if (daysLeft < 3) timeColor = "text-yellow-700 bg-yellow-100";
            if (daysLeft < 1) timeColor = "text-red-700 bg-red-100 animate-pulse";
            
            return (
              <span className={`text-xs font-bold px-2 py-1 rounded-md ${timeColor}`}>
                {daysLeft}d {hoursLeft}h left
              </span>
            );
          })()}
        </div>
        {complaint.totalAffected > 1 && (
          <span className="text-xs mt-2 inline-flex items-center text-neonPurple bg-purple-500/10 px-2 py-0.5 rounded-full font-medium shadow-[0_0_5px_rgba(176,38,255,0.3)] border border-purple-500/30 w-full col-span-2">
             🔥 {complaint.totalAffected} citizens affected (Auto-Merged)
          </span>
        )}
      </div>

      <div className="flex-grow p-5 z-10">
        <p className="text-gray-300 text-sm mb-2 line-clamp-3">
          {translatedText || complaint.description}
        </p>
        {isOfficer && !translatedText && (
          <button 
            onClick={async (e) => {
              e.stopPropagation();
              setIsTranslating(true);
              try {
                const { data } = await aiApi.post('/ai/translate', { text: complaint.description });
                setTranslatedText(data.translatedText);
              } catch (e) { console.error(e); }
              setIsTranslating(false);
            }}
            disabled={isTranslating}
            className="text-xs flex items-center text-primary-600 hover:text-primary-800 mb-4 transition"
          >
            <FaLanguage className="mr-1" /> {isTranslating ? 'Translating...' : 'Translate to English'}
          </button>
        )}
      </div>

      {/* Mock Image Placeholder if imageUrl existed */}
      {complaint.imageUrl && (
        <div className="mb-4 h-32 w-full bg-darkBg rounded-lg overflow-hidden border border-darkBorder z-10 mx-5 relative" style={{width: 'calc(100% - 40px)'}}>
          <img src={complaint.imageUrl} alt="Issue" className="w-full h-full object-cover opacity-80" />
        </div>
      )}

      <div className="space-y-2 text-sm text-gray-400 px-5 mb-6 z-10">
        <div className="flex items-center">
          <FaMapMarkerAlt className="mr-2 text-gray-500" />
          <span className="truncate">{complaint.locationAddress || complaint.location}</span>
        </div>
        <div className="flex items-center">
          <FaIdBadge className="mr-2 text-gray-500" />
          <span>Dept: <span className="font-medium text-gray-300">{complaint.department}</span></span>
        </div>
        <div className="flex items-center">
          <FaClock className="mr-2 text-gray-500" />
          <span>Posted {new Date(complaint.createdAt).toLocaleDateString()} by {complaint.user?.name || 'Citizen'}</span>
        </div>
        {complaint.blockchainHash && (
          <div className="flex items-center text-xs pt-2 border-t border-darkBorder mt-2">
            <span className="font-mono text-gray-500 truncate" title="Simulated Blockchain verification hash">
              Tx: 0x{complaint.blockchainHash.substring(0,16)}...
            </span>
          </div>
        )}
      </div>

      {complaint.resolution_comment && (
        <div className="mx-5 mb-4 p-3 bg-green-900/20 border-l-4 border-neonGreen rounded shadow-sm text-sm z-10">
           <h4 className="font-bold text-neonGreen mb-1 drop-shadow-[0_0_5px_rgba(57,255,20,0.5)]">Officer's Resolution Comment</h4>
           <p className="text-gray-300 italic">"{complaint.resolution_comment}"</p>
        </div>
      )}

      <div className="mt-auto pt-4 border-t border-darkBorder bg-darkBg/30 flex items-center justify-between px-5 pb-5 flex-wrap gap-y-3 z-10">
        {!isOfficer && (
           <button 
             onClick={(e) => { e.stopPropagation(); onUpvote(complaint._id); }}
             disabled={complaint.status === 'Resolved' || complaint.status === 'Closed'}
             className={`flex items-center transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed ${
               complaint.status === 'Resolved' || complaint.status === 'Closed' ? 'text-gray-600' : 'text-gray-400 hover:text-neonCyan hover:drop-shadow-[0_0_8px_rgba(0,243,255,0.8)]'
             }`}
             title={complaint.status === 'Resolved' || complaint.status === 'Closed' ? 'Cannot upvote a resolved issue' : 'Upvote issue'}
           >
             <FaThumbsUp className="mr-1.5" /> <span className="font-medium">Upvote</span>
           </button>
        )}

        {isOfficer && complaint.status !== 'Resolved' && complaint.status !== 'Closed' && (
          <select 
            className="text-sm border-darkBorder rounded-md focus:ring-neonBlue focus:border-neonBlue bg-darkBg text-white p-1"
            value={complaint.status}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => { 
                e.stopPropagation(); 
                const newStatus = e.target.value;
                if (newStatus === 'Awaiting Citizen Confirmation') {
                    const comment = window.prompt("Please provide a resolution comment:");
                    if (!comment || !comment.trim()) {
                        e.target.value = complaint.status; // Revert select
                        return alert("Resolution comment is required to mark as resolved.");
                    }
                    onUpdateStatus(complaint._id, newStatus, false, comment.trim());
                } else {
                    onUpdateStatus(complaint._id, newStatus); 
                }
            }}
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Awaiting Citizen Confirmation">Mark Resolved</option>
            <option value="Closed">Closed</option>
          </select>
        )}

        {!isOfficer && complaint.status === 'Awaiting Citizen Confirmation' && (
          <div className="flex items-center space-x-2">
            <button 
              onClick={(e) => { e.stopPropagation(); onUpdateStatus(complaint._id, true); }} // confirmed = true
              className="px-3 py-1 bg-green-500/20 border border-green-500/50 text-neonGreen shadow-[0_0_10px_rgba(57,255,20,0.4)] hover:bg-green-500/40 text-xs font-bold rounded-md transition-all duration-300 transform hover:scale-105"
            >
              Confirm Issue Fixed
            </button>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                const confirmReject = window.confirm("Are you sure you want to reject this resolution? The status will be set back to 'In Progress' and the officer will be notified.");
                if (confirmReject) {
                    onUpdateStatus(complaint._id, false); 
                }
              }} // confirmed = false
              className="px-3 py-1 bg-red-500/20 border border-red-500/50 text-neonRed shadow-[0_0_10px_rgba(239,68,68,0.4)] hover:bg-red-500/40 text-xs font-bold rounded-md transition-all duration-300 transform hover:scale-105"
            >
              Not Fixed
            </button>
          </div>
        )}

        {isOfficer && complaint.status === 'In Progress' && (
          <button 
            onClick={(e) => { e.stopPropagation(); onUpdateStatus(complaint._id, complaint.status, true); }}
            className="flex items-center text-neonBlue hover:text-neonCyan drop-shadow-[0_0_5px_rgba(0,243,255,0.5)] font-medium transition-colors"
          >
            <FaClock className="mr-1.5" /> Log Progress
          </button>
        )}

        {isOfficer && complaint.status !== 'Resolved' && complaint.status !== 'Closed' && onRequestTransfer && (
          <button 
            onClick={(e) => { e.stopPropagation(); setShowTransferModal(true); }}
            className="flex items-center text-neonYellow hover:text-yellow-300 drop-shadow-[0_0_5px_rgba(245,158,11,0.5)] font-medium transition-colors"
          >
            <FaExchangeAlt className="mr-1.5" /> Transfer
          </button>
        )}

        <button 
          onClick={(e) => { e.stopPropagation(); onViewChat(complaint._id); }}
          className="flex items-center text-neonPurple hover:text-neonPink drop-shadow-[0_0_5px_rgba(176,38,255,0.5)] font-medium transition-colors relative"
        >
          <div className="relative">
            <FaComments className="mr-1.5" />
            {((isOfficer && complaint.unreadByOfficerCount > 0) || (!isOfficer && complaint.unreadByCitizenCount > 0)) && (
              <span className="absolute -top-2.5 -right-2 flex h-5 w-5 items-center justify-center">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neonRed opacity-75"></span>
                <span className="relative inline-flex flex-col items-center justify-center rounded-full h-5 w-5 bg-red-600 text-[10px] font-bold text-white shadow-[0_0_10px_rgba(239,68,68,0.8)] border border-red-500">
                  {isOfficer ? complaint.unreadByOfficerCount : complaint.unreadByCitizenCount}
                </span>
              </span>
            )}
          </div>
          Chat
        </button>
        
        {onViewDetails && (
          <button 
            onClick={(e) => { e.stopPropagation(); onViewDetails(complaint._id); }}
            className="flex items-center text-neonCyan hover:text-white drop-shadow-[0_0_5px_rgba(0,243,255,0.5)] font-medium transition-colors ml-auto"
          >
            View Details
          </button>
        )}
      </div>

      {showTransferModal && (
        <div className="fixed inset-0 bg-darkBg/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={(e) => e.stopPropagation()}>
          <div className="bg-darkCard rounded-xl shadow-neon-purple border border-neonPurple/50 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-darkBorder flex justify-between items-center bg-darkBg">
              <h3 className="text-lg font-bold text-neonPurple flex items-center drop-shadow-[0_0_5px_rgba(176,38,255,0.5)]"><FaExchangeAlt className="mr-2"/> Transfer Complaint</h3>
              <button onClick={() => setShowTransferModal(false)} className="text-gray-400 hover:text-neonPink transition-colors">
                <FaTimes />
              </button>
            </div>
            <div className="p-6 space-y-4">
               <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Target Department</label>
                   <select 
                     value={transferData.department} 
                     onChange={e => setTransferData({ ...transferData, department: e.target.value })}
                     className="w-full rounded-md border-darkBorder bg-darkBg text-white shadow-inner focus:border-neonPurple focus:ring-1 focus:ring-neonPurple p-2 border transition-colors"
                   >
                    <option value="" className="bg-darkCard">Select Department...</option>
                    {['Roads & Infrastructure', 'Electricity', 'Water Supply', 'Sanitation', 'Waste Management', 'Public Safety', 'Others'].map(d => (
                       <option key={d} value={d} disabled={d === complaint.department} className="bg-darkCard">{d}</option>
                    ))}
                  </select>
               </div>
               <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Reason for Transfer</label>
                   <textarea 
                     rows="3" 
                     value={transferData.reason}
                     onChange={e => setTransferData({ ...transferData, reason: e.target.value })}
                     className="w-full rounded-md border-darkBorder bg-darkBg text-white shadow-inner focus:border-neonPurple focus:ring-1 focus:ring-neonPurple p-2 border transition-colors"
                     placeholder="Why does this belong to another department?"
                   ></textarea>
               </div>
               <button 
                 onClick={() => {
                   if (!transferData.department || !transferData.reason.trim()) return alert('Please provide an explicit reason and target department');
                   onRequestTransfer(complaint._id, transferData.department, transferData.reason);
                   setShowTransferModal(false);
                   setTransferData({ department: '', reason: '' });
                 }}
                 className="w-full bg-transparent text-neonPurple border border-neonPurple font-bold py-2 rounded-lg hover:bg-neonPurple/10 shadow-[0_0_10px_rgba(176,38,255,0.2)] hover:shadow-[0_0_20px_rgba(176,38,255,0.5)] transition-all uppercase tracking-widest"
               >
                 Submit Transfer Request
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComplaintCard;
