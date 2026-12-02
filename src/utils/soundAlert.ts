let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Autoplay policy may wait for user gesture
    });
  }
  return sharedAudioCtx;
}

export function unlockAudioContext(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {
      // Ignore until next user gesture
    });
  }
  return true;
}

export function vibrateOrderAlert(pattern: number | number[] = [350, 150, 350, 150, 500]): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      return navigator.vibrate(pattern);
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Plays a loud, multi-strike Indian brass bell / kitchen counter alert chime
 * when an order is marked Completed or Ready to Pickup.
 */
export function playLoudOrderAlert(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const triggerNotes = () => {
    const now = ctx.currentTime;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, now);
    compressor.knee.setValueAtTime(10, now);
    compressor.ratio.setValueAtTime(8, now);
    compressor.attack.setValueAtTime(0.002, now);
    compressor.release.setValueAtTime(0.18, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.95, now);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    const strikes: { offset: number; freq: number; duration: number; peak: number }[] = [
      { offset: 0.0, freq: 880, duration: 0.35, peak: 0.85 },
      { offset: 0.0, freq: 1760, duration: 0.35, peak: 0.45 },
      { offset: 0.14, freq: 1108.73, duration: 0.35, peak: 0.85 },
      { offset: 0.28, freq: 1318.51, duration: 0.45, peak: 0.9 },
      { offset: 0.42, freq: 1760, duration: 0.6, peak: 0.95 },

      { offset: 0.88, freq: 880, duration: 0.35, peak: 0.85 },
      { offset: 0.88, freq: 1760, duration: 0.35, peak: 0.45 },
      { offset: 1.02, freq: 1108.73, duration: 0.35, peak: 0.85 },
      { offset: 1.16, freq: 1318.51, duration: 0.45, peak: 0.9 },
      { offset: 1.3, freq: 1760, duration: 0.75, peak: 1.0 },
    ];

    for (const note of strikes) {
      const start = now + note.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(note.peak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.duration);

      osc.connect(gain);
      gain.connect(compressor);

      osc.start(start);
      osc.stop(start + note.duration + 0.03);
    }
  };

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(triggerNotes)
      .catch(() => {
        // Browser prevented audio without prior user gesture
      });
  } else {
    triggerNotes();
  }
}

/**
 * Triggers loud sound, phone vibration, and a system notification (if permitted)
 * when an order is Ready to Pickup or Completed.
 */
export function notifyOrderReadyAlert(orderNumber: string, isCounterPickup: boolean): void {
  playLoudOrderAlert();
  vibrateOrderAlert();

  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const title = isCounterPickup
    ? `Order #${orderNumber} Ready to Pickup!`
    : `Order #${orderNumber} Completed!`;
  const body = isCounterPickup
    ? 'Your order is ready at the Annapurna counter in H Pocket, Sarita Vihar.'
    : 'Your Annapurna order is ready. Enjoy your meal!';

  const showFallback = () => {
    try {
      new Notification(title, {
        body,
        icon: './pwa-192x192.png',
        tag: `annapurna-order-${orderNumber}`,
      });
    } catch {
      // Ignore Notification constructor failures in restricted contexts
    }
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((reg) => {
        if (reg && typeof reg.showNotification === 'function') {
          return reg.showNotification(title, {
            body,
            icon: './pwa-192x192.png',
            tag: `annapurna-order-${orderNumber}`,
            requireInteraction: true,
          } as NotificationOptions);
        }
        showFallback();
      })
      .catch(showFallback);
  } else {
    showFallback();
  }
}
