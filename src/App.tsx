import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Gamepad2, Trophy, Volume2, VolumeX, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types & Constants ---
type Point = { x: number; y: number };
const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 3;
const MIN_SPEED = 60;

const TRACKS = [
  {
    id: 1,
    title: 'Neon Dreams',
    artist: 'AI Synthwave',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    duration: '6:12'
  },
  {
    id: 2,
    title: 'Cybernetic Pulse',
    artist: 'AI Darksynth',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    duration: '7:05'
  },
  {
    id: 3,
    title: 'Digital Horizon',
    artist: 'AI Retrowave',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    duration: '5:42'
  }
];

const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];

export default function App() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>({ x: 0, y: -1 });
  const [nextDirection, setNextDirection] = useState<Point>({ x: 0, y: -1 });
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false); // Game playing state
  const [speed, setSpeed] = useState<number>(INITIAL_SPEED);

  // Music Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood: Point = { x: 0, y: 0 };
    let isOccupied = true;
    while (isOccupied) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      isOccupied = currentSnake.some((segment) => segment.x === newFood.x && segment.y === newFood.y);
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection({ x: 0, y: -1 });
    setNextDirection({ x: 0, y: -1 });
    setFood(generateFood(INITIAL_SNAKE));
    setGameOver(false);
    setScore(0);
    setSpeed(INITIAL_SPEED);
    setIsPlaying(true);
  };

  // Game Loop
  useEffect(() => {
    if (!isPlaying || gameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const currentNextDir = nextDirection;
        const newHead = {
          x: head.x + currentNextDir.x,
          y: head.y + currentNextDir.y,
        };

        // Check boundary collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          setIsPlaying(false);
          return prevSnake;
        }

        // Check self collision
        if (prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          setIsPlaying(false);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((s) => {
            const newScore = s + 10;
            if (newScore > highScore) setHighScore(newScore);
            return newScore;
          });
          setFood(generateFood(newSnake));
          setSpeed((s) => Math.max(MIN_SPEED, s - SPEED_INCREMENT));
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        setDirection(currentNextDir); // Synchronize updated direction
        return newSnake;
      });
    };

    const timeoutId = setTimeout(moveSnake, speed);
    return () => clearTimeout(timeoutId);
  }, [snake, nextDirection, food, isPlaying, gameOver, speed, highScore, generateFood]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for game keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && gameOver) {
        resetGame();
        return;
      }

      setNextDirection((prevNextDir) => {
        switch (e.key) {
          case 'ArrowUp':
          case 'w':
          case 'W':
            return direction.y !== 1 ? { x: 0, y: -1 } : prevNextDir;
          case 'ArrowDown':
          case 's':
          case 'S':
            return direction.y !== -1 ? { x: 0, y: 1 } : prevNextDir;
          case 'ArrowLeft':
          case 'a':
          case 'A':
            return direction.x !== 1 ? { x: -1, y: 0 } : prevNextDir;
          case 'ArrowRight':
          case 'd':
          case 'D':
            return direction.x !== -1 ? { x: 1, y: 0 } : prevNextDir;
          default:
            return prevNextDir;
        }
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, gameOver]);

  // Handle Music Audio
  useEffect(() => {
    if (audioRef.current) {
      if (musicPlaying) {
        audioRef.current.play().catch((err) => console.log('Audio play failed:', err));
      } else {
        audioRef.current.pause();
      }
    }
  }, [musicPlaying, currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const toggleMusic = () => setMusicPlaying(!musicPlaying);
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setMusicPlaying(true);
  };
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setMusicPlaying(true);
  };
  const toggleMute = () => setIsMuted(!isMuted);

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col items-center p-4 md:p-8 font-sans selection:bg-fuchsia-500/30 relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-fuchsia-500/10 blur-[120px] rounded-full pointer-events-none" />

      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="z-10 mb-8 text-center"
      >
        <h1 className="text-4xl md:text-6xl font-black italic tracking-tighter text-slate-100 text-shadow-cyan flex items-center justify-center gap-4">
          <Gamepad2 className="w-10 h-10 md:w-14 md:h-14 text-cyan-400" />
          NEON SNAKE <span className="text-fuchsia-400 text-shadow-fuchsia">&</span> GROOVES
        </h1>
        <p className="text-cyan-200/60 mt-2 tracking-widest text-sm uppercase">Synthwave Edition</p>
      </motion.div>

      {/* Main Content Area */}
      <div className="z-10 flex flex-col xl:flex-row items-center xl:items-start justify-center gap-8 xl:gap-12 w-full max-w-7xl">
        
        {/* Left Side: Game Controls & Score */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="w-full xl:w-80 flex flex-col gap-6"
        >
          {/* Audio Element Hidden */}
          <audio 
            ref={audioRef} 
            src={currentTrack.url} 
            onEnded={nextTrack}
            preload="auto"
          />

          {/* Music Player */}
          <div className="bg-slate-900/60 backdrop-blur-xl rounded-2xl border border-fuchsia-500/30 p-6 box-shadow-fuchsia flex flex-col relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            
            <div className="flex justify-between items-start mb-6 relative">
              <div>
                <h2 className="text-sm uppercase tracking-widest text-fuchsia-400 font-bold mb-1">Now Playing</h2>
                <h3 className="text-xl font-bold text-slate-100 truncate w-48">{currentTrack.title}</h3>
                <p className="text-sm text-slate-400">{currentTrack.artist}</p>
              </div>
              <button onClick={toggleMute} className="text-slate-400 hover:text-fuchsia-400 transition-colors">
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
            </div>

            {/* Visualizer bars mock */}
            <div className="flex items-end justify-center gap-1 h-12 mb-6">
              {[...Array(20)].map((_, i) => (
                <motion.div 
                  key={i}
                  animate={musicPlaying && !isMuted ? {
                    height: ['20%', `${Math.random() * 80 + 20}%`, '20%']
                  } : { height: '20%' }}
                  transition={{
                    duration: 0.5 + Math.random() * 0.5,
                    repeat: Infinity,
                    ease: 'easeInOut'
                  }}
                  className="w-2 bg-fuchsia-500/80 rounded-t-sm"
                />
              ))}
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-6 relative">
              <button onClick={prevTrack} className="p-2 text-slate-300 hover:text-fuchsia-400 hover:drop-shadow-[0_0_8px_rgba(217,70,239,0.8)] transition-all">
                <SkipBack className="w-6 h-6 fill-current" />
              </button>
              <button 
                onClick={toggleMusic} 
                className="w-14 h-14 rounded-full bg-fuchsia-500 flex items-center justify-center text-slate-950 hover:bg-fuchsia-400 hover:scale-105 transition-all shadow-[0_0_20px_rgba(217,70,239,0.5)]"
              >
                {musicPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
              </button>
              <button onClick={nextTrack} className="p-2 text-slate-300 hover:text-fuchsia-400 hover:drop-shadow-[0_0_8px_rgba(217,70,239,0.8)] transition-all">
                <SkipForward className="w-6 h-6 fill-current" />
              </button>
            </div>
          </div>
          
          {/* Score Board */}
          <div className="bg-slate-900/60 backdrop-blur-xl rounded-2xl border border-cyan-500/30 p-6 box-shadow-cyan">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col items-center justify-center p-4 bg-slate-950/50 rounded-xl border border-slate-800">
                <span className="text-xs uppercase tracking-widest text-slate-400 mb-1">Score</span>
                <span className="text-3xl font-mono font-bold text-cyan-400 text-shadow-cyan">{score}</span>
              </div>
              <div className="flex flex-col items-center justify-center p-4 bg-slate-950/50 rounded-xl border border-slate-800 relative overflow-hidden">
                <Trophy className="absolute top-2 right-2 w-4 h-4 text-yellow-500/20" />
                <span className="text-xs uppercase tracking-widest text-slate-400 mb-1">High Score</span>
                <span className="text-3xl font-mono font-bold text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]">{highScore}</span>
              </div>
            </div>
            {!isPlaying && !gameOver && (
              <button 
                onClick={resetGame}
                className="w-full mt-6 py-3 rounded-xl bg-cyan-500/10 border border-cyan-500/50 text-cyan-400 font-bold tracking-widest uppercase hover:bg-cyan-500 hover:text-slate-950 transition-all font-mono"
              >
                Start Game
              </button>
            )}
            {isPlaying && (
              <div className="mt-6 text-center text-sm text-slate-500 font-mono flex items-center justify-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse box-shadow-green" /> Game Running
              </div>
            )}
          </div>
        </motion.div>

        {/* Center: Game Board */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="relative bg-slate-950 border-2 border-cyan-500/50 rounded-lg p-1 box-shadow-cyan max-w-[90vw] md:max-w-none"
        >
          {/* The Grid Canvas */}
          <div 
            className="grid bg-slate-900/80 rounded"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              width: 'min(400px, 90vw)',
              height: 'min(400px, 90vw)'
            }}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              
              const isSnakeHead = snake[0].x === x && snake[0].y === y;
              const isSnakeBody = snake.some((seg, idx) => idx !== 0 && seg.x === x && seg.y === y);
              const isFood = food.x === x && food.y === y;

              return (
                <div 
                  key={i} 
                  className={`border-[0.5px] border-slate-800/30 ${
                    isSnakeHead 
                      ? 'bg-cyan-400 box-shadow-cyan rounded-sm z-10' 
                      : isSnakeBody 
                      ? 'bg-cyan-500/70 rounded-sm z-10' 
                      : isFood 
                      ? 'bg-fuchsia-400 box-shadow-fuchsia rounded-full animate-pulse z-10 scale-75' 
                      : 'bg-transparent'
                  }`}
                />
              );
            })}
          </div>

          {/* Game Over Overlay */}
          <AnimatePresence>
            {gameOver && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-lg z-20"
              >
                <motion.h2 
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  className="text-4xl font-black text-rose-500 drop-shadow-[0_0_15px_rgba(244,63,94,0.8)] tracking-widest uppercase mb-2"
                >
                  Game Over
                </motion.h2>
                <p className="text-slate-300 font-mono mb-8">Score: {score}</p>
                <button 
                  onClick={resetGame}
                  className="px-8 py-3 rounded-full bg-cyan-500 text-slate-950 font-bold tracking-widest uppercase flex items-center gap-2 hover:bg-cyan-400 hover:scale-105 transition-all shadow-[0_0_20px_rgba(34,211,238,0.5)]"
                >
                  <RefreshCw className="w-5 h-5" /> Play Again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Right Side: Instructions */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="w-full xl:w-80 flex flex-col gap-6"
        >
          <div className="bg-slate-900/60 backdrop-blur-xl rounded-2xl border border-slate-800 p-6 text-slate-300 font-mono text-sm">
            <h3 className="text-cyan-400 uppercase tracking-widest font-bold mb-4 border-b border-slate-800 pb-2">How to Play</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-3">
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-700 text-cyan-300 min-w-8 text-center text-xs">W</kbd>
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-700 text-cyan-300 min-w-8 text-center text-xs">↑</kbd>
                <span>Move Up</span>
              </li>
              <li className="flex items-center gap-3">
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-700 text-cyan-300 min-w-8 text-center text-xs">S</kbd>
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-700 text-cyan-300 min-w-8 text-center text-xs">↓</kbd>
                <span>Move Down</span>
              </li>
              <li className="flex items-center gap-3">
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-700 text-cyan-300 min-w-8 text-center text-xs">A</kbd>
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-700 text-cyan-300 min-w-8 text-center text-xs">←</kbd>
                <span>Move Left</span>
              </li>
              <li className="flex items-center gap-3">
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-700 text-cyan-300 min-w-8 text-center text-xs">D</kbd>
                <kbd className="px-2 py-1 bg-slate-800 rounded border border-slate-700 text-cyan-300 min-w-8 text-center text-xs">→</kbd>
                <span>Move Right</span>
              </li>
              <li className="flex items-center gap-3 mt-4 pt-4 border-t border-slate-800">
                <kbd className="px-4 py-1 bg-slate-800 rounded border border-slate-700 text-cyan-300 text-xs">SPACE</kbd>
                <span>Restart</span>
              </li>
            </ul>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
