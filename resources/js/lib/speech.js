const SOUND_KEY = 'linguaplay-sound-enabled';
const MUSIC_KEY = 'linguaplay-music-enabled';
const SLOW_SPEECH_KEY = 'linguaplay-slow-speech';

let audioCtx = null;
let musicMasterGain = null;
let musicTimer = null;
let currentScene = 'none';
let stepIndex = 0;
let speechDuckTimer = null;
let activeVoiceAudio = null;

const PENGUIN_VOICE_CLIPS = {
    welcome: '/audio/penguin-welcome.mp3',
    invite: '/audio/penguin-invite.mp3',
    encourage: '/audio/penguin-encourage.mp3',
    celebrate: '/audio/penguin-celebrate.mp3',
    bye: '/audio/penguin-bye.mp3',
};

const voiceAudioCache = {};

// Cozy storybook classroom theme (C Major pentatonic/major marimba + gentle bass)
const CLASSROOM_MELODY = [
    523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
    440.0, 0, 523.25, 659.25, 587.33, 0, 392.0, 0,
    523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
    587.33, 659.25, 523.25, 0, 392.0, 523.25, 0, 0,
];

const CLASSROOM_BASS = [
    130.81, 0, 0, 0, 196.0, 0, 0, 0,
    174.61, 0, 0, 0, 196.0, 0, 0, 0,
    130.81, 0, 0, 0, 164.81, 0, 0, 0,
    146.83, 0, 196.0, 0, 130.81, 0, 0, 0,
];

// Upbeat playful quiz/puzzle theme (G Major light marimba + warm bounce)
const PLAY_MELODY = [
    392.0, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 440.0,
    392.0, 440.0, 493.88, 587.33, 587.33, 0, 440.0, 0,
    392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 0,
    440.0, 587.33, 493.88, 440.0, 392.0, 0, 587.33, 0,
];

const PLAY_BASS = [
    196.0, 0, 293.66, 0, 196.0, 0, 246.94, 0,
    196.0, 0, 246.94, 0, 146.83, 0, 220.0, 0,
    196.0, 0, 293.66, 0, 164.81, 0, 246.94, 0,
    146.83, 0, 220.0, 0, 196.0, 0, 0, 0,
];

export function getSoundEnabled() {
    try {
        return localStorage.getItem(SOUND_KEY) !== '0';
    } catch {
        return true;
    }
}

export function setSoundEnabled(enabled) {
    try {
        localStorage.setItem(SOUND_KEY, enabled ? '1' : '0');
    } catch {
        // ignore
    }
    if (!enabled) {
        stopPenguinVoice();
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    }
}

export function getMusicEnabled() {
    try {
        return localStorage.getItem(MUSIC_KEY) !== '0';
    } catch {
        return true;
    }
}

export function setMusicEnabled(enabled) {
    try {
        localStorage.setItem(MUSIC_KEY, enabled ? '1' : '0');
    } catch {
        // ignore
    }
    syncMusicPlayback();
}

export function getSlowSpeech() {
    try {
        return localStorage.getItem(SLOW_SPEECH_KEY) === '1';
    } catch {
        return false;
    }
}

export function setSlowSpeech(slow) {
    try {
        localStorage.setItem(SLOW_SPEECH_KEY, slow ? '1' : '0');
    } catch {
        // ignore
    }
}

function ensureAudioContext() {
    if (typeof window === 'undefined') {
        return null;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
        return null;
    }
    if (!audioCtx) {
        audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
    if (!musicMasterGain && audioCtx) {
        musicMasterGain = audioCtx.createGain();
        musicMasterGain.gain.setValueAtTime(0.32, audioCtx.currentTime);
        musicMasterGain.connect(audioCtx.destination);
    }
    return audioCtx;
}

export function unlockAudioFromGesture() {
    const ctx = ensureAudioContext();
    if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
    }
    syncMusicPlayback();
}

function duckMusicForSpeech(durationMs = 2200) {
    if (!audioCtx || !musicMasterGain) {
        return;
    }
    const now = audioCtx.currentTime;
    musicMasterGain.gain.cancelScheduledValues(now);
    musicMasterGain.gain.setTargetAtTime(0.08, now, 0.06);

    clearTimeout(speechDuckTimer);
    speechDuckTimer = setTimeout(() => {
        restoreMusicVolume();
    }, durationMs);
}

