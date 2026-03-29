import React, { useState, useEffect, useCallback } from 'react';

// --- STYLES & ANIMATIONS ---
const tailwindStyles = `
  /* FORCE FULL SCREEN - OVERRIDES VITE/REACT DEFAULT BOILERPLATE CSS */
  :root, html, body, #root {
    width: 100% !important;
    min-height: 100vh !important;
    margin: 0 !important;
    padding: 0 !important;
    max-width: none !important;
    overflow-x: hidden !important;
  }

  /* STRUCTURAL FALLBACKS (Ensures layout works even if Tailwind CDN is blocked locally) */
  .fixed { position: fixed; }
  .absolute { position: absolute; }
  .relative { position: relative; }
  .inset-0 { top: 0; right: 0; bottom: 0; left: 0; }
  .flex { display: flex; }
  .flex-col { flex-direction: column; }
  .items-center { align-items: center; }
  .justify-center { justify-content: center; }
  .w-full { width: 100%; }
  .h-full { height: 100%; }
  .max-w-5xl { max-width: 1024px; }
  .max-w-2xl { max-width: 672px; }
  .max-w-xl { max-width: 576px; }
  .max-w-lg { max-width: 512px; }
  .mx-auto { margin-left: auto; margin-right: auto; }
  .aspect-square { aspect-ratio: 1 / 1; }
  .overflow-hidden { overflow: hidden; }
  .z-50 { z-index: 50; }
  .z-10 { z-index: 10; }
  .text-center { text-align: center; }

  @keyframes float {
    0% { transform: translateY(100vh) scale(0.5) rotate(0deg); opacity: 0; }
    20% { opacity: 0.8; }
    100% { transform: translateY(-20vh) scale(1.2) rotate(360deg); opacity: 0; }
  }
  @keyframes sparkle {
    0%, 100% { opacity: 0; transform: scale(0.5); }
    50% { opacity: 1; transform: scale(1.2); }
  }
  @keyframes popIn {
    0% { transform: scale(0.8); opacity: 0; }
    70% { transform: scale(1.05); }
    100% { transform: scale(1); opacity: 1; }
  }
  @keyframes gentleBob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-10px); }
  }
  
  .animate-float { animation: float 7s linear infinite; }
  .animate-sparkle { animation: sparkle 2.5s ease-in-out infinite; }
  .animate-pop-in { animation: popIn 1.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
  .animate-bob { animation: gentleBob 4s ease-in-out infinite; }
  
  /* Cozy Wood & Sunlit Cafe Vibe */
  .bg-cafe {
    background-color: #e7cda8;
    background-image: 
      radial-gradient(circle at 50% -20%, rgba(255,252,230,0.8) 0%, rgba(255,255,255,0) 60%),
      radial-gradient(#d4af82 10%, transparent 11%), 
      radial-gradient(#d4af82 10%, transparent 11%);
    background-size: 100% 100%, 60px 60px, 60px 60px;
    background-position: 0 0, 0 0, 30px 30px;
    box-shadow: inset 0 0 100px rgba(139, 69, 19, 0.1);
  }
  
  .tile-shadow {
    box-shadow: 
      -3px 5px 8px rgba(92, 58, 33, 0.2), 
      inset -1px -2px 4px rgba(0,0,0,0.05),
      inset 1px 2px 4px rgba(255,255,255,0.8);
  }
`;

