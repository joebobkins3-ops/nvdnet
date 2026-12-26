import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Eraser,
  Film,
  Image as ImageIcon,
  Mic,
  PenTool,
  Send,
  Undo2,
  X,
} from 'lucide-react';
import type { Message, MessageTier } from '../types/nvd';
import { SAMPLE_IMAGES } from '../data/seedData';
import { MemeSnapPreview } from './MessageBubble';

type StudioTab = 'doodle' | 'flipbook' | 'meme' | 'webcam' | 'whisper';

interface SnapStudioModalProps {
  channelName: string;
  initialTab?: StudioTab;
  pastedNotice?: string | null;
  onClose: () => void;
  onSendSnap: (payload: Partial<Message> & { tier: MessageTier; kind: Message['kind']; text: string }) => void;
}

const DOODLE_COLORS = ['#facc15', '#60a5fa', '#c084fc', '#34d399', '#f87171', '#f8fafc'];
const STICKERS = ['None', 'UNIT LUNCH', 'DROP DAY', 'VIKING HELMET'];

const MEME_PRESETS = [
  { id: 'calc', label: 'AP Calc Notes', src: SAMPLE_IMAGES.calcNotes },
  { id: 'courtyard', label: 'Courtyard', src: SAMPLE_IMAGES.courtyard },
  { id: 'library', label: 'Library', src: SAMPLE_IMAGES.library },
  { id: 'lunch', label: 'Cafeteria Wrap', src: SAMPLE_IMAGES.lunchWrap },
];

