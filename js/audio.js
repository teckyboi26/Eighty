// Warm, plush, realistic Web Audio companion voice synthesizer for Eighty
// Supports 6 animals: cat, dog, bunny, fox, frog, snake
// Uses soft triangle/sine harmonic blends, gentle acoustic room reflection, and a
// master lowpass + compressor so every voice is soothing and realistic to the ears.

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

export const VOICE_PROFILES = {
  cat: {
    awake: ['sweetMew', 'trillMrrp', 'kittenMew', 'cozyMrow', 'velvetPurr', 'chirp', 'doubleMew'],
    asleep: ['velvetPurr', 'velvetPurr', 'softSigh', 'sleepyMrrp'],
  },
  dog: {
    awake: ['warmWoof', 'happyYip', 'softBoof', 'happyPant', 'playfulDoubleWoof'],
    asleep: ['cozyGroan', 'softSigh', 'softBoof'],
  },
  bunny: {
    awake: ['toothPurr', 'noseSniff', 'softHonk', 'meadowHop', 'cozySqueak'],
    asleep: ['toothPurr', 'softSigh'],
  },
  fox: {
    awake: ['foxGekker', 'foxYip', 'foxChirp', 'foxHum', 'foxGreeting'],
    asleep: ['foxHum', 'softSigh'],
  },
  frog: {
    awake: ['pondRibbit', 'deepCroak', 'rainPeep', 'doublePeep', 'bubblePlop'],
    asleep: ['deepCroak', 'bubblePlop'],
  },
  snake: {
    awake: ['velvetHiss', 'tongueFlick', 'softRattle', 'leafRustle'],
    asleep: ['leafRustle', 'softSigh'],
  },
};