function restoreMusicVolume() {
    clearTimeout(speechDuckTimer);
    if (!audioCtx || !musicMasterGain) {
        return;
    }
    const now = audioCtx.currentTime;
    musicMasterGain.gain.cancelScheduledValues(now);
    musicMasterGain.gain.setTargetAtTime(0.32, now, 0.18);
}

function playMusicNote(freq, duration, peak, wave, filterFreq = 2200) {
    if (!audioCtx || !musicMasterGain || audioCtx.state !== 'running' || freq <= 0) {
        return;
    }
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(musicMasterGain);

    osc.start(now);
    osc.stop(now + duration + 0.03);
}

function tickMusicStep() {
    if (!getMusicEnabled() || currentScene === 'none') {
        return;
    }
    if (!audioCtx || audioCtx.state !== 'running') {
        return;
    }

    const isPlay = currentScene === 'play';
    const melody = isPlay ? PLAY_MELODY : CLASSROOM_MELODY;
    const bass = isPlay ? PLAY_BASS : CLASSROOM_BASS;

    const idx = stepIndex % melody.length;
    const melFreq = melody[idx];
    const bassFreq = bass[idx];

    if (melFreq > 0) {
        playMusicNote(melFreq, isPlay ? 0.24 : 0.30, isPlay ? 0.045 : 0.042, 'triangle', 1900);
    }
    if (bassFreq > 0) {
        playMusicNote(bassFreq, 0.34, 0.042, 'sine', 700);
    }

    stepIndex = (stepIndex + 1) % melody.length;
}

function stopMusicLoop() {
    if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
    }
}

function syncMusicPlayback() {
    stopMusicLoop();
    if (!getMusicEnabled() || currentScene === 'none') {
        return;
    }
    if (typeof document !== 'undefined' && document.hidden) {
        return;
    }

    ensureAudioContext();
    const intervalMs = currentScene === 'play' ? 265 : 315;
    tickMusicStep();
    musicTimer = setInterval(tickMusicStep, intervalMs);
}

export function setMusicScene(scene) {
    const normalized = scene === 'play' || scene === 'classroom' ? scene : 'none';
    if (currentScene === normalized && musicTimer) {
        return;
    }
    currentScene = normalized;
    stepIndex = 0;
    syncMusicPlayback();
}

if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopMusicLoop();
        } else {
            syncMusicPlayback();
        }
    });
}

const MALE_VOICE_RE = /\b(david|mark|guy|george|ryan|steffan|christopher|eric|roger|andrew|brian|tony|davis|jason|jacob|brandon|liam|connor|male)\b/i;
const CHILD_VOICE_RE = /\b(ana|maisie)\b/i;
const BRIGHT_FEMALE_RE = /\b(jenny|aria|zira|hazel|sonia|samantha|ava|emma|libby|natasha|michelle|google uk english female|google us english)\b/i;

function pickFriendlyEnglishVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return { voice: null, isChildVoice: false };
    }
    const voices = window.speechSynthesis.getVoices() || [];
    const englishVoices = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
    if (englishVoices.length === 0) {
        return { voice: null, isChildVoice: false };
    }

    // 1. Prefer native child voices if Chromium/Edge provides them (e.g. Microsoft Ana / Maisie)
    const childVoice = englishVoices.find((v) => CHILD_VOICE_RE.test(v.name));
    if (childVoice) {
        return { voice: childVoice, isChildVoice: true };
    }

    // 2. Next prefer bright, warm female voices (explicitly excluding deep male voices)
    const nonMaleVoices = englishVoices.filter((v) => !MALE_VOICE_RE.test(v.name));
    const brightFemale =
        nonMaleVoices.find((v) => /natural/i.test(v.name) && BRIGHT_FEMALE_RE.test(v.name)) ||
        nonMaleVoices.find((v) => BRIGHT_FEMALE_RE.test(v.name)) ||
        nonMaleVoices.find((v) => /female/i.test(v.name)) ||
        nonMaleVoices.find((v) => /^en[-_]US/i.test(v.lang)) ||
        nonMaleVoices[0] ||
        englishVoices[0];

    return { voice: brightFemale || null, isChildVoice: false };
}

export function isSpeechSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopPenguinVoice() {
    if (activeVoiceAudio) {
        try {
            activeVoiceAudio.pause();
            activeVoiceAudio.currentTime = 0;
        } catch {
            // ignore
        }
        activeVoiceAudio = null;
        restoreMusicVolume();
    }
}

