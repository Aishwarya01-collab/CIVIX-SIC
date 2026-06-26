import React, { useState, useEffect, useRef } from 'react';
import api, { aiApi } from '../services/api';
import ComplaintCard from '../components/ComplaintCard';
import ChatBox from '../components/ChatBox';
import { useNotifications } from '../context/NotificationContext';
import { FaPlusCircle, FaTimes, FaMicrophone, FaStopCircle, FaImage, FaCheck } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { indianStates } from '../utils/indianStates';

// Fix typical Leaflet icon issue with webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const CitizenDashboard = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [chatComplaintId, setChatComplaintId] = useState(null);
  const [voteLoading, setVoteLoading] = useState(null);
  const [todayCount, setTodayCount] = useState(0);
  const { i18n } = useTranslation();
  
  // Bring in notification context to show verification banners
  const { notifications, markAsRead } = useNotifications(); 
  
  // Filter for unread verification requests
  const verificationRequests = notifications.filter(n => n.type === 'verification_request' && !n.isRead);

  const [filterState, setFilterState] = useState('All');
  const [filterDistrict, setFilterDistrict] = useState('All');
  const [filterDepartment, setFilterDepartment] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [sortBy, setSortBy] = useState('date_desc');
  
  // New Complaint Form
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    voiceTranscript: '',
    translatedText: '',
    locationAddress: '',
    lat: null,
    lng: null,
    state: '',
    district: '',
    imageFile: null,
    imagePreviewUrl: '',
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null); // Step 2: AI Confirmation
  const [successInfo, setSuccessInfo] = useState(null); // Step 3: Stores the AI prediction after success
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [spokenLanguage, setSpokenLanguage] = useState('en-US');
  const recognitionRef = useRef(null);

  // Map Marker Component
  const LocationMarker = () => {
    useMapEvents({
      async click(e) {
        const { lat, lng } = e.latlng;
        setFormData(prev => ({ ...prev, lat, lng }));
        
        // Reverse Geocode the clicked point
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
          const data = await res.json();
          if (data && data.display_name) {
            // Attempt to auto-fill state if we can parse it from address
            let detectedState = '';
            if (data.address && data.address.state) {
               // match with our indianStates keys
               const stateKeys = Object.keys(indianStates);
               detectedState = stateKeys.find(s => s.toLowerCase() === data.address.state.toLowerCase()) || '';
            }
            
            setFormData(prev => ({
              ...prev,
              locationAddress: data.display_name,
              state: detectedState ? detectedState : prev.state
            }));
          }
        } catch (err) {
          console.error("Geocoding failed", err);
        }
      },
    });

    return formData.lat === null ? null : (
      <Marker position={[formData.lat, formData.lng]} />
    );
  };
  
  // Custom Hook to Recenter Map when Get Location is clicked
  const RecenterMap = ({ lat, lng }) => {
    const map = useMap();
    useEffect(() => {
      if (lat && lng) {
        map.flyTo([lat, lng], 15);
      }
    }, [lat, lng, map]);
    return null;
  };

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterDepartment !== 'All') params.append('department', filterDepartment);
      if (filterState !== 'All') params.append('state', filterState);
      if (filterDistrict !== 'All') params.append('district', filterDistrict);
      if (filterStatus !== 'All') params.append('status', filterStatus);
      params.append('sort', sortBy);

      const { data } = await api.get(`/complaints?${params.toString()}`);
      setComplaints(data);
      
      const countRes = await api.get('/complaints/today-count');
      setTodayCount(countRes.data.count || 0);
    } catch (error) {
      console.error("Failed to fetch complaints", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterState, filterDistrict, filterDepartment, filterStatus, sortBy]);

  const handleUpvote = async (id) => {
    try {
      await api.put(`/complaints/${id}/upvote`);
      fetchComplaints(); // Refresh list to get new priority score
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to upvote');
    }
  };

  const handleConfirmResolution = async (id, confirmed) => {
    try {
      await api.post(`/complaints/${id}/confirm-resolution`, { confirmed });
      fetchComplaints();
      if (confirmed) {
         alert("Thank you for confirming! The issue has been marked as fully Closed.");
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to confirm resolution');
    }
  };

  useEffect(() => {
    // We won't auto-fetch location on modal open to avoid annoying the user.
    // Instead, we provide a button.
  }, [showModal]);

  const handleVerificationVote = async (notif, response) => {
    try {
      setVoteLoading(notif._id);
      let reason = '';
      if (response === 'Reject') {
        reason = window.prompt("Why are you rejecting this complaint? (e.g. Fake, Doesn't exist)");
        if (!reason) {
           setVoteLoading(null);
           return; 
        }
      }

      const complaintId = notif.complaint._id || notif.complaint;
      await api.post(`/complaints/${complaintId}/verify`, { response, reason });
      
      // Mark as read to clear it from the action banners
      markAsRead(notif._id);
      alert(`Successfully voted to ${response} the complaint.`);
      fetchComplaints(); // Refresh main feed in case they voted on something currently visible
    } catch (err) {
      alert(err.response?.data?.message || 'Vote failed');
    } finally {
      setVoteLoading(null);
    }
  };

  const handleGetLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          setFormData(prev => ({
            ...prev,
            lat,
            lng
          }));

          // Reverse Geo-code
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            const data = await res.json();
            if (data && data.display_name) {
              // Attempt to auto-fill state if we can parse it from address
              let detectedState = '';
              if (data.address && data.address.state) {
                 // match with our indianStates keys
                 const stateKeys = Object.keys(indianStates);
                 detectedState = stateKeys.find(s => s.toLowerCase() === data.address.state.toLowerCase()) || '';
              }
              setFormData(prev => ({
                ...prev,
                locationAddress: data.display_name,
                state: detectedState ? detectedState : prev.state
              }));
            }
          } catch (err) {
            console.error("Geocoding failed", err);
          }
        },
        (error) => {
          console.error("Error getting location: ", error);
          alert("Could not get exact location. Please ensure location services are enabled.");
        }
      );
    } else {
      alert("Geolocation is not supported by your browser");
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
       const updated = { ...prev, [name]: value };
       if (name === 'state') {
          updated.district = ''; // Reset district when state changes
       }
       return updated;
    });
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setFormData(prev => ({ 
      ...prev, 
      imageFile: file,
      imagePreviewUrl: previewUrl
    }));
  };

  const handleAIAnalysis = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    // Auto-generate title if missing
    if (!formData.title || formData.title.trim() === '') {
      const sourceText = formData.description || formData.translatedText || formData.voiceTranscript || '';
      try {
        const titleRes = await aiApi.post('/ai/generate-title', { text: sourceText });
        formData.title = titleRes.data.title || 'Civic Issue';
      } catch (err) {
        console.error("Title generation failed", err);
        const words = sourceText.split(' ').filter(w => w.trim() !== '');
        formData.title = words.slice(0, 5).join(' ') + (words.length > 5 ? '...' : '') || 'Civic Issue';
      }
      setFormData(prev => ({ ...prev, title: formData.title }));
    }

    try {
       let finalDepartment = "Others";
       let maxConfidence = 0;
       
       // 1. Text Analysis (Always run if description exists)
       if (formData.description) {
         try {
           const textRes = await aiApi.post('/ai/predict-department', { text: formData.description });
           finalDepartment = textRes.data.department;
           maxConfidence = textRes.data.confidence;
         } catch (err) {
           console.error("Text AI Prediction failed", err);
         }
       }

       // 2. Image Analysis (Run if Image exists, overrides text if higher confidence)
       if (formData.imageFile) {
         try {
           const analyzeData = new FormData();
           analyzeData.append('image', formData.imageFile);
           const imgRes = await aiApi.post('/ai/classify-image', analyzeData);
           if (imgRes.data && imgRes.data.department) {
             finalDepartment = imgRes.data.department;
             maxConfidence = imgRes.data.confidence || 0.85;
           }
         } catch (err) {
           console.error("Image AI Prediction failed", err);
         }
       }
       
       setAiAnalysis({ department: finalDepartment, confidence: maxConfidence || 0.5 });
    } catch (error) {
       console.error("AI Service Offline, using fallback.", error);
       setAiAnalysis({ department: "Others", confidence: 0.5 });
    }
    setSubmitting(false);
  };

  const submitFinalComplaint = async () => {
    setSubmitting(true);
    try {
      const submitData = new FormData();
      submitData.append('title', formData.title);
      submitData.append('description', formData.description);
      
      if (formData.voiceTranscript) {
         submitData.append('voiceTranscript', formData.voiceTranscript);
         submitData.append('translatedText', formData.translatedText);
      }
      
      submitData.append('locationAddress', formData.locationAddress);
      submitData.append('department', aiAnalysis.department); 
      submitData.append('ai_detected_department', aiAnalysis.department); 
      submitData.append('ai_confidence_score', aiAnalysis.confidence); 
      submitData.append('state', formData.state);
      submitData.append('district', formData.district);
      
      if (formData.lat && formData.lng) {
         submitData.append('lat', formData.lat);
         submitData.append('lng', formData.lng);
      }
      
      if (formData.imageFile) {
         submitData.append('image', formData.imageFile);
      }

      const { data } = await api.post('/complaints', submitData);
      
      fetchComplaints();
      
      // Move to success screen
      setAiAnalysis(null);
      setSuccessInfo({
        wasMerged: data.wasMerged,
        parentTitle: data.parentTitle,
        department: data.ai_detected_department || data.department,
        confidence: data.ai_confidence_score || 0
      });
      
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setShowModal(false);
    setAiAnalysis(null);
    setSuccessInfo(null);
    setFormData({ title: '', description: '', voiceTranscript: '', translatedText: '', locationAddress: '', lat: null, lng: null, state: '', district: '', imageFile: null, imagePreviewUrl: '' });
  };

  const toggleListen = () => {
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Browser does not support Speech Recognition. Please use Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    
    // Use the user's selected spoken language
    recognition.lang = spokenLanguage;
    
    recognitionRef.current = recognition;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = async (event) => {
      let currentTranscript = '';
      let isFinal = false;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        currentTranscript += event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          isFinal = true;
        }
      }

      // If it's interim, just casually update it so they see what they are saying
      // But we will only translate when final.
      if (!isFinal) {
         setInterimTranscript(currentTranscript);
      } else {
         setInterimTranscript(''); // Clear the temporary transcript once it's finalized
         if (currentTranscript.trim() !== '') {
            const finalOriginalSpeech = currentTranscript.trim();
            // Automatically run translation logic if not en-US, otherwise just populate English directly.
            if (recognition.lang !== 'en-US') {
               try {
                 const { data } = await aiApi.post('/ai/translate', { text: finalOriginalSpeech });
                 setFormData(prev => ({ 
                   ...prev, 
                   voiceTranscript: finalOriginalSpeech,
                   translatedText: data.translatedText,
                   description: data.translatedText 
                 }));
               } catch (error) {
                 console.error("Translation failed, falling back to original script", error);
                 setFormData(prev => ({ 
                   ...prev, 
                   voiceTranscript: finalOriginalSpeech,
                   translatedText: finalOriginalSpeech,
                   description: finalOriginalSpeech 
                 }));
               }
            } else {
                 setFormData(prev => ({ 
                   ...prev, 
                   voiceTranscript: finalOriginalSpeech,
                   translatedText: finalOriginalSpeech,
                   description: finalOriginalSpeech 
                 }));
            }
         }
      }
    };
    recognition.onerror = (e) => {
      console.error(e);
      setIsListening(false);
      setInterimTranscript('');
    };
    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    recognition.start();
  };

  return (
    <div className="space-y-6 animate-fade-in relative z-10">
      <div className="flex justify-between items-center bg-darkCard p-6 rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-darkBorder flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-display tracking-wider drop-shadow-md">Your Community Feed</h1>
          <p className="text-gray-400 text-sm mt-1">View, track, and upvote civic issues in your area.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm font-medium px-4 py-2 bg-neonPurple/10 text-neonPurple rounded-lg border border-neonPurple/30 shadow-[0_0_10px_rgba(176,38,255,0.2)]">
            Complaints today: <span className="font-bold">{todayCount} / 5</span>
          </div>
          <button 
            onClick={() => {
               if (todayCount >= 5) {
                 alert("Daily complaint limit reached. You can submit more complaints tomorrow.");
               } else {
                 setShowModal(true);
               }
            }}
            disabled={todayCount >= 5}
            className={`flex items-center px-4 py-2 font-bold rounded-lg transition-all duration-300 shadow-md border ${
              todayCount >= 5 
                ? 'bg-darkBg text-gray-500 border-darkBorder cursor-not-allowed' 
                : 'bg-transparent text-neonCyan border-neonCyan hover:bg-neonCyan/10 hover:shadow-[0_0_15px_rgba(0,243,255,0.4)]'
            }`}
          >
            <FaPlusCircle className="mr-2" /> Report Issue
          </button>
        </div>
      </div>

      {/* Filter and Sort functionality moved to Transparency Dashboard */}
      {/* ACTION REQUIRED BANNERS */}
      <div className="space-y-4 mb-6">
        <h2 className="text-lg font-bold text-white flex items-center drop-shadow-md">
            {verificationRequests.length > 0 && (
               <span className="bg-neonYellow/20 text-neonYellow border border-neonYellow/50 shadow-neon-amber text-xs px-2 py-1 rounded-md mr-2 animate-pulse font-display tracking-widest">ACTION REQUIRED</span>
            )}
            Community Verification Needed
        </h2>
        {verificationRequests.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {verificationRequests.map(req => (
                 <div key={req._id} className="bg-darkCard border-l-4 border-neonYellow rounded-r-xl p-5 shadow-neon-amber relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                       <FaCheck className="text-8xl text-neonYellow" />
                    </div>
                    <div className="relative z-10 space-y-3">
                       <p className="font-semibold text-neonYellow drop-shadow-[0_0_5px_rgba(245,158,11,0.4)]">{req.message}</p>
                       <p className="text-xs text-amber-200/70">A citizen near you has reported this. As a verified local, your input trains our AI and prevents fake reports.</p>
                       
                       {/* Show Full Complaint Details Here */}
                       {req.complaint && typeof req.complaint === 'object' && (
                          <div className="bg-darkBg p-4 rounded-lg border border-neonYellow/30 mt-2 text-sm shadow-inner space-y-2">
                              <h4 className="font-bold text-white text-base">{req.complaint.title}</h4>
                              <p className="text-gray-300">{req.complaint.description}</p>
                              
                              {(req.complaint.voiceTranscript || req.complaint.translatedText) && (
                                <div className="bg-neonPurple/5 p-2 rounded border border-neonPurple/20 mt-2">
                                  {req.complaint.voiceTranscript && (
                                    <div className="mb-1">
                                      <span className="text-xs font-semibold text-neonPurple uppercase drop-shadow-[0_0_2px_rgba(176,38,255,0.5)]">Original Audio: </span>
                                      <span className="italic text-gray-400">{req.complaint.voiceTranscript}</span>
                                    </div>
                                  )}
                                  {req.complaint.translatedText && (
                                    <div>
                                      <span className="text-xs font-semibold text-neonPurple uppercase drop-shadow-[0_0_2px_rgba(176,38,255,0.5)]">Translated: </span>
                                      <span className="text-gray-400">{req.complaint.translatedText}</span>
                                    </div>
                                  )}
                                </div>
                              )}

                              <div className="flex flex-wrap gap-2 pt-2 text-xs">
                                  {req.complaint.locationAddress && (
                                     <span className="bg-darkCard text-gray-300 px-2 py-1 rounded border border-darkBorder">📍 {req.complaint.locationAddress}</span>
                                  )}
                                  <span className="bg-neonYellow/10 text-neonYellow px-2 py-1 rounded border border-neonYellow/30">🏢 {req.complaint.department}</span>
                              </div>
                              {req.complaint.imageUrl && (
                                  <div className="mt-3 relative h-48 rounded-lg overflow-hidden border border-darkBorder">
                                      <img src={req.complaint.imageUrl} alt="Complaint Evidence" className="object-cover w-full h-full" />
                                  </div>
                              )}
                          </div>
                       )}

                       <div className="flex gap-3 pt-3">
                          <button 
                             onClick={() => handleVerificationVote(req, 'Confirm')}
                             disabled={voteLoading === req._id}
                             className="flex-1 flex items-center justify-center bg-green-900/40 text-electricGreen border border-electricGreen/50 hover:bg-green-800/60 py-2.5 px-4 rounded-lg text-sm font-bold shadow-[0_0_10px_rgba(57,255,20,0.3)] transition disabled:opacity-50"
                          >
                             <FaCheck className="mr-2" /> Confirm Issue Exists
                          </button>
                          <button 
                             onClick={() => handleVerificationVote(req, 'Reject')}
                             disabled={voteLoading === req._id}
                             className="flex-1 flex items-center justify-center bg-red-900/40 text-neonRed border border-neonRed/50 hover:bg-red-800/60 py-2.5 px-4 rounded-lg text-sm font-bold shadow-neon-red transition disabled:opacity-50"
                          >
                             <FaTimes className="mr-2" /> Reject / Fake
                          </button>
                       </div>
                    </div>
                 </div>
              ))}
            </div>
        ) : (
            <div className="bg-darkCard border border-darkBorder rounded-xl p-6 text-center shadow-sm">
                <p className="text-gray-400 font-medium">No community verifications pending in your area. Great job!</p>
            </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-500">Loading complaints...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {complaints.map(complaint => (
              <ComplaintCard 
                key={complaint._id} 
                complaint={complaint} 
                onUpvote={handleUpvote} 
                onViewChat={(id) => setChatComplaintId(id)}
                isOfficer={false}
                onUpdateStatus={handleConfirmResolution}
              />
          ))}
          {complaints.length === 0 && (
            <div className="col-span-full text-center py-20 text-gray-400 bg-darkCard rounded-xl shadow-sm border border-darkBorder">
               No complaints reported yet. Be the first to make your community better!
            </div>
          )}
        </div>
      )}

      {/* New Complaint Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-darkBg/90 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-darkCard rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.8)] border border-neonPurple/30 w-full max-w-lg overflow-hidden animate-slide-up max-h-[90vh] flex flex-col group relative">
            <div className="absolute inset-0 border-2 border-transparent group-hover:border-neonPurple/50 rounded-xl transition-colors duration-500 pointer-events-none"></div>
            <div className="px-6 py-4 border-b border-darkBorder flex justify-between items-center shrink-0 relative z-10">
              <h3 className="text-xl font-bold text-white font-display tracking-wider drop-shadow-md">Report a Civic Issue</h3>
              <button onClick={resetForm} className="text-gray-400 hover:text-neonPink transition-colors">
                <FaTimes />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto relative z-10">
              {!aiAnalysis && !successInfo ? (
                <form onSubmit={handleAIAnalysis} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300">Issue Title <span className="text-gray-500 font-normal ml-1">(Optional - auto-generated if blank)</span></label>
                    <input type="text" name="title" value={formData.title} onChange={handleFormChange} className="mt-1 block w-full rounded-md bg-darkBg text-white border-darkBorder shadow-inner focus:border-neonPurple focus:ring-1 focus:ring-neonPurple p-2 border transition-colors" placeholder="e.g. Broken Streetlight" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300">Location Address / Landmark</label>
                    <div className="mt-1 flex space-x-2">
                       <input type="text" name="locationAddress" required value={formData.locationAddress} onChange={handleFormChange} className="block w-full rounded-md bg-darkBg text-white border-darkBorder shadow-inner focus:border-neonPurple focus:ring-1 focus:ring-neonPurple p-2 border transition-colors" placeholder="e.g. 123 Main St" />
                       <button type="button" onClick={handleGetLocation} className="px-3 py-2 bg-transparent text-neonCyan border border-neonCyan hover:bg-neonCyan/10 rounded-md text-sm font-bold shrink-0 transition-colors shadow-[0_0_10px_rgba(0,243,255,0.2)]">
                         Get Location
                       </button>
                    </div>
                    {formData.lat && formData.lng && (
                       <p className="text-xs text-electricGreen mt-1 drop-shadow-[0_0_2px_rgba(57,255,20,0.5)]">✓ GPS Location verified ({formData.lat.toFixed(4)}, {formData.lng.toFixed(4)})</p>
                    )}
                    
                    <div className="mt-2 h-48 w-full rounded-md border border-darkBorder overflow-hidden relative z-0 shadow-inner">
                      <MapContainer 
                        center={[20.5937, 78.9629]} // Default to center of India roughly, or globally
                        zoom={4} 
                        style={{ height: '100%', width: '100%' }}
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.carto.com/attributions">CARTO</a>'
                          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                        />
                        <LocationMarker />
                        {formData.lat && formData.lng && <RecenterMap lat={formData.lat} lng={formData.lng} />}
                      </MapContainer>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300">State <span className="text-neonRed">*</span></label>
                      <select name="state" required value={formData.state} onChange={handleFormChange} className="mt-1 block w-full rounded-md bg-darkBg text-white border-darkBorder shadow-inner focus:border-neonPurple focus:ring-1 focus:ring-neonPurple p-2 border transition-colors">
                        <option value="" disabled className="bg-darkCard">Select State</option>
                        {Object.keys(indianStates).map(state => (
                          <option key={state} value={state} className="bg-darkCard">{state}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300">District <span className="text-neonRed">*</span></label>
                      <select name="district" required value={formData.district} onChange={handleFormChange} disabled={!formData.state} className="mt-1 block w-full rounded-md bg-darkBg text-white border-darkBorder shadow-inner focus:border-neonPurple focus:ring-1 focus:ring-neonPurple p-2 border disabled:opacity-50 transition-colors">
                        <option value="" disabled className="bg-darkCard">Select District</option>
                        {formData.state && indianStates[formData.state].map(district => (
                          <option key={district} value={district} className="bg-darkCard">{district}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1 flex justify-between items-center">
                      <span>Detailed Description <span className="text-gray-500 font-normal ml-1">(Type or dictate)</span></span>
                      <div className="flex items-center space-x-2">
                         <span className="text-xs text-gray-400">Speaking in:</span>
                         <select 
                           value={spokenLanguage} 
                           onChange={(e) => setSpokenLanguage(e.target.value)}
                           disabled={isListening}
                           className="text-xs bg-darkBg border-darkBorder rounded p-1 text-gray-300 focus:border-neonPurple disabled:opacity-50"
                         >
                           <option value="en-US" className="bg-darkCard">English</option>
                           <option value="hi-IN" className="bg-darkCard">Hindi</option>
                           <option value="ta-IN" className="bg-darkCard">Tamil</option>
                           <option value="te-IN" className="bg-darkCard">Telugu</option>
                           <option value="kn-IN" className="bg-darkCard">Kannada</option>
                           <option value="ml-IN" className="bg-darkCard">Malayalam</option>
                           <option value="mr-IN" className="bg-darkCard">Marathi</option>
                           <option value="bn-IN" className="bg-darkCard">Bengali</option>
                           <option value="gu-IN" className="bg-darkCard">Gujarati</option>
                         </select>
                      </div>
                    </label>
                    <div className="relative">
                      <textarea name="description" required rows="4" value={formData.description} onChange={handleFormChange} className="block w-full rounded-md bg-darkBg text-white border-darkBorder shadow-inner focus:border-neonPurple focus:ring-1 focus:ring-neonPurple p-2 border pr-10 transition-colors" placeholder="Describe the problem... Our AI will automatically categorize it."></textarea>
                      <button 
                        type="button" 
                        onClick={toggleListen}
                        className={`absolute bottom-3 right-3 p-2 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)] transition-all duration-300 ${isListening ? 'bg-neonRed/20 text-neonRed border border-neonRed/50 animate-pulse shadow-neon-red' : 'bg-darkCard text-gray-400 hover:text-neonCyan border border-darkBorder hover:border-neonCyan hover:bg-neonCyan/10'}`}
                        title={isListening ? "Stop listening" : "Dictate complaint"}
                      >
                         {isListening ? <FaStopCircle /> : <FaMicrophone />}
                      </button>
                    </div>
                    {isListening && (
                      <p className="text-sm text-neonCyan italic mt-2 animate-pulse bg-neonCyan/5 p-2 rounded border border-neonCyan/20 drop-shadow-[0_0_2px_rgba(0,243,255,0.5)]">
                        Listening: {interimTranscript || 'Speak now...'}
                      </p>
                    )}
                    {formData.voiceTranscript && (
                      <div className="mt-4 p-3 bg-neonPurple/5 rounded-lg border border-neonPurple/20">
                         <div className="mb-2">
                           <label className="block text-xs font-semibold text-neonPurple tracking-wider uppercase mb-1 drop-shadow-[0_0_2px_rgba(176,38,255,0.5)]">Original Voice Transcript</label>
                           <p className="text-sm text-gray-300 italic border border-neonPurple/30 bg-darkBg p-2 rounded shadow-inner">{formData.voiceTranscript}</p>
                         </div>
                         <div>
                           <label className="block text-xs font-semibold text-neonPurple tracking-wider uppercase mb-1 drop-shadow-[0_0_2px_rgba(176,38,255,0.5)]">AI Translated English</label>
                           <textarea 
                             name="translatedText" 
                             rows="2" 
                             value={formData.translatedText} 
                             onChange={handleFormChange} 
                             className="block w-full text-sm rounded bg-darkBg border-neonPurple/30 text-white shadow-inner focus:border-neonPurple focus:ring-1 focus:ring-neonPurple p-2 transition-colors" 
                           ></textarea>
                           <p className="text-xs text-gray-400 mt-1">This English text will be used for AI analysis and department routing. You can edit it if needed.</p>
                         </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Attach Evidence (Optional)</label>
                    <div className="flex items-center space-x-4">
                      <label className="cursor-pointer bg-darkBg py-2 px-4 border border-darkBorder rounded-md shadow-inner text-sm font-medium text-gray-300 hover:text-neonCyan hover:border-neonCyan/50 transition-colors flex items-center group/file">
                        <FaImage className="mr-2 text-gray-500 group-hover/file:text-neonCyan transition-colors" />
                        <span>Upload Image</span>
                        <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={submitting} />
                      </label>
                      {formData.imagePreviewUrl && (
                        <div className="h-12 w-12 rounded-md overflow-hidden border border-darkBorder shadow-sm relative group">
                          <img src={formData.imagePreviewUrl} alt="Preview" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, imageFile: null, imagePreviewUrl: '' }))}
                            className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Remove image"
                          >
                            <FaTimes />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <button type="submit" disabled={submitting} className="w-full bg-transparent text-neonPurple border border-neonPurple font-bold uppercase tracking-wider py-3 rounded-lg hover:bg-neonPurple/10 shadow-[0_0_10px_rgba(176,38,255,0.2)] hover:shadow-[0_0_20px_rgba(176,38,255,0.5)] transition-all duration-300 flex items-center justify-center disabled:opacity-50 mt-4">
                    {submitting ? 'Analyzing...' : 'Analyze & Categorize (AI)'}
                  </button>
                </form>
              ) : aiAnalysis && !successInfo ? (
                <div className="space-y-6 text-center py-4">
                  <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-neonPurple/10 mb-4 border border-neonPurple/30 shadow-[0_0_15px_rgba(176,38,255,0.3)]">
                    <span className="text-2xl text-neonPurple drop-shadow-[0_0_5px_rgba(176,38,255,0.8)]">🤖</span>
                  </div>
                  <h4 className="text-lg font-bold text-white font-display tracking-wider">AI Classification Complete</h4>
                  <div className="bg-darkCard rounded-lg p-4 inline-block mx-auto border border-neonYellow/30 shadow-neon-amber">
                    <p className="text-sm text-gray-400">Predicted Department</p>
                    <p className="text-xl font-bold text-neonYellow mt-1 drop-shadow-[0_0_5px_rgba(245,158,11,0.5)]">{aiAnalysis.department}</p>
                    <p className="text-xs text-gray-500 mt-2">Confidence: {Math.round(aiAnalysis.confidence * 100)}%</p>
                  </div>
                  <p className="text-sm text-gray-300 px-4">
                    Review the AI categorization. Submitting will register this issue and notify the appropriate government officers.
                  </p>
                  <div className="flex gap-4 pt-4">
                    <button onClick={() => setAiAnalysis(null)} className="flex-1 px-4 py-2 bg-darkBg border border-darkBorder text-gray-300 rounded-lg hover:text-white hover:border-gray-500 font-medium disabled:opacity-50 transition-colors" disabled={submitting}>
                      Back to Edit
                    </button>
                    <button onClick={submitFinalComplaint} className="flex-1 px-4 py-2 bg-transparent text-electricGreen border border-electricGreen hover:bg-green-900/40 rounded-lg font-bold shadow-[0_0_10px_rgba(57,255,20,0.2)] hover:shadow-[0_0_15px_rgba(57,255,20,0.4)] transition-all disabled:opacity-50 uppercase tracking-widest" disabled={submitting}>
                      {submitting ? 'Submitting...' : 'Confirm'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6 text-center py-4">
                  <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-900/20 mb-4 border border-electricGreen/30 shadow-[0_0_15px_rgba(57,255,20,0.3)]">
                    <span className="text-2xl text-electricGreen drop-shadow-[0_0_5px_rgba(57,255,20,0.8)]">✨</span>
                  </div>
                  <h4 className="text-lg font-bold text-white font-display tracking-wider">
                    {successInfo.wasMerged ? 'Issue Merged & Reported!' : 'Issue Reported Successfully!'}
                  </h4>
                  {successInfo.wasMerged && <p className="text-sm text-gray-400">Merged with: "{successInfo.parentTitle}". You are a supporter.</p>}
                  
                  <div className="bg-darkBg rounded-lg p-4 inline-block mx-auto border border-darkBorder shadow-inner mt-2">
                    <p className="text-sm text-gray-400">AI Assigned Department</p>
                    <p className="text-xl font-bold text-neonBlue mt-1 drop-shadow-[0_0_5px_rgba(0,102,255,0.5)]">{successInfo.department}</p>
                    <p className="text-xs text-gray-500 mt-2">Confidence: {Math.round(successInfo.confidence * 100)}%</p>
                  </div>
                  <p className="text-sm text-gray-300 px-4 mt-4">
                    Thanks for helping the community! Government officials have been notified.
                  </p>
                  <div className="flex gap-4 pt-4">
                    <button onClick={resetForm} className="w-full px-4 py-2 bg-transparent text-neonCyan border border-neonCyan hover:bg-neonCyan/10 rounded-lg font-bold shadow-[0_0_10px_rgba(0,243,255,0.2)] transition-all uppercase tracking-widest">
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ChatBox Modal */}
      {chatComplaintId && (
        <ChatBox complaintId={chatComplaintId} onClose={() => setChatComplaintId(null)} />
      )}
    </div>
  );
};

export default CitizenDashboard;
