import React, { useEffect, useRef } from 'react';

export interface AIAvatarProps {
  isSpeaking: boolean;
  isListening?: boolean;
  isThinking?: boolean;
  interviewerName?: string;
}

function AIAvatarComponent({ 
  isSpeaking, 
  isListening = false, 
  isThinking = false, 
  interviewerName 
}: AIAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Sync props to refs to avoid restarting the canvas loop and resource allocation on state changes
  const isSpeakingRef = useRef(isSpeaking);
  const isListeningRef = useRef(isListening);
  const isThinkingRef = useRef(isThinking);
  
  // Keep blink state in a ref instead of state to prevent React component re-renders
  const isBlinkingRef = useRef(false);
  
  const amplitudeRef = useRef(0);
  const blinkTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    isThinkingRef.current = isThinking;
  }, [isThinking]);

  // Simulated Speech Amplitude loop
  useEffect(() => {
    let animId: number;
    
    const updateAmplitude = () => {
      if (isSpeakingRef.current) {
        // High frequency fluctuations representing speech
        const time = Date.now() * 0.015;
        amplitudeRef.current += (Math.abs(Math.sin(time) * Math.cos(time * 0.7) * 0.8 + (Math.random() - 0.5) * 0.4) - amplitudeRef.current) * 0.3;
        // Clamp amplitude
        amplitudeRef.current = Math.min(1.0, Math.max(0.15, amplitudeRef.current));
      } else {
        // Decay to zero
        amplitudeRef.current += (0 - amplitudeRef.current) * 0.2;
      }
      animId = requestAnimationFrame(updateAmplitude);
    };

    updateAmplitude();
    return () => cancelAnimationFrame(animId);
  }, []);

  // Random blink sequence with leak-free cleanup
  useEffect(() => {
    let isMounted = true;
    let unblinkTimer: NodeJS.Timeout | null = null;

    const triggerBlink = () => {
      if (!isMounted) return;
      isBlinkingRef.current = true;
      if (unblinkTimer) clearTimeout(unblinkTimer);
      unblinkTimer = setTimeout(() => {
        if (isMounted) isBlinkingRef.current = false;
      }, 140);
      
      const nextBlink = 2500 + Math.random() * 4500;
      blinkTimerRef.current = setTimeout(triggerBlink, nextBlink);
    };

    triggerBlink();

    return () => {
      isMounted = false;
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
      if (unblinkTimer) clearTimeout(unblinkTimer);
    };
  }, []);

  // Canvas drawing loop (runs once on mount)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = 240);
    let height = (canvas.height = 240);

    // Particles for subtle background neural flow
    const particles: { x: number; y: number; r: number; speed: number; angle: number }[] = [];
    for (let i = 0; i < 20; i++) {
      const dist = 40 + Math.random() * 60;
      const angle = Math.random() * Math.PI * 2;
      particles.push({
        x: width / 2 + Math.cos(angle) * dist,
        y: height / 2 + Math.sin(angle) * dist,
        r: Math.random() * 1.5 + 0.5,
        speed: 0.1 + Math.random() * 0.2,
        angle: angle
      });
    }

    // Soundwaves history for expanding rings
    let soundwaves: { radius: number; opacity: number }[] = [];

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const time = Date.now() * 0.003;
      const amp = amplitudeRef.current;
      const speaking = isSpeakingRef.current;
      const listening = isListeningRef.current;
      const thinking = isThinkingRef.current;
      const blinking = isBlinkingRef.current;

      const centerX = width / 2;
      const centerY = height / 2;

      // Draw faint background connection lines
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.04)';
      ctx.lineWidth = 0.8;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 50) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Update and Draw floating particles
      particles.forEach(p => {
        p.angle += p.speed * 0.05;
        // Float radially
        const dist = 50 + Math.sin(time + p.r) * 20;
        p.x = centerX + Math.cos(p.angle) * dist;
        p.y = centerY + Math.sin(p.angle) * dist;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        // Particles brighten when speaking
        const alpha = speaking ? 0.35 + amp * 0.35 : 0.2;
        ctx.fillStyle = `rgba(6, 182, 212, ${alpha})`;
        ctx.fill();
      });

      // Spawn expanding circular sound waves when speaking
      if (speaking && Math.random() < 0.15) {
        soundwaves.push({ radius: 45, opacity: 1.0 });
      }

      // Update and Draw expanding sound waves
      soundwaves = soundwaves.map(wave => ({
        radius: wave.radius + 1.2,
        opacity: wave.opacity - 0.02
      })).filter(wave => wave.opacity > 0);

      soundwaves.forEach(wave => {
        ctx.beginPath();
        ctx.arc(centerX, centerY, wave.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(139, 92, 246, ${wave.opacity * 0.25})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // 1. Center Orb glow ring (changes size with amplitude)
      const baseRadius = 45;
      const waveRadius = baseRadius + (speaking ? amp * 12 : Math.sin(time * 2) * 1.5);
      
      const glowGrad = ctx.createRadialGradient(
        centerX, centerY, 0,
        centerX, centerY, waveRadius + 20
      );
      
      // Determine glow colors based on active states
      let primaryColor = '139, 92, 246'; // Purple
      let secondaryColor = '6, 182, 212'; // Cyan
      
      if (thinking) {
        primaryColor = '191, 123, 255'; // Yellow/violet loop
        secondaryColor = '59, 130, 246';
      } else if (listening && !speaking) {
        primaryColor = '244, 63, 94'; // Rose active listening
        secondaryColor = '139, 92, 246';
      }

      glowGrad.addColorStop(0, `rgba(${primaryColor}, 0.8)`);
      glowGrad.addColorStop(0.3, `rgba(${secondaryColor}, 0.45)`);
      glowGrad.addColorStop(0.7, `rgba(${primaryColor}, 0.1)`);
      glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, waveRadius + 20, 0, Math.PI * 2);
      ctx.fillStyle = glowGrad;
      ctx.fill();

      // 2. Base Solid Orb Layer
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(9, 9, 12, 0.9)';
      ctx.strokeStyle = `rgba(${secondaryColor}, 0.25)`;
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();

      // 3. Digital Scanning Effect (Line scrolling down the orb)
      const scanY = centerY - baseRadius + ((time * 30) % (baseRadius * 2));
      ctx.beginPath();
      ctx.moveTo(centerX - Math.sqrt(baseRadius * baseRadius - Math.pow(scanY - centerY, 2)), scanY);
      ctx.lineTo(centerX + Math.sqrt(baseRadius * baseRadius - Math.pow(scanY - centerY, 2)), scanY);
      ctx.strokeStyle = `rgba(${secondaryColor}, 0.35)`;
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // 4. Eyes (subtle head offset from center)
      const headOffsetX = Math.sin(time * 0.6) * 1.5;
      const headOffsetY = Math.cos(time * 0.4) * 1.0;
      const eyeLeftX = centerX - 12 + headOffsetX;
      const eyeRightX = centerX + 12 + headOffsetX;
      const eyeY = centerY - 8 + headOffsetY;

      // Left Eye
      ctx.beginPath();
      if (blinking) {
        // Draw blink line
        ctx.moveTo(eyeLeftX - 4, eyeY);
        ctx.lineTo(eyeLeftX + 4, eyeY);
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.arc(eyeLeftX, eyeY, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#06b6d4';
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 4;
        ctx.fill();
        ctx.shadowBlur = 0; // reset
      }

      // Right Eye
      ctx.beginPath();
      if (blinking) {
        ctx.moveTo(eyeRightX - 4, eyeY);
        ctx.lineTo(eyeRightX + 4, eyeY);
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.arc(eyeRightX, eyeY, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#06b6d4';
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 4;
        ctx.fill();
        ctx.shadowBlur = 0; // reset
      }

      // 5. Mouth / Equalizer Wave (reacting to speech)
      const mouthY = centerY + 12 + headOffsetY;
      if (speaking) {
        // 5 Equalizer vertical bars in the mouth area
        const barCount = 5;
        const barWidth = 3;
        const gap = 3;
        const totalW = barCount * barWidth + (barCount - 1) * gap;
        const startX = centerX - totalW / 2 + headOffsetX;

        for (let b = 0; b < barCount; b++) {
          // height based on amplitude and index offset
          const barAmp = amp * (0.4 + Math.abs(Math.sin(time * 5 + b)) * 0.6);
          const barHeight = Math.max(3, barAmp * 22);
          const bx = startX + b * (barWidth + gap);
          const by = mouthY - barHeight / 2;

          ctx.beginPath();
          ctx.rect(bx, by, barWidth, barHeight);
          ctx.fillStyle = '#8b5cf6';
          ctx.shadowColor = '#8b5cf6';
          ctx.shadowBlur = 3;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      } else {
        // Idle mouth: soft smile line
        ctx.beginPath();
        ctx.arc(centerX + headOffsetX, mouthY - 4, 8, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.6)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <canvas 
        ref={canvasRef} 
        style={{ 
          width: '160px', 
          height: '160px',
          filter: 'drop-shadow(0 0 15px rgba(139, 92, 246, 0.25))'
        }} 
      />
    </div>
  );
}

const AIAvatar = React.memo(AIAvatarComponent);
export default AIAvatar;
