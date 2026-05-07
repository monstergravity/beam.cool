import confetti from 'canvas-confetti';

export const triggerFireworks = () => {
  const duration = 7 * 1000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 45, spread: 360, ticks: 100, zIndex: 100, gravity: 0.8 };

  const randomInRange = (min: number, max: number) => {
    return Math.random() * (max - min) + min;
  };

  const interval: any = setInterval(function() {
    const timeLeft = animationEnd - Date.now();

    if (timeLeft <= 0) {
      return clearInterval(interval);
    }

    const particleCount = 70 * (timeLeft / duration);
    
    // Multiple bursts across the screen
    confetti({ 
      ...defaults, 
      particleCount, 
      origin: { x: randomInRange(0, 1), y: Math.random() - 0.2 },
      colors: ['#22d3ee', '#818cf8', '#a855f7', '#ffffff', '#fbbf24']
    });
    
    if (Math.random() > 0.5) {
      confetti({ 
        ...defaults, 
        particleCount: particleCount * 2, 
        origin: { x: randomInRange(0.3, 0.7), y: Math.random() - 0.2 },
        colors: ['#ffffff', '#22d3ee']
      });
    }
  }, 150);
};

export const triggerBigBurst = () => {
  const scalar = 3;
  const triangle = confetti.shapeFromPath({ path: 'M0 10 L5 0 L10 10z' });

  confetti({
    shapes: [triangle],
    particleCount: 150,
    spread: 160,
    origin: { y: 0.8 },
    colors: ['#22d3ee', '#818cf8', '#a855f7', '#fbbf24'],
    scalar
  });
  
  // Flash effect handled by CSS via state in App.tsx or just here if possible
  // Since we can't easily set state from a utility without passing it, 
  // I'll add a class to body temporarily.
  const flash = document.createElement('div');
  flash.className = 'fixed inset-0 bg-white z-[200] pointer-events-none opacity-0 transition-opacity duration-300';
  document.body.appendChild(flash);
  
  setTimeout(() => {
    flash.style.opacity = '0.8';
    setTimeout(() => {
      flash.style.opacity = '0';
      setTimeout(() => flash.remove(), 500);
    }, 100);
  }, 0);
};
