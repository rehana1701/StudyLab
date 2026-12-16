import { useCallback, useEffect, useRef } from 'react';
import { NotePoint, NoteStroke } from '../types/study';

interface StickyNoteCanvasProps {
  strokes: NoteStroke[];
  onChangeStrokes: (nextStrokes: NoteStroke[]) => void;
  inkColor: string;
  strokeWidth: number;
  tool: 'pen' | 'highlighter' | 'eraser' | 'line';
  className?: string;
  ariaLabel?: string;
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: NoteStroke,
  width: number,
  height: number
) {
  if (stroke.points.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.lineWidth = stroke.width * 2.4;
  } else if (stroke.tool === 'highlighter') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineWidth = stroke.width * 3.2;
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineWidth = stroke.width;
  }

  const pts = stroke.points.map((p) => ({
    x: p.x * width,
    y: p.y * height,
  }));

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);

  if (stroke.tool === 'line' || pts.length === 2) {
    const end = pts[pts.length - 1];
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }

  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

export function exportNoteSketchPng(
  strokes: NoteStroke[],
  title: string,
  backgroundColor = '#0F172A'
) {
  const exportWidth = 1280;
  const exportHeight = 800;
  const offscreen = document.createElement('canvas');
  offscreen.width = exportWidth;
  offscreen.height = exportHeight;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return;

  // Draw strokes on a transparent layer first so eraser only removes ink, not background
  const inkLayer = document.createElement('canvas');
  inkLayer.width = exportWidth;
  inkLayer.height = exportHeight;
  const inkCtx = inkLayer.getContext('2d');
  if (inkCtx) {
    for (const stroke of strokes) {
      drawStroke(inkCtx, stroke, exportWidth, exportHeight);
    }
  }

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, exportWidth, exportHeight);
  ctx.drawImage(inkLayer, 0, 0);

  const link = document.createElement('a');
  const safeName = (title || 'studylab-sketch')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  link.download = `${safeName || 'studylab-sketch'}.png`;
  link.href = offscreen.toDataURL('image/png');
  link.click();
}

export function StickyNoteCanvas({
  strokes,
  onChangeStrokes,
  inkColor,
  strokeWidth,
  tool,
  className = '',
  ariaLabel = 'Sticky note drawing canvas',
}: StickyNoteCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<NoteStroke | null>(null);
  const isDrawingRef = useRef(false);
  const strokesRef = useRef<NoteStroke[]>(strokes);

  strokesRef.current = strokes;

  const renderAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    for (const stroke of strokesRef.current) {
      drawStroke(ctx, stroke, width, height);
    }

    if (activeStrokeRef.current) {
      drawStroke(ctx, activeStrokeRef.current, width, height);
    }
    ctx.restore();
  }, []);

  useEffect(() => {
    renderAll();
  }, [strokes, renderAll]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      renderAll();
    };

    updateSize();
    const observer = new ResizeObserver(() => updateSize());
    observer.observe(container);
    return () => observer.disconnect();
  }, [renderAll]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): NotePoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / (rect.width || 1)));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / (rect.height || 1)));
    return {
      x: Math.round(x * 10000) / 10000,
      y: Math.round(y * 10000) / 10000,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getNormalizedPoint(e);
    activeStrokeRef.current = {
      color: inkColor,
      width: strokeWidth,
      tool,
      points: tool === 'line' ? [pt, pt] : [pt],
    };
    renderAll();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    const pt = getNormalizedPoint(e);
    const active = activeStrokeRef.current;

    if (active.tool === 'line') {
      const start = active.points[0];
      if (e.shiftKey) {
        const dx = pt.x - start.x;
        const dy = pt.y - start.y;
        const angle = Math.atan2(dy, dx);
        const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
        const len = Math.hypot(dx, dy);
        active.points = [
          start,
          {
            x: Math.min(1, Math.max(0, start.x + Math.cos(snapped) * len)),
            y: Math.min(1, Math.max(0, start.y + Math.sin(snapped) * len)),
          },
        ];
      } else {
        active.points = [start, pt];
      }
      renderAll();
      return;
    }

    const pts = active.points;
    const last = pts[pts.length - 1];
    // Avoid recording redundant micro-jitter points
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 0.0025) {
      return;
    }
    pts.push(pt);
    renderAll();
  };

  const finishStroke = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    isDrawingRef.current = false;
    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (completed.points.length > 0) {
      onChangeStrokes([...strokesRef.current, completed]);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-lg border border-slate-800/80 bg-[#0B1221] ${className}`}
      style={{
        backgroundImage:
          'radial-gradient(circle, rgba(148, 163, 184, 0.16) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`h-full w-full block touch-none select-none ${
          tool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair'
        }`}
      />
      {strokes.length === 0 && (
        <span className="pointer-events-none absolute inset-x-0 bottom-2.5 text-center text-[11px] text-slate-500">
          Draw diagrams, formulas, or sketches here
        </span>
      )}
    </div>
  );
}
