import React, { useEffect, useRef } from 'react';

function ThinkingHologramComponent() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = 300);
    let height = (canvas.height = 300);

    // Particles for thinking neural network
    const particles: { x: number; y: number; r: number; vx: number; vy: number; targetX: number; targetY: number }[] = [];
    const particleCount = 25;

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 50 + Math.random() * 60;
      particles.push({
        x: width / 2 + Math.cos(angle) * dist,
        y: height / 2 + Math.sin(angle) * dist,
        r: Math.random() * 2 + 1,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        targetX: width / 2,
        targetY: height / 2
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const time = Date.now() * 0.002;
      const centerX = width / 2;
      const centerY = height / 2;

      // 1. Soft glowing pulse in the background
      const pulseSize = 80 + Math.sin(time * 3.5) * 12;
      const radialGrad = ctx.createRadialGradient(
        centerX, centerY, 10,
        centerX, centerY, pulseSize
      );
      radialGrad.addColorStop(0, 'rgba(139, 92, 246, 0.22)');
      radialGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.08)');
      radialGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, pulseSize, 0, Math.PI * 2);
      ctx.fillStyle = radialGrad;
      ctx.fill();

      // 2. Rotating concentric holographic rings
      // Ring 1 (outer)
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 15]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, 75, time * 0.5, time * 0.5 + Math.PI * 2);
      ctx.stroke();

      // Ring 2 (middle)
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
      ctx.lineWidth = 1.0;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, 60, -time * 0.7, -time * 0.7 + Math.PI * 2);
      ctx.stroke();

      // Ring 3 (inner solid helper)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 0.8;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, 48, 0, Math.PI * 2);
      ctx.stroke();

      // 3. Animated Neural Network
      // Update particles pulling towards center
      particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;

        // Bounce back if they escape boundary ring
        const dx = p.x - centerX;
        const dy = p.y - centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 90) {
          p.vx = -p.vx;
          p.vy = -p.vy;
        }

        // Draw particle dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = idx % 2 === 0 ? '#06b6d4' : '#8b5cf6';
        ctx.fill();

        // Connect lines to nearby particles
        for (let j = idx + 1; j < particles.length; j++) {
          const other = particles[j];
          const ldx = p.x - other.x;
          const ldy = p.y - other.y;
          const ldist = Math.sqrt(ldx * ldx + ldy * ldy);

          if (ldist < 40) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(other.x, other.y);
            ctx.strokeStyle = `rgba(139, 92, 246, ${(1 - ldist / 40) * 0.25})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }

        // Faint laser stream to center core
        if (idx % 4 === 0) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(centerX, centerY);
          ctx.strokeStyle = `rgba(6, 182, 212, ${0.05 + Math.sin(time * 5 + idx) * 0.05})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      });

      // 4. Digital scanning sweep overlay
      const scanY = centerY - 90 + ((time * 45) % 180);
      const scanGrad = ctx.createLinearGradient(0, scanY - 3, 0, scanY + 3);
      scanGrad.addColorStop(0, 'rgba(6, 182, 212, 0)');
      scanGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.45)');
      scanGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      
      ctx.fillStyle = scanGrad;
      ctx.fillRect(centerX - 90, scanY - 3, 180, 6);

      // Draw scanning boundary circle helper
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, 90, 0, Math.PI * 2);
      ctx.stroke();

      // 5. Central glowing core
      ctx.beginPath();
      ctx.arc(centerX, centerY, 14 + Math.sin(time * 6) * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.shadowColor = '#06b6d4';
      ctx.shadowBlur = 15;
      ctx.fill();
      ctx.shadowBlur = 0; // reset

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <canvas 
        ref={canvasRef} 
        style={{ 
          width: '200px', 
          height: '200px',
          filter: 'drop-shadow(0 0 25px rgba(6, 182, 212, 0.3))'
        }} 
      />
    </div>
  );
}

const ThinkingHologram = React.memo(ThinkingHologramComponent);
export default ThinkingHologram;