// --- AUDIO ENGINE (CRASH-PROOFED) ---
class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.error = false;
  }

  init() {
    if (!this.ctx && !this.error) {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          this.ctx = new AudioContextClass();
        } else {
          this.error = true;
        }
      } catch (e) {
        console.warn("Audio Context blocked or not supported:", e);
        this.error = true;
      }
    }
  }

  start() {
    try {
      this.init();
      if (this.error || !this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => { this.error = true; });
      }
      if (this.isPlaying || this.error) return;
      this.isPlaying = true;

      this.purrOsc = this.ctx.createOscillator();
      this.purrOsc.type = 'triangle'; 
      this.purrOsc.frequency.value = 35; 
      
      this.purrLfo = this.ctx.createOscillator();
      this.purrLfo.type = 'sine';
      this.purrLfo.frequency.value = 24; 
      
      this.purrGain = this.ctx.createGain();
      this.purrGain.gain.value = 0.03; 

      this.purrOsc.connect(this.purrGain);
      this.purrGain.connect(this.ctx.destination);

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.02;
      this.purrLfo.connect(lfoGain);
      lfoGain.connect(this.purrGain.gain);

      this.purrOsc.start();
      this.purrLfo.start();

      this.playMelodyLoop();
    } catch (e) {
      console.warn("Audio start failed:", e);
      this.error = true;
    }
  }

  playMelodyLoop() {
    if (!this.isPlaying || this.error) return;
    try {
      const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]; 
      const note = notes[Math.floor(Math.random() * notes.length)];
      this.playTone(note, 0.02, 4, 'sine');
      setTimeout(() => this.playMelodyLoop(), 3000 + Math.random() * 4000);
    } catch (error) {
      console.warn("Melody loop failed:", error);
      this.error = true;
    }
  }

  playTone(freq, vol, duration, type = 'sine') {
    if (this.error) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      
      gain.gain.setValueAtTime(0, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(vol, this.ctx.currentTime + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio tone failed:", e);
      this.error = true;
    }
  }

  playSelect() { this.playTone(523.25, 0.04, 0.2); }
  playMatch() { 
    this.playTone(659.25, 0.05, 0.15); 
    setTimeout(() => this.playTone(880.00, 0.05, 0.4), 150); 
  }
  playError() { this.playTone(220, 0.04, 0.25, 'triangle'); }
  
  stop() {
    this.isPlaying = false;
    if (this.error) return;
    try {
      if (this.purrOsc) { this.purrOsc.stop(); this.purrLfo.stop(); }
    } catch (error) {
      console.warn("Audio stop failed:", error);
    }
  }
}

const audio = new AmbientAudio();

// --- GAME LOGIC & CONSTANTS ---
// Highly reliable developer-friendly cat images using loremflickr to guarantee 14 distinct real photos
const CAT_DATA = Array.from({ length: 14 }).map((_, i) => ({
  id: i + 1,
  url: `https://loremflickr.com/200/200/cat?lock=${i + 1}`
}));

const BOARD_COLS = 6;
const BOARD_ROWS = 6;

// Logic for generating the 3D tile pyramid
const generateLayout = () => {
  let layout = [];
  let id = 0;
  for(let y=0; y<6; y++) {
    for(let x=0; x<6; x++) { layout.push({ id: id++, x, y, z: 0 }); }
  }
  for(let y=1; y<5; y++) {
    for(let x=1; x<5; x++) { layout.push({ id: id++, x, y, z: 1 }); }
  }
  for(let y=2; y<4; y++) {
    for(let x=2; x<4; x++) { layout.push({ id: id++, x, y, z: 2 }); }
  }
  return layout;
};

// --- COMPONENTS ---