/**
 * Play the authentic recorded character voice clips extracted from the user's concept video:
 * - 'welcome': "Halo teman-teman! Selamat datang! Yuk, kita belajar bahasa Inggris!"
 * - 'invite': "Yuk, kita belajar bahasa Inggris!"
 * - 'encourage': "Kamu pasti bisa!"
 * - 'bye': "Dadah!"
 */
export function playPenguinVoice(clip = 'welcome', { force = false, onEnded = null } = {}) {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
        onEnded?.();
        return Promise.resolve(false);
    }
    if (!force && !getSoundEnabled()) {
        onEnded?.();
        return Promise.resolve(false);
    }

    const src = PENGUIN_VOICE_CLIPS[clip] || PENGUIN_VOICE_CLIPS.welcome;

    try {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        stopPenguinVoice();

        let audio = voiceAudioCache[clip];
        if (!audio) {
            audio = new Audio(src);
            audio.preload = 'auto';
            voiceAudioCache[clip] = audio;
        }

        audio.currentTime = 0;
        audio.volume = 0.95;
        activeVoiceAudio = audio;

        const duckMs =
            clip === 'celebrate'
                ? 9500
                : clip === 'welcome'
                  ? 6200
                  : clip === 'invite'
                    ? 3000
                    : 2200;
        duckMusicForSpeech(duckMs);

        const finish = () => {
            if (activeVoiceAudio === audio) {
                activeVoiceAudio = null;
            }
            restoreMusicVolume();
            onEnded?.();
        };

        audio.onended = finish;
        audio.onerror = finish;

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
            return playPromise
                .then(() => true)
                .catch(() => {
                    finish();
                    return false;
                });
        }
        return Promise.resolve(true);
    } catch {
        restoreMusicVolume();
        onEnded?.();
        return Promise.resolve(false);
    }
}

/**
 * Clear, light, elementary-friendly English pronunciation for vocabulary & sentences.
 */
export function speakEnglish(text, { force = false, slow = null } = {}) {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
    }
    if (!force && !getSoundEnabled()) {
        return;
    }

    try {
        stopPenguinVoice();
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(String(text));
        const { voice, isChildVoice } = pickFriendlyEnglishVoice();
        if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang;
        } else {
            utterance.lang = 'en-US';
        }
        const useSlow = slow !== null ? slow : getSlowSpeech();
        utterance.rate = useSlow ? 0.76 : 0.93;
        utterance.pitch = isChildVoice ? 1.06 : 1.22;

        duckMusicForSpeech(Math.min(4500, Math.max(1400, String(text).length * 95)));
        utterance.onend = () => restoreMusicVolume();
        utterance.onerror = () => restoreMusicVolume();

        window.speechSynthesis.speak(utterance);
    } catch {
        restoreMusicVolume();
    }
}

/**
 * Playful, bright, light-pitched character voice tailored to the cute penguin mascot
 * with kid-friendly phrase intonation for elementary students.
 */
export function speakPenguin(phrases, { force = false, slow = null } = {}) {
    if (!phrases || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
    }
    if (!force && !getSoundEnabled()) {
        return;
    }

    const segments = Array.isArray(phrases)
        ? phrases.filter(Boolean)
        : String(phrases)
              .split(/(?<=[!?])\s+/)
              .filter(Boolean);

    if (segments.length === 0) {
        return;
    }

    try {
        window.speechSynthesis.cancel();
        const { voice, isChildVoice } = pickFriendlyEnglishVoice();
        const useSlow = slow !== null ? slow : getSlowSpeech();
        const basePitch = isChildVoice ? 1.12 : 1.34;
        const baseRate = useSlow ? 0.84 : 1.0;

        const totalChars = segments.join(' ').length;
        duckMusicForSpeech(Math.min(5500, Math.max(1600, totalChars * 95)));

        segments.forEach((segment, idx) => {
            const u = new SpeechSynthesisUtterance(String(segment));
            if (voice) {
                u.voice = voice;
                u.lang = voice.lang;
            } else {
                u.lang = 'en-US';
            }
            const isExclaim = /!$/.test(String(segment).trim());
            u.pitch = Math.min(1.55, basePitch + (isExclaim && idx === 0 ? 0.08 : 0));
            u.rate = baseRate;

            if (idx === segments.length - 1) {
                u.onend = () => restoreMusicVolume();
                u.onerror = () => restoreMusicVolume();
            }
            window.speechSynthesis.speak(u);
        });
    } catch {
        restoreMusicVolume();
    }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
    if ('onvoiceschanged' in window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = () => {
            window.speechSynthesis.getVoices();
        };
    }
}

