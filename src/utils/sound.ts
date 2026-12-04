let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function mainkanNada(
  jenis: 'ketuk' | 'benar_cepat' | 'benar_lambat' | 'ulang' | 'menang',
  suaraAktif: boolean,
  getarAktif: boolean
): void {
  if (getarAktif && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      if (jenis === 'ketuk') navigator.vibrate(10);
      else if (jenis === 'benar_cepat') navigator.vibrate(25);
      else if (jenis === 'ulang') navigator.vibrate([20, 40, 20]);
      else if (jenis === 'menang') navigator.vibrate([30, 50, 40]);
    } catch {
      // ignore vibration errors on unsupported browsers
    }
  }

  if (!suaraAktif) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (freq: number, startOffset: number, duration: number, gainPeak = 0.12) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + startOffset);

    gain.gain.setValueAtTime(0.001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.01);
  };

  if (jenis === 'ketuk') {
    playTone(440, 0, 0.05, 0.05);
  } else if (jenis === 'benar_cepat') {
    playTone(523.25, 0, 0.12, 0.12); // C5
    playTone(659.25, 0.08, 0.18, 0.14); // E5
  } else if (jenis === 'benar_lambat') {
    playTone(440, 0, 0.14, 0.11); // A4
    playTone(554.37, 0.09, 0.18, 0.12); // C#5
  } else if (jenis === 'ulang') {
    playTone(392.0, 0, 0.14, 0.09); // G4 lembut
    playTone(349.23, 0.11, 0.2, 0.09); // F4 lembut
  } else if (jenis === 'menang') {
    playTone(523.25, 0, 0.12, 0.13);
    playTone(659.25, 0.1, 0.12, 0.13);
    playTone(783.99, 0.2, 0.26, 0.15);
  }
}
