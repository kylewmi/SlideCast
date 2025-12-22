
import { AudioStyle } from "../types";

/**
 * Creates an AudioBuffer containing synthesized music based on the selected style.
 * Uses OfflineAudioContext to sequence notes and create musical textures.
 * 
 * Note: In a full production app, you might replace this with loading actual MP3 files from a CDN.
 * For this MVP, we synthesize high-quality placeholders to ensure it works offline without external assets.
 */
export const createSynthesizedAudioBuffer = async (
  ctx: AudioContext, 
  style: AudioStyle
): Promise<AudioBuffer> => {
  const sampleRate = ctx.sampleRate;
  const duration = 12; // 12 seconds loop
  const offlineCtx = new OfflineAudioContext(2, sampleRate * duration, sampleRate);
  
  // Master Gain to prevent clipping
  const masterGain = offlineCtx.createGain();
  masterGain.connect(offlineCtx.destination);
  masterGain.gain.value = 0.6; // Internal mix volume

  // --- SYNTH HELPER FUNCTIONS ---

  // 1. Piano / Electric Piano (Sine/Tri with specific envelope)
  const playPianoNote = (freq: number, time: number, dur: number) => {
    const osc = offlineCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    
    // Add a bit of FM for "electric" feel
    const modulator = offlineCtx.createOscillator();
    modulator.type = 'sine';
    modulator.frequency.value = freq * 2;
    const modGain = offlineCtx.createGain();
    modGain.gain.value = freq * 0.5;
    modulator.connect(modGain);
    modGain.connect(osc.frequency);
    
    const gain = offlineCtx.createGain();
    osc.connect(gain);
    gain.connect(masterGain);
    
    // Percussive Envelope
    osc.start(time);
    modulator.start(time);
    
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.3, time + 0.02); // Attack
    gain.gain.exponentialRampToValueAtTime(0.01, time + dur); // Decay
    
    osc.stop(time + dur);
    modulator.stop(time + dur);
  };

  // 2. Pad / Ambient (Filtered Saw/Tri, Slow Attack)
  const playPadNote = (freq: number, time: number, dur: number) => {
    const osc = offlineCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    
    const filter = offlineCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800; // Muffled
    
    const gain = offlineCtx.createGain();
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    
    osc.start(time);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.15, time + 2); // Slow attack
    gain.gain.setValueAtTime(0.15, time + dur - 2);
    gain.gain.linearRampToValueAtTime(0, time + dur); // Slow release
    osc.stop(time + dur);
  };

  // 3. Acoustic Pluck (Sawtooth with Lowpass Envelope)
  const playPluck = (freq: number, time: number) => {
    const osc = offlineCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    
    const filter = offlineCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1;
    
    const gain = offlineCtx.createGain();
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    
    osc.start(time);
    
    // Filter Envelope (Pluck sound)
    filter.frequency.setValueAtTime(3000, time);
    filter.frequency.exponentialRampToValueAtTime(300, time + 0.3);
    
    // Volume Envelope
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.15, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 1.5);
    
    osc.stop(time + 1.5);
  };

  // --- SEQUENCING LOGIC ---

  switch (style) {
    case AudioStyle.AMBIENT:
      // "Ambient Light": Drone pads, C Major 9
      // C3, E3, G3, B3, D4
      playPadNote(130.81, 0, 12);
      playPadNote(164.81, 0.5, 12);
      playPadNote(196.00, 1, 12);
      
      // Drifting high notes
      playPadNote(246.94, 2, 10); // B3
      playPadNote(293.66, 4, 8);  // D4
      break;

    case AudioStyle.PIANO:
      // "Minimal Piano": Sparse, steady. C Major.
      // Pattern: Root ... 5th ... Octave ...
      const pianoScale = [261.63, 329.63, 392.00, 523.25]; // C E G C
      
      for (let i = 0; i < duration; i += 2) {
        // Bass note
        playPianoNote(130.81, i, 2); 
        // Sparse melody
        if (i % 4 === 0) {
          playPianoNote(392.00, i + 0.5, 1.5);
          playPianoNote(329.63, i + 1.5, 0.5);
        } else {
          playPianoNote(523.25, i + 1, 1);
        }
      }
      break;

    case AudioStyle.CORPORATE:
      // "Soft Corporate": Steady rhythm, positive.
      // Pulse chords: C -> F
      for (let i = 0; i < duration; i += 0.5) {
         // Eighth note pulse (very soft)
         if (i < 6) {
           // C Major
           if (Math.floor(i) === i) playPianoNote(261.63, i, 0.4); 
           playPianoNote(329.63, i, 0.1);
           playPianoNote(392.00, i, 0.1);
         } else {
           // F Major
           if (Math.floor(i) === i) playPianoNote(174.61, i, 0.4);
           playPianoNote(220.00, i, 0.1);
           playPianoNote(261.63, i, 0.1);
         }
      }
      break;

    case AudioStyle.ACOUSTIC:
      // "Light Acoustic": Guitar picking pattern.
      // C G Am F
      const chords = [
        [130.81, 196.00, 261.63, 329.63], // C
        [98.00,  146.83, 196.00, 246.94], // G
        [110.00, 164.81, 220.00, 261.63], // Am
        [87.31,  130.81, 174.61, 220.00]  // F
      ];
      
      const chordDuration = 3; // 3 seconds per chord (4 chords = 12s)
      
      chords.forEach((chord, idx) => {
        const startTime = idx * chordDuration;
        // Simple arpeggio pattern: Root - 5th - 3rd - Octave
        playPluck(chord[0], startTime);
        playPluck(chord[1], startTime + 0.5);
        playPluck(chord[2], startTime + 1.0);
        playPluck(chord[3], startTime + 1.5);
        playPluck(chord[1], startTime + 2.0);
        playPluck(chord[2], startTime + 2.5);
      });
      break;
  }

  return await offlineCtx.startRendering();
};
