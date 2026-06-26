import React, { useState, useRef, useEffect } from 'react';
import { FaBell, FaCheck, FaCheckDouble, FaTimes } from 'react-icons/fa';
import { useNotifications } from '../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const NotificationBell = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (notification) => {
    // Basic navigation for generic notifications
    if (notification.type === 'verification_request') return; // Handled separately by buttons

    if (!notification.isRead) {
      markAsRead(notification._id);
    }
    setIsOpen(false);
    if (notification.complaint && notification.complaint._id) {
       navigate(`/complaint/${notification.complaint._id}`);
    } else if (notification.complaint) {
       navigate(`/complaint/${notification.complaint}`);
    }
  };

  const [voteLoading, setVoteLoading] = useState(null);
  
  const handleVerificationVote = async (notif, response) => {
    try {
      setVoteLoading(notif._id);
      let reason = '';
      if (response === 'Reject') {
        reason = prompt("Why are you rejecting this complaint? (e.g. Fake, Doesn't exist)");
        if (!reason) {
           setVoteLoading(null);
           return; 
        }
      }

      const complaintId = notif.complaint._id || notif.complaint;
      await api.post(`/complaints/${complaintId}/verify`, { response, reason });
      
      // Mark notification as read to clear it from new status
      markAsRead(notif._id);
      alert(`Successfully voted to ${response} the complaint.`);
    } catch (err) {
      alert(err.response?.data?.message || 'Vote failed');
    } finally {
      setVoteLoading(null);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-400 hover:text-neonCyan focus:outline-none transition-colors duration-200"
      >
        <FaBell className="w-5 h-5 drop-shadow-[0_0_5px_rgba(0,243,255,0.3)]" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-neonRed rounded-full animate-pulse shadow-neon-red">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-darkCard rounded-xl shadow-neon-blue border border-darkBorder z-50 overflow-hidden transform opacity-100 scale-100 transition-all duration-200 origin-top-right">
          <div className="p-4 border-b border-darkBorder bg-darkBg flex justify-between items-center">
            <h3 className="text-sm font-bold text-white font-display uppercase tracking-widest">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs text-neonCyan hover:text-white font-medium flex items-center transition-colors"
              >
                <FaCheckDouble className="mr-1" /> Mark all read
              </button>
            )}
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-500 text-sm font-display tracking-widest uppercase">
                No notifications yet.
              </div>
            ) : (
              <ul>
                {notifications.map((notif) => (
                  <li
                    key={notif._id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-4 border-b border-darkBorder cursor-pointer hover:bg-neonBlue/10 transition duration-150 ${
                      !notif.isRead ? 'bg-neonPurple/10' : 'bg-transparent'
                    }`}
                  >
                    <div className="flex items-start">
                      {!notif.isRead && (
                        <span className="w-2 h-2 mt-1.5 mr-2 flex-shrink-0 bg-neonPurple rounded-full shadow-[0_0_5px_rgba(176,38,255,0.8)]"></span>
                      )}
                      <div className="flex-1">
                        <p className={`text-sm ${!notif.isRead ? 'font-bold text-white tracking-wide' : 'text-gray-400'}`}>
                          {notif.message}
                        </p>
                        <p className="text-xs text-gray-500 mt-1 font-mono">
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(notif.createdAt).toLocaleDateString()}
                        </p>
                        
                        {/* Interactive Verification Request Controls */}
                        {notif.type === 'verification_request' && !notif.isRead && (
                           <div className="mt-3 flex gap-2 w-full">
                              <button 
                                onClick={(e) => { e.stopPropagation(); handleVerificationVote(notif, 'Confirm'); }}
                                disabled={voteLoading === notif._id}
                                className="flex-1 flex items-center justify-center bg-transparent border border-neonGreen text-neonGreen hover:bg-neonGreen/20 py-1.5 px-3 rounded-md text-xs font-bold transition disabled:opacity-50 shadow-[0_0_5px_rgba(57,255,20,0.3)] uppercase tracking-wider"
                              >
                                <FaCheck className="mr-1" /> Confirm
                              </button>
                              <button 
                                onClick={(e) => { e.stopPropagation(); handleVerificationVote(notif, 'Reject'); }}
                                disabled={voteLoading === notif._id}
                                className="flex-1 flex items-center justify-center bg-transparent border border-neonRed text-neonRed hover:bg-neonRed/20 py-1.5 px-3 rounded-md text-xs font-bold transition disabled:opacity-50 shadow-[0_0_5px_rgba(239,68,68,0.3)] uppercase tracking-wider"
                              >
                                <FaTimes className="mr-1" /> Reject
                              </button>
                           </div>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="p-2 border-t border-darkBorder bg-darkBg text-center">
             <span className="text-xs text-gray-500 uppercase tracking-widest font-bold">End of notifications</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
