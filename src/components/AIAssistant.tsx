import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bot, X, Send, Mic, MicOff, Sparkles, MapPin, 
  Clock, Star, Calendar, Check, Volume2, VolumeX, AlertCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface Message {
  id: string;
  sender: 'user' | 'model';
  text: string;
  timestamp: number;
  type?: 'text' | 'hospital_recommendation' | 'doctor_recommendation' | 'slot_selection' | 'booking_confirmation' | 'cancel_confirmation' | 'reschedule_confirmation';
  data?: any;
}

export default function AIAssistant() {
  const { 
    user, 
    hospitals, 
    doctors, 
    navigateTo, 
    fetchAppointments, 
    addNotification,
    aiChatOpen: isOpen,
    setAiChatOpen: setIsOpen
  } = useApp();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      sender: 'model',
      text: "Hello! I am your **MediQ AI Assistant**, your smart healthcare booking companion.\n\nI can help you find nearby hospitals, recommend specialists, check doctor schedules, and book, reschedule, or cancel appointments in real-time.\n\nWhat kind of care or medical department do you need today?",
      timestamp: Date.now(),
      type: 'text'
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Voice States
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        // Interrupt speaking if any
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
          setIsSpeaking(false);
        }
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputValue(transcript);
          handleSendMessage(transcript);
        }
      };

      rec.onerror = (e: any) => {
        console.error('Speech recognition error:', e);
        setIsListening(false);

        let errorMessage = 'An error occurred with speech recognition.';
        if (e.error === 'not-allowed') {
          errorMessage = 'Microphone access is blocked or not allowed. Please click the address bar to permit microphone access or try typing.';
        } else if (e.error === 'no-speech') {
          errorMessage = 'No speech was detected. Please try speaking again closer to the microphone.';
        } else if (e.error === 'network') {
          errorMessage = 'Network error with speech recognition. Please try typing instead.';
        } else if (e.error === 'audio-capture') {
          errorMessage = 'Microphone hardware not found or capture failed.';
        } else if (e.error === 'aborted') {
          errorMessage = 'Voice listening was stopped.';
        }

        addNotification('Voice Input Failed', errorMessage, 'warning');
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, [addNotification]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading]);

  // Handle Speech synthesis (Speak text back)
  const speakText = (text: string) => {
    if (!voiceEnabled || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    // Strip markdown formatting and limit character length for natural voiceovers
    const plainText = text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/MQ-\d+/g, 'Token $&')
      .substring(0, 250);

    const utterance = new SpeechSynthesisUtterance(plainText);
    
    // Choose an English voice if available
    const voices = window.speechSynthesis.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith('en'));
    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    window.speechSynthesis.speak(utterance);
  };

  // Interrupt Speech Synthesis
  const interruptSpeech = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      addNotification('Microphone Error', 'Speech recognition is not supported by your browser.', 'warning');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text) return;

    interruptSpeech();
    setInputValue('');
    setIsLoading(true);

    // Append user message
    const userMsg: Message = {
      id: 'msg-' + Math.random().toString(36).substr(2, 9),
      sender: 'user',
      text,
      timestamp: Date.now(),
      type: 'text'
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      // API request to server-side Gemini Assistant
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-10), // Pass last 10 messages for context
          userId: user?.id || 'user-demo'
        })
      });

      if (response.ok) {
        const data = await response.json();
        const aiMsg: Message = {
          id: 'msg-' + Math.random().toString(36).substr(2, 9),
          sender: 'model',
          text: data.reply,
          timestamp: Date.now(),
          type: data.type,
          data: data.data
        };
        
        setMessages(prev => [...prev, aiMsg]);
        speakText(data.reply);

        // If something was booked, rescheduled, or cancelled, fetch fresh appointments!
        if (['booking_confirmation', 'cancel_confirmation', 'reschedule_confirmation'].includes(data.type)) {
          fetchAppointments();
        }
      } else {
        throw new Error('API server error');
      }
    } catch (err) {
      console.error('Failed to chat:', err);
      const errorMsg: Message = {
        id: 'msg-err',
        sender: 'model',
        text: "I am having difficulty communicating with our servers right now. Please try again, or book directly via the dashboard panels.",
        timestamp: Date.now(),
        type: 'text'
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Safe markdown to html helper
  const renderMarkdown = (text: string) => {
    if (!text) return '';
    // Custom simple markdown replacement
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="bg-slate-800 px-1.5 py-0.5 rounded text-xs text-indigo-300 font-mono">$1</code>')
      .replace(/\n/g, '<br/>');
    return <div dangerouslySetInnerHTML={{ __html: html }} className="space-y-1 text-slate-300 leading-relaxed text-xs sm:text-sm" />;
  };

  // Automated Quick Suggestion Replies
  const suggestedReplies = useMemo(() => {
    const lastMsg = messages[messages.length - 1];
    if (!lastMsg) return [];
    
    if (lastMsg.sender === 'user') return [];

    if (lastMsg.type === 'slot_selection' && lastMsg.data?.slots) {
      return []; // Users should click specific slot buttons instead
    }

    if (lastMsg.text.toLowerCase().includes('specialist') || lastMsg.text.toLowerCase().includes('department')) {
      return ['Cardiology', 'Neurology', 'General Medicine', 'Maternity'];
    }

    return [
      'Find nearby hospitals',
      'I need a cardiologist',
      'Show my appointments',
      'Check clinic wait times'
    ];
  }, [messages]);

  // Handle direct slot booking from chat panel buttons
  const handleBookSlot = async (hospitalId: string, doctorId: string, date: string, slot: string) => {
    interruptSpeech();
    setIsLoading(true);

    const confirmationText = `I would like to book the slot at ${slot} on ${date}`;
    const userMsg: Message = {
      id: 'msg-' + Math.random().toString(36).substr(2, 9),
      sender: 'user',
      text: confirmationText,
      timestamp: Date.now(),
      type: 'text'
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      const response = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId,
          doctorId,
          date,
          timeSlot: slot,
          userId: user?.id || 'user-demo'
        })
      });

      if (response.ok) {
        const resData = await response.json();
        if (resData.success) {
          const aiMsg: Message = {
            id: 'msg-' + Math.random().toString(36).substr(2, 9),
            sender: 'model',
            text: `Perfect! Your appointment with ${resData.appointment.doctorName} at ${resData.appointment.hospitalName} has been booked successfully.`,
            timestamp: Date.now(),
            type: 'booking_confirmation',
            data: { appointment: resData.appointment }
          };
          setMessages(prev => [...prev, aiMsg]);
          speakText(aiMsg.text);
          fetchAppointments();
          addNotification('Appointment Confirmed', `Booked slot with ${resData.appointment.doctorName}`, 'success');
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Chat Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          interruptSpeech();
        }}
        className="fixed bottom-20 right-6 sm:bottom-6 sm:right-6 h-14 w-14 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-[0_4px_20px_rgba(79,70,229,0.4)] transition-all duration-300 hover:scale-105 z-50 cursor-pointer group"
        title="Open MediQ AI Assistant"
        id="floating-ai-chatbot-btn"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -45, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 45, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <X className="w-6 h-6" />
            </motion.div>
          ) : (
            <motion.div
              key="bot"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="relative"
            >
              <Bot className="w-6 h-6" />
              <span className="absolute -top-1.5 -right-1.5 h-3 w-3 bg-emerald-500 rounded-full border-2 border-indigo-600 animate-pulse" />
            </motion.div>
          )}
        </AnimatePresence>
      </button>

      {/* Modern Slide-out Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed bottom-24 right-6 w-96 h-[550px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-8rem)] bg-slate-900 border border-slate-800/80 rounded-3xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden z-50 font-sans"
            id="ai-chatbot-panel"
          >
            {/* Header */}
            <div className="bg-slate-950/80 border-b border-slate-800/60 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 relative">
                  <Bot className="w-5 h-5" />
                  {isSpeaking && (
                    <span className="absolute inset-0 rounded-xl border border-indigo-500 animate-ping opacity-60" />
                  )}
                </div>
                <div className="space-y-0.5">
                  <h3 className="font-bold text-white text-sm tracking-tight flex items-center gap-1.5">
                    MediQ AI Assistant
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  </h3>
                  <p className="text-[10px] text-slate-400">Your Smart Healthcare Booking Assistant</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {/* Voice Speaker Toggle */}
                <button
                  onClick={() => {
                    setVoiceEnabled(!voiceEnabled);
                    if (isSpeaking) interruptSpeech();
                  }}
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    voiceEnabled 
                      ? 'bg-indigo-950/40 border-indigo-500/30 text-indigo-400' 
                      : 'bg-slate-800/20 border-slate-800 text-slate-500'
                  }`}
                  title={voiceEnabled ? "Mute synthesized responses" : "Unmute synthesized responses"}
                >
                  {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 hover:bg-slate-800/60 rounded-lg text-slate-400 hover:text-white transition duration-150 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/20 scrollbar-thin scrollbar-thumb-slate-800">
              {messages.map((msg) => {
                const isAI = msg.sender === 'model';
                return (
                  <div key={msg.id} className="space-y-2">
                    <div className={`flex items-start gap-2.5 ${isAI ? '' : 'flex-row-reverse'}`}>
                      {/* Avatar */}
                      {isAI ? (
                        <div className="h-7 w-7 rounded-lg bg-indigo-950 border border-indigo-900/50 flex items-center justify-center text-indigo-400 shrink-0 text-xs">
                          <Bot className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="h-7 w-7 rounded-full bg-indigo-600 border border-indigo-500 flex items-center justify-center text-white shrink-0 text-[10px] font-bold uppercase select-none">
                          {user?.name.split(' ').map(n => n[0]).join('') || 'U'}
                        </div>
                      )}

                      {/* Content Bubble */}
                      <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs sm:text-sm ${
                        isAI 
                          ? 'bg-slate-900/95 text-slate-300 border border-slate-800/60 rounded-tl-none' 
                          : 'bg-indigo-600 text-white rounded-tr-none'
                      }`}>
                        {renderMarkdown(msg.text)}
                        <span className={`block text-[9px] mt-1.5 text-right ${isAI ? 'text-slate-500' : 'text-indigo-200'}`}>
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    {/* RENDER SMART CUSTOM CHAT COMPONENT CARDS */}
                    {isAI && msg.type === 'hospital_recommendation' && msg.data?.hospitals && (
                      <div className="ml-9 space-y-2.5 mt-2">
                        {msg.data.hospitals.slice(0, 3).map((hosp: any) => (
                          <div 
                            key={hosp.id} 
                            className="bg-slate-900 border border-slate-800 rounded-2xl p-4.5 space-y-3 shadow-md hover:border-slate-700 transition"
                          >
                            <div className="flex justify-between items-start gap-1">
                              <div>
                                <h4 className="font-bold text-white text-xs sm:text-sm">{hosp.name}</h4>
                                <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 text-indigo-400" />
                                  {hosp.address}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded text-amber-400 text-[10px]">
                                <Star className="w-2.5 h-2.5 fill-amber-500 stroke-amber-500" />
                                {hosp.rating}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[10px] sm:text-xs">
                              <div className="bg-slate-950/40 p-2 rounded-lg border border-slate-800/30">
                                <span className="text-[9px] text-slate-500 block uppercase">Distance & Drive</span>
                                <span className="font-semibold text-slate-300">{hosp.distance} km ({hosp.drivingTime || Math.round(hosp.distance * 3)} min)</span>
                              </div>
                              <div className="bg-slate-950/40 p-2 rounded-lg border border-slate-800/30">
                                <span className="text-[9px] text-slate-500 block uppercase">Est. Wait Time</span>
                                <span className="font-semibold text-emerald-400">{hosp.estWaitTime} mins ({hosp.patientsWaiting} waiting)</span>
                              </div>
                            </div>

                            <button
                              onClick={() => {
                                handleSendMessage(`Show doctors at ${hosp.name}`);
                              }}
                              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold py-2 rounded-xl border border-indigo-500 transition cursor-pointer text-center"
                            >
                              Check Available Doctors
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {isAI && msg.type === 'slot_selection' && msg.data?.slots && (
                      <div className="ml-9 bg-slate-900 border border-slate-800/80 rounded-2xl p-4 mt-2 space-y-3 shadow-md">
                        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Select Available Slot:</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {msg.data.slots.slice(0, 6).map((slot: string) => (
                            <button
                              key={slot}
                              onClick={() => handleBookSlot(
                                msg.data.doctor?.hospitalId,
                                msg.data.doctorId,
                                msg.data.date,
                                slot
                              )}
                              className="bg-slate-950 hover:bg-indigo-950 border border-slate-800 hover:border-indigo-500/50 text-slate-300 hover:text-white text-[10px] font-bold py-2 px-1 rounded-lg transition duration-150 cursor-pointer text-center"
                            >
                              {slot.replace(' AM', '').replace(' PM', '')}
                            </button>
                          ))}
                        </div>
                        <p className="text-[9px] text-slate-500 text-center">Click a slot button above to book automatically.</p>
                      </div>
                    )}

                    {isAI && msg.type === 'booking_confirmation' && msg.data?.appointment && (
                      <div className="ml-9 bg-emerald-950/20 border border-emerald-500/30 rounded-2xl p-4.5 space-y-3.5 mt-2 shadow-md">
                        <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                          <span className="h-5 w-5 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">✓</span>
                          <span>Appointment Confirmed!</span>
                        </div>
                        <div className="space-y-1.5 border-t border-emerald-500/10 pt-2.5 text-[10px] sm:text-xs text-slate-300">
                          <p><strong className="text-slate-400">Hospital:</strong> {msg.data.appointment.hospitalName}</p>
                          <p><strong className="text-slate-400">Doctor:</strong> {msg.data.appointment.doctorName}</p>
                          <p><strong className="text-slate-400">Slot & Date:</strong> {msg.data.appointment.date} @ {msg.data.appointment.timeSlot}</p>
                          <p><strong className="text-slate-400">Booking ID:</strong> <code className="font-mono text-indigo-300 bg-slate-950/60 px-1 py-0.5 rounded">{msg.data.appointment.id}</code></p>
                          <p><strong className="text-slate-400">Token Number:</strong> <span className="font-bold text-emerald-400 bg-emerald-950 border border-emerald-800/40 px-1.5 py-0.5 rounded">{msg.data.appointment.tokenNumber}</span></p>
                        </div>
                        <button
                          onClick={() => {
                            setIsOpen(false);
                            navigateTo('queue-dashboard');
                          }}
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold py-2 rounded-xl border border-emerald-500/30 transition cursor-pointer text-center"
                        >
                          View in My Queue Dashboard
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Typing Indicator */}
              {isLoading && (
                <div className="flex items-start gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-indigo-950 border border-indigo-900/50 flex items-center justify-center text-indigo-400 shrink-0 text-xs">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-slate-900 border border-slate-800/60 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.1s]" />
                    <span className="h-1.5 w-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <span className="h-1.5 w-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.3s]" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestion Chips */}
            {suggestedReplies.length > 0 && (
              <div className="px-4 py-2 border-t border-slate-800/20 bg-slate-950/20 flex gap-2 overflow-x-auto scrollbar-none whitespace-nowrap">
                {suggestedReplies.map((reply) => (
                  <button
                    key={reply}
                    onClick={() => {
                      setInputValue('');
                      handleSendMessage(reply);
                    }}
                    className="bg-slate-900 hover:bg-slate-800 border border-slate-800/60 hover:border-slate-700 text-slate-400 hover:text-white text-[10px] sm:text-xs py-1.5 px-3.5 rounded-full transition cursor-pointer shrink-0"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            )}

            {/* Input Form Box */}
            <div className="bg-slate-950 border-t border-slate-800/60 p-3 flex gap-2 items-center">
              {/* Voice Mic Toggle */}
              <button
                onClick={toggleListening}
                className={`p-2.5 rounded-xl border transition-all duration-200 cursor-pointer relative flex items-center justify-center ${
                  isListening
                    ? 'bg-rose-600 border-rose-500 text-white animate-pulse shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
                title={isListening ? "Stop listening" : "Talk via speech-to-text"}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                
                {/* Listening Pulsing ripples */}
                {isListening && (
                  <span className="absolute inset-0 rounded-xl border border-rose-500 animate-ping opacity-60" />
                )}
              </button>

              {/* Text Input */}
              <input
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  interruptSpeech(); // Interrupt if user starts typing
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendMessage();
                }}
                placeholder={isListening ? "Listening..." : "Ask MediQ Assistant..."}
                disabled={isListening}
                className="flex-1 bg-slate-900 border border-slate-800/80 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
              />

              {/* Sound Wave Animation inside textbox wrapper */}
              {isListening && (
                <div className="flex items-center gap-0.5 px-2 absolute right-16">
                  <span className="w-0.5 h-3 bg-rose-400 rounded animate-bounce [animation-delay:0.1s]" />
                  <span className="w-0.5 h-5 bg-rose-400 rounded animate-bounce [animation-delay:0.2s]" />
                  <span className="w-0.5 h-2 bg-rose-400 rounded animate-bounce [animation-delay:0.3s]" />
                  <span className="w-0.5 h-4 bg-rose-400 rounded animate-bounce [animation-delay:0.4s]" />
                </div>
              )}

              {/* Send Button */}
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading || isListening}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 hover:scale-[1.02] text-white rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
