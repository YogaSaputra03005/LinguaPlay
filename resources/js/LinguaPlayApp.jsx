import React, { useEffect, useRef, useState } from 'react';
import {
    apiCheckClassroom,
    apiLogin,
    apiLogout,
    apiMe,
    fetchTemplateBank,
} from './lib/api';
import {
    getMusicEnabled,
    getSoundEnabled,
    isSpeechSupported,
    playChime,
    playPenguinSound,
    playPenguinVoice,
    setMusicEnabled,
    setMusicScene,
    setSoundEnabled,
    speakEnglish,
    speakPenguin,
    stopPenguinVoice,
    unlockAudioFromGesture,
} from './lib/speech';
import ClassroomBackdrop from './components/ClassroomBackdrop';
import GameArena from './components/GameArena';
import {
    AdminDashboard,
    ParentDashboard,
    SchoolDashboard,
    SubscriptionLockedScreen,
} from './components/RoleDashboards';
import TeacherDashboard from './components/TeacherDashboard';
import {
    IconArrowLeft,
    IconBook,
    IconCheck,
    IconMusic,
    IconPlay,
    IconPuzzle,
    IconRefresh,
    IconSchool,
    IconSpeaker,
    IconUsers,
    IconVolumeOff,
    IllustrationPlate,
} from './components/Icons';

const DEMO_SENTENCE = ['English', 'is', 'fun', 'to', 'learn'];
const DEMO_SHUFFLED = ['fun', 'English', 'learn', 'is', 'to'];

const PILL_COLORS = [
    'bg-[#F1934B] text-white hover:bg-[#DC7D36]',
    'bg-[#4587EE] text-white hover:bg-[#3173DB]',
    'bg-[#38A57B] text-white hover:bg-[#2B8C66]',
    'bg-[#E6A325] text-white hover:bg-[#CC8D17]',
    'bg-[#5D66B8] text-white hover:bg-[#4952A3]',
];

function SparkleAccent({ className = 'w-5 h-5 text-[#F0B44C]' }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
            <path d="M12 1.5l2.4 7.6 7.6 2.4-7.6 2.4-2.4 7.6-2.4-7.6L2 11.5l7.6-2.4z" />
        </svg>
    );
}

function PenguinFootprintsAccent() {
    return (
        <svg viewBox="0 0 42 26" className="w-8 h-5 text-[#43546D]/60 inline-block ml-1.5" fill="currentColor" aria-hidden="true">
            <g transform="translate(11, 14) rotate(-20)">
                <ellipse cx="0" cy="2" rx="4.2" ry="5.5" />
                <circle cx="-4.2" cy="-5" r="2.1" />
                <circle cx="0" cy="-6.8" r="2.2" />
                <circle cx="4.2" cy="-5" r="2.1" />
            </g>
            <g transform="translate(29, 17) rotate(14)">
                <ellipse cx="0" cy="2" rx="3.8" ry="5" />
                <circle cx="-3.8" cy="-4.5" r="1.9" />
                <circle cx="0" cy="-6.2" r="2" />
                <circle cx="3.8" cy="-4.5" r="1.9" />
            </g>
        </svg>
    );
}

const GREETING_CAPTIONS = [
    'Halo teman-teman!',
    'Selamat datang di LinguaPlay!',
    'Yuk, kita belajar Bahasa Inggris!',
];

const PENGUIN_ACTIONS = [
    { id: 'greet', label: 'Sapa', voice: 'welcome', caption: 'Halo teman-teman!' },
    { id: 'encourage', label: 'Semangat', voice: 'encourage', caption: 'Kamu pasti bisa!' },
    { id: 'bye', label: 'Dadah', voice: 'bye', caption: 'Dadah! Sampai jumpa!' },
];

