import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import api, { aiApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FaTimes, FaPaperPlane, FaMicrophone, FaStopCircle, FaGlobe } from 'react-icons/fa';

const socket = io('http://localhost:5000');

const ChatBox = ({ complaintId, onClose }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [spokenLanguage, setSpokenLanguage] = useState('en-US');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [translatedMessages, setTranslatedMessages] = useState({});
  const [translatingMessageId, setTranslatingMessageId] = useState(null);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Fetch initial messages
    const fetchMessages = async () => {
      try {
        const { data } = await api.get(`/complaints/${complaintId}/messages`);
        setMessages(data);
      } catch (error) {
        console.error("Error fetching message history", error);
      }
      
      // Always mark chat as read upon opening
      if (user) {
        try {
          await api.put(`/complaints/${complaintId}/mark-chat-read`);
          socket.emit('mark_read', { complaintId, readerRole: user.role });
        } catch (error) {
          console.error("Failed to mark chat as read", error);
        }
      }
    };
    fetchMessages();

    socket.emit('join_complaint', complaintId);

    const receiveMessageHandler = (msg) => {
      setMessages((prevMsg) => [...prevMsg, msg]);
    };

    socket.on('receive_message', receiveMessageHandler);

    const readMessageHandler = ({ readerRole }) => {
       if (readerRole !== user.role) {
          setMessages(prev => prev.map(m => 
             (m.sender?._id === user._id || m.sender === user._id) ? { ...m, readStatus: true } : m
          ));
       }
    };
    socket.on('messages_read', readMessageHandler);

    return () => {
      socket.off('receive_message', receiveMessageHandler);
      socket.off('messages_read', readMessageHandler);
    };
  }, [complaintId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const translateReceivedMessage = async (msgId, text, targetLang) => {
    setTranslatingMessageId(msgId);
    try {
      const { data } = await aiApi.post('/ai/translate', { text, target: targetLang });
      setTranslatedMessages(prev => ({ ...prev, [msgId]: data.translatedText }));
    } catch (err) {
      console.error("Failed to translate message", err);
      alert("Translation failed");
    } finally {
      setTranslatingMessageId(null);
    }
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

      if (!isFinal) {
         setInterimTranscript(currentTranscript);
      } else {
         setInterimTranscript('');
         if (currentTranscript.trim() !== '') {
            const finalSpeech = currentTranscript.trim();
            if (recognition.lang !== 'en-US') {
               try {
                 setNewMessage(prev => prev ? prev + ' (translating...)' : '(translating...)');
                 const { data } = await aiApi.post('/ai/translate', { text: finalSpeech, target: 'en' });
                 setNewMessage(prev => prev.replace('(translating...)', data.translatedText.trim() + ' '));
               } catch (error) {
                 console.error("Translation failed", error);
                 setNewMessage(prev => prev.replace('(translating...)', finalSpeech + ' '));
               }
            } else {
               setNewMessage(prev => prev ? prev + ' ' + finalSpeech : finalSpeech);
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

  const sendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim() === '') return;

    const data = {
      complaintId,
      senderId: user._id,
      text: newMessage,
    };

    socket.emit('send_message', data);
    setNewMessage('');
  };

  return (
    <div className="fixed inset-0 bg-darkBg/80 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-fade-in">
      <div className="bg-darkCard rounded-2xl shadow-[0_0_30px_rgba(176,38,255,0.2)] border border-neonPurple/50 w-full max-w-lg h-[600px] flex flex-col overflow-hidden animate-slide-up relative">
        <div className="absolute inset-0 bg-neonPurple/5 pointer-events-none z-0"></div>
        {/* Header */}
        <div className="px-6 py-4 bg-darkBg border-b border-darkBorder text-white flex justify-between items-center shadow-md z-10">
          <div>
            <h3 className="text-xl font-bold font-display tracking-widest uppercase drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]">Issue Discussion</h3>
            <p className="text-sm text-neonCyan tracking-wider font-mono mt-1 drop-shadow-[0_0_2px_rgba(0,243,255,0.8)]">Ref: #{complaintId.substring(0,8)}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-neonPink hover:rotate-90 transition-all duration-300 bg-darkBg border border-darkBorder hover:border-neonPink rounded-full p-2 shadow-[0_0_10px_rgba(0,0,0,0.5)]">
            <FaTimes size={18} />
          </button>
        </div>
        
        {/* Messages Layout */}
        <div className="flex-1 p-5 bg-darkBg overflow-y-auto space-y-5 z-10 relative shadow-inner">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-500 font-display tracking-widest uppercase">
               <span className="text-5xl mb-4 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">💬</span>
               <p>No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isMine = msg.sender?._id === user._id || msg.sender === user._id;
              return (
                <div key={index} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                  <span className={`text-xs mb-1 px-1 font-bold tracking-wider ${isMine ? 'text-neonCyan' : 'text-neonPurple'}`}>
                    {isMine ? 'You' : msg.sender?.name || 'User'} {msg.sender?.role === 'Officer' && <span className="text-neonYellow ml-1 drop-shadow-[0_0_2px_rgba(245,158,11,0.8)]">盾</span>}
                  </span>
                  <div className={`px-4 py-3 flex flex-col max-w-[85%] shadow-md border ${
                    isMine 
                      ? 'bg-neonCyan/10 text-white border-neonCyan/30 rounded-2xl rounded-tr-sm shadow-[0_0_10px_rgba(0,243,255,0.1)]' 
                      : 'bg-darkCard text-gray-200 border-neonPurple/30 rounded-2xl rounded-tl-sm shadow-[0_0_10px_rgba(176,38,255,0.1)]'
                  }`}>
                    <span className="leading-relaxed drop-shadow-sm">{msg.text}</span>
                    {translatedMessages[msg._id || index] && (
                       <div className="mt-2 p-2 bg-black/30 rounded border border-white/10 text-sm italic text-gray-300">
                          {translatedMessages[msg._id || index]}
                       </div>
                    )}
                    <div className={`text-[10px] mt-2 flex justify-between items-center w-full font-mono tracking-wider ${isMine ? 'text-neonCyan/70' : 'text-gray-500'}`}>
                       {!isMine && (
                           <div className="flex items-center space-x-2">
                               <select 
                                 className="bg-transparent border border-gray-600 rounded text-[9px] text-gray-400 p-0.5 focus:outline-none"
                                 onChange={(e) => {
                                    if (e.target.value) translateReceivedMessage(msg._id || index, msg.text, e.target.value);
                                    e.target.value = '';
                                 }}
                                 defaultValue=""
                               >
                                   <option value="" disabled>Translate</option>
                                   <option value="en">English</option>
                                   <option value="hi">Hindi</option>
                                   <option value="ta">Tamil</option>
                                   <option value="te">Telugu</option>
                                   <option value="kn">Kannada</option>
                                   <option value="ml">Malayalam</option>
                                   <option value="mr">Marathi</option>
                                   <option value="bn">Bengali</option>
                                   <option value="gu">Gujarati</option>
                               </select>
                               {translatingMessageId === (msg._id || index) && <span className="animate-pulse">...</span>}
                           </div>
                       )}
                       <div className="flex items-center space-x-1 ml-auto">
                       <span>
                          {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                       </span>
                       {isMine && (
                          <span className="ml-1" title={msg.readStatus ? "Read" : "Sent"}>
                             {msg.readStatus ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-electricGreen drop-shadow-[0_0_2px_rgba(57,255,20,0.8)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12"></polyline>
                                </svg>
                             ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12"></polyline>
                                </svg>
                             )}
                          </span>
                       )}
                       </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-darkBg border-t border-darkBorder z-10 shadow-[0_-5px_15px_rgba(0,0,0,0.5)] flex flex-col">
          {isListening && (
             <div className="text-xs text-neonCyan animate-pulse mb-2 px-2 flex justify-between">
                <span>Listening: {interimTranscript || 'Speak now...'}</span>
             </div>
          )}
          <form onSubmit={sendMessage} className="flex gap-2 items-center bg-darkBg rounded-2xl p-2 border border-darkBorder shadow-inner relative">
            <select 
              value={spokenLanguage} 
              onChange={(e) => setSpokenLanguage(e.target.value)}
              disabled={isListening}
              className="bg-darkCard text-xs border border-darkBorder rounded p-1.5 text-gray-300 focus:border-neonPurple focus:ring-1 focus:ring-neonPurple disabled:opacity-50 transition-colors w-24 shrink-0 shadow-sm outline-none"
              title="Select spoken language"
            >
              <option value="en-US">English</option>
              <option value="hi-IN">Hindi</option>
              <option value="ta-IN">Tamil</option>
              <option value="te-IN">Telugu</option>
              <option value="kn-IN">Kannada</option>
              <option value="ml-IN">Malayalam</option>
              <option value="mr-IN">Marathi</option>
              <option value="bn-IN">Bengali</option>
              <option value="gu-IN">Gujarati</option>
            </select>
            
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="flex-1 bg-transparent text-white px-2 py-2 focus:outline-none placeholder-gray-500 text-sm"
              placeholder="Type or dictate message..."
            />

            <button 
              type="button" 
              onClick={toggleListen}
              className={`p-2 rounded-full transition-all duration-300 ${isListening ? 'text-neonRed animate-pulse' : 'text-gray-400 hover:text-neonCyan'}`}
              title={isListening ? "Stop listening" : "Dictate message"}
            >
               {isListening ? <FaStopCircle size={20} /> : <FaMicrophone size={20} />}
            </button>

            <button 
              type="submit" 
              className="bg-transparent border border-neonPurple text-neonPurple hover:bg-neonPurple/30 hover:text-white p-2.5 rounded-full flex items-center justify-center transition-all shadow-[0_0_10px_rgba(176,38,255,0.2)] disabled:opacity-50 disabled:cursor-not-allowed group/btn ml-1 shrink-0"
              disabled={!newMessage.trim()}
            >
              <FaPaperPlane className="group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
            </button>
          </form>
        </div>
        
      </div>
    </div>
  );
};

export default ChatBox;