const IntroScreen = ({ onStart }) => {
  const [fading, setFading] = useState(false);
  
  const [particleStyles] = useState(() => 
    Array.from({ length: 25 }).map(() => ({
      left: `${Math.random() * 100}%`,
      animationDelay: `${Math.random() * 7}s`,
      fontSize: `${Math.random() * 1.5 + 1}rem`,
      opacity: 0
    }))
  );

  const handleStart = () => {
    setFading(true);
    audio.start(); 
    setTimeout(onStart, 1500); 
  };

  return (
    <div className={`fixed inset-0 bg-pink-50/90 flex flex-col items-center justify-center overflow-hidden transition-opacity duration-1500 ${fading ? 'opacity-0' : 'opacity-100'}`} style={{ zIndex: 50, backgroundColor: '#fdf2f8', width: '100%', height: '100%', top: 0, left: 0 }}>
      {particleStyles.map((style, i) => (
        <div key={i} className="absolute text-pink-300 animate-float pointer-events-none"
             style={{ ...style, position: 'absolute' }}>
          {i % 4 === 0 ? '🐾' : i % 3 === 0 ? '✨' : '❤️'}
        </div>
      ))}

      <div className="relative z-10 flex flex-col items-center text-center p-8 bg-white/70 backdrop-blur-md rounded-3xl shadow-2xl border-4 border-pink-200/50 mx-4 animate-pop-in" style={{ maxWidth: '32rem', margin: '0 auto', backgroundColor: 'rgba(255,255,255,0.8)' }}>
        <div className="absolute -top-12 -left-8 text-6xl animate-sparkle" style={{animationDelay: '0s'}}>✨</div>
        <div className="absolute -bottom-8 -right-8 text-6xl animate-sparkle" style={{animationDelay: '1s'}}>✨</div>
        
        <div className="relative mb-6 p-2 bg-white rounded-2xl shadow-lg rotate-3 hover:rotate-0 transition-transform duration-500 animate-bob" style={{ width: '12rem', height: '12rem' }}>
          <img 
            src="https://cataas.com/cat/gif" 
            alt="Cute Cat Loop" 
            className="w-full h-full object-cover rounded-xl"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={(e) => { 
              e.target.onerror = null; 
              e.target.src = "https://placecats.com/neo/300/300"; // Bulletproof static fallback
            }} 
          />
          <div className="absolute -bottom-3 -right-3 text-3xl">💝</div>
        </div>

        <h1 className="text-4xl md:text-5xl font-serif font-bold text-pink-500 mb-6 drop-shadow-sm leading-tight" style={{ color: '#ec4899', margin: '1rem 0' }}>
          ✨ Happy Birthday Evian! 🎂
        </h1>
        
        <p className="text-xl md:text-2xl font-medium text-pink-400 mb-10 leading-relaxed font-serif italic" style={{ color: '#f472b6', margin: '1rem 0 2rem 0' }}>
          💖 With all my love, <br/> from your husband Vaibhav 💖
        </p>

        <button 
          onClick={handleStart}
          className="group relative px-8 py-4 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xl font-bold rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all active:scale-95 overflow-hidden"
          style={{ backgroundColor: '#f43f5e', color: 'white', padding: '1rem 2rem', borderRadius: '9999px', border: 'none', cursor: 'pointer', fontSize: '1.25rem' }}
        >
          <span className="relative z-10 flex items-center gap-2">
            Open Your Present 🎁
          </span>
        </button>
      </div>
    </div>
  );
};

