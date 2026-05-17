import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  CheckCircle2, 
  ChevronRight, 
  AlertCircle, 
  Mic, 
  Square,
  Send
} from 'lucide-react';

interface SectionProps {
  onComplete: (score: number) => void;
  onNext: () => void;
  isLocked: boolean;
  onSubmit?: () => void;
}

// --- LISTENING PART 1 ---
export const ListeningPart1: React.FC<SectionProps> = ({ onComplete, onNext, isLocked }) => {
  const [playsLeft, setPlaysLeft] = useState({ example: 2, part1: 4 });
  const [isPlaying, setIsPlaying] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [lines, setLines] = useState<any[]>([]);
  const [draggingLine, setDraggingLine] = useState<number | null>(null);
  const [score, setScore] = useState<number | null>(null);

  const baseTargets = [
    { id: 0, label: 'Alex', targetX: 370, targetY: 50 },
    { id: 1, label: 'Sue', targetX: 600, targetY: 50 },
    { id: 2, label: 'Bill', targetX: 800, targetY: 50 },
    { id: 3, label: 'May', targetX: 500, targetY: 920 },
    { id: 4, label: 'Pat', targetX: 780, targetY: 920 }
  ];

  const actualTargets = [
    { id: 0, x: 600, y: 560 },
    { id: 1, x: 240, y: 180 },
    { id: 2, x: 810, y: 450 },
    { id: 3, x: 400, y: 580 },
    { id: 4, x: 870, y: 150 }
  ];

  useEffect(() => {
    initLines();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const initLines = () => {
    setLines(baseTargets.map(l => ({
      ...l,
      endX: l.targetX + 20,
      endY: l.targetY,
      currentStatus: 'neutral'
    })));
  };

  const handleResize = () => {
    if (canvasRef.current && imageRef.current) {
        canvasRef.current.width = imageRef.current.clientWidth;
        canvasRef.current.height = imageRef.current.clientHeight;
        draw();
    }
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = canvas.width / 1000;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    lines.forEach((line, idx) => {
        let color = draggingLine === idx ? '#f39c12' : '#3498db';
        if (isLocked) {
            color = line.currentStatus === 'correct' ? '#2ecc71' : '#e31e24';
        }

        ctx.beginPath();
        ctx.moveTo(line.targetX * scale, line.targetY * scale);
        ctx.lineTo(line.endX, line.endY);
        ctx.strokeStyle = color;
        ctx.lineWidth = 4 * scale;
        ctx.setLineDash([5 * scale, 5 * scale]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(line.endX, line.endY, 10 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2 * scale;
        ctx.stroke();
    });
  };

  useEffect(() => {
    draw();
  }, [lines, draggingLine, isLocked]);

  const handleStart = (e: any) => {
    if (isLocked) return;
    const pos = getPos(e);
    const scale = (canvasRef.current?.width || 1000) / 1000;
    const idx = lines.findIndex(l => Math.hypot(l.endX - pos.x, l.endY - pos.y) < 35 * scale);
    if (idx !== -1) setDraggingLine(idx);
  };

  const handleMove = (e: any) => {
    if (draggingLine === null) return;
    const pos = getPos(e);
    setLines(prev => {
        const next = [...prev];
        next[draggingLine].endX = pos.x;
        next[draggingLine].endY = pos.y;
        return next;
    });
  };

  const handleEnd = () => {
    if (draggingLine === null) return;
    setDraggingLine(null);
  };

  const getPos = (e: any) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const playAudio = (src: string, key: 'example' | 'part1') => {
    if (playsLeft[key] <= 0) return;
    if (audioRef.current) audioRef.current.pause();
    audioRef.current = new Audio(src);
    audioRef.current.play();
    setIsPlaying(key);
    setPlaysLeft(prev => ({ ...prev, [key]: prev[key] - 1 }));
    audioRef.current.onended = () => setIsPlaying(null);
  };

  const checkResults = () => {
    if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
    }
    setIsPlaying(null);

    const scale = (canvasRef.current?.width || 1000) / 1000;
    let correctCount = 0;
    const evaluatedLines = lines.map(line => {
        const target = actualTargets.find(t => t.id === line.id)!;
        const dist = Math.hypot(line.endX - (target.x * scale), line.endY - (target.y * scale));
        const correct = dist < 25;
        if (correct) correctCount++;
        return { ...line, currentStatus: correct ? 'correct' : 'wrong' };
    });
    setLines(evaluatedLines);
    setScore(correctCount);
    onComplete((correctCount / 5) * 100);
  };

  return (
    <div className="bg-white p-8 rounded-[40px] shadow-xl border-t-8 border-blue-500">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tighter">LISTENING PART 1</h2>
          <p className="italic text-slate-500 font-bold">Match the names with the objects. 2 plays allowed.</p>
        </div>
        <div className="flex gap-4">
            <button disabled={isLocked || playsLeft.example <= 0 || isPlaying === 'example'} onClick={() => playAudio('https://res.cloudinary.com/dslu7arqa/video/upload/v1778959776/01_INTRO_EXPLANATION_qrgyzj.mp3', 'example')} className={`w-14 h-14 rounded-full flex items-center justify-center transition shadow-lg ${isLocked || playsLeft.example <= 0 ? 'bg-slate-200 cursor-not-allowed' : 'bg-orange-500 text-white hover:scale-110'}`}>{isPlaying === 'example' ? '...' : <Play />}</button>
            <button disabled={isLocked || playsLeft.part1 <= 0 || isPlaying === 'part1'} onClick={() => playAudio('https://res.cloudinary.com/dslu7arqa/video/upload/v1778959779/02_PART_I_zphkp1.mp3', 'part1')} className={`w-14 h-14 rounded-full flex items-center justify-center transition shadow-lg ${isLocked || playsLeft.part1 <= 0 ? 'bg-slate-200 cursor-not-allowed' : 'bg-blue-600 text-white hover:scale-110'}`}>{isPlaying === 'part1' ? '...' : <Play />}</button>
        </div>
      </div>
      <div className="relative bg-slate-50 rounded-3xl overflow-hidden border-4 border-slate-100 mb-8 cursor-crosshair">
        <img ref={imageRef} src="https://res.cloudinary.com/dslu7arqa/image/upload/v1778384117/image_ghibli_jdjyvh.png" className="w-full select-none" onLoad={handleResize} draggable={false} />
        <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full z-10 touch-none" onMouseDown={handleStart} onMouseMove={handleMove} onMouseUp={handleEnd} onTouchStart={handleStart} onTouchMove={handleMove} onTouchEnd={handleEnd} />
      </div>
      <div className="flex flex-col items-center">
        {score !== null && <div className="text-2xl font-black text-blue-700 mb-4 bg-blue-50 px-8 py-2 rounded-full border-2 border-blue-100">SCORE: {score} / 5</div>}
        {!isLocked ? <button onClick={checkResults} className="px-16 py-5 bg-green-500 text-white text-xl font-black rounded-3xl shadow-xl hover:bg-green-600 transition">CHECK MY WORK</button> : <button onClick={onNext} className="px-16 py-5 bg-blue-700 text-white text-xl font-black rounded-3xl shadow-xl hover:bg-blue-800 transition flex items-center gap-3">NEXT EXERCISE <ChevronRight size={24} /></button>}
      </div>
    </div>
  );
};

// --- LISTENING PART 2 ---
export const ListeningPart2: React.FC<SectionProps> = ({ onComplete, onNext, isLocked }) => {
  const [answers, setAnswers] = useState({ q1: '', q2: '', q3: '', q4: '', q5: '' });
  const [feedback, setFeedback] = useState<any>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const correctOnes = { q1: 'white', q2: 'grey', q3: '5', q4: 'lorry', q5: '4' };

  const playAudio = (src: string) => { if (audioRef.current) audioRef.current.pause(); audioRef.current = new Audio(src); audioRef.current.play(); };

  const handleCheck = () => {
    if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
    }
    let scoreCount = 0;
    const newFeedback: any = {};
    Object.keys(correctOnes).forEach((key) => {
        const isCorrect = answers[key as keyof typeof answers].toLowerCase().trim() === correctOnes[key as keyof typeof correctOnes];
        if (isCorrect) scoreCount++;
        newFeedback[key] = isCorrect ? 'correct' : 'wrong';
    });
    setFeedback(newFeedback);
    onComplete((scoreCount / 5) * 100);
  };

  return (
    <div className="bg-white p-8 rounded-[40px] shadow-xl border-t-8 border-orange-500">
      <div className="flex justify-between items-start mb-8">
        <div><h2 className="text-3xl font-black text-slate-800 tracking-tighter uppercase">Listening Part 2</h2><p className="italic text-slate-500 font-bold">Write a name or a number.</p></div>
        <button disabled={isLocked} onClick={() => playAudio('https://res.cloudinary.com/dslu7arqa/video/upload/v1778959778/04_part_II_vwzbwa.mp3')} className={`w-12 h-12 rounded-full flex items-center justify-center transition ${isLocked ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}><Play /></button>
      </div>
      <div className="grid md:grid-cols-2 gap-10">
        <div className="bg-slate-100 rounded-3xl p-6 flex flex-col items-center justify-center"><img src="https://res.cloudinary.com/dslu7arqa/image/upload/v1778420781/02_listening_d0rzij.png" className="rounded-xl shadow-lg" alt="Test Scene" /></div>
        <div className="space-y-6">
            {[ { id: 'q1', text: "1. English teacher's name? Mr." }, { id: 'q2', text: "2. Name of Sam's dog?" }, { id: 'q3', text: "3. How many cats has Sam got?" }, { id: 'q4', text: "4. Favourite cat's name?" }, { id: 'q5', text: "5. How old is the cat?" } ].map((q) => (
                <div key={q.id} className="flex flex-col gap-2">
                    <label className="font-bold text-slate-700">{q.text}</label>
                    <div className="flex items-center gap-3 relative">
                        <input type="text" disabled={isLocked} value={answers[q.id as keyof typeof answers]} onChange={(e) => setAnswers({...answers, [q.id]: e.target.value})} className={`flex-1 p-3 border-b-4 bg-slate-50 font-black text-xl outline-none transition ${feedback[q.id] === 'correct' ? 'border-green-500 text-green-700' : feedback[q.id] === 'wrong' ? 'border-red-500 text-red-700' : 'border-slate-300 focus:border-blue-600'}`} />
                        {feedback[q.id] && <div className={`absolute -right-8 ${feedback[q.id] === 'correct' ? 'text-green-500' : 'text-red-500'}`}>{feedback[q.id] === 'correct' ? <CheckCircle2 /> : <AlertCircle />}</div>}
                    </div>
                </div>
            ))}
        </div>
      </div>
      <div className="mt-12 flex justify-center">{!isLocked ? <button onClick={handleCheck} className="px-16 py-5 bg-green-500 text-white text-xl font-black rounded-3xl shadow-xl hover:bg-green-600">CHECK ANSWERS</button> : <button onClick={onNext} className="px-16 py-5 bg-blue-700 text-white text-xl font-black rounded-3xl shadow-xl flex items-center gap-3 transition">NEXT <ChevronRight /></button>}</div>
    </div>
  );
};

// --- LISTENING PART 3 ---
export const ListeningPart3: React.FC<SectionProps> = ({ onComplete, onNext, isLocked }) => {
  const [selected, setSelected] = useState<any>({});
  const [feedback, setFeedback] = useState<any>({});
  const correctOnes: any = { q1: 'B', q2: 'C', q3: 'A', q4: 'B', q5: 'C' };

  const handleCheck = () => {
    let score = 0; const newFeedback: any = {};
    Object.keys(correctOnes).forEach(q => { const correct = selected[q] === correctOnes[q]; if (correct) score++; newFeedback[q] = correct ? 'correct' : 'wrong'; });
    setFeedback(newFeedback); onComplete((score/5) * 100);
  }

  const items = [
    { id: 'q1', title: '1. Which boy is Bill?', img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778423723/01_dnkzmu.png' },
    { id: 'q2', title: "2. Which is Ben's house?", img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778423727/02_dsad8c.png' },
    { id: 'q3', title: "3. What is Jill's favourite fruit?", img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778423729/03_lr26yk.png' },
    { id: 'q4', title: "4. What's Ann's dad wearing?", img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778423728/04_fmoivc.png' },
    { id: 'q5', title: '5. Which is Pat\'s garden?', img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778423727/05_g6v4qy.png' },
  ];

  return (
    <div className="bg-white p-8 rounded-[40px] shadow-xl border-t-8 border-yellow-500">
        <h2 className="text-3xl font-black text-slate-800 mb-8 uppercase tracking-tight">Listening Part 3</h2>
        <div className="space-y-12">
            {items.map((item) => (
                <div key={item.id} className="bg-slate-50 p-6 rounded-[30px] border-2 border-slate-100">
                    <h3 className="text-xl font-black text-slate-700 mb-4">{item.title}</h3>
                    <div className="grid md:grid-cols-2 gap-8 items-center">
                        <div className="bg-white p-2 rounded-2xl shadow-md"><img src={item.img} className="w-full rounded-xl" alt="Options" /></div>
                        <div className="flex gap-4">
                            {['A', 'B', 'C'].map(opt => (<button key={opt} disabled={isLocked} onClick={() => setSelected({...selected, [item.id]: opt})} className={`w-16 h-16 rounded-2xl text-2xl font-black flex items-center justify-center transition-all ${selected[item.id] === opt ? 'bg-blue-600 text-white scale-110 shadow-lg' : 'bg-white border-4 border-slate-200 text-slate-400'}`}>{opt}</button>))}
                        </div>
                    </div>
                </div>
            ))}
        </div>
        <div className="mt-12 flex justify-center">{!isLocked ? <button onClick={handleCheck} className="px-16 py-5 bg-green-500 text-white text-xl font-black rounded-3xl shadow-xl">CHECK ANSWERS</button> : <button onClick={onNext} className="px-16 py-5 bg-blue-700 text-white text-xl font-black rounded-3xl flex items-center gap-3">VOCABULARY NEXT <ChevronRight /></button>}</div>
    </div>
  )
}

// --- VOCABULARY ---
export const VocabularyPart: React.FC<SectionProps> = ({ onComplete, onNext, isLocked }) => {
  const [selected, setSelected] = useState<any>({});
  const [feedback, setFeedback] = useState<any>({});
  const questions = [
    { id: 'v1', img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778938744/helicopter_lczijc.jpg', text: '1 This is a plane.', ans: false },
    { id: 'v2', img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778938743/a_hand_kb9daj.jpg', text: '2 This is a hand.', ans: true },
    { id: 'v3', img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778938743/rulers_tkspvz.jpg', text: '3 These are rulers.', ans: true },
    { id: 'v4', img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778938743/jellyfish_rva7sz.jpg', text: '4 This is a jellyfish.', ans: true },
    { id: 'v5', img: 'https://res.cloudinary.com/dslu7arqa/image/upload/v1778938743/kites_okrm1x.jpg', text: '5 These are balloons.', ans: false }
  ];

  const handleCheck = () => {
    let score = 0; const newFeedback: any = {};
    questions.forEach(q => { const correct = selected[q.id] === q.ans; if (correct) score++; newFeedback[q.id] = correct ? 'correct' : 'wrong'; });
    setFeedback(newFeedback); onComplete((score / 5) * 100);
  };

  return (
    <div className="bg-white p-8 rounded-[40px] shadow-xl border-t-8 border-pink-500">
      <h2 className="text-3xl font-black text-slate-800 mb-8 uppercase">Vocabulary</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {questions.map((q) => (
          <div key={q.id} className={`p-4 bg-slate-50 rounded-3xl border-4 ${feedback[q.id] === 'correct' ? 'border-green-300' : feedback[q.id] === 'wrong' ? 'border-red-300' : 'border-slate-100'}`}>
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm mb-4"><img src={q.img} className="w-full h-48 object-cover" alt="Vocab" /></div>
            <p className="font-bold text-slate-700 mb-4">{q.text}</p>
            <div className="flex gap-4">
              <button disabled={isLocked} onClick={() => setSelected({...selected, [q.id]: true})} className={`flex-1 py-3 rounded-xl text-3xl transition ${selected[q.id] === true ? 'bg-green-500 text-white' : 'bg-white border-2 border-slate-200'}`}>✔</button>
              <button disabled={isLocked} onClick={() => setSelected({...selected, [q.id]: false})} className={`flex-1 py-3 rounded-xl text-3xl transition ${selected[q.id] === false ? 'bg-red-500 text-white' : 'bg-white border-2 border-slate-200'}`}>✘</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-12 flex justify-center">{!isLocked ? <button onClick={handleCheck} className="px-16 py-5 bg-green-500 text-white text-xl font-black rounded-3xl shadow-xl hover:bg-green-600">CHECK ANSWERS</button> : <button onClick={onNext} className="px-16 py-5 bg-blue-700 text-white text-xl font-black rounded-3xl shadow-xl flex items-center gap-3">READING NEXT <ChevronRight /></button>}</div>
    </div>
  );
};

// --- READING ---
export const ReadingPart: React.FC<SectionProps> = ({ onComplete, onNext, isLocked }) => {
  const [selected, setSelected] = useState<any>({});
  const [feedback, setFeedback] = useState<any>({});
  const questions = [
    { q: "Leo and Mia are at the beach.", a: false }, { q: "Barnaby is a big dog.", a: true }, { q: "The sit under a green tree.", a: true }, { q: "Barnaby finds a red door.", a: false }, { q: "Flowers can sing.", a: true }, { q: "The pond is purple.", a: true }, { q: "Fish wear tini shoes.", a: false }, { q: "Frog speaks to them.", a: true }, { q: "They drink juice.", a: false }, { q: "They eat cookies.", a: true }
  ];

  const handleCheck = () => {
    let score = 0; const newFeedback: any = {};
    questions.forEach((q, i) => { const correct = selected[i] === q.a; if (correct) score++; newFeedback[i] = correct ? 'correct' : 'wrong'; });
    setFeedback(newFeedback); onComplete((score / 10) * 100);
  };

  return (
    <div className="bg-white p-8 rounded-[40px] shadow-xl border-t-8 border-green-500">
      <h2 className="text-3xl font-black text-slate-800 mb-8 uppercase text-center underline decoration-green-300">The Magic Garden</h2>
      <div className="grid md:grid-cols-3 gap-6 mb-10"><img src="https://res.cloudinary.com/dslu7arqa/image/upload/v1778938118/the_magic_garden_01_iykft6.jpg" className="rounded-2xl border-4" alt="Scene 1" /><img src="https://res.cloudinary.com/dslu7arqa/image/upload/v1778938118/the_magic_garden_02_f2msnb.jpg" className="rounded-2xl border-4" alt="Scene 2" /><img src="https://res.cloudinary.com/dslu7arqa/image/upload/v1778938118/the_magic_garden_03_bwjyup.jpg" className="rounded-2xl border-4" alt="Scene 3" /></div>
      <div className="space-y-4 max-w-3xl mx-auto">
        {questions.map((q, i) => (
          <div key={i} className={`flex items-center justify-between p-4 bg-slate-50 rounded-2xl border-2 ${feedback[i] === 'correct' ? 'border-green-300' : feedback[i] === 'wrong' ? 'border-red-300' : 'border-slate-100'}`}>
            <p className="font-bold text-slate-700 flex-1">{i + 1}. {q.q}</p>
            <div className="flex gap-2">
              <button disabled={isLocked} onClick={() => setSelected({...selected, [i]: true})} className={`px-6 py-2 rounded-xl font-bold transition ${selected[i] === true ? 'bg-blue-600 text-white' : 'bg-white border-2'}`}>True</button>
              <button disabled={isLocked} onClick={() => setSelected({...selected, [i]: false})} className={`px-6 py-2 rounded-xl font-bold transition ${selected[i] === false ? 'bg-red-600 text-white' : 'bg-white border-2'}`}>False</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-12 flex justify-center">{!isLocked ? <button onClick={handleCheck} className="px-16 py-5 bg-green-500 text-white text-xl font-black rounded-3xl shadow-xl hover:bg-green-600">CHECK ANSWERS</button> : <button onClick={onNext} className="px-16 py-5 bg-blue-700 text-white text-xl font-black rounded-3xl shadow-xl flex items-center gap-3 transition">WRITING NEXT <ChevronRight /></button>}</div>
    </div>
  );
};

// --- WRITING ---
export const WritingPart: React.FC<SectionProps> = ({ onComplete, onNext, isLocked }) => {
  const [ans, setAns] = useState<any>({});
  const [feedback, setFeedback] = useState<any>({});
  const correct = { ans1: "legs", ans2: "ears", ans3: "vegetables", ans4: "water", ans5: "garden" };

  const handleCheck = () => {
    let score = 0; const newFeedback: any = {};
    Object.keys(correct).forEach(key => { const isCorrect = ans[key]?.toLowerCase().trim() === correct[key as keyof typeof correct]; if (isCorrect) score++; newFeedback[key] = isCorrect ? 'correct' : 'wrong'; });
    setFeedback(newFeedback); onComplete((score / 5) * 100);
  };

  return (
    <div className="bg-white p-8 rounded-[40px] shadow-xl border-t-8 border-slate-900">
      <h2 className="text-3xl font-black text-slate-800 mb-8 uppercase text-center underline decoration-slate-200">Part 4 Rabbit Story</h2>
      <div className="flex justify-center mb-10"><img src="https://res.cloudinary.com/dslu7arqa/image/upload/v1778939529/rabbit_ddlvka.jpg" className="max-w-xs rounded-3xl shadow-md border-slate-50 border-8" alt="Rabbit Story" /></div>
      <div className="bg-slate-50 p-10 rounded-[40px] text-2xl font-medium leading-loose text-slate-800 font-serif max-w-4xl mx-auto shadow-inner mb-10">
        Bill the rabbit sits in his house. Got 4 <input disabled={isLocked} value={ans.ans1 || ''} onChange={(e) => setAns({...ans, ans1: e.target.value})} className={`w-32 mx-2 border-b-4 bg-transparent outline-none text-center ${feedback.ans1 === 'correct' ? 'border-green-500' : feedback.ans1 === 'wrong' ? 'border-red-500' : 'border-slate-400'}`} /> (1), 2 long <input disabled={isLocked} value={ans.ans2 || ''} onChange={(e) => setAns({...ans, ans2: e.target.value})} className={`w-32 mx-2 border-b-4 bg-transparent outline-none text-center ${feedback.ans2 === 'correct' ? 'border-green-500' : feedback.ans2 === 'wrong' ? 'border-red-500' : 'border-slate-400'}`} /> (2). I like <input disabled={isLocked} value={ans.ans3 || ''} onChange={(e) => setAns({...ans, ans3: e.target.value})} className={`w-40 mx-2 border-b-4 bg-transparent outline-none text-center ${feedback.ans3 === 'correct' ? 'border-green-500' : feedback.ans3 === 'wrong' ? 'border-red-500' : 'border-slate-400'}`} /> (3). I drink <input disabled={isLocked} value={ans.ans4 || ''} onChange={(e) => setAns({...ans, ans4: e.target.value})} className={`w-32 mx-2 border-b-4 bg-transparent outline-none text-center ${feedback.ans4 === 'correct' ? 'border-green-500' : feedback.ans4 === 'wrong' ? 'border-red-500' : 'border-slate-400'}`} /> (4). Play in the <input disabled={isLocked} value={ans.ans5 || ''} onChange={(e) => setAns({...ans, ans5: e.target.value})} className={`w-40 mx-2 border-b-4 bg-transparent outline-none text-center ${feedback.ans5 === 'correct' ? 'border-green-500' : feedback.ans5 === 'wrong' ? 'border-red-500' : 'border-slate-400'}`} /> (5).
      </div>
      <div className="flex justify-center">{!isLocked ? <button onClick={handleCheck} className="px-16 py-5 bg-black text-white text-xl font-black rounded-3xl shadow-xl">CHECK ANSWERS</button> : <button onClick={onNext} className="px-16 py-5 bg-blue-700 text-white text-xl font-black rounded-3xl flex items-center gap-3 transition">SPEAKING NEXT <ChevronRight /></button>}</div>
    </div>
  );
};

// --- SPEAKING ---
export const SpeakingPart: React.FC<SectionProps> = ({ onComplete, onSubmit, isLocked }) => {
  const [recording, setRecording] = useState<number | null>(null);
  const [transcripts, setTranscripts] = useState<any>({});
  const recorderRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);

  const startRec = (id: number) => {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      const rec = new MediaRecorder(stream); recorderRef.current = rec; rec.start(); setRecording(id);
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SR) {
        const sr = new SR(); sr.lang = 'en-US'; sr.continuous = true; sr.interimResults = true;
        sr.onresult = (e: any) => { let t = ""; for (let i = e.resultIndex; i < e.results.length; ++i) t += e.results[i][0].transcript; setTranscripts((p: any) => ({ ...p, [id]: t })); };
        recognitionRef.current = sr; sr.start();
      }
    });
  };

  const stopRec = () => { if (recorderRef.current) { recorderRef.current.stop(); recorderRef.current.stream.getTracks().forEach((t:any) => t.stop()); } if (recognitionRef.current) recognitionRef.current.stop(); setRecording(null); };

  const handleFinish = () => { 
    if (recording !== null) {
        stopRec();
    }
    onComplete(85); 
  };

  return (
    <div className="bg-white p-8 rounded-[40px] shadow-xl border-t-8 border-red-500 text-center">
      <h2 className="text-3xl font-black text-slate-800 mb-8 uppercase tracking-tighter">Speaking Performance Lab 🗣️</h2>
      <div className="space-y-8 max-w-2xl mx-auto">
        {[ { id: 1, txt: '1. My name is... and I am... years old' }, { id: 2, txt: '2. My favorite color is... and animal is...' }, { id: 3, txt: '3. My favorite hobby is...' } ].map(q => (
            <div key={q.id} className="p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 flex flex-col items-center">
                <p className="text-xl font-bold text-slate-700 mb-6 font-comic">{q.txt}</p>
                <button disabled={isLocked} onClick={() => recording === q.id ? stopRec() : startRec(q.id)} className={`w-20 h-20 rounded-full flex items-center justify-center transition shadow-lg ${recording === q.id ? 'bg-red-500 animate-pulse text-white' : 'bg-white border-4'}`}>{recording === q.id ? <Square size={30} fill="white" /> : <Mic size={30} />}</button>
                <div className="mt-4 w-full bg-white p-4 rounded-2xl border-2 border-dashed min-h-[80px] italic text-slate-500 leading-relaxed">{transcripts[q.id] || "Waiting for your voice..."}</div>
            </div>
        ))}
      </div>
      <div className="mt-12 flex flex-col items-center gap-6">
        {!isLocked ? <button onClick={handleFinish} className="px-16 py-5 bg-red-600 text-white text-xl font-black rounded-3xl shadow-xl transition hover:scale-105 uppercase tracking-widest">Lock Speaking Score</button> : <button onClick={onSubmit} className="px-16 py-6 bg-slate-900 text-white text-2xl font-black rounded-[35px] flex items-center gap-4 w-full justify-center shadow-2xl transition hover:bg-black uppercase tracking-tighter animate-in zoom-in-95">SUBMIT FINAL RESULTS <Send size={30}/></button>}
      </div>
    </div>
  );
};
