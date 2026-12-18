const SOUND_KEY = 'linguaplay-sound-enabled';
const SLOW_SPEECH_KEY = 'linguaplay-slow-speech';

let audioCtx = null;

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
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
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

function pickEnglishVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return null;
    }
    const voices = window.speechSynthesis.getVoices() || [];
    const englishVoices = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
    if (englishVoices.length === 0) {
        return null;
    }

    return (
        englishVoices.find((v) => /Google US English|Microsoft.*Natural|Samantha|Aria|Jenny/i.test(v.name)) ||
        englishVoices.find((v) => /^en[-_]US/i.test(v.lang)) ||
        englishVoices[0]
    );
}

export function isSpeechSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakEnglish(text, { force = false, slow = null } = {}) {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
    }
    if (!force && !getSoundEnabled()) {
        return;
    }

    try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(String(text));
        const voice = pickEnglishVoice();
        if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang;
        } else {
            utterance.lang = 'en-US';
        }
        const useSlow = slow !== null ? slow : getSlowSpeech();
        utterance.rate = useSlow ? 0.74 : 0.94;
        utterance.pitch = 1.03;
        window.speechSynthesis.speak(utterance);
    } catch {
        // ignore browser speech errors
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
    return audioCtx;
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
        note(520, 0, 0.07, 0.05, 'triangle');
    } else if (type === 'correct') {
        note(523.25, 0, 0.14, 0.08, 'triangle');
        note(659.25, 0.09, 0.18, 0.09, 'triangle');
        note(783.99, 0.18, 0.24, 0.08, 'sine');
    } else if (type === 'wrong') {
        note(260, 0, 0.14, 0.07, 'sawtooth');
        note(215, 0.11, 0.20, 0.06, 'sawtooth');
    } else if (type === 'win') {
        note(523.25, 0, 0.13, 0.08, 'triangle');
        note(659.25, 0.11, 0.13, 0.08, 'triangle');
        note(783.99, 0.22, 0.15, 0.09, 'triangle');
        note(1046.5, 0.34, 0.32, 0.10, 'sine');
    }
}