export function SnapStudioModal({
  channelName,
  initialTab = 'doodle',
  pastedNotice,
  onClose,
  onSendSnap,
}: SnapStudioModalProps) {
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [tier, setTier] = useState<MessageTier>('ephemeral');
  const [caption, setCaption] = useState('');

  // Quick-Draw Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [color, setColor] = useState(DOODLE_COLORS[0]);
  const [brushSize, setBrushSize] = useState(4);
  const [history, setHistory] = useState<string[]>([]);

  // 3-Frame Flipbook state
  const flipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flipDrawingRef = useRef(false);
  const [activeFrame, setActiveFrame] = useState(0);
  const [frames, setFrames] = useState<string[]>(['', '', '']);
  const [previewIdx, setPreviewIdx] = useState(0);

  // Meme Stamp state
  const [memeSrc, setMemeSrc] = useState<string>(MEME_PRESETS[0].src);
  const [topText, setTopText] = useState('BELL RANG 30 SEC AGO');
  const [bottomText, setBottomText] = useState('STILL COPYING THE BOARD');
  const [sticker, setSticker] = useState<string>('UNIT LUNCH');

  // Webcam state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<'idle' | 'live' | 'fallback'>('idle');
  const [webcamCaptured, setWebcamCaptured] = useState<string | null>(null);

  // Whisper audio state
  const [recording, setRecording] = useState(false);
  const [whisperSec, setWhisperSec] = useState(5);
  const [whisperText, setWhisperText] = useState(
    'Meet by the A-Wing stairwell right when the 10:58 AM bell rings.'
  );

  // Initialize doodle canvas background once
  useEffect(() => {
    if (tab !== 'doodle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (history.length === 0) {
      ctx.fillStyle = '#121622';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = history[history.length - 1];
    }
  }, [tab]);

  // Initialize flipbook canvas when switching frame
  useEffect(() => {
    if (tab !== 'flipbook') return;
    const canvas = flipCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#121622';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const saved = frames[activeFrame];
    if (saved) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = saved;
    }
  }, [tab, activeFrame]);

  // Loop flipbook preview
  useEffect(() => {
    if (tab !== 'flipbook') return;
    const id = window.setInterval(() => setPreviewIdx((p) => (p + 1) % 3), 650);
    return () => window.clearInterval(id);
  }, [tab]);

  // Stop webcam stream on unmount or tab switch
  useEffect(() => {
    if (tab !== 'webcam') {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      return;
    }
    let active = true;
    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (active) setCameraState('fallback');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState('live');
      } catch {
        if (active) setCameraState('fallback');
      }
    };
    startCamera();
    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [tab]);

  // Simulated whisper recording timer
  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => {
      setWhisperSec((s) => (s >= 15 ? 15 : s + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDoodleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setHistory((prev) => [...prev.slice(-12), canvas.toDataURL('image/png')]);
    drawingRef.current = true;
    const pt = getCanvasPoint(e, canvas);
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handleDoodleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getCanvasPoint(e, canvas);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleDoodleUp = () => {
    drawingRef.current = false;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const prev = history[history.length - 1];
    if (!prev) {
      ctx.fillStyle = '#121622';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0);
      setHistory((h) => h.slice(0, -1));
    };
    img.src = prev;
  };

  const handleClearDoodle = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setHistory((prev) => [...prev.slice(-12), canvas.toDataURL('image/png')]);
    ctx.fillStyle = '#121622';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleFlipDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = flipCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    flipDrawingRef.current = true;
    const pt = getCanvasPoint(e, canvas);
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handleFlipMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!flipDrawingRef.current) return;
    const canvas = flipCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getCanvasPoint(e, canvas);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleFlipUp = () => {
    flipDrawingRef.current = false;
    const canvas = flipCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setFrames((prev) => prev.map((f, i) => (i === activeFrame ? dataUrl : f)));
  };

  const clearCurrentFrame = () => {
    const canvas = flipCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#121622';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setFrames((prev) => prev.map((f, i) => (i === activeFrame ? '' : f)));
  };

  const captureWebcam = () => {
    if (cameraState === 'live' && videoRef.current) {
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 360;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, c.width, c.height);
        setWebcamCaptured(c.toDataURL('image/jpeg', 0.82));
        return;
      }
    }
    setWebcamCaptured(SAMPLE_IMAGES.courtyard);
  };

  const handleSend = () => {
    if (tab === 'doodle' && canvasRef.current) {
      onSendSnap({
        tier,
        kind: 'doodle',
        text: caption.trim() || 'Quick-draw doodle',
        doodleDataUrl: canvasRef.current.toDataURL('image/png'),
        viewDurationSec: 12,
      });
      onClose();
      return;
    }

    if (tab === 'flipbook') {
      const fallbackFrame = (() => {
        const c = document.createElement('canvas');
        c.width = 420;
        c.height = 240;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#121622';
          ctx.fillRect(0, 0, 420, 240);
          ctx.fillStyle = '#facc15';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText('NVD Flipbook Frame', 110, 125);
        }
        return c.toDataURL('image/png');
      })();
      const populated = frames.map((f) => f || fallbackFrame);
      onSendSnap({
        tier,
        kind: 'flipbook',
        text: caption.trim() || '3-frame flipbook snap',
        flipbookFrames: populated,
        viewDurationSec: 10,
      });
      onClose();
      return;
    }

    if (tab === 'meme') {
      onSendSnap({
        tier,
        kind: 'meme',
        text: caption.trim(),
        meme: {
          imageSrc: memeSrc,
          topText: topText.trim(),
          bottomText: bottomText.trim(),
          sticker: sticker === 'None' ? undefined : sticker,
        },
        viewDurationSec: 12,
      });
      onClose();
      return;
    }

    if (tab === 'webcam') {
      onSendSnap({
        tier,
        kind: 'webcam',
        text: caption.trim() || 'Quick laptop micro-snap',
        meme: {
          imageSrc: webcamCaptured || SAMPLE_IMAGES.library,
          topText: topText.trim(),
          bottomText: bottomText.trim(),
          sticker: cameraState === 'fallback' ? 'MOCK CAM' : 'LIVE SNAP',
          isMockCamera: cameraState === 'fallback',
        },
        viewDurationSec: 10,
      });
      onClose();
      return;
    }

    if (tab === 'whisper') {
      onSendSnap({
        tier,
        kind: 'whisper',
        text: 'Whisper audio note',
        whisper: {
          durationSec: whisperSec,
          transcript: whisperText.trim() || 'Quick hallway check before the bell.',
          waveform: [22, 48, 66, 38, 84, 54, 72, 32, 60, 44, 78, 36, 52, 28, 64, 42, 58, 30],
        },
        viewDurationSec: 10,
      });
      onClose();
    }
  };

  const tabs: Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'doodle', label: 'Doodle Pad', icon: PenTool },
    { id: 'flipbook', label: '3-Frame', icon: Film },
    { id: 'meme', label: 'Meme Stamp', icon: ImageIcon },
    { id: 'webcam', label: 'Webcam', icon: Camera },
    { id: 'whisper', label: 'Whisper', icon: Mic },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Snap Studio"
    >
      <div className="w-full max-w-[760px] rounded-xl border border-slate-200 dark:border-[#2A3245] bg-white dark:bg-[#141824] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#252C3E] shrink-0">
          <div>
            <h2 className="text-[15px] font-bold">Snap Studio · {channelName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Snap Studio"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#212839] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab bar */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-[#252C3E] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E2536]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {pastedNotice && (
          <div className="px-5 py-2 text-xs bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200 border-b border-amber-200 dark:border-amber-900/50">
            {pastedNotice}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto pane-scroll p-5 space-y-4">
          {tab === 'doodle' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5">
                  {DOODLE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={`Select brush color ${c}`}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        color === c ? 'border-blue-500 scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <label className="ml-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    Size
                    <input
                      type="range"
                      min={2}
                      max={14}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-20 accent-blue-600"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-[#2C3548] hover:bg-slate-100 dark:hover:bg-[#1E2536] inline-flex items-center gap-1"
                  >
                    <Undo2 className="w-3.5 h-3.5" /> Undo
                  </button>
                  <button
                    type="button"
                    onClick={handleClearDoodle}
                    className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-[#2C3548] hover:bg-slate-100 dark:hover:bg-[#1E2536] inline-flex items-center gap-1"
                  >
                    <Eraser className="w-3.5 h-3.5" /> Clear
                  </button>
                </div>
              </div>
              <canvas
                ref={canvasRef}
                width={640}
                height={320}
                data-testid="doodle-canvas"
                onPointerDown={handleDoodleDown}
                onPointerMove={handleDoodleMove}
                onPointerUp={handleDoodleUp}
                onPointerLeave={handleDoodleUp}
                className="w-full aspect-[2/1] rounded-lg border border-slate-300 dark:border-[#2D364B] bg-[#121622] cursor-crosshair touch-none"
              />
            </div>
          )}

          {tab === 'flipbook' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveFrame(idx)}
                      className={`px-3 py-1 rounded-md text-xs font-mono font-semibold border transition-colors ${
                        activeFrame === idx
                          ? 'bg-violet-600 border-violet-600 text-white'
                          : 'border-slate-200 dark:border-[#2C3548] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Frame {idx + 1}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={clearCurrentFrame}
                  className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-[#2C3548] hover:bg-slate-100 dark:hover:bg-[#1E2536]"
                >
                  Clear Frame {activeFrame + 1}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-4 items-start">
                <canvas
                  ref={flipCanvasRef}
                  width={480}
                  height={260}
                  onPointerDown={handleFlipDown}
                  onPointerMove={handleFlipMove}
                  onPointerUp={handleFlipUp}
                  onPointerLeave={handleFlipUp}
                  className="w-full aspect-[48/26] rounded-lg border border-slate-300 dark:border-[#2D364B] bg-[#121622] cursor-crosshair touch-none"
                />
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Loop preview · {previewIdx + 1}/3
                  </div>
                  <div className="aspect-[48/26] rounded-lg border border-slate-200 dark:border-[#2D364B] bg-[#121622] overflow-hidden flex items-center justify-center">
                    {frames[previewIdx] ? (
                      <img src={frames[previewIdx]} alt="Flipbook preview" className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-[11px] text-slate-400">Draw on Frame {previewIdx + 1}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {DOODLE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={`Select frame color ${c}`}
                    className={`w-6 h-6 rounded-full border-2 ${color === c ? 'border-blue-500' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === 'meme' && (
            <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-5 items-start">
              <div className="flex justify-center">
                <MemeSnapPreview
                  imageSrc={memeSrc}
                  topText={topText}
                  bottomText={bottomText}
                  sticker={sticker === 'None' ? undefined : sticker}
                />
              </div>
              <div className="space-y-3">
                <div>
                  <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Pick image
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {MEME_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setMemeSrc(p.src)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium border text-left transition-colors ${
                          memeSrc === p.src
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-slate-200 dark:border-[#2C3548] hover:bg-slate-100 dark:hover:bg-[#1E2536]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Top Impact caption
                  <input
                    type="text"
                    value={topText}
                    onChange={(e) => setTopText(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-md bg-slate-50 dark:bg-[#1B2230] border border-slate-200 dark:border-[#2C3548] text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Bottom Impact caption
                  <input
                    type="text"
                    value={bottomText}
                    onChange={(e) => setBottomText(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-md bg-slate-50 dark:bg-[#1B2230] border border-slate-200 dark:border-[#2C3548] text-sm"
                  />
                </label>
                <div>
                  <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    NVD Sticker
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {STICKERS.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSticker(st)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold border transition-colors ${
                          sticker === st
                            ? 'bg-amber-400 border-amber-400 text-slate-950'
                            : 'border-slate-200 dark:border-[#2C3548] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'webcam' && (
            <div className="space-y-3">
              <div className="relative rounded-lg overflow-hidden bg-slate-950 aspect-[16/9] max-h-[300px] w-full flex items-center justify-center border border-slate-300 dark:border-[#2C3548]">
                {webcamCaptured ? (
                  <img src={webcamCaptured} alt="Captured micro-snap" className="w-full h-full object-cover" />
                ) : cameraState === 'live' ? (
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                ) : (
                  <div className="relative w-full h-full">
                    <img
                      src={SAMPLE_IMAGES.library}
                      alt="Stylized mock laptop camera frame"
                      className="w-full h-full object-cover opacity-75"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35 flex flex-col items-center justify-center p-4 text-center">
                      <Camera className="w-8 h-8 text-amber-400 mb-2" />
                      <p className="text-sm font-semibold text-white">
                        Laptop Preview Camera Fallback
                      </p>
                      <p className="text-xs text-slate-200 mt-1 max-w-sm">
                        Camera access is blocked in this sandbox, so you can snap using the stylized NVD campus frame.
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {cameraState === 'live' ? 'Webcam connected' : 'Using fallback frame'}
                </span>
                <div className="flex items-center gap-2">
                  {webcamCaptured && (
                    <button
                      type="button"
                      onClick={() => setWebcamCaptured(null)}
                      className="px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-[#2C3548]"
                    >
                      Retake
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={captureWebcam}
                    className="px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors"
                  >
                    Capture Snap
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'whisper' && (
            <div className="space-y-3">
              <div className="rounded-lg p-4 bg-slate-50 dark:bg-[#191F2E] border border-slate-200 dark:border-[#283044] flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold">
                    {recording ? 'Recording whisper note...' : 'Simulated push-to-talk'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Includes a quiet-classroom auto-transcript button
                  </div>
                </div>
                <button
                  type="button"
                  onMouseDown={() => setRecording(true)}
                  onMouseUp={() => setRecording(false)}
                  onMouseLeave={() => setRecording(false)}
                  onClick={() => setRecording((r) => !r)}
                  className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    recording
                      ? 'bg-red-600 text-white'
                      : 'bg-violet-600 text-white hover:bg-violet-500'
                  }`}
                >
                  {recording ? `Stop · 0:${String(whisperSec).padStart(2, '0')}` : `Record · 0:${String(whisperSec).padStart(2, '0')}`}
                </button>
              </div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Auto-transcript text (for &ldquo;Read Text&rdquo; button)
                <textarea
                  rows={3}
                  value={whisperText}
                  onChange={(e) => setWhisperText(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#1B2230] border border-slate-200 dark:border-[#2C3548] text-sm"
                />
              </label>
            </div>
          )}

          {/* Shared caption & tier selector */}
          <div className="pt-3 border-t border-slate-200 dark:border-[#252C3E] flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Optional note or context..."
              aria-label="Optional snap caption"
              className="flex-1 min-w-[180px] px-3 py-2 rounded-md bg-slate-50 dark:bg-[#1B2230] border border-slate-200 dark:border-[#2C3548] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <div className="flex items-center gap-1 p-0.5 rounded-md bg-slate-100 dark:bg-[#1B2230]" role="group" aria-label="Message persistence tier">
              <button
                type="button"
                onClick={() => setTier('ephemeral')}
                className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  tier === 'ephemeral'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Disappearing
              </button>
              <button
                type="button"
                onClick={() => setTier('keep')}
                className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  tier === 'keep'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Keep til Sun
              </button>
            </div>
            <button
              type="button"
              onClick={handleSend}
              className="px-4 py-2 rounded-md bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Send Snap
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