function MiniSentenceWorkbench() {
    const [picked, setPicked] = useState(['English', 'is']);
    const [mascotMode, setMascotMode] = useState('greet'); // 'idle' | 'greet' | 'encourage' | 'bye'
    const [captionIndex, setCaptionIndex] = useState(0);
    const [audioNeedsTap, setAudioNeedsTap] = useState(false);
    const [useStaticMascot, setUseStaticMascot] = useState(() => {
        if (typeof window !== 'undefined' && window.matchMedia) {
            return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        }
        return false;
    });

    const idleVideoRef = useRef(null);
    const greetVideoRef = useRef(null);
    const encourageVideoRef = useRef(null);
    const byeVideoRef = useRef(null);
    const hasAutoStartedRef = useRef(false);
    const tapCycleRef = useRef(0);

    const remaining = DEMO_SHUFFLED.filter((w) => !picked.includes(w));
    const completed = picked.join(' ') === DEMO_SENTENCE.join(' ');

    const getVideoRef = (mode) => {
        if (mode === 'greet') return greetVideoRef.current;
        if (mode === 'encourage') return encourageVideoRef.current;
        if (mode === 'bye') return byeVideoRef.current;
        return idleVideoRef.current;
    };

    const playMascotAnimation = (mode, { fromUserClick = false, withVoice = true } = {}) => {
        const action = PENGUIN_ACTIONS.find((a) => a.id === mode);
        setMascotMode(mode);
        if (mode === 'greet') {
            setCaptionIndex(0);
        }

        // Pause other one-shot videos so only active action + background idle run cleanly
        ['greet', 'encourage', 'bye'].forEach((other) => {
            if (other !== mode) {
                const otherEl = getVideoRef(other);
                if (otherEl && !otherEl.paused) {
                    try {
                        otherEl.pause();
                    } catch {
                        // ignore
                    }
                }
            }
        });

        const video = getVideoRef(mode);
        if (video && !useStaticMascot) {
            try {
                if (fromUserClick || mode !== 'greet' || video.ended || video.currentTime > 0.35) {
                    video.currentTime = 0;
                }
                const vp = video.play();
                if (vp && typeof vp.catch === 'function') {
                    vp.catch(() => {});
                }
            } catch {
                // fallback silently
            }
        }

        if (withVoice && action) {
            playPenguinVoice(action.voice, { force: fromUserClick }).then((played) => {
                if (played) {
                    setAudioNeedsTap(false);
                } else if (!fromUserClick && mode === 'greet' && getSoundEnabled()) {
                    setAudioNeedsTap(true);
                }
            });
        }
    };

    const handleGreetCanPlay = () => {
        if (hasAutoStartedRef.current) {
            return;
        }
        hasAutoStartedRef.current = true;
        playMascotAnimation('greet', { fromUserClick: false, withVoice: true });
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            if (!hasAutoStartedRef.current) {
                hasAutoStartedRef.current = true;
                playMascotAnimation('greet', { fromUserClick: false, withVoice: true });
            }
        }, 120);
        return () => {
            clearTimeout(timer);
            stopPenguinVoice();
        };
    }, []);

    const handleGreetTimeUpdate = () => {
        if (mascotMode !== 'greet') {
            return;
        }
        const video = greetVideoRef.current;
        if (!video) {
            return;
        }
        const t = video.currentTime;
        const nextIdx = t < 1.45 ? 0 : t < 3.05 ? 1 : 2;
        setCaptionIndex((prev) => (prev === nextIdx ? prev : nextIdx));
    };

    const handleActionEnded = (endedMode) => {
        setMascotMode((current) => (current === endedMode ? 'idle' : current));
        if (endedMode === 'greet') {
            setCaptionIndex(-1);
        }
        // Ensure calm blinking idle loop is actively running
        const idleEl = idleVideoRef.current;
        if (idleEl && idleEl.paused) {
            idleEl.play().catch(() => {});
        }
    };

    const triggerAction = (mode) => {
        unlockAudioFromGesture();
        playMascotAnimation(mode, { fromUserClick: true, withVoice: true });
    };

    const handleMascotTap = () => {
        unlockAudioFromGesture();
        if (audioNeedsTap) {
            playMascotAnimation('greet', { fromUserClick: true, withVoice: true });
            return;
        }
        const order = ['encourage', 'bye', 'greet'];
        const nextMode = order[tapCycleRef.current % order.length];
        tapCycleRef.current += 1;
        playMascotAnimation(nextMode, { fromUserClick: true, withVoice: true });
    };

    const tapWord = (word) => {
        playChime('tap');
        speakEnglish(word);
        const next = [...picked, word];
        setPicked(next);
        if (next.join(' ') === DEMO_SENTENCE.join(' ')) {
            setTimeout(() => {
                playPenguinSound('happy');
                playChime('correct');
                playMascotAnimation('encourage', { fromUserClick: false, withVoice: false });
                speakPenguin(['Yay! Great job!', 'English is fun to learn!']);
            }, 260);
        }
    };

    const isSpeakingAction = mascotMode !== 'idle';
    const bubbleText = completed
        ? 'Yay! Hebat sekali! "English is fun to learn!"'
        : mascotMode === 'greet' && captionIndex >= 0
          ? GREETING_CAPTIONS[captionIndex]
          : mascotMode === 'encourage'
            ? 'Kamu pasti bisa! Ayo coba terus!'
            : mascotMode === 'bye'
              ? 'Dadah! Sampai jumpa lagi ya!'
              : 'Halo! Ayo Belajar Bahasa Inggris Sambil Bermain!';

    return (
        <div className="relative pt-16 sm:pt-[72px]">
            {/* Speech bubble sits cleanly ABOVE the white card so it NEVER overlaps the card title */}
            <div className="absolute -top-1 left-24 sm:left-28 z-30 bg-white border-2 border-[#E2D9C5] rounded-2xl px-3.5 py-2 shadow-md max-w-[290px]">
                <span
                    aria-hidden="true"
                    className="absolute -left-2 bottom-3 w-3.5 h-3.5 bg-white border-l-2 border-b-2 border-[#E2D9C5] rotate-45"
                />
                <p className="text-xs font-extrabold text-[#16263E] leading-snug relative flex items-center gap-1.5">
                    {isSpeakingAction && (
                        <span
                            aria-hidden="true"
                            className="inline-block w-2 h-2 rounded-full bg-[#E86441] animate-pulse shrink-0"
                        />
                    )}
                    <span>{bubbleText}</span>
                </p>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 relative">
                    {audioNeedsTap && !completed ? (
                        <button
                            type="button"
                            onClick={() => triggerAction('greet')}
                            className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#E86441] hover:underline cursor-pointer"
                        >
                            <IconSpeaker className="w-3 h-3" />
                            <span>Ketuk untuk dengar suara</span>
                        </button>
                    ) : (
                        PENGUIN_ACTIONS.map((act) => {
                            const active = mascotMode === act.id;
                            return (
                                <button
                                    key={act.id}
                                    type="button"
                                    onClick={() => triggerAction(act.id)}
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold transition cursor-pointer border ${
                                        active
                                            ? 'bg-[#E86441] text-white border-[#E86441]'
                                            : 'bg-[#FFF7ED] text-[#43546D] border-[#EFE2CC] hover:border-[#E86441] hover:text-[#E86441]'
                                    }`}
                                >
                                    {act.label}
                                </button>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Multi-animation transparent penguin anchored firmly in place (zero flicker layer stack) */}
            <button
                type="button"
                onClick={handleMascotTap}
                title="Ketuk Maskot Penguin untuk ganti ekspresi & suara!"
                className="absolute -top-2 sm:-top-3 left-0 sm:-left-6 z-30 cursor-pointer bg-transparent border-0 p-0 focus-visible:rounded-2xl"
            >
                {useStaticMascot ? (
                    <img
                        src="/images/penguin-greet-poster.png?v=clean"
                        alt="Maskot Penguin LinguaPlay"
                        className="w-24 sm:w-28 aspect-[3/4] object-contain select-none drop-shadow-[0_6px_12px_rgba(22,38,62,0.16)]"
                    />
                ) : (
                    <div className="relative w-24 sm:w-28 aspect-[3/4] select-none pointer-events-none drop-shadow-[0_6px_12px_rgba(22,38,62,0.16)]">
                        {/* Continuous blinking + calm breathing idle loop underneath */}
                        <video
                            ref={idleVideoRef}
                            src="/video/penguin-idle.webm?v=1"
                            poster="/images/penguin-greet-poster.png?v=clean"
                            muted
                            autoPlay
                            loop
                            playsInline
                            preload="auto"
                            onError={() => setUseStaticMascot(true)}
                            aria-label="Maskot Penguin LinguaPlay berkedip"
                            className={`absolute inset-0 w-full h-full object-contain transform-gpu transition-opacity duration-150 ${
                                mascotMode === 'idle' ? 'opacity-100' : 'opacity-0'
                            }`}
                        />

                        {/* Greeting wave + speech animation */}
                        <video
                            ref={greetVideoRef}
                            src="/video/penguin-greet.webm?v=24fps-clean"
                            muted
                            playsInline
                            preload="auto"
                            onCanPlay={handleGreetCanPlay}
                            onTimeUpdate={handleGreetTimeUpdate}
                            onEnded={() => handleActionEnded('greet')}
                            aria-label="Maskot Penguin menyapa"
                            className={`absolute inset-0 w-full h-full object-contain transform-gpu transition-opacity duration-150 ${
                                mascotMode === 'greet' ? 'opacity-100' : 'opacity-0'
                            }`}
                        />

                        {/* Thumbs-up encouraging animation ("Kamu pasti bisa!") */}
                        <video
                            ref={encourageVideoRef}
                            src="/video/penguin-encourage.webm?v=1"
                            muted
                            playsInline
                            preload="auto"
                            onEnded={() => handleActionEnded('encourage')}
                            aria-label="Maskot Penguin memberi semangat"
                            className={`absolute inset-0 w-full h-full object-contain transform-gpu transition-opacity duration-150 ${
                                mascotMode === 'encourage' ? 'opacity-100' : 'opacity-0'
                            }`}
                        />

                        {/* Cheerful goodbye wave animation ("Dadah!") */}
                        <video
                            ref={byeVideoRef}
                            src="/video/penguin-bye.webm?v=1"
                            muted
                            playsInline
                            preload="auto"
                            onEnded={() => handleActionEnded('bye')}
                            aria-label="Maskot Penguin melambaikan tangan"
                            className={`absolute inset-0 w-full h-full object-contain transform-gpu transition-opacity duration-150 ${
                                mascotMode === 'bye' ? 'opacity-100' : 'opacity-0'
                            }`}
                        />
                    </div>
                )}
            </button>

            <div className="lp-sheet rounded-3xl p-5 sm:p-7 relative z-10">
                <div className="flex items-center justify-between gap-3 pb-4 pl-20 sm:pl-20 border-b border-[#EFE8D8]">
                    <div className="min-w-0">
                        <h2 className="font-display text-lg sm:text-xl font-bold text-[#16263E] leading-tight">
                            Coba Langsung Susun Kalimat
                        </h2>
                        <p className="text-xs font-semibold text-[#43546D] mt-0.5">
                            Terjemahkan: &ldquo;Bahasa Inggris menyenangkan untuk dipelajari&rdquo;
                        </p>
                    </div>
                    {isSpeechSupported() && (
                        <button
                            type="button"
                            onClick={() => speakEnglish('English is fun to learn', { force: true })}
                            className="lp-tile p-2.5 rounded-xl text-[#16263E] cursor-pointer shrink-0"
                            title="Dengarkan kalimat contoh"
                        >
                            <IconSpeaker className="w-5 h-5" />
                        </button>
                    )}
                </div>

                <div
                    className={`mt-4 rounded-2xl p-4 min-h-[72px] border-2 flex flex-wrap items-center gap-2 transition ${
                        completed
                            ? 'bg-[#E6F4EE] border-[#157A58]'
                            : 'bg-[#F8FBFE] border-dashed border-[#B9CEDF]'
                    }`}
                >
                    {picked.length === 0 ? (
                        <span className="text-xs font-bold text-[#43546D]">
                            Ketuk kepingan kata di bawah untuk merangkai kalimat...
                        </span>
                    ) : (
                        picked.map((word, idx) => (
                            <button
                                key={word}
                                type="button"
                                onClick={() => {
                                    playChime('tap');
                                    setPicked((prev) => prev.filter((w) => w !== word));
                                }}
                                className={`px-4 py-2 rounded-xl font-display text-base font-bold cursor-pointer shadow-sm transition ${
                                    completed
                                        ? 'bg-[#157A58] text-white'
                                        : PILL_COLORS[idx % PILL_COLORS.length]
                                }`}
                            >
                                {word}
                            </button>
                        ))
                    )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                        {remaining.map((word) => (
                            <button
                                key={word}
                                type="button"
                                onClick={() => tapWord(word)}
                                className="lp-tile px-3.5 py-2 rounded-xl font-display text-base font-bold text-[#16263E] cursor-pointer"
                            >
                                {word}
                            </button>
                        ))}
                    </div>

                    {picked.length > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                playChime('tap');
                                setPicked([]);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-extrabold text-[#16263E] hover:border-[#16263E] cursor-pointer shadow-xs transition"
                        >
                            <IconRefresh className="w-3.5 h-3.5" />
                            <span>Ulangi</span>
                        </button>
                    )}
                </div>

                {completed && (
                    <div className="mt-4 p-3 rounded-xl bg-[#E6F4EE] text-[#0F5940] text-xs font-extrabold flex items-center justify-between gap-2 lp-pop">
                        <span className="inline-flex items-center gap-1.5">
                            <IconCheck className="w-4 h-4" />
                            <span>Tepat! &ldquo;English is fun to learn&rdquo; — siap mencoba 48 tantangan lainnya!</span>
                        </span>
                    </div>
                )}

                <div className="mt-5 pt-4 border-t border-[#EFE8D8]">
                    <div className="flex items-center justify-between mb-2.5">
                        <span className="text-xs font-extrabold text-[#43546D]">
                            Contoh Kartu Suara Kosakata (Ketuk untuk mendengar):
                        </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {[
                            [
                                'Apple',
                                'Apel',
                                'apple',
                                'bg-[#FEF0ED] border-[#F6C6BA] hover:border-[#E86441]',
                                'text-[#E86441]',
                            ],
                            [
                                'Bicycle',
                                'Sepeda',
                                'bicycle',
                                'bg-[#EDF8FC] border-[#BBE0EE] hover:border-[#3F8DD1]',
                                'text-[#3F8DD1]',
                            ],
                            [
                                'Library',
                                'Perpustakaan',
                                'library',
                                'bg-[#FEF8E6] border-[#F0D99B] hover:border-[#D99B1C]',
                                'text-[#C58714]',
                            ],
                        ].map(([en, idWord, icon, cardTone, iconTone]) => (
                            <button
                                key={en}
                                type="button"
                                onClick={() => {
                                    playChime('tap');
                                    speakEnglish(en, { force: true });
                                }}
                                className={`relative rounded-2xl border-2 px-2.5 py-2 text-left flex items-center gap-2 cursor-pointer transition hover:-translate-y-0.5 ${cardTone}`}
                            >
                                <IllustrationPlate name={icon} className="w-8 h-8 shrink-0" />
                                <div className="min-w-0 pr-3.5">
                                    <div className="font-display text-sm font-bold text-[#16263E] leading-tight">{en}</div>
                                    <div className="text-[10.5px] font-semibold text-[#43546D] leading-tight">{idWord}</div>
                                </div>
                                <IconSpeaker className={`w-3.5 h-3.5 absolute top-1.5 right-1.5 ${iconTone}`} />
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function LoginScreen({ onSuccess, onBack, onPlayTemplate }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            const res = await apiLogin(email.trim(), password);
            onSuccess(res);
        } catch (err) {
            setError(err.message || 'Gagal masuk ke akun.');
        } finally {
            setBusy(false);
        }
    };

    const fillDemo = (demoEmail) => {
        setEmail(demoEmail);
        setPassword('password123');
        setError('');
    };

    return (
        <div className="relative min-h-screen flex flex-col justify-center px-4 py-10">
            <ClassroomBackdrop variant="soft" />

            <div className="relative z-10 max-w-md w-full mx-auto space-y-5 lp-pop">
                <button
                    type="button"
                    onClick={onBack}
                    className="lp-tile inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-bold text-[#16263E] cursor-pointer"
                >
                    <IconArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Beranda</span>
                </button>

                <div className="lp-sheet rounded-3xl p-6 sm:p-8 relative">
                    <div className="flex items-center gap-3.5 mb-2">
                        <img
                            src="/images/penguin-avatar.png"
                            alt="Maskot LinguaPlay"
                            className="w-16 h-16 rounded-2xl bg-[#FEF5DC] border-2 border-[#F1D593] p-1 object-contain shrink-0"
                        />
                        <div>
                            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#16263E]">
                                Masuk Akun LinguaPlay
                            </h1>
                            <p className="text-xs sm:text-sm text-[#43546D]">
                                Satu pintu login untuk Guru, Sekolah, Wali Murid, dan Admin.
                            </p>
                        </div>
                    </div>

                    {error && (
                        <div className="mt-4 p-3 rounded-xl bg-[#FCE7E1] border border-[#E86441] text-xs font-bold text-[#8A230D]">
                            {error}
                        </div>
                    )}

                    <form onSubmit={submit} className="mt-5 space-y-4">
                        <div>
                            <label className="block text-xs font-extrabold text-[#43546D] mb-1">Alamat Email</label>
                            <input
                                type="email"
                                required
                                autoComplete="username"
                                placeholder="nama@sekolah.sch.id"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-bold text-[#16263E]"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-extrabold text-[#43546D] mb-1">Kata Sandi</label>
                            <input
                                type="password"
                                required
                                autoComplete="current-password"
                                placeholder="Masukkan kata sandi"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-bold text-[#16263E]"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={busy}
                            className="lp-btn-ink w-full py-3 rounded-xl font-display text-lg font-bold cursor-pointer"
                        >
                            {busy ? 'Memeriksa Akun...' : 'Masuk Sekarang'}
                        </button>
                    </form>

                    <div className="mt-6 pt-5 border-t border-[#EFE8D8]">
                        <p className="text-xs font-extrabold text-[#43546D] mb-2.5">
                            Akun Demo Siap Uji (Klik untuk isi otomatis, sandi: password123):
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                ['Guru', 'guru@linguaplay.id'],
                                ['Sekolah', 'sekolah@linguaplay.id'],
                                ['Wali Murid', 'wali@linguaplay.id'],
                                ['Admin', 'admin@linguaplay.id'],
                            ].map(([role, mail]) => (
                                <button
                                    key={mail}
                                    type="button"
                                    onClick={() => fillDemo(mail)}
                                    className="lp-tile px-3 py-2 rounded-xl text-left cursor-pointer"
                                >
                                    <div className="text-xs font-extrabold text-[#16263E]">{role}</div>
                                    <div className="text-[11px] text-[#43546D] truncate">{mail}</div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="text-center">
                    <button
                        type="button"
                        onClick={onPlayTemplate}
                        className="text-sm font-extrabold text-[#E86441] hover:underline cursor-pointer bg-white/85 px-4 py-2 rounded-full border border-[#F2C4B5]"
                    >
                        Ingin langsung bermain tanpa akun? Coba Mode Latihan Bebas →
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function LinguaPlayApp() {
    const [booting, setBooting] = useState(true);
    const [screen, setScreen] = useState('home');
    const [auth, setAuth] = useState({ authenticated: false, user: null, school: null });

    const [templateUnits, setTemplateUnits] = useState([]);
    const [classroomContext, setClassroomContext] = useState(null);
    const [returnToTeacher, setReturnToTeacher] = useState(false);

    const [classCodeInput, setClassCodeInput] = useState('');
    const [joiningClass, setJoiningClass] = useState(false);

    const [soundOn, setSoundOn] = useState(() => getSoundEnabled());
    const [musicOn, setMusicOn] = useState(() => getMusicEnabled());
    const [installPrompt, setInstallPrompt] = useState(null);
    const [toast, setToast] = useState('');

    useEffect(() => {
        const wakeAudio = () => {
            unlockAudioFromGesture();
        };
        window.addEventListener('pointerdown', wakeAudio, { once: true });
        window.addEventListener('keydown', wakeAudio, { once: true });
        return () => {
            window.removeEventListener('pointerdown', wakeAudio);
            window.removeEventListener('keydown', wakeAudio);
        };
    }, []);

    useEffect(() => {
        const handleGlobalEscape = (e) => {
            if (e.key !== 'Escape') {
                return;
            }
            const dialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter(
                (el) => el.getAttribute('data-no-esc') !== 'true'
            );
            if (dialogs.length === 0) {
                return;
            }
            const topDialog = dialogs[dialogs.length - 1];
            const closeBtn = Array.from(topDialog.querySelectorAll('button')).find((btn) => {
                const label = (btn.getAttribute('aria-label') || '').trim();
                const text = (btn.textContent || '').trim();
                return /^Tutup/i.test(label) || text === 'Batal' || text === 'Tutup';
            });
            if (closeBtn) {
                e.preventDefault();
                closeBtn.click();
            }
        };
        window.addEventListener('keydown', handleGlobalEscape);
        return () => window.removeEventListener('keydown', handleGlobalEscape);
    }, []);

    useEffect(() => {
        if (screen === 'home') {
            setMusicScene('classroom');
        } else if (screen !== 'play') {
            setMusicScene('none');
        }
    }, [screen]);

    const notify = (msg) => {
        if (!msg) {
            return;
        }
        setToast(msg);
    };

    useEffect(() => {
        if (!toast) {
            return;
        }
        const t = setTimeout(() => setToast(''), 3400);
        return () => clearTimeout(t);
    }, [toast]);

    useEffect(() => {
        const handler = (e) => {
            e.preventDefault();
            setInstallPrompt(e);
        };
        window.addEventListener('beforeinstallprompt', handler);
        return () => window.removeEventListener('beforeinstallprompt', handler);
    }, []);

    const routeForRole = (payload) => {
        const role = payload?.user?.role;
        if (role === 'admin') {
            return 'admin';
        }
        if (role === 'school') {
            return 'school';
        }
        if (role === 'parent') {
            return 'parent';
        }
        if (role === 'teacher') {
            return payload?.school?.is_active ? 'teacher' : 'locked';
        }
        return 'home';
    };

    useEffect(() => {
        let savedNav = null;
        try {
            const raw = sessionStorage.getItem('linguaplay-active-nav-v1');
            if (raw) {
                savedNav = JSON.parse(raw);
            }
        } catch {
            savedNav = null;
        }

        Promise.all([apiMe().catch(() => null), fetchTemplateBank()])
            .then(async ([me, units]) => {
                setTemplateUnits(units);
                if (me?.authenticated && me.user) {
                    setAuth(me);
                    const roleScreen = routeForRole(me);
                    if (savedNav?.screen === 'play' && savedNav?.classCode && roleScreen === 'teacher') {
                        try {
                            const ctx = await apiCheckClassroom(savedNav.classCode);
                            setClassroomContext(ctx);
                            setReturnToTeacher(true);
                            setScreen('play');
                            return;
                        } catch {
                            // fall through to role screen
                        }
                    }
                    setScreen(roleScreen);
                    return;
                }

                if (savedNav?.screen === 'play') {
                    if (savedNav.classCode) {
                        try {
                            const ctx = await apiCheckClassroom(savedNav.classCode);
                            setClassroomContext(ctx);
                            setReturnToTeacher(false);
                            setScreen('play');
                            return;
                        } catch {
                            // fall through
                        }
                    } else if (units.length > 0) {
                        setScreen('play');
                    }
                } else if (savedNav?.screen === 'login') {
                    setScreen('login');
                }
            })
            .finally(() => setBooting(false));
    }, []);

    useEffect(() => {
        if (booting) {
            return;
        }
        try {
            if (screen === 'home') {
                sessionStorage.removeItem('linguaplay-active-nav-v1');
            } else {
                sessionStorage.setItem(
                    'linguaplay-active-nav-v1',
                    JSON.stringify({
                        screen,
                        classCode: classroomContext?.classroom?.class_code || null,
                        returnToTeacher,
                    })
                );
            }
        } catch {
            // ignore storage errors
        }
    }, [booting, screen, classroomContext, returnToTeacher]);

    const startTemplatePlay = async () => {
        playPenguinVoice('invite');
        let units = templateUnits;
        if (units.length === 0) {
            units = await fetchTemplateBank();
            setTemplateUnits(units);
        }
        setClassroomContext(null);
        setReturnToTeacher(false);
        setScreen('play');
    };

    const joinClassroomByCode = async (codeToJoin, fromTeacher = false) => {
        const trimmed = String(codeToJoin || '').trim();
        if (!trimmed) {
            notify('Masukkan 4 digit kode kelas terlebih dahulu.');
            return;
        }
        setJoiningClass(true);
        try {
            const res = await apiCheckClassroom(trimmed);
            setClassroomContext(res);
            setReturnToTeacher(fromTeacher);
            setScreen('play');
        } catch (err) {
            notify(err.message || 'Kode kelas tidak ditemukan.');
        } finally {
            setJoiningClass(false);
        }
    };

    const handleLogout = async () => {
        playPenguinVoice('bye');
        try {
            await apiLogout();
        } catch {
            // ignore
        }
        setAuth({ authenticated: false, user: null, school: null });
        setScreen('home');
        notify('Anda telah keluar dari akun.');
    };

    if (booting) {
        return (
            <div className="min-h-screen bg-[#FBF8F1] grid place-items-center">
                <div className="text-center space-y-2">
                    <img
                        src="/images/penguin-mascot.png"
                        alt="LinguaPlay"
                        className="w-24 h-auto mx-auto lp-mascot-float"
                    />
                    <div className="font-display text-4xl font-bold text-[#16263E]">
                        Lingua<span className="text-[#E86441]">Play</span>
                    </div>
                    <p className="text-sm font-bold text-[#43546D]">Menyiapkan ruang kelas Bahasa Inggris...</p>
                </div>
            </div>
        );
    }

    return (
        <>
            {screen === 'play' && (
                <GameArena
                    units={classroomContext ? classroomContext.units : templateUnits}
                    classroomContext={classroomContext}
                    onExit={() => setScreen(returnToTeacher && auth.authenticated ? routeForRole(auth) : 'home')}
                    onNotify={notify}
                    onAudioChange={() => {
                        setSoundOn(getSoundEnabled());
                        setMusicOn(getMusicEnabled());
                    }}
                />
            )}

            {screen === 'login' && (
                <LoginScreen
                    onBack={() => setScreen('home')}
                    onPlayTemplate={startTemplatePlay}
                    onSuccess={(payload) => {
                        setAuth(payload);
                        setScreen(routeForRole(payload));
                    }}
                />
            )}

            {screen === 'admin' && auth.authenticated && (
                <AdminDashboard
                    auth={auth}
                    onLogout={handleLogout}
                    onUserUpdated={(res) => setAuth(res)}
                    onGoHome={() => setScreen('home')}
                    onNotify={notify}
                />
            )}

            {screen === 'school' && auth.authenticated && (
                <SchoolDashboard
                    auth={auth}
                    onLogout={handleLogout}
                    onUserUpdated={(res) => setAuth(res)}
                    onGoHome={() => setScreen('home')}
                    onNotify={notify}
                />
            )}

            {screen === 'teacher' && auth.authenticated && (
                <TeacherDashboard
                    auth={auth}
                    onLogout={handleLogout}
                    onUserUpdated={(res) => setAuth(res)}
                    onGoHome={() => setScreen('home')}
                    onLaunchClassroomGame={(code) => joinClassroomByCode(code, true)}
                    onNotify={notify}
                />
            )}

            {screen === 'locked' && auth.authenticated && (
                <SubscriptionLockedScreen
                    auth={auth}
                    onLogout={handleLogout}
                    onGoHome={startTemplatePlay}
                />
            )}

            {screen === 'parent' && auth.authenticated && (
                <ParentDashboard
                    auth={auth}
                    onLogout={handleLogout}
                    onUserUpdated={(res) => setAuth(res)}
                    onGoHome={() => setScreen('home')}
                    onNotify={notify}
                />
            )}

            {screen === 'home' && (
                <div className="min-h-screen flex flex-col bg-[#FBF8F1] overflow-x-clip">
                    <header className="relative z-20 border-b border-[#EAE3D3] bg-[#FBF8F1]">
                        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-xl bg-[#FEF4DC] border-2 border-[#F1D593] p-0.5 overflow-hidden grid place-items-center shrink-0">
                                    <img
                                        src="/images/penguin-avatar.png"
                                        alt="LinguaPlay"
                                        className="w-full h-full object-contain"
                                    />
                                </div>
                                <div>
                                    <span className="font-display text-2xl font-bold text-[#16263E] tracking-tight">
                                        Lingua<span className="text-[#E86441]">Play</span>
                                    </span>
                                    <span className="block text-xs font-bold text-[#43546D]">
                                        Interactive English Workbook
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const next = !musicOn;
                                        setMusicOn(next);
                                        setMusicEnabled(next);
                                    }}
                                    title={musicOn ? 'Matikan musik latar' : 'Putar musik belajar'}
                                    aria-label={musicOn ? 'Matikan musik' : 'Nyalakan musik'}
                                    className={`lp-tile px-3 py-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-extrabold cursor-pointer ${
                                        musicOn ? 'text-[#157A58]' : 'text-[#43546D]'
                                    }`}
                                >
                                    <IconMusic className="w-4 h-4" muted={!musicOn} />
                                    <span className="hidden sm:inline">{musicOn ? 'Musik' : 'Musik Mati'}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        const next = !soundOn;
                                        setSoundOn(next);
                                        setSoundEnabled(next);
                                    }}
                                    title={soundOn ? 'Matikan suara karakter & pelafalan' : 'Nyalakan suara'}
                                    aria-label={soundOn ? 'Matikan suara' : 'Nyalakan suara'}
                                    className="lp-tile p-2.5 rounded-xl text-[#16263E] cursor-pointer"
                                >
                                    {soundOn ? (
                                        <IconSpeaker className="w-5 h-5" />
                                    ) : (
                                        <IconVolumeOff className="w-5 h-5 text-[#E86441]" />
                                    )}
                                </button>

                                {installPrompt && (
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            installPrompt.prompt();
                                            await installPrompt.userChoice;
                                            setInstallPrompt(null);
                                        }}
                                        className="lp-tile px-3.5 py-2 rounded-xl text-xs font-extrabold text-[#157A58] cursor-pointer"
                                    >
                                        Pasang Aplikasi Chrome
                                    </button>
                                )}

                                {auth.authenticated ? (
                                    <button
                                        type="button"
                                        onClick={() => setScreen(routeForRole(auth))}
                                        className="lp-btn-ink px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                                    >
                                        Dashboard {auth.user.name}
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setScreen('login')}
                                        className="lp-btn-ink px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                                    >
                                        Masuk Akun
                                    </button>
                                )}
                            </div>
                        </div>
                    </header>

                    {/* Band 1: Full-Bleed Illustrated Classroom Hero Banner */}
                    <section className="relative overflow-hidden border-b border-[#E5D5B5]">
                        <ClassroomBackdrop variant="hero" />

                        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-10 sm:pb-14 w-full">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                                <div className="lg:col-span-6 bg-white/92 backdrop-blur-md rounded-[28px] p-6 sm:p-8 shadow-[0_18px_40px_rgba(22,38,62,0.12)] border border-white/90 space-y-5">
                                    <h1 className="font-display text-4xl sm:text-[46px] font-bold text-[#0F172A] leading-[1.12] tracking-tight">
                                        Belajar{' '}
                                        <span className="text-[#E04A26]">Kosakata &amp; Merangkai Kalimat</span>{' '}
                                        Bahasa Inggris Sambil Bermain
                                    </h1>

                                    <p className="text-sm sm:text-base text-[#334155] font-semibold leading-relaxed">
                                        Dirancang sederhana untuk ruang kelas maupun latihan mandiri di browser
                                        Chromium—lengkap dengan pengucapan suara otomatis, latihan kosakata bergambar,
                                        dan permainan menyusun kalimat.
                                    </p>

                                    <div className="flex flex-wrap items-center gap-3 pt-1">
                                        <button
                                            type="button"
                                            onClick={startTemplatePlay}
                                            className="lp-btn-primary inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl font-display text-lg sm:text-xl font-bold cursor-pointer"
                                        >
                                            <IconPlay className="w-5 h-5" />
                                            <span>Main Sekarang</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setScreen(auth.authenticated ? routeForRole(auth) : 'login')
                                            }
                                            className="lp-tile px-5 py-3.5 rounded-2xl font-display text-base sm:text-lg font-bold text-[#0F172A] cursor-pointer"
                                        >
                                            {auth.authenticated ? 'Buka Ruang Akun' : 'Login Guru & Wali'}
                                        </button>
                                    </div>

                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            joinClassroomByCode(classCodeInput, false);
                                        }}
                                        className="pt-4 border-t border-[#E6DEC8]"
                                    >
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <label
                                                htmlFor="kode-kelas-input"
                                                className="text-xs font-extrabold text-[#0F172A]"
                                            >
                                                Masuk Kelas dengan 4 Digit Kode Guru
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setClassCodeInput('4829');
                                                    joinClassroomByCode('4829', false);
                                                }}
                                                className="text-xs font-extrabold text-[#E04A26] hover:underline cursor-pointer"
                                            >
                                                Coba Kode Kelas Demo (4829)
                                            </button>
                                        </div>
                                        <div className="flex gap-2.5">
                                            <input
                                                id="kode-kelas-input"
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={10}
                                                placeholder="Contoh: 4829"
                                                value={classCodeInput}
                                                onChange={(e) => setClassCodeInput(e.target.value)}
                                                className="flex-1 px-4 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] font-display text-lg font-bold tracking-widest text-[#0F172A] tabular-nums"
                                            />
                                            <button
                                                type="submit"
                                                disabled={joiningClass}
                                                className="lp-btn-ink px-5 py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer"
                                            >
                                                {joiningClass ? 'Memuat...' : 'Masuk Kelas'}
                                            </button>
                                        </div>
                                    </form>
                                </div>

                                <div className="lg:col-span-6">
                                    <MiniSentenceWorkbench />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Band 2: Clean Warm Cream Section for Role Flow Cards */}
                    <section className="flex-1 bg-[#FBF8F1] py-10 sm:py-12">
                        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative">
                            <SparkleAccent className="hidden lg:block w-5 h-5 text-[#F0B44C] absolute top-11 -right-2" />
                            <SparkleAccent className="hidden lg:block w-5 h-5 text-[#F0B44C] absolute -bottom-2 -left-1" />
                            <SparkleAccent className="hidden lg:block w-3 h-3 text-[#F4CA74] absolute -bottom-5 left-4" />

                            <h2 className="font-display text-2xl font-bold text-[#16263E] mb-5 inline-flex items-center">
                                <span>Alur Sederhana untuk Seluruh Peran Sekolah</span>
                                <PenguinFootprintsAccent />
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="lp-role-peach rounded-3xl p-5 space-y-2.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-white/80 text-[#E86441] grid place-items-center border border-[#F2C4B5]">
                                            <IconBook className="w-5 h-5" />
                                        </div>
                                        <img
                                            src="/images/role-student.png"
                                            alt="Ilustrasi Siswa Penguin"
                                            className="w-16 h-16 object-contain -mt-2"
                                        />
                                    </div>
                                    <h3 className="font-display text-lg font-bold text-[#16263E]">
                                        Siswa & Tamu
                                    </h3>
                                    <p className="text-xs font-semibold text-[#3C4B62] leading-relaxed">
                                        Langsung bermain 6 topik Kelas 1–6 tanpa akun, atau masukkan 4 digit Kode
                                        Kelas agar skor otomatis tercatat.
                                    </p>
                                </div>

                                <div className="lp-role-mint rounded-3xl p-5 space-y-2.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-white/80 text-[#157A58] grid place-items-center border border-[#B2E1D1]">
                                            <IconPuzzle className="w-5 h-5" />
                                        </div>
                                        <img
                                            src="/images/role-teacher.png"
                                            alt="Ilustrasi Guru Penguin"
                                            className="w-16 h-16 object-contain -mt-2"
                                        />
                                    </div>
                                    <h3 className="font-display text-lg font-bold text-[#16263E]">
                                        Guru Bahasa Inggris
                                    </h3>
                                    <p className="text-xs font-semibold text-[#3C4B62] leading-relaxed">
                                        Kelola kelas, buat soal Tebak Kosakata & Susun Kalimat, luncurkan sesi
                                        kelas, dan bagikan akun Wali Murid.
                                    </p>
                                </div>

                                <div className="lp-role-lavender rounded-3xl p-5 space-y-2.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-white/80 text-[#5D53B5] grid place-items-center border border-[#CBC5F3]">
                                            <IconUsers className="w-5 h-5" />
                                        </div>
                                        <img
                                            src="/images/role-parent.png"
                                            alt="Ilustrasi Wali Murid Penguin"
                                            className="w-16 h-16 object-contain -mt-2"
                                        />
                                    </div>
                                    <h3 className="font-display text-lg font-bold text-[#16263E]">Wali Murid</h3>
                                    <p className="text-xs font-semibold text-[#3C4B62] leading-relaxed">
                                        Pantau ketepatan Bahasa Inggris anak, peringkat kelas, serta dengarkan
                                        kembali kalimat yang dipelajari anak.
                                    </p>
                                </div>

                                <div className="lp-role-butter rounded-3xl p-5 space-y-2.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-white/80 text-[#C58714] grid place-items-center border border-[#F1D593]">
                                            <IconSchool className="w-5 h-5" />
                                        </div>
                                        <img
                                            src="/images/role-school.png"
                                            alt="Ilustrasi Sekolah"
                                            className="w-16 h-16 object-contain -mt-2"
                                        />
                                    </div>
                                    <h3 className="font-display text-lg font-bold text-[#16263E]">
                                        Sekolah & Admin
                                    </h3>
                                    <p className="text-xs font-semibold text-[#3C4B62] leading-relaxed">
                                        Akun sekolah mengelola guru dan memantau kelas; Admin Platform mengatur masa
                                        aktif langganan sekolah.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    <footer className="relative z-10 border-t border-[#E6DFCE] bg-[#F4F0E6] py-4">
                        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#43546D]">
                            <span>LinguaPlay · Interactive English Learning Game (React + Laravel)</span>
                            <span>Dioptimalkan untuk Chrome, Edge, dan browser berbasis Chromium (Web Speech API)</span>

                            <button
                                type="button"
                                onClick={() => playPenguinVoice('bye', { force: true })}
                                title="Ketuk si penguin kecil!"
                                aria-label="Suara dadah penguin kecil"
                                className="hidden sm:block w-20 h-auto absolute right-6 -top-11 cursor-pointer bg-transparent border-0 p-0 hover:-translate-y-0.5 transition"
                            >
                                <img
                                    src="/images/penguin-peek.png"
                                    alt=""
                                    className="w-full h-auto select-none drop-shadow-xs"
                                />
                            </button>
                        </div>
                    </footer>
                </div>
            )}

            {toast && (
                <div className="fixed bottom-5 right-5 z-50 lp-pop pointer-events-none">
                    <div className="px-4 py-3 rounded-2xl bg-[#16263E] text-white text-sm font-bold shadow-xl border border-white/15">
                        {toast}
                    </div>
                </div>
            )}
        </>
    );
}