export function createPetAudio() {
  let actx = null;
  let masterBus = null;
  let pinkNoiseBuf = null;
  let lastVoice = '';

  function getContext() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!actx) {
      actx = new AC();
      const input = actx.createGain();
      input.gain.value = 1.0;

      // Gentle master warmth filter (rolls off harsh high digital fizz above 4.8kHz)
      const warmthLP = actx.createBiquadFilter();
      warmthLP.type = 'lowpass';
      warmthLP.frequency.value = 4800;
      warmthLP.Q.value = 0.6;

      // Subtle cozy room reflection (short warm delay bus for natural acoustic space)
      const delay = actx.createDelay(0.15);
      delay.delayTime.value = 0.032;
      const delayLP = actx.createBiquadFilter();
      delayLP.type = 'lowpass';
      delayLP.frequency.value = 2100;
      const delayGain = actx.createGain();
      delayGain.gain.value = 0.14;

      const comp = actx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 20;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.008;
      comp.release.value = 0.16;

      const outGain = actx.createGain();
      outGain.gain.value = 0.72;

      input.connect(warmthLP);
      warmthLP.connect(comp);

      warmthLP.connect(delay);
      delay.connect(delayLP);
      delayLP.connect(delayGain);
      delayGain.connect(comp);

      comp.connect(outGain);
      outGain.connect(actx.destination);
      masterBus = input;
    }
    if (actx.state === 'suspended') {
      actx.resume().catch(() => {});
    }
    return actx;
  }

  function getPinkNoise(c) {
    if (!pinkNoiseBuf) {
      const len = c.sampleRate * 2;
      pinkNoiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = pinkNoiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.048;
        b6 = w * 0.115926;
      }
    }
    const src = c.createBufferSource();
    src.buffer = pinkNoiseBuf;
    src.loop = true;
    return src;
  }

  function makeEnv(c, now, attack, peak, hold, release) {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + Math.max(0.004, attack));
    g.gain.setValueAtTime(peak, now + Math.max(0.004, attack) + Math.max(0.001, hold));
    g.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.004, attack) + Math.max(0.001, hold) + Math.max(0.01, release));
    return g;
  }

  function bp(c, freq, q) {
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  function pulseBuffer(c, rate, burstMs, decayMs) {
    const sr = c.sampleRate;
    const len = sr;
    const buf = c.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const period = sr / rate;
    let pos = 0;
    while (pos < len) {
      const n = Math.floor((sr * burstMs) / 1000);
      const amp = 0.72 + Math.random() * 0.28;
      for (let i = 0; i < n && pos + i < len; i++) {
        const envVal = Math.exp(-i / ((sr * decayMs) / 1000));
        d[pos + i] += amp * Math.sin((i / n) * Math.PI * 2.2) * envVal * 0.72 + (Math.random() * 2 - 1) * amp * envVal * 0.14;
      }
      pos += Math.floor(period * (0.94 + Math.random() * 0.12));
    }
    return buf;
  }

  // Soft glottal vocal fold source (triangle + warm 2nd harmonic sine — zero harsh saw buzz)
  function createWarmVocalSource(c, now, dur, curveFn) {
    const out = c.createGain();
    out.gain.value = 1.0;

    const fund = c.createOscillator();
    fund.type = 'triangle';
    const harm2 = c.createOscillator();
    harm2.type = 'sine';
    const harm3 = c.createOscillator();
    harm3.type = 'sine';

    const g1 = c.createGain();
    g1.gain.value = 0.72;
    const g2 = c.createGain();
    g2.gain.value = 0.26;
    const g3 = c.createGain();
    g3.gain.value = 0.08;

    curveFn(fund.frequency, 1);
    curveFn(harm2.frequency, 2);
    curveFn(harm3.frequency, 3);

    fund.connect(g1);
    harm2.connect(g2);
    harm3.connect(g3);
    g1.connect(out);
    g2.connect(out);
    g3.connect(out);

    const oscs = [fund, harm2, harm3];
    oscs.forEach((o) => {
      o.start(now);
      o.stop(now + dur + 0.12);
    });
    return { out, oscs };
  }

  // =========================================================================
  // 1. CAT VOICES — Silky harmonic mews, affectionate trills & velvet purrs
  // =========================================================================
  function voiceFelineMew(c, style = 'sweetMew', startOffset = 0) {
    const now = c.currentTime + startOffset;
    const outGain = c.createGain();
    outGain.gain.value = style === 'sleepyMrrp' ? 0.52 : style === 'kittenMew' ? 0.76 : 0.72;
    outGain.connect(masterBus);

    const isKitten = style === 'kittenMew';
    const isMrow = style === 'cozyMrow';
    const isTrill = style === 'trillMrrp' || style === 'sleepyMrrp';

    const base = isKitten
      ? rnd(720, 840)
      : isMrow
        ? rnd(360, 420)
        : style === 'sleepyMrrp'
          ? rnd(380, 440)
          : isTrill
            ? rnd(470, 540)
            : rnd(510, 600);
    const dur = isKitten ? rnd(0.24, 0.32) : isMrow ? rnd(0.54, 0.7) : isTrill ? rnd(0.28, 0.36) : rnd(0.4, 0.52);
    const nasal = isTrill ? 0.04 : 0.06;

    const { out: vocal, oscs } = createWarmVocalSource(c, now, dur, (param, mult) => {
      param.setValueAtTime(base * 0.85 * mult, now);
      if (isTrill) {
        param.exponentialRampToValueAtTime(base * 1.04 * mult, now + dur * 0.35);
        param.exponentialRampToValueAtTime(base * 1.38 * mult, now + dur * 0.85);
        param.exponentialRampToValueAtTime(base * 1.26 * mult, now + dur);
      } else {
        param.linearRampToValueAtTime(base * 0.96 * mult, now + nasal);
        param.exponentialRampToValueAtTime(base * (isMrow ? 1.2 : 1.26) * mult, now + dur * 0.36);
        param.exponentialRampToValueAtTime(base * (isKitten ? 0.94 : 0.78) * mult, now + dur);
      }
    });

    // Organic vibrato or 26Hz tongue-roll trill
    const vib = c.createOscillator();
    vib.type = 'sine';
    vib.frequency.value = isTrill ? rnd(25, 29) : rnd(5.2, 6.4);
    const vibG = c.createGain();
    vibG.gain.value = isTrill ? base * 0.05 : base * 0.011;
    vib.connect(vibG);
    oscs.forEach((o) => vibG.connect(o.frequency));
    vib.start(now);
    vib.stop(now + dur + 0.12);

    const mouthLP = c.createBiquadFilter();
    mouthLP.type = 'lowpass';
    mouthLP.Q.value = 0.7;
    mouthLP.frequency.setValueAtTime(420, now);
    mouthLP.frequency.exponentialRampToValueAtTime(2900, now + nasal + 0.07);
    mouthLP.frequency.exponentialRampToValueAtTime(1450, now + dur);
    vocal.connect(mouthLP);

    const sum = c.createGain();
    const formants = isTrill
      ? [
          [460, 740, 620, 3.8, 1.0],
          [1350, 1980, 1780, 4.4, 0.65],
        ]
      : [
          [440, 820, 520, 4.0, 1.0],
          [1950, 1480, 980, 4.6, 0.7],
        ];
    for (const [f0, f1, f2, q, g] of formants) {
      const f = bp(c, f0, q);
      f.frequency.setValueAtTime(f0, now);
      f.frequency.linearRampToValueAtTime(f1, now + dur * 0.38);
      f.frequency.linearRampToValueAtTime(f2, now + dur);
      const fg = c.createGain();
      fg.gain.value = g;
      mouthLP.connect(f);
      f.connect(fg);
      fg.connect(sum);
    }

    const env = makeEnv(c, now, 0.045, 0.56, dur * 0.42, dur * 0.52);
    sum.connect(env);
    env.connect(outGain);

    // Subtle breath air
    const breath = getPinkNoise(c);
    const bhp = bp(c, 2200, 1.2);
    const bEnv = makeEnv(c, now + nasal * 0.5, 0.03, 0.04, dur * 0.3, dur * 0.45);
    breath.connect(bhp);
    bhp.connect(bEnv);
    bEnv.connect(outGain);
    breath.start(now);
    breath.stop(now + dur + 0.1);
  }

  function voiceVelvetPurr(c, soft = false) {
    const now = c.currentTime;
    const dur = soft ? rnd(2.0, 2.7) : rnd(1.6, 2.3);
    const outGain = c.createGain();
    outGain.gain.value = soft ? 0.5 : 0.64;
    outGain.connect(masterBus);

    const src = c.createBufferSource();
    src.buffer = pulseBuffer(c, rnd(24, 27), 22, 8);
    src.loop = true;
    src.playbackRate.setValueAtTime(0.96, now);
    src.playbackRate.linearRampToValueAtTime(1.04, now + dur * 0.45);
    src.playbackRate.linearRampToValueAtTime(0.95, now + dur);

    const hum = c.createOscillator();
    hum.type = 'sine';
    hum.frequency.value = rnd(50, 56);
    const humG = c.createGain();
    humG.gain.value = 0.09;

    const chestLow = bp(c, rnd(115, 145), 1.1);
    const chestMid = bp(c, rnd(270, 340), 1.3);
    const smoothLP = c.createBiquadFilter();
    smoothLP.type = 'lowpass';
    smoothLP.frequency.value = 620;

    const breathGain = c.createGain();
    breathGain.gain.setValueAtTime(0.0001, now);
    breathGain.gain.linearRampToValueAtTime(0.9, now + 0.35);
    for (let k = 0.72; k < dur - 0.42; k += 0.64) {
      breathGain.gain.linearRampToValueAtTime(0.45, now + k);
      breathGain.gain.linearRampToValueAtTime(0.95, now + Math.min(k + 0.34, dur - 0.38));
    }
    breathGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(chestLow);
    src.connect(chestMid);
    chestLow.connect(smoothLP);
    chestMid.connect(smoothLP);
    hum.connect(humG);
    humG.connect(smoothLP);
    smoothLP.connect(breathGain);
    breathGain.connect(outGain);

    src.start(now);
    hum.start(now);
    src.stop(now + dur + 0.08);
    hum.stop(now + dur + 0.08);
  }

  function voiceChirp(c) {
    const now = c.currentTime;
    const outGain = c.createGain();
    outGain.gain.value = 0.5;
    outGain.connect(masterBus);

    const base = rnd(780, 960);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(base, now);
    o.frequency.exponentialRampToValueAtTime(base * rnd(1.36, 1.52), now + 0.14);

    const lfo = c.createOscillator();
    lfo.frequency.value = rnd(24, 28);
    const lg = c.createGain();
    lg.gain.value = base * 0.045;
    lfo.connect(lg);
    lg.connect(o.frequency);

    const g = makeEnv(c, now, 0.015, 0.24, 0.05, 0.1);
    o.connect(g);
    g.connect(outGain);
    o.start(now);
    lfo.start(now);
    o.stop(now + 0.22);
    lfo.stop(now + 0.22);
  }

  function voiceSoftSigh(c) {
    const now = c.currentTime;
    const outGain = c.createGain();
    outGain.gain.value = 0.36;
    outGain.connect(masterBus);
    const n = getPinkNoise(c);
    const f = bp(c, 840, 1.7);
    f.frequency.exponentialRampToValueAtTime(380, now + 0.58);
    const g = makeEnv(c, now, 0.09, 0.28, 0.12, 0.38);
    n.connect(f);
    f.connect(g);
    g.connect(outGain);
    n.start(now);
    n.stop(now + 0.66);
  }

  // =========================================================================
  // 2. DOG VOICES — Warm resonant chest woofs, playful yips, soft boofs & pants
  // =========================================================================
  function voiceWarmBark(c, style = 'warmWoof', count = 1) {
    const outGain = c.createGain();
    outGain.gain.value = style === 'softBoof' ? 0.62 : style === 'happyYip' ? 0.54 : 0.72;
    outGain.connect(masterBus);

    for (let i = 0; i < count; i++) {
      const now = c.currentTime + i * rnd(0.24, 0.3);
      const isYip = style === 'happyYip';
      const isBoof = style === 'softBoof';
      const base = isYip ? rnd(430, 520) : isBoof ? rnd(145, 175) : rnd(210, 265);
      const dur = isYip ? rnd(0.11, 0.15) : isBoof ? rnd(0.14, 0.19) : rnd(0.16, 0.22);

      const { out: vocal } = createWarmVocalSource(c, now, dur, (param, mult) => {
        param.setValueAtTime(base * 0.92 * mult, now);
        param.exponentialRampToValueAtTime(base * (isYip ? 1.32 : 1.2) * mult, now + dur * 0.28);
        param.exponentialRampToValueAtTime(base * (isBoof ? 0.62 : 0.72) * mult, now + dur);
      });

      // Warm canine snout/chest formants (removes all synthetic harshness)
      const f1 = bp(c, isYip ? 950 : isBoof ? 340 : 540, 2.2);
      const f2 = bp(c, isYip ? 1750 : isBoof ? 700 : 1120, 2.8);
      const g2 = c.createGain();
      g2.gain.value = 0.5;

      const mix = c.createGain();
      vocal.connect(f1);
      vocal.connect(f2);
      f1.connect(mix);
      f2.connect(g2);
      g2.connect(mix);

      const env = makeEnv(c, now, 0.014, 0.55, dur * 0.28, dur * 0.65);
      mix.connect(env);
      env.connect(outGain);

      // Soft air puff at bark onset (makes "woof" sound genuinely organic!)
      const air = getPinkNoise(c);
      const af = bp(c, isBoof ? 600 : 1250, 1.1);
      const aEnv = makeEnv(c, now, 0.01, isBoof ? 0.22 : 0.14, 0.03, dur * 0.5);
      air.connect(af);
      af.connect(aEnv);
      aEnv.connect(outGain);
      air.start(now);
      air.stop(now + dur + 0.08);
    }
  }

  function voiceHappyPant(c) {
    const outGain = c.createGain();
    outGain.gain.value = 0.44;
    outGain.connect(masterBus);
    const breaths = 3;
    for (let i = 0; i < breaths; i++) {
      const now = c.currentTime + i * 0.22;
      const n = getPinkNoise(c);
      const f = bp(c, 1500 + (i % 2) * 260, 1.4);
      const g = makeEnv(c, now, 0.025, 0.28, 0.04, 0.09);
      n.connect(f);
      f.connect(g);
      g.connect(outGain);
      n.start(now);
      n.stop(now + 0.18);
    }
  }

  function voiceCozyGroan(c) {
    const now = c.currentTime;
    const dur = rnd(0.55, 0.78);
    const outGain = c.createGain();
    outGain.gain.value = 0.46;
    outGain.connect(masterBus);
    const base = rnd(260, 320);
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(base * 1.05, now);
    o.frequency.exponentialRampToValueAtTime(base * 0.68, now + dur);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 780;
    const g = makeEnv(c, now, 0.1, 0.26, dur * 0.35, dur * 0.5);
    o.connect(lp);
    lp.connect(g);
    g.connect(outGain);
    o.start(now);
    o.stop(now + dur + 0.1);
  }

  // =========================================================================
  // 3. BUNNY VOICES — Soft molar purrs, delicate sniffs, warm honks & hops
  // =========================================================================
  function voiceToothPurr(c) {
    const now = c.currentTime;
    const dur = rnd(0.9, 1.35);
    const outGain = c.createGain();
    outGain.gain.value = 0.34;
    outGain.connect(masterBus);
    const src = c.createBufferSource();
    src.buffer = pulseBuffer(c, rnd(12, 16), 7, 2.4);
    src.loop = true;
    const f = bp(c, 1550, 1.4);
    const g = makeEnv(c, now, 0.14, 0.5, dur * 0.45, dur * 0.4);
    src.connect(f);
    f.connect(g);
    g.connect(outGain);
    src.start(now);
    src.stop(now + dur + 0.1);
  }

  function voiceNoseSniff(c) {
    const outGain = c.createGain();
    outGain.gain.value = 0.44;
    outGain.connect(masterBus);
    const k = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < k; i++) {
      const now = c.currentTime + i * rnd(0.11, 0.15);
      const n = getPinkNoise(c);
      const f = bp(c, 2600, 1.1);
      const g = makeEnv(c, now, 0.02, 0.24, 0.02, 0.05);
      n.connect(f);
      f.connect(g);
      g.connect(outGain);
      n.start(now);
      n.stop(now + 0.13);
    }
  }

  function voiceSoftHonk(c) {
    // Affectionate happy bunny "honk-honk"
    const outGain = c.createGain();
    outGain.gain.value = 0.46;
    outGain.connect(masterBus);
    for (let i = 0; i < 2; i++) {
      const now = c.currentTime + i * 0.18;
      const base = rnd(310, 370);
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(base * 0.9, now);
      o.frequency.exponentialRampToValueAtTime(base * 1.15, now + 0.06);
      o.frequency.exponentialRampToValueAtTime(base * 0.88, now + 0.13);
      const f = bp(c, 740, 2.6);
      const g = makeEnv(c, now, 0.015, 0.34, 0.04, 0.08);
      o.connect(f);
      f.connect(g);
      g.connect(outGain);
      o.start(now);
      o.stop(now + 0.18);
    }
  }

  function voiceMeadowHop(c) {
    const now = c.currentTime;
    const outGain = c.createGain();
    outGain.gain.value = 0.56;
    outGain.connect(masterBus);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, now);
    o.frequency.exponentialRampToValueAtTime(56, now + 0.09);
    const g = makeEnv(c, now, 0.005, 0.48, 0.015, 0.11);
    o.connect(g);
    g.connect(outGain);
    o.start(now);
    o.stop(now + 0.18);
  }

  function voiceCozySqueak(c) {
    const now = c.currentTime;
    const outGain = c.createGain();
    outGain.gain.value = 0.34;
    outGain.connect(masterBus);
    const base = rnd(1050, 1280);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(base, now);
    o.frequency.exponentialRampToValueAtTime(base * 1.24, now + 0.08);
    o.frequency.exponentialRampToValueAtTime(base * 0.96, now + 0.15);
    const g = makeEnv(c, now, 0.018, 0.22, 0.04, 0.09);
    o.connect(g);
    g.connect(outGain);
    o.start(now);
    o.stop(now + 0.2);
  }

  // =========================================================================
  // 4. FOX VOICES — Joyful fox gekkering giggles, bright yips & warm hums
  // =========================================================================
  function voiceFoxGekker(c) {
    // Classic happy pet-fox giggle: 3–4 playful ascending/bouncy syllables
    const outGain = c.createGain();
    outGain.gain.value = 0.54;
    outGain.connect(masterBus);
    const count = 3 + Math.floor(Math.random() * 2);
    const startFreq = rnd(640, 760);
    for (let i = 0; i < count; i++) {
      const now = c.currentTime + i * rnd(0.11, 0.135);
      const base = startFreq * (1 + i * 0.06);
      const dur = 0.085;
      const { out: vocal } = createWarmVocalSource(c, now, dur, (param, mult) => {
        param.setValueAtTime(base * 0.9 * mult, now);
        param.exponentialRampToValueAtTime(base * 1.28 * mult, now + 0.045);
        param.exponentialRampToValueAtTime(base * 0.85 * mult, now + dur);
      });
      const f = bp(c, 1550, 2.8);
      const g = makeEnv(c, now, 0.01, 0.38, 0.025, 0.055);
      vocal.connect(f);
      f.connect(g);
      g.connect(outGain);
    }
  }

  function voiceFoxYip(c) {
    const now = c.currentTime;
    const outGain = c.createGain();
    outGain.gain.value = 0.54;
    outGain.connect(masterBus);
    const base = rnd(580, 690);
    const dur = 0.2;
    const { out: vocal } = createWarmVocalSource(c, now, dur, (param, mult) => {
      param.setValueAtTime(base * 0.85 * mult, now);
      param.exponentialRampToValueAtTime(base * 1.48 * mult, now + 0.09);
      param.exponentialRampToValueAtTime(base * 1.05 * mult, now + dur);
    });
    const f = bp(c, 1650, 3.0);
    const g = makeEnv(c, now, 0.018, 0.42, 0.06, 0.12);
    vocal.connect(f);
    f.connect(g);
    g.connect(outGain);
  }

  function voiceFoxChirp(c) {
    const now = c.currentTime;
    const outGain = c.createGain();
    outGain.gain.value = 0.46;
    outGain.connect(masterBus);
    const base = rnd(820, 980);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(base * 0.92, now);
    o.frequency.exponentialRampToValueAtTime(base * 1.32, now + 0.12);
    o.frequency.exponentialRampToValueAtTime(base * 1.14, now + 0.22);
    const g = makeEnv(c, now, 0.02, 0.24, 0.07, 0.13);
    o.connect(g);
    g.connect(outGain);
    o.start(now);
    o.stop(now + 0.28);
  }

  function voiceFoxHum(c) {
    const now = c.currentTime;
    const dur = rnd(0.65, 0.9);
    const outGain = c.createGain();
    outGain.gain.value = 0.42;
    outGain.connect(masterBus);
    const base = rnd(330, 390);
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(base, now);
    o.frequency.linearRampToValueAtTime(base * 1.08, now + dur * 0.4);
    o.frequency.linearRampToValueAtTime(base * 0.88, now + dur);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 920;
    const g = makeEnv(c, now, 0.12, 0.26, dur * 0.35, dur * 0.45);
    o.connect(lp);
    lp.connect(g);
    g.connect(outGain);
    o.start(now);
    o.stop(now + dur + 0.1);
  }

  // =========================================================================
  // 5. FROG VOICES — Authentic calming Malaysian pond ribbits & rain peeps
  // =========================================================================
  function voicePondRibbit(c) {
    // Classic two-part organic "rib-bit" with vocal sac modulation
    const outGain = c.createGain();
    outGain.gain.value = 0.62;
    outGain.connect(masterBus);

    const parts = [
      { delay: 0, dur: 0.11, f0: 210, f1: 420, res: 680 },
      { delay: 0.145, dur: 0.14, f0: 250, f1: 560, res: 860 },
    ];
    for (const p of parts) {
      const now = c.currentTime + p.delay;
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(p.f0, now);
      o.frequency.exponentialRampToValueAtTime(p.f1, now + p.dur);

      // Rapid 38Hz vocal-sac pulse makes it sound unmistakably like a real frog!
      const am = c.createOscillator();
      am.type = 'sine';
      am.frequency.value = rnd(34, 42);
      const amDepth = c.createGain();
      amDepth.gain.value = 0.32;
      const carrierGain = c.createGain();
      carrierGain.gain.value = 0.72;
      am.connect(amDepth);
      amDepth.connect(carrierGain.gain);

      const sac = bp(c, p.res, 3.2);
      sac.frequency.setValueAtTime(p.res * 0.85, now);
      sac.frequency.linearRampToValueAtTime(p.res * 1.25, now + p.dur);

      const env = makeEnv(c, now, 0.012, 0.46, p.dur * 0.4, p.dur * 0.55);
      o.connect(carrierGain);
      carrierGain.connect(sac);
      sac.connect(env);
      env.connect(outGain);

      o.start(now);
      am.start(now);
      o.stop(now + p.dur + 0.08);
      am.stop(now + p.dur + 0.08);
    }
  }

  function voiceDeepCroak(c) {
    const now = c.currentTime;
    const dur = rnd(0.32, 0.44);
    const outGain = c.createGain();
    outGain.gain.value = 0.56;
    outGain.connect(masterBus);

    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(128, now);
    o.frequency.exponentialRampToValueAtTime(162, now + dur * 0.45);
    o.frequency.exponentialRampToValueAtTime(118, now + dur);

    const am = c.createOscillator();
    am.frequency.value = 26;
    const amG = c.createGain();
    amG.gain.value = 0.25;
    const mod = c.createGain();
    mod.gain.value = 0.75;
    am.connect(amG);
    amG.connect(mod.gain);

    const sac = bp(c, 360, 2.4);
    const env = makeEnv(c, now, 0.04, 0.46, dur * 0.4, dur * 0.52);

    o.connect(mod);
    mod.connect(sac);
    sac.connect(env);
    env.connect(outGain);

    o.start(now);
    am.start(now);
    o.stop(now + dur + 0.1);
    am.stop(now + dur + 0.1);
  }

  function voiceRainPeep(c, count = 1) {
    // Sweet Malaysian night tree-frog chime peep
    const outGain = c.createGain();
    outGain.gain.value = 0.42;
    outGain.connect(masterBus);
    for (let i = 0; i < count; i++) {
      const now = c.currentTime + i * 0.21;
      const base = rnd(1180, 1420);
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(base * 0.92, now);
      o.frequency.exponentialRampToValueAtTime(base * 1.18, now + 0.09);
      const g = makeEnv(c, now, 0.014, 0.22, 0.03, 0.09);
      o.connect(g);
      g.connect(outGain);
      o.start(now);
      o.stop(now + 0.16);
    }
  }

  function voiceBubblePlop(c) {
    const now = c.currentTime;
    const outGain = c.createGain();
    outGain.gain.value = 0.46;
    outGain.connect(masterBus);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(340, now);
    o.frequency.exponentialRampToValueAtTime(860, now + 0.09);
    const g = makeEnv(c, now, 0.008, 0.34, 0.01, 0.08);
    o.connect(g);
    g.connect(outGain);
    o.start(now);
    o.stop(now + 0.14);
  }

  // =========================================================================
  // 6. SNAKE VOICES — Silky calm whispers, delicate tongue flicks & leaf rustles
  // =========================================================================
  function voiceVelvetHiss(c) {
    const now = c.currentTime;
    const dur = rnd(0.65, 0.95);
    const outGain = c.createGain();
    outGain.gain.value = 0.34;
    outGain.connect(masterBus);
    const n = getPinkNoise(c);
    // Warm bandpass instead of piercing highpass so it's soothing like silk
    const f = bp(c, 3400, 1.5);
    f.frequency.setValueAtTime(2800, now);
    f.frequency.linearRampToValueAtTime(3800, now + dur * 0.45);
    f.frequency.linearRampToValueAtTime(2400, now + dur);
    const g = makeEnv(c, now, 0.1, 0.34, dur * 0.38, dur * 0.48);
    n.connect(f);
    f.connect(g);
    g.connect(outGain);
    n.start(now);
    n.stop(now + dur + 0.1);
  }

  function voiceTongueFlick(c) {
    const outGain = c.createGain();
    outGain.gain.value = 0.36;
    outGain.connect(masterBus);
    for (let i = 0; i < 3; i++) {
      const now = c.currentTime + i * 0.085;
      const n = getPinkNoise(c);
      const f = bp(c, 2900 + i * 250, 2.2);
      const g = makeEnv(c, now, 0.01, 0.25, 0.015, 0.035);
      n.connect(f);
      f.connect(g);
      g.connect(outGain);
      n.start(now);
      n.stop(now + 0.08);
    }
  }

  function voiceSoftRattle(c) {
    const now = c.currentTime;
    const dur = rnd(0.55, 0.8);
    const outGain = c.createGain();
    outGain.gain.value = 0.28;
    outGain.connect(masterBus);
    const src = c.createBufferSource();
    src.buffer = pulseBuffer(c, rnd(28, 36), 5, 1.8);
    src.loop = true;
    const f = bp(c, 2600, 1.6);
    const g = makeEnv(c, now, 0.06, 0.42, dur * 0.4, dur * 0.48);
    src.connect(f);
    f.connect(g);
    g.connect(outGain);
    src.start(now);
    src.stop(now + dur + 0.1);
  }

  function voiceLeafRustle(c) {
    const now = c.currentTime;
    const dur = rnd(0.7, 1.0);
    const outGain = c.createGain();
    outGain.gain.value = 0.3;
    outGain.connect(masterBus);
    const n = getPinkNoise(c);
    const f = bp(c, 1650, 0.9);
    f.frequency.linearRampToValueAtTime(1050, now + dur);
    const g = makeEnv(c, now, 0.14, 0.32, dur * 0.35, dur * 0.48);
    n.connect(f);
    f.connect(g);
    g.connect(outGain);
    n.start(now);
    n.stop(now + dur + 0.1);
  }

  function playVoice(animal = 'cat', sleeping = false) {
    try {
      const c = getContext();
      if (!c) return;
      const profile = VOICE_PROFILES[animal] || VOICE_PROFILES.cat;
      const pool = sleeping ? profile.asleep : profile.awake;
      let v = pool[0];
      let guard = 0;
      do {
        v = pool[Math.floor(Math.random() * pool.length)];
        guard++;
      } while (v === lastVoice && pool.length > 1 && guard < 16);
      lastVoice = v;

      const actions = {
        // Cat
        sweetMew: () => voiceFelineMew(c, 'sweetMew'),
        kittenMew: () => voiceFelineMew(c, 'kittenMew'),
        trillMrrp: () => voiceFelineMew(c, 'trillMrrp'),
        sleepyMrrp: () => voiceFelineMew(c, 'sleepyMrrp'),
        cozyMrow: () => voiceFelineMew(c, 'cozyMrow'),
        doubleMew: () => {
          voiceFelineMew(c, 'kittenMew', 0);
          voiceFelineMew(c, 'trillMrrp', 0.28);
        },
        velvetPurr: () => voiceVelvetPurr(c, sleeping),
        chirp: () => voiceChirp(c),
        softSigh: () => voiceSoftSigh(c),
        // Dog
        warmWoof: () => voiceWarmBark(c, 'warmWoof', 1),
        playfulDoubleWoof: () => voiceWarmBark(c, 'warmWoof', 2),
        happyYip: () => voiceWarmBark(c, 'happyYip', 2),
        softBoof: () => voiceWarmBark(c, 'softBoof', 1),
        happyPant: () => voiceHappyPant(c),
        cozyGroan: () => voiceCozyGroan(c),
        // Bunny
        toothPurr: () => voiceToothPurr(c),
        noseSniff: () => voiceNoseSniff(c),
        softHonk: () => voiceSoftHonk(c),
        meadowHop: () => voiceMeadowHop(c),
        cozySqueak: () => voiceCozySqueak(c),
        // Fox
        foxGekker: () => voiceFoxGekker(c),
        foxYip: () => voiceFoxYip(c),
        foxChirp: () => voiceFoxChirp(c),
        foxHum: () => voiceFoxHum(c),
        foxGreeting: () => {
          voiceFoxChirp(c);
          setTimeout(() => voiceFoxGekker(c), 190);
        },
        // Frog
        pondRibbit: () => voicePondRibbit(c),
        deepCroak: () => voiceDeepCroak(c),
        rainPeep: () => voiceRainPeep(c, 1),
        doublePeep: () => voiceRainPeep(c, 2),
        bubblePlop: () => voiceBubblePlop(c),
        // Snake
        velvetHiss: () => voiceVelvetHiss(c),
        tongueFlick: () => voiceTongueFlick(c),
        softRattle: () => voiceSoftRattle(c),
        leafRustle: () => voiceLeafRustle(c),
      };
      if (actions[v]) actions[v]();
    } catch {
      // ignore autoplay restrictions
    }
  }

  // Gentle cozy wake-up stretch note + soft animal greeting
  function playWake(animal = 'cat') {
    try {
      const c = getContext();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.14);
      const g = makeEnv(c, now, 0.02, 0.12, 0.04, 0.22);
      osc.connect(g);
      g.connect(masterBus);
      osc.start(now);
      osc.stop(now + 0.32);
      setTimeout(() => playVoice(animal, false), 110);
    } catch {
      // ignore
    }
  }

  function playChime() {
    try {
      const c = getContext();
      if (!c) return;
      const now = c.currentTime;
      // Warm kalimba three-note botanical triad (D5 -> F#5 -> A5)
      [
        [587.33, 0],
        [739.99, 0.09],
        [880.0, 0.18],
      ].forEach(([freq, delay]) => {
        const osc = c.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + delay);
        const g = makeEnv(c, now + delay, 0.012, 0.14, 0.04, 0.38);
        osc.connect(g);
        g.connect(masterBus);
        osc.start(now + delay);
        osc.stop(now + delay + 0.46);
      });
    } catch {
      // ignore
    }
  }

  return { playVoice, playWake, playChime };
}
