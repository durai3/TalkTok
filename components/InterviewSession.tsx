import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, Feedback } from '../types';
import { generateQuestion, transcribeAudio, analyzeAnswer, generateSpeech } from '../services/geminiService';
import { Mic, Square, Loader2, ArrowRight, X, Volume2 } from 'lucide-react';

interface Props {
  profile: UserProfile;
  role: string;
  company: string;
  jd: string;
  onFinish: (history: any[]) => void;
}

// Helper to convert blob to base64
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// Helper: Decode Base64
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper: Decode Audio Data
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const InterviewSession: React.FC<Props> = ({ profile, role, company, jd, onFinish }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [isRecording, setIsRecording] = useState(false);
  const [status, setStatus] = useState<'IDLE' | 'GENERATING_QUESTION' | 'SPEAKING' | 'RECORDING' | 'TRANSCRIBING' | 'ANALYZING' | 'FEEDBACK'>('IDLE');
  
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [transcript, setTranscript] = useState('');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initial Question
  useEffect(() => {
    loadNextQuestion([]);
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playTextToSpeech = async (text: string) => {
    setStatus('SPEAKING');
    try {
      const audioBase64 = await generateSpeech(text);
      if (!audioBase64) {
        setStatus('IDLE');
        return;
      }

      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const ctx = audioContextRef.current;
      
      const audioBytes = decode(audioBase64);
      const audioBuffer = await decodeAudioData(audioBytes, ctx, 24000, 1);
      
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => {
        setStatus('IDLE');
      };
      source.start(0);

    } catch (err) {
      console.error("Audio playback error", err);
      setStatus('IDLE');
    }
  };

  const loadNextQuestion = async (currentHistory: any[]) => {
    setStatus('GENERATING_QUESTION');
    setFeedback(null);
    setTranscript('');
    try {
      const q = await generateQuestion(
        profile, 
        role, 
        company, 
        jd, 
        currentHistory.map(h => h.question)
      );
      setCurrentQuestion(q);
      playTextToSpeech(q);

    } catch (e) {
      console.error(e);
      const fallbackQ = "Tell me about a challenging project you worked on.";
      setCurrentQuestion(fallbackQ);
      playTextToSpeech(fallbackQ);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setStatus('RECORDING');
    } catch (err) {
      console.error("Mic error", err);
      alert("Microphone access denied or not available.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' }); 
        processAnswer(audioBlob);
        mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processAnswer = async (audioBlob: Blob) => {
    setStatus('TRANSCRIBING');
    try {
      const base64Audio = await blobToBase64(audioBlob);
      const mimeType = audioBlob.type || 'audio/webm';
      
      const text = await transcribeAudio(base64Audio, mimeType);
      setTranscript(text);

      setStatus('ANALYZING');
      const analysis = await analyzeAnswer(currentQuestion, text, profile);
      setFeedback(analysis);
      setStatus('FEEDBACK');

      const interaction = {
        question: currentQuestion,
        answerTranscript: text,
        feedback: analysis,
        timestamp: Date.now()
      };
      setHistory(prev => [...prev, interaction]);

    } catch (e) {
      console.error(e);
      alert("Something went wrong processing your answer.");
      setStatus('IDLE');
    }
  };

  const handleNext = () => {
    loadNextQuestion(history);
  };

  const handleFinish = () => {
    onFinish(history);
  };

  return (
    <div className="max-w-3xl mx-auto p-6 flex flex-col min-h-[80vh]">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <div>
          <h2 className="font-bold text-zinc-900 dark:text-white text-lg">{role} @ {company}</h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Live Session</span>
          </div>
        </div>
        <button onClick={handleFinish} className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col items-center justify-center space-y-8">
        
        {status === 'GENERATING_QUESTION' ? (
          <div className="text-center animate-pulse">
            <Loader2 className="w-12 h-12 text-teal-500 animate-spin mx-auto mb-4" />
            <p className="text-zinc-500 dark:text-zinc-400 text-lg font-medium">Interviewer is thinking...</p>
          </div>
        ) : (
          <>
            {/* Question Card */}
            <div className="w-full bg-white dark:bg-zinc-900 p-8 rounded-2xl shadow-xl shadow-teal-900/5 border-l-4 border-teal-500 transition-all">
              <div className="flex justify-between items-start mb-4">
                 <h3 className="text-xs font-bold text-teal-600 dark:text-teal-400 uppercase tracking-widest">Interviewer asks</h3>
                 {status === 'SPEAKING' && <Volume2 className="w-5 h-5 text-teal-500 animate-pulse" />}
              </div>
              <p className="text-3xl font-medium text-zinc-800 dark:text-zinc-100 leading-tight">
                "{currentQuestion}"
              </p>
            </div>

            {/* Status Feedback */}
            {status === 'TRANSCRIBING' && (
              <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400 font-medium bg-teal-50 dark:bg-teal-900/20 px-4 py-2 rounded-full">
                <Loader2 className="w-4 h-4 animate-spin" /> Transcribing audio...
              </div>
            )}
            {status === 'ANALYZING' && (
              <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-medium bg-purple-50 dark:bg-purple-900/20 px-4 py-2 rounded-full">
                <Loader2 className="w-4 h-4 animate-spin" /> Analyzing response...
              </div>
            )}

            {/* Answer Feedback Card */}
            {status === 'FEEDBACK' && feedback && (
              <div className="w-full bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 animate-fade-in-up">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-zinc-700 dark:text-zinc-200">Feedback</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 italic">"{transcript}"</p>
                  </div>
                  <div className={`flex flex-col items-center justify-center w-16 h-16 rounded-2xl font-bold text-xl ${
                    feedback.score >= 80 ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300' :
                    feedback.score >= 50 ? 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-300' :
                    'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300'
                  }`}>
                    {feedback.score}
                    <span className="text-[10px] font-normal opacity-70">SCORE</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white dark:bg-zinc-900/50 p-4 rounded-xl border border-zinc-100 dark:border-zinc-700/50">
                    <h4 className="text-xs font-bold text-red-500 dark:text-red-400 uppercase mb-3 tracking-wide">Needs Improvement</h4>
                    <ul className="space-y-2">
                      {feedback.weakPoints.map((point, i) => (
                        <li key={i} className="text-sm text-zinc-700 dark:text-zinc-300 flex items-start gap-2">
                          <span className="text-red-400 mt-1">•</span> {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-white dark:bg-zinc-900/50 p-4 rounded-xl border border-zinc-100 dark:border-zinc-700/50">
                    <h4 className="text-xs font-bold text-teal-600 dark:text-teal-400 uppercase mb-3 tracking-wide">Pro Tip</h4>
                    <p className="text-sm text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-900/20 p-3 rounded-lg border border-teal-100 dark:border-teal-900/30">
                      {feedback.improvementTip}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                   <button 
                    onClick={handleNext}
                    className="flex items-center gap-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-6 py-3 rounded-xl hover:bg-zinc-800 dark:hover:bg-zinc-200 transition font-bold shadow-lg shadow-zinc-500/10"
                   >
                     Next Question <ArrowRight className="w-4 h-4" />
                   </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Controls */}
      {status !== 'FEEDBACK' && status !== 'ANALYZING' && status !== 'TRANSCRIBING' && status !== 'GENERATING_QUESTION' && (
        <div className="mt-8 flex justify-center pb-8">
          {!isRecording ? (
            <button
              onClick={startRecording}
              disabled={status === 'SPEAKING'}
              className={`group relative flex items-center justify-center w-24 h-24 rounded-full shadow-2xl transition-all focus:outline-none focus:ring-4 focus:ring-red-200 dark:focus:ring-red-900/50 ${
                status === 'SPEAKING' 
                ? 'bg-zinc-200 dark:bg-zinc-800 cursor-not-allowed text-zinc-400' 
                : 'bg-red-500 hover:bg-red-600 hover:scale-105 text-white'
              }`}
            >
               <Mic className="w-10 h-10" />
               <span className={`absolute -bottom-10 text-sm font-bold tracking-wide transition ${status === 'SPEAKING' ? 'text-zinc-400' : 'text-zinc-500 dark:text-zinc-400 group-hover:text-red-500'}`}>
                 {status === 'SPEAKING' ? 'Listening...' : 'TAP TO SPEAK'}
               </span>
            </button>
          ) : (
            <div className="flex flex-col items-center">
               <div className="animate-pulse text-red-500 font-bold mb-6 tracking-widest text-sm uppercase">Recording...</div>
               <button
                onClick={stopRecording}
                className="flex items-center justify-center w-24 h-24 bg-zinc-900 dark:bg-zinc-700 rounded-full shadow-2xl hover:bg-black dark:hover:bg-zinc-600 transition-all hover:scale-105"
              >
                <Square className="w-8 h-8 text-white fill-current" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default InterviewSession;