/**
 * Light, airy, cute baby-penguin chirp sound effects tailored to the plush mascot
 * (no heavy low frequencies; bright and gentle for elementary school children).
 */
export function playPenguinSound(mood = 'greet') {
    if (!getSoundEnabled()) {
        return;
    }
    const ctx = ensureAudioContext();
    if (!ctx) {
        return;
    }

    const now = ctx.currentTime;

    const softChirp = (fStart, fPeak, fEnd, offset, dur, peak = 0.068) => {
        const osc = ctx.createOscillator();
        const harmonic = ctx.createOscillator();
        const gain = ctx.createGain();
        const hGain = ctx.createGain();

        osc.type = 'sine';
        harmonic.type = 'sine';

        const t0 = now + offset;
        const tMid = t0 + dur * 0.52;
        const tEnd = t0 + dur;

        osc.frequency.setValueAtTime(fStart, t0);
        osc.frequency.exponentialRampToValueAtTime(fPeak, tMid);
        osc.frequency.exponentialRampToValueAtTime(fEnd, tEnd);

        harmonic.frequency.setValueAtTime(fStart * 1.5, t0);
        harmonic.frequency.exponentialRampToValueAtTime(fPeak * 1.5, tMid);
        harmonic.frequency.exponentialRampToValueAtTime(fEnd * 1.5, tEnd);

        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.016);
        gain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        hGain.gain.setValueAtTime(0.0001, t0);
        hGain.gain.exponentialRampToValueAtTime(peak * 0.22, t0 + 0.016);
        hGain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        osc.connect(gain);
        harmonic.connect(hGain);
        hGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(t0);
        harmonic.start(t0);
        osc.stop(tEnd + 0.02);
        harmonic.stop(tEnd + 0.02);
    };

    if (mood === 'greet') {
        // Bubbly light "Pip-piip!" greeting chirp
        softChirp(1040, 1420, 1320, 0, 0.085, 0.062);
        softChirp(1180, 1680, 1520, 0.095, 0.11, 0.068);
    } else if (mood === 'happy') {
        // Bright joyful "Twee-weet!" squeak on correct answer
        softChirp(1120, 1560, 1460, 0, 0.08, 0.06);
        softChirp(1320, 1880, 1740, 0.09, 0.12, 0.068);
    } else if (mood === 'encourage') {
        // Soft, light, friendly "Ooh-pip?" (gentle upward curl, never heavy)
        softChirp(960, 820, 900, 0, 0.11, 0.048);
        softChirp(920, 1140, 1080, 0.125, 0.11, 0.05);
    } else if (mood === 'celebrate') {
        // Happy 3-note baby penguin cheer
        softChirp(1080, 1480, 1380, 0, 0.075, 0.06);
        softChirp(1260, 1720, 1620, 0.085, 0.085, 0.065);
        softChirp(1420, 1980, 1860, 0.185, 0.15, 0.07);
    } else if (mood === 'peek') {
        // Tiny sweet footer penguin chirp
        softChirp(1280, 1660, 1540, 0, 0.075, 0.05);
        softChirp(1400, 1760, 1620, 0.085, 0.07, 0.046);
    } else {
        // Quick light "Pip!"
        softChirp(1150, 1460, 1360, 0, 0.065, 0.052);
    }
}

export function playChime(type = 'tap') {
    if (!getSoundEnabled()) {
        return;
    }
    const ctx = ensureAudioContext();
    if (!ctx) {
        return;
    }

    const now = ctx.currentTime;

    const note = (freq, startOffset, duration, gainPeak = 0.08, wave = 'sine') => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now + startOffset);

        gain.gain.setValueAtTime(0.0001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.02);
    };

    if (type === 'tap') {
        note(660, 0, 0.06, 0.045, 'sine');
    } else if (type === 'correct') {
        note(587.33, 0, 0.12, 0.065, 'sine');
        note(783.99, 0.08, 0.15, 0.072, 'sine');
        note(1046.5, 0.16, 0.22, 0.065, 'sine');
    } else if (type === 'wrong') {
        note(523.25, 0, 0.12, 0.05, 'sine');
        note(440.0, 0.10, 0.17, 0.045, 'sine');
    } else if (type === 'win') {
        note(587.33, 0, 0.11, 0.065, 'sine');
        note(783.99, 0.09, 0.11, 0.07, 'sine');
        note(987.77, 0.18, 0.13, 0.072, 'sine');
        note(1174.66, 0.28, 0.28, 0.075, 'sine');
    }
}
