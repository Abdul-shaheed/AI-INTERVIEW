import React, { useEffect, useRef } from 'react';

export default function CustomCursor() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Check if device supports touch
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouch) {
      // Don't show custom cursor on mobile/touch screens to avoid visual quirks
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    // Create dot element
    const dot = document.createElement('div');
    dot.className = 'custom-cursor-dot';
    dot.style.transition = 'width 0.15s, height 0.15s, background-color 0.15s';
    container.appendChild(dot);

    // Create ring element
    const ring = document.createElement('div');
    ring.className = 'custom-cursor-ring';
    container.appendChild(ring);

    // Create sub-containers for particles and ripples to manage them separate from cursor elements
    const particlesContainer = document.createElement('div');
    container.appendChild(particlesContainer);

    const ripplesContainer = document.createElement('div');
    container.appendChild(ripplesContainer);

    const mousePos = { x: 0, y: 0 };
    const ringPos = { x: 0, y: 0 };
    const lastTrailPos = { x: 0, y: 0 };
    let cursorType: 'default' | 'glow' | 'hover' | 'magnetic' = 'default';
    let magneticTarget: DOMRect | null = null;
    let isVisible = false;

    // Hide initially until mouse moves
    dot.style.opacity = '0';
    ring.style.opacity = '0';

    const showCursor = () => {
      isVisible = true;
      dot.style.opacity = '1';
      ring.style.opacity = '1';
    };

    const hideCursor = () => {
      isVisible = false;
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    };

    const updatePosition = (e: MouseEvent) => {
      mousePos.x = e.clientX;
      mousePos.y = e.clientY;

      if (!isVisible) showCursor();
      
      // Spawn trail particles if cursor moves enough
      const dx = e.clientX - lastTrailPos.x;
      const dy = e.clientY - lastTrailPos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 15) {
        const colors = ['#8b5cf6', '#06b6d4', '#3b82f6'];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];
        const size = Math.random() * 5 + 3;

        const p = document.createElement('div');
        p.className = 'cursor-particle';
        p.style.left = `${e.clientX}px`;
        p.style.top = `${e.clientY}px`;
        p.style.width = `${size}px`;
        p.style.height = `${size}px`;
        p.style.opacity = '1';
        p.style.backgroundColor = randomColor;
        p.style.boxShadow = `0 0 8px ${randomColor}`;
        
        particlesContainer.appendChild(p);

        particlesList.push({
          el: p,
          x: e.clientX,
          y: e.clientY,
          size,
          life: 1.0
        });

        // Cap trail count to prevent CPU overload
        if (particlesList.length > 15) {
          const oldest = particlesList.shift();
          if (oldest) oldest.el.remove();
        }

        lastTrailPos.x = e.clientX;
        lastTrailPos.y = e.clientY;
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      const r = document.createElement('div');
      r.className = 'cursor-click-ripple';
      r.style.left = `${e.clientX}px`;
      r.style.top = `${e.clientY}px`;
      ripplesContainer.appendChild(r);

      setTimeout(() => {
        r.remove();
      }, 600);
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      const hoverable = target.closest('[data-cursor], button, a, input, select, textarea, [role="button"]') as HTMLElement;
      
      if (hoverable) {
        const type = hoverable.getAttribute('data-cursor');
        const isMagnetic = hoverable.classList.contains('btn-premium') || type === 'magnetic';
        if (isMagnetic) {
          cursorType = 'magnetic';
          magneticTarget = hoverable.getBoundingClientRect();
          container.className = 'cursor-magnetic';
        } else {
          cursorType = 'hover';
          magneticTarget = null;
          container.className = 'cursor-hover';
        }
      } else {
        cursorType = 'default';
        magneticTarget = null;
        container.className = '';
      }
    };

    window.addEventListener('mousemove', updatePosition);
    window.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseleave', hideCursor);
    document.addEventListener('mouseenter', showCursor);
    document.addEventListener('mouseover', handleMouseOver);

    const particlesList: { el: HTMLDivElement; x: number; y: number; size: number; life: number }[] = [];
    let animId: number;

    const render = () => {
      if (cursorType === 'magnetic' && magneticTarget) {
        const rect = magneticTarget;
        const targetX = rect.left + rect.width / 2;
        const targetY = rect.top + rect.height / 2;
        ringPos.x += (targetX - ringPos.x) * 0.22; // Snappy pull
        ringPos.y += (targetY - ringPos.y) * 0.22;
      } else {
        ringPos.x += (mousePos.x - ringPos.x) * 0.15; // Smooth inertia
        ringPos.y += (mousePos.y - ringPos.y) * 0.15;
      }

      dot.style.transform = `translate3d(${mousePos.x}px, ${mousePos.y}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%)`;

      // Update trail particles life
      for (let i = particlesList.length - 1; i >= 0; i--) {
        const p = particlesList[i];
        p.life -= 0.05;
        p.size *= 0.9;
        if (p.life <= 0) {
          p.el.remove();
          particlesList.splice(i, 1);
        } else {
          p.el.style.opacity = p.life.toString();
          p.el.style.width = `${p.size}px`;
          p.el.style.height = `${p.size}px`;
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', updatePosition);
      window.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseleave', hideCursor);
      document.removeEventListener('mouseenter', showCursor);
      document.removeEventListener('mouseover', handleMouseOver);
      cancelAnimationFrame(animId);
      container.innerHTML = '';
    };
  }, []);

  return <div ref={containerRef} style={{ pointerEvents: 'none' }} />;
}
