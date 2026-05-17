/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  Trophy, 
  Clock, 
  User, 
  ChevronRight, 
  Send, 
  Layout, 
  Music, 
  BookOpen, 
  PenTool, 
  Mic2, 
  BookText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ListeningPart1, 
  ListeningPart2, 
  ListeningPart3, 
  VocabularyPart, 
  ReadingPart, 
  WritingPart, 
  SpeakingPart 
} from './components/TestSections';

// --- Types ---
type TestScores = {
  listening: number;
  vocabulary: number;
  reading: number;
  writing: number;
  speaking: number;
};

type AppState = {
  studentName: string;
  currentStep: number;
  timeLeft: number;
  scores: TestScores;
  completedSteps: number[];
  isFinished: boolean;
};

// --- Constants ---
const TOTAL_TIME = 90 * 60; // 90 minutes
const DISCORD_WEBHOOK = "https://discordapp.com/api/webhooks/1469452628629913741/8cjv78gMP_1L7fqHF2jNMryW9o71dhNt3gNns5IkLjqGjmY0pvR59bNkeLqKR_-GyJnm";
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzctvKE3QbA2fbhAYGFiLzks7xoIjv9aSYvhLTgYUZh1GlRo8N7tt3T9F078nvfVyoN/exec";

// --- Components ---