const RelaxMode = ({ onExit }) => {
  const [gifUrl, setGifUrl] = useState(() => `https://cataas.com/cat/gif?timestamp=${Date.now()}`);
  const [loading, setLoading] = useState(true);

  const loadNewGif = () => {
    setLoading(true);
    setGifUrl(`https://cataas.com/cat/gif?timestamp=${Date.now()}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-pop-in" style={{ position: 'fixed', top: 0, bottom: 0, left: 0, right: 0, width: '100vw', height: '100vh', zIndex: 50, backgroundColor: 'rgba(0,0,0,0.85)' }}>
      <h2 className="text-3xl font-serif text-pink-300 mb-6 flex items-center gap-3" style={{ color: '#f9a8d4', marginBottom: '1.5rem' }}>
        <span>✨</span> Relax Mode <span>✨</span>
      </h2>
      
      <div className="relative w-full max-w-2xl aspect-video bg-amber-900/50 rounded-2xl overflow-hidden shadow-2xl border border-white/10 mb-8 flex items-center justify-center" style={{ maxWidth: '42rem', width: '100%', aspectRatio: '16/9', backgroundColor: 'rgba(60,20,5,0.5)', borderRadius: '1rem', marginBottom: '2rem' }}>
        {loading && <div className="absolute text-white animate-pulse" style={{ position: 'absolute', color: 'white' }}>Finding a cute cat... 🐾</div>}
        <img 
          src={gifUrl} 
          alt="Relaxing Cat" 
          className="w-full h-full object-contain"
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          onLoad={() => setLoading(false)}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = "https://placecats.com/300/300?random=" + Date.now(); // Bulletproof fallback
            setLoading(false);
          }}
        />
      </div>

      <div className="flex gap-4" style={{ display: 'flex', gap: '1rem' }}>
        <button 
          onClick={loadNewGif}
          className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-full font-medium transition-colors"
          style={{ padding: '0.75rem 1.5rem', backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: 'none', borderRadius: '9999px', cursor: 'pointer' }}
        >
          Next Cat Please 😻
        </button>
        <button 
          onClick={onExit}
          className="px-8 py-3 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-full font-bold shadow-lg hover:scale-105 transition-transform"
          style={{ padding: '0.75rem 2rem', backgroundColor: '#e11d48', color: 'white', border: 'none', borderRadius: '9999px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          Back to Game 🧶
        </button>
      </div>
    </div>
  );
};

// Main React App Logic
export default function App() {
  const [gameState, setGameState] = useState('intro'); 
  const [tiles, setTiles] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [matches, setMatches] = useState(0);

  // Preload images into the browser cache
  useEffect(() => {
    CAT_DATA.forEach(cat => {
      const img = new Image();
      img.src = cat.url;
    });
  }, []);

  const initGame = useCallback(() => {
    const layout = generateLayout();
    
    // Create pool of 56 types (4 of each image mapped object)
    let typePool = [];
    CAT_DATA.forEach(cat => {
      typePool.push(cat, cat, cat, cat);
    });
    
    // Shuffle pool
    for (let i = typePool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [typePool[i], typePool[j]] = [typePool[j], typePool[i]];
    }

    const initialTiles = layout.map((pos, index) => ({
      ...pos,
      type: typePool[index], // stores the {id, url, emoji} object
      state: 'idle'
    }));

    setTiles(initialTiles);
    setMatches(0);
    setSelectedId(null);
    setGameState('playing');
  }, []);

  // Inject Styles and Tailwind
  useEffect(() => {
    if (!document.getElementById('tailwind-cdn')) {
      const script = document.createElement('script');
      script.id = 'tailwind-cdn';
      script.src = 'https://cdn.tailwindcss.com';
      document.head.appendChild(script);
    }
    if (!document.getElementById('cat-mahjong-styles')) {
      const style = document.createElement('style');
      style.id = 'cat-mahjong-styles';
      style.innerHTML = tailwindStyles;
      document.head.appendChild(style);
    }
  }, []);

  // Mahjong Logic
  const checkIsFree = (target, currentTiles) => {
    if (target.state === 'matched') return false;
    const blockedTop = currentTiles.some(t => t.state !== 'matched' && t.z === target.z + 1 && t.x === target.x && t.y === target.y);
    if (blockedTop) return false;
    const blockedLeft = currentTiles.some(t => t.state !== 'matched' && t.z === target.z && t.y === target.y && t.x === target.x - 1);
    const blockedRight = currentTiles.some(t => t.state !== 'matched' && t.z === target.z && t.y === target.y && t.x === target.x + 1);
    return !(blockedLeft && blockedRight);
  };

  const handleTileClick = (clickedTile) => {
    if (clickedTile.state === 'matched' || !checkIsFree(clickedTile, tiles)) {
      audio.playError();
      return;
    }

    if (selectedId === null) {
      audio.playSelect();
      setSelectedId(clickedTile.id);
      setTiles(tiles.map(t => t.id === clickedTile.id ? { ...t, state: 'selected' } : t));
    } else if (selectedId === clickedTile.id) {
      audio.playSelect();
      setSelectedId(null);
      setTiles(tiles.map(t => t.id === clickedTile.id ? { ...t, state: 'idle' } : t));
    } else {
      const selectedTile = tiles.find(t => t.id === selectedId);
      
      if (selectedTile.type.id === clickedTile.type.id) {
        audio.playMatch();
        const newTiles = tiles.map(t => (t.id === clickedTile.id || t.id === selectedId) ? { ...t, state: 'matched' } : t);
        setTiles(newTiles);
        setSelectedId(null);
        setMatches(m => m + 1);

        if (matches + 1 === 28) {
          setTimeout(() => setGameState('won'), 1200);
        }
      } else {
        audio.playError();
        setTiles(tiles.map(t => t.id === selectedId ? { ...t, state: 'idle' } : t));
        setSelectedId(null);
      }
    }
  };

  const handleShuffle = () => {
    const activeTiles = tiles.filter(t => t.state !== 'matched');
    const types = activeTiles.map(t => t.type);
    
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    
    let index = 0;
    setTiles(tiles.map(t => {
      if (t.state !== 'matched') {
        return { ...t, type: types[index++], state: 'idle' };
      }
      return t;
    }));
    setSelectedId(null);
    audio.playSelect();
  };

  const getAvailableMoves = () => {
    if (!tiles.length) return 1;
    const freeTiles = tiles.filter(t => t.state !== 'matched' && checkIsFree(t, tiles));
    let possiblePairs = 0;
    const types = {};
    freeTiles.forEach(t => { types[t.type.id] = (types[t.type.id] || 0) + 1; });
    Object.values(types).forEach(count => { if (count >= 2) possiblePairs++; });
    return possiblePairs;
  };

  const movesAvailable = getAvailableMoves();

  return (
    <div className="min-h-screen bg-cafe flex flex-col items-center justify-center font-sans text-amber-900 overflow-x-hidden selection:bg-pink-200" style={{ minHeight: '100vh', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#e7cda8', margin: 0, padding: 0 }}>
      
      {gameState === 'intro' && <IntroScreen onStart={initGame} />}
      
      {gameState === 'relax' && <RelaxMode onExit={initGame} />}

      {(gameState === 'playing' || gameState === 'won') && (
        <div className="w-full max-w-5xl px-4 py-8 flex flex-col items-center animate-pop-in" style={{ width: '100%', maxWidth: '1024px', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1rem' }}>
          
          {/* Header Board */}
          <div className="bg-white/90 backdrop-blur-md px-8 py-5 rounded-3xl shadow-xl border-2 border-amber-100/50 mb-10 w-full max-w-xl flex flex-col items-center justify-center gap-3 relative overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.9)', padding: '1.25rem 2rem', borderRadius: '1.5rem', marginBottom: '2.5rem', maxWidth: '36rem', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h2 className="text-3xl font-serif font-bold text-amber-800 flex items-center gap-3" style={{ fontSize: '1.875rem', fontWeight: 'bold', color: '#92400e', margin: 0 }}>
              ☕ Evian's Cat Café 🐾
            </h2>
            <div className="flex justify-between items-center w-full mt-2 text-amber-900/80 font-semibold text-lg" style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: '0.5rem', fontWeight: 'bold' }}>
              <span>Matches: <span className="text-pink-500 font-bold ml-1" style={{ color: '#ec4899' }}>{matches} / 28</span></span>
              {gameState === 'playing' && (
                <button 
                  onClick={handleShuffle}
                  className="bg-gradient-to-r from-amber-200 to-amber-300 hover:from-amber-300 hover:to-amber-400 px-5 py-2 rounded-full text-sm font-bold shadow-md transition-all active:scale-95 text-amber-900"
                  style={{ backgroundColor: '#fcd34d', padding: '0.5rem 1.25rem', borderRadius: '9999px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Shuffle Board 🎲
                </button>
              )}
            </div>
            {movesAvailable === 0 && matches < 28 && gameState === 'playing' && (
               <div className="text-red-500 text-sm font-bold animate-pulse mt-1 bg-red-50 px-3 py-1 rounded-full" style={{ color: '#ef4444', fontWeight: 'bold' }}>
                 No moves left! Click shuffle to rearrange.
               </div>
            )}
          </div>

          {/* Game Board container - Force layout logic inline so it NEVER breaks */}
          <div className="w-full max-w-[95vw] sm:max-w-md md:max-w-2xl aspect-square select-none mx-auto bg-amber-900/5 rounded-[2rem] md:rounded-[3rem] p-2 sm:p-4 border border-white/40 shadow-2xl backdrop-blur-sm" style={{ width: '100%', maxWidth: '672px', aspectRatio: '1/1', position: 'relative', margin: '0 auto' }}>
            <div className="relative w-full h-full" style={{ position: 'relative', width: '100%', height: '100%' }}>
              {tiles.map(tile => {
                if (tile.state === 'matched') return null;
                
                const isFree = checkIsFree(tile, tiles);
                const isSelected = tile.state === 'selected';
                
                const pctX = (tile.x / BOARD_COLS) * 100;
                const pctY = (tile.y / BOARD_ROWS) * 100;
                const pctW = (1 / BOARD_COLS) * 100;
                const pctH = (1 / BOARD_ROWS) * 100;

                return (
                  <div
                    key={tile.id}
                    onClick={() => handleTileClick(tile)}
                    className={`tile-shadow overflow-hidden
                      ${isFree ? 'cursor-pointer hover:brightness-110' : 'cursor-not-allowed brightness-75 contrast-75'}
                    `}
                    style={{
                      position: 'absolute', 
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px',
                      borderRadius: '12px',
                      left: `${pctX}%`,
                      top: `${pctY}%`,
                      width: `${pctW}%`,
                      height: `${pctH}%`,
                      zIndex: tile.z * 10 + (isSelected ? 50 : 0),
                      transform: isSelected ? 'scale(1.1) translateY(-10px)' : `translate(${tile.z * -3}px, ${tile.z * -3}px)`,
                      transition: 'all 0.3s ease-out',
                      backgroundColor: isSelected ? '#fbcfe8' : '#fffaf0',
                      boxShadow: isSelected ? '0 0 0 4px rgba(244, 114, 182, 0.5), 0 20px 25px -5px rgba(0, 0, 0, 0.1)' : undefined
                    }}
                  >
                    {/* Inner image container */}
                    <div className="w-full h-full rounded sm:rounded-lg overflow-hidden bg-amber-50 relative group flex items-center justify-center text-4xl shadow-inner" style={{ width: '100%', height: '100%', position: 'relative', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fffbeb' }}>
                      {/* Actual Cat Image */}
                      <img 
                        src={tile.type.url} 
                        alt="Cat" 
                        className={`absolute inset-0 z-10 w-full h-full object-cover transition-transform duration-500 pointer-events-none ${isFree ? 'group-hover:scale-110' : ''}`}
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 10 }}
                        draggable="false"
                      />
                    </div>
                  </div>
                );
              })}

              {/* Win Overlay */}
              {gameState === 'won' && (
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/80 backdrop-blur-md rounded-2xl md:rounded-[2.5rem] animate-pop-in border-4 border-pink-200/50 shadow-2xl" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.9)', zIndex: 100, borderRadius: '2rem' }}>
                  <div className="text-5xl md:text-7xl mb-6 animate-float text-center" style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>😻🎉💖</div>
                  <h2 className="text-3xl md:text-5xl font-serif font-bold text-pink-500 mb-4 text-center" style={{ color: '#ec4899', fontSize: '2.5rem', margin: 0 }}>
                    You Won!
                  </h2>
                  <p className="text-lg md:text-xl text-amber-800 mb-10 text-center px-6 font-medium leading-relaxed" style={{ color: '#92400e', marginBottom: '2rem', textAlign: 'center' }}>
                    Happy Birthday again, Evian!<br/> <span className="text-amber-600/80 text-base md:text-lg">Hope this little game made you smile.</span>
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4" style={{ display: 'flex', gap: '1rem' }}>
                    <button 
                      onClick={() => setGameState('relax')}
                      className="px-6 py-3 md:px-8 md:py-4 bg-gradient-to-r from-purple-400 to-indigo-400 text-white text-base md:text-lg font-bold rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all active:scale-95 flex items-center gap-2 justify-center"
                      style={{ padding: '1rem 2rem', backgroundColor: '#a78bfa', color: 'white', border: 'none', borderRadius: '9999px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      Enter Relax Mode 🍿
                    </button>
                    <button 
                      onClick={initGame}
                      className="px-6 py-3 md:px-8 md:py-4 bg-gradient-to-r from-amber-400 to-orange-400 text-white text-base md:text-lg font-bold rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all active:scale-95 flex items-center gap-2 justify-center"
                      style={{ padding: '1rem 2rem', backgroundColor: '#fbbf24', color: 'white', border: 'none', borderRadius: '9999px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      Play Again 🧶
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div className="mt-8 text-amber-800/60 text-sm font-semibold flex items-center gap-3 bg-white/40 px-6 py-2 rounded-full backdrop-blur-sm" style={{ marginTop: '2rem' }}>
            <span>🐾</span> Find pairs of matching cats to clear the board <span>🐾</span>
          </div>
        </div>
      )}
    </div>
  );
}