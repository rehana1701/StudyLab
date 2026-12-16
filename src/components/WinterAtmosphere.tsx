import { useEffect, useRef, useState } from 'react';

interface WinterAtmosphereProps {
  snowEnabled?: boolean;
  cursorGlowEnabled?: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmplitude: number;
  driftPhase: number;
  driftSpeed: number;
  opacity: number;
  isCrispCrystal: boolean;
}

export function WinterAtmosphere({
  snowEnabled = true,
  cursorGlowEnabled = true,
}: WinterAtmosphereProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const coreRef = useRef<HTMLDivElement | null>(null);
  const [hasFinePointer, setHasFinePointer] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const pointerMq = window.matchMedia('(pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const update = () => {
      setHasFinePointer(pointerMq.matches);
      setPrefersReducedMotion(motionMq.matches);
    };
    update();

    pointerMq.addEventListener('change', update);
    motionMq.addEventListener('change', update);
    return () => {
      pointerMq.removeEventListener('change', update);
      motionMq.removeEventListener('change', update);
    };
  }, []);

  // Smooth glowing cursor tracker (zero React state updates per frame)
  useEffect(() => {
    if (!cursorGlowEnabled || !hasFinePointer) return;

    let targetX = -999;
    let targetY = -999;
    let currentX = -999;
    let currentY = -999;
    let visible = false;
    let rafId = 0;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        currentX = targetX;
        currentY = targetY;
        visible = true;
      }
    };

    const handleLeave = () => {
      visible = false;
      if (haloRef.current) haloRef.current.style.opacity = '0';
      if (coreRef.current) coreRef.current.style.opacity = '0';
    };

    const tick = () => {
      if (visible) {
        const ease = prefersReducedMotion ? 1 : 0.22;
        currentX += (targetX - currentX) * ease;
        currentY += (targetY - currentY) * ease;

        if (haloRef.current) {
          haloRef.current.style.opacity = '1';
          haloRef.current.style.transform = `translate3d(${currentX - 210}px, ${currentY - 210}px, 0)`;
        }
        if (coreRef.current) {
          coreRef.current.style.opacity = '1';
          coreRef.current.style.transform = `translate3d(${currentX - 14}px, ${currentY - 14}px, 0)`;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [cursorGlowEnabled, hasFinePointer, prefersReducedMotion]);

  // Falling light snowflakes canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !snowEnabled) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Snowflake[] = [];
    let rafId = 0;
    let pointerX = -9999;
    let pointerY = -9999;

    const createFlake = (startFromTop: boolean): Snowflake => {
      const radius = 1 + Math.random() * 2.3;
      return {
        x: Math.random() * width,
        y: startFromTop ? -10 - Math.random() * 40 : Math.random() * height,
        radius,
        speedY: 0.35 + (radius / 3.3) * 0.75 + Math.random() * 0.25,
        driftAmplitude: 0.25 + Math.random() * 0.55,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.006 + Math.random() * 0.012,
        opacity: 0.16 + Math.random() * 0.42,
        isCrispCrystal: radius > 2.4 && Math.random() > 0.55,
      };
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(68, Math.max(24, Math.floor((width * height) / 26000)));
      if (flakes.length < targetCount) {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(false));
        }
      } else if (flakes.length > targetCount) {
        flakes = flakes.slice(0, targetCount);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 242, 254, ${flake.opacity})`;
        ctx.fill();
      }
    };

    resize();
    window.addEventListener('resize', resize);
    if (cursorGlowEnabled) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    if (prefersReducedMotion) {
      drawStaticFrame();
      return () => {
        window.removeEventListener('resize', resize);
        if (cursorGlowEnabled) {
          window.removeEventListener('pointermove', onPointerMove);
        }
      };
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.driftPhase += f.driftSpeed;
        f.y += f.speedY;
        f.x += Math.sin(f.driftPhase) * f.driftAmplitude;

        // Subtle gentle push away from glowing cursor when cursor glow is active
        if (cursorGlowEnabled) {
          const dx = f.x - pointerX;
          const dy = f.y - pointerY;
          const distSq = dx * dx + dy * dy;
          if (distSq < 11000 && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / 105) * 0.45;
            f.x += (dx / dist) * force;
            f.y += (dy / dist) * force * 0.35;
          }
        }

        if (f.y > height + 12) {
          flakes[i] = createFlake(true);
          continue;
        }
        if (f.x < -12) f.x = width + 10;
        if (f.x > width + 12) f.x = -10;

        // Soft outer glow + crisp snow core
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 2.4);
        grad.addColorStop(0, `rgba(240, 249, 255, ${f.opacity})`);
        grad.addColorStop(0.45, `rgba(186, 230, 253, ${f.opacity * 0.45})`);
        grad.addColorStop(1, 'rgba(186, 230, 253, 0)');

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 2.4, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        if (f.isCrispCrystal) {
          ctx.strokeStyle = `rgba(224, 242, 254, ${f.opacity * 0.65})`;
          ctx.lineWidth = 0.7;
          const arm = f.radius * 1.45;
          ctx.beginPath();
          ctx.moveTo(f.x - arm, f.y);
          ctx.lineTo(f.x + arm, f.y);
          ctx.moveTo(f.x, f.y - arm);
          ctx.lineTo(f.x, f.y + arm);
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (cursorGlowEnabled) {
        window.removeEventListener('pointermove', onPointerMove);
      }
    };
  }, [snowEnabled, cursorGlowEnabled, prefersReducedMotion]);

  if (!snowEnabled && !cursorGlowEnabled) return null;

  return (
    <>
      {snowEnabled && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10"
        />
      )}
      {cursorGlowEnabled && hasFinePointer && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
        >
          <div
            ref={haloRef}
            className="absolute top-0 left-0 h-[420px] w-[420px] rounded-full opacity-0 transition-opacity duration-300 will-change-transform"
            style={{
              background:
                'radial-gradient(circle, rgba(56, 189, 248, 0.12) 0%, rgba(125, 211, 252, 0.05) 36%, rgba(15, 23, 42, 0) 72%)',
            }}
          />
          <div
            ref={coreRef}
            className="absolute top-0 left-0 h-7 w-7 rounded-full opacity-0 transition-opacity duration-200 will-change-transform"
            style={{
              background:
                'radial-gradient(circle, rgba(224, 242, 254, 0.45) 0%, rgba(56, 189, 248, 0.22) 50%, rgba(56, 189, 248, 0) 75%)',
              boxShadow: '0 0 22px 4px rgba(56, 189, 248, 0.28)',
            }}
          />
        </div>
      )}
    </>
  );
}
