'use client';

import { useCallback, useRef } from 'react';

type SoundType = 'new_order' | 'ready';

/**
 * Hook to play kitchen notification sounds using Web Audio API (no external files needed).
 */
export function useKitchenSound() {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      try {
        audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      } catch {
        return null;
      }
    }
    return audioCtxRef.current;
  }, []);

  const playNewOrderSound = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;

    // Resume context if suspended (browser autoplay policy)
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    // Two ascending ding tones
    const frequencies = [880, 1100];
    frequencies.forEach((freq, i) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.18);

      gainNode.gain.setValueAtTime(0.0, ctx.currentTime + i * 0.18);
      gainNode.gain.linearRampToValueAtTime(0.35, ctx.currentTime + i * 0.18 + 0.03);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.45);

      oscillator.start(ctx.currentTime + i * 0.18);
      oscillator.stop(ctx.currentTime + i * 0.18 + 0.5);
    });
  }, [getAudioContext]);

  const playReadySound = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    // Three bright chimes (C5 - E5 - G5)
    const tones = [523.25, 659.25, 783.99];
    tones.forEach((freq, i) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);

      gainNode.gain.setValueAtTime(0.0, ctx.currentTime + i * 0.15);
      gainNode.gain.linearRampToValueAtTime(0.4, ctx.currentTime + i * 0.15 + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.6);

      oscillator.start(ctx.currentTime + i * 0.15);
      oscillator.stop(ctx.currentTime + i * 0.15 + 0.65);
    });
  }, [getAudioContext]);

  const playSound = useCallback(
    (type: SoundType) => {
      if (type === 'new_order') {
        playNewOrderSound();
      } else if (type === 'ready') {
        playReadySound();
      }
    },
    [playNewOrderSound, playReadySound]
  );

  return { playSound };
}