function TestCarousel({ step, onComplete, onNext, onFinalSubmit, completedSteps, scores }: any) {
  return (
    <div className="w-full">
      {step === 1 && <ListeningPart1 onComplete={(s: number) => onComplete('listening', s)} onNext={onNext} isLocked={completedSteps.includes(1)} />}
      {step === 2 && <ListeningPart2 onComplete={(s: number) => onComplete('listening', (scores.listening + s) / 2)} onNext={onNext} isLocked={completedSteps.includes(2)} />}
      {step === 3 && <ListeningPart3 onComplete={(s: number) => onComplete('listening', (scores.listening * 2 + s) / 3)} onNext={onNext} isLocked={completedSteps.includes(3)} />}
      {step === 4 && <VocabularyPart onComplete={(s: number) => onComplete('vocabulary', s)} onNext={onNext} isLocked={completedSteps.includes(4)} />}
      {step === 5 && <ReadingPart onComplete={(s: number) => onComplete('reading', s)} onNext={onNext} isLocked={completedSteps.includes(5)} />}
      {step === 6 && <WritingPart onComplete={(s: number) => onComplete('writing', s)} onNext={onNext} isLocked={completedSteps.includes(6)} />}
      {step === 7 && <SpeakingPart onComplete={(s: number) => onComplete('speaking', s)} onSubmit={onFinalSubmit} isLocked={completedSteps.includes(7)} />}
    </div>
  );
}

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('cambridge_test_state');
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      studentName: '',
      currentStep: 0,
      timeLeft: TOTAL_TIME,
      scores: {
        listening: 0,
        vocabulary: 0,
        reading: 0,
        writing: 0,
        speaking: 0
      },
      completedSteps: [],
      isFinished: false
    };
  });

  const [inputName, setInputName] = useState(state.studentName);

  // Persistence
  useEffect(() => {
    localStorage.setItem('cambridge_test_state', JSON.stringify(state));
  }, [state]);

  // Timer logic
  useEffect(() => {
    if (state.currentStep === 0 || state.isFinished) return;

    const timer = setInterval(() => {
      setState(prev => {
        if (prev.timeLeft <= 1) {
          clearInterval(timer);
          return { ...prev, timeLeft: 0, isFinished: true };
        }
        return { ...prev, timeLeft: prev.timeLeft - 1 };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [state.currentStep, state.isFinished]);

  // Auto-submit on time out
  useEffect(() => {
    if (state.timeLeft === 0 && !state.isFinished && state.currentStep > 0) {
      handleFinalSubmit();
    }
  }, [state.timeLeft]);

  const handleStart = () => {
    if (!inputName.trim()) {
      alert("Please enter your full name");
      return;
    }

    if (inputName !== state.studentName) {
      setState({
        studentName: inputName,
        currentStep: 1,
        timeLeft: TOTAL_TIME,
        scores: { listening: 0, vocabulary: 0, reading: 0, writing: 0, speaking: 0 },
        completedSteps: [],
        isFinished: false
      });
    } else {
      setState(prev => ({ ...prev, currentStep: 1 }));
    }
  };

  const updateScore = (skill: keyof TestScores, score: number) => {
    setState(prev => ({
      ...prev,
      scores: { ...prev.scores, [skill]: score },
      completedSteps: prev.completedSteps.includes(prev.currentStep) 
        ? prev.completedSteps 
        : [...prev.completedSteps, prev.currentStep]
    }));
  };

  const nextStep = () => {
    if (!state.completedSteps.includes(state.currentStep)) {
      alert("Please 'CHECK' your answers before going to the next exercise.");
      return;
    }
    setState(prev => ({ ...prev, currentStep: prev.currentStep + 1 }));
  };

  const getLevel = (percent: number) => {
    if (percent <= 30) return "PRE A1 low";
    if (percent <= 50) return "PRE A1 average";
    if (percent <= 80) return "A1 low";
    return "A1 average";
  };

  const handleFinalSubmit = async () => {
    const totalPercent = (
      state.scores.listening + 
      state.scores.vocabulary + 
      state.scores.reading + 
      state.scores.writing + 
      state.scores.speaking
    ) / 5;

    const level = getLevel(totalPercent);
    const timeSpent = TOTAL_TIME - state.timeLeft;

    // Discord Payload
    const discordPayload = {
      embeds: [{
        title: "🏁 Final Grade Report - Cambridge Starters Test",
        color: 3447003,
        fields: [
          { name: "Student Name", value: state.studentName, inline: true },
          { name: "Total Score", value: `${totalPercent.toFixed(1)}%`, inline: true },
          { name: "Level", value: level, inline: true },
          { name: "Time Taken", value: `${Math.floor(timeSpent / 60)}m ${timeSpent % 60}s`, inline: false },
          { name: "Breakdown", value: `Listening: ${state.scores.listening}%\nVocab: ${state.scores.vocabulary}%\nReading: ${state.scores.reading}%\nWriting: ${state.scores.writing}%\nSpeaking: ${state.scores.speaking}%` }
        ],
        timestamp: new Date().toISOString()
      }]
    };

    // Google Sheets Payload
    const queryParams = new URLSearchParams({
      name: state.studentName,
      grade: `${totalPercent.toFixed(1)}%`,
      details: level,
      attempts: `L:${state.scores.listening} V:${state.scores.vocabulary} R:${state.scores.reading} W:${state.scores.writing} S:${state.scores.speaking}`
    });

    try {
      await fetch(`${GOOGLE_SCRIPT_URL}?${queryParams.toString()}`);
      await fetch(DISCORD_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(discordPayload)
      });
      setState(prev => ({ ...prev, isFinished: true }));
    } catch (error) {
      console.error("Submission failed", error);
      alert("Error submitting results. Please check your connection.");
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (state.isFinished) {
    const totalPercent = (state.scores.listening + state.scores.vocabulary + state.scores.reading + state.scores.writing + state.scores.speaking) / 5;
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white p-10 rounded-3xl shadow-xl max-w-lg w-full border-t-8 border-green-500"
        >
          <Trophy className="w-20 h-20 text-yellow-500 mx-auto mb-4" />
          <h1 className="text-4xl font-bold text-slate-800 mb-2">Test Complete!</h1>
          <p className="text-slate-500 mb-6">Great job, {state.studentName}!</p>
          <div className="bg-slate-50 p-6 rounded-2xl mb-6">
            <div className="text-5xl font-black text-slate-900 mb-2">{totalPercent.toFixed(1)}%</div>
            <div className="text-xl font-bold text-blue-600 uppercase tracking-widest">{getLevel(totalPercent)}</div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-left text-sm mb-8">
            <div className="p-3 bg-blue-50 rounded-lg">Listening: <span className="font-bold">{state.scores.listening.toFixed(1)}%</span></div>
            <div className="p-3 bg-red-50 rounded-lg">Vocabulary: <span className="font-bold">{state.scores.vocabulary.toFixed(1)}%</span></div>
            <div className="p-3 bg-green-50 rounded-lg">Reading: <span className="font-bold">{state.scores.reading.toFixed(1)}%</span></div>
            <div className="p-3 bg-purple-50 rounded-lg">Writing: <span className="font-bold">{state.scores.writing.toFixed(1)}%</span></div>
          </div>
          <button onClick={() => window.location.reload()} className="w-full py-4 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 transition">Start New Test</button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f0f9ff] font-sans">
      {state.currentStep > 0 && (
        <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b shadow-sm z-50 flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="bg-red-600 text-white p-2 rounded-lg"><Layout size={20} /></div>
            <div>
              <h1 className="text-sm font-black text-red-700 uppercase tracking-tighter">Cambridge Starters</h1>
              <p className="text-[10px] text-slate-500 font-bold flex items-center gap-1 uppercase"><User size={10} className="inline" /> {state.studentName}</p>
            </div>
          </div>
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full font-black text-lg shadow-inner ${state.timeLeft < 300 ? 'bg-red-50 text-red-600 animate-pulse' : 'bg-blue-50 text-blue-700'}`}>
            <Clock size={20} /><span>{formatTime(state.timeLeft)}</span>
          </div>
        </header>
      )}

      <main className="pt-20 pb-24 px-4 max-w-5xl mx-auto">
        <AnimatePresence mode="wait">
          {state.currentStep === 0 && (
            <motion.div key="intro" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="mt-10 bg-white p-8 md:p-12 rounded-[40px] shadow-2xl border-t-[10px] border-red-600">
              <div className="text-center mb-10">
                <h1 className="text-4xl md:text-5xl font-black text-slate-800 mb-4 tracking-tight">Test Instructions</h1>
                <p className="text-slate-500 text-lg">Welcome to your Cambridge English Lab Performance!</p>
              </div>
              <div className="grid md:grid-cols-2 gap-8 mb-12">
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-slate-700 border-b pb-2">Skills to Test:</h3>
                  <ul className="space-y-4">
                    {[ { icon: <Music className="text-blue-500" />, label: 'Listening 1, 2, 3' }, { icon: <BookText className="text-pink-500" />, label: 'Vocabulary' }, { icon: <BookOpen className="text-green-500" />, label: 'Reading Comprehension' }, { icon: <PenTool className="text-purple-500" />, label: 'Writing' }, { icon: <Mic2 className="text-red-500" />, label: 'Speaking' } ].map((item, i) => (
                      <li key={i} className="flex items-center gap-4 text-lg font-bold text-slate-600 cursor-default">
                        <div className="bg-slate-50 p-2 rounded-lg">{item.icon}</div>{item.label}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-slate-50 p-8 rounded-3xl border-2 border-slate-100">
                  <h3 className="text-xl font-bold text-slate-700 mb-4">Enter Your Full Name:</h3>
                  <input type="text" value={inputName} onChange={(e) => setInputName(e.target.value)} placeholder="Full Name..." className="w-full p-4 text-xl border-4 rounded-2xl border-slate-200 focus:border-red-600 outline-none transition mb-6 font-bold" />
                  <div className="p-4 bg-yellow-50 rounded-xl border border-yellow-100 flex gap-3"><Clock className="text-yellow-600 shrink-0" /><p className="text-xs text-yellow-800 leading-relaxed font-bold">You have 90 minutes for the entire test. Your progress is saved locally by name.</p></div>
                </div>
              </div>
              <button onClick={handleStart} className="w-full py-6 bg-red-600 text-white rounded-3xl text-2xl font-black hover:bg-red-700 transition flex items-center justify-center gap-3 shadow-lg">START TEST <ChevronRight size={30} /></button>
            </motion.div>
          )}
          {state.currentStep > 0 && <TestCarousel step={state.currentStep} onComplete={updateScore} onNext={nextStep} onFinalSubmit={handleFinalSubmit} completedSteps={state.completedSteps} scores={state.scores} />}
        </AnimatePresence>
      </main>
    </div>
  );
}
