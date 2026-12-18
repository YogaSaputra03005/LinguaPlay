import React, { useEffect, useState } from 'react';
import {
    apiCheckClassroom,
    apiLogin,
    apiLogout,
    apiMe,
    fetchTemplateBank,
} from './lib/api';
import {
    getSoundEnabled,
    isSpeechSupported,
    playChime,
    setSoundEnabled,
    speakEnglish,
} from './lib/speech';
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
    IconPlay,
    IconPuzzle,
    IconSchool,
    IconSpeaker,
    IconUsers,
    IconVolumeOff,
    IllustrationPlate,
} from './components/Icons';

const DEMO_SENTENCE = ['English', 'is', 'fun', 'to', 'learn'];
const DEMO_SHUFFLED = ['fun', 'English', 'learn', 'is', 'to'];

function MiniSentenceWorkbench() {
    const [picked, setPicked] = useState(['English', 'is']);
    const remaining = DEMO_SHUFFLED.filter((w) => !picked.includes(w));
    const completed = picked.join(' ') === DEMO_SENTENCE.join(' ');

    const tapWord = (word) => {
        playChime('tap');
        speakEnglish(word);
        const next = [...picked, word];
        setPicked(next);
        if (next.join(' ') === DEMO_SENTENCE.join(' ')) {
            setTimeout(() => {
                playChime('correct');
                speakEnglish('English is fun to learn');
            }, 260);
        }
    };

    return (
        <div className="lp-sheet rounded-3xl p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EFE8D8]">
                <div className="flex items-center gap-3">
                    <IllustrationPlate name="globe" className="w-14 h-14 shrink-0" />
                    <div>
                        <h2 className="font-display text-xl font-bold text-[#16263E]">
                            Coba Langsung Susun Kalimat
                        </h2>
                        <p className="text-xs font-semibold text-[#43546D]">
                            Terjemahkan: &ldquo;Bahasa Inggris menyenangkan untuk dipelajari&rdquo;
                        </p>
                    </div>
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
                        : 'bg-[#FBF8F1] border-dashed border-[#C7BC9F]'
                }`}
            >
                {picked.length === 0 ? (
                    <span className="text-xs font-bold text-[#43546D]">
                        Ketuk kepingan kata di bawah untuk merangkai kalimat...
                    </span>
                ) : (
                    picked.map((word) => (
                        <button
                            key={word}
                            type="button"
                            onClick={() => {
                                playChime('tap');
                                setPicked((prev) => prev.filter((w) => w !== word));
                            }}
                            className={`px-3.5 py-2 rounded-xl font-display text-base font-bold cursor-pointer transition ${
                                completed
                                    ? 'bg-[#157A58] text-white'
                                    : 'bg-[#16263E] text-white hover:bg-[#D84A2A]'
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
                        onClick={() => setPicked([])}
                        className="text-xs font-extrabold text-[#43546D] hover:text-[#D84A2A] cursor-pointer"
                    >
                        Ulangi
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
                <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-extrabold text-[#43546D]">
                        Contoh Kartu Suara Kosakata (Ketuk untuk mendengar):
                    </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                    {[
                        ['Apple', 'Apel', 'apple'],
                        ['Bicycle', 'Sepeda', 'bicycle'],
                        ['Library', 'Perpustakaan', 'library'],
                    ].map(([en, idWord, icon]) => (
                        <button
                            key={en}
                            type="button"
                            onClick={() => {
                                playChime('tap');
                                speakEnglish(en, { force: true });
                            }}
                            className="lp-tile rounded-xl p-2.5 text-left flex items-center gap-2.5 cursor-pointer"
                        >
                            <IllustrationPlate name={icon} className="w-10 h-10 shrink-0" />
                            <div className="min-w-0">
                                <div className="font-display text-sm font-bold text-[#16263E] truncate">{en}</div>
                                <div className="text-[11px] font-semibold text-[#43546D] truncate">{idWord}</div>
                            </div>
                        </button>
                    ))}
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
        <div className="min-h-screen bg-[#FBF8F1] lp-notebook-grid flex flex-col justify-center px-4 py-10">
            <div className="max-w-md w-full mx-auto space-y-5 lp-pop">
                <button
                    type="button"
                    onClick={onBack}
                    className="lp-tile inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-bold text-[#16263E] cursor-pointer"
                >
                    <IconArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Beranda</span>
                </button>

                <div className="lp-sheet rounded-3xl p-6 sm:p-8">
                    <h1 className="font-display text-3xl font-bold text-[#16263E]">Masuk Akun LinguaPlay</h1>
                    <p className="text-sm text-[#43546D] mt-1">
                        Satu pintu login untuk Guru, Sekolah, Wali Murid, dan Admin Platform.
                    </p>

                    {error && (
                        <div className="mt-4 p-3 rounded-xl bg-[#FCE7E1] border border-[#D84A2A] text-xs font-bold text-[#8A230D]">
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
                        className="text-sm font-extrabold text-[#D84A2A] hover:underline cursor-pointer"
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
    const [installPrompt, setInstallPrompt] = useState(null);
    const [toast, setToast] = useState('');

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
        Promise.all([apiMe().catch(() => null), fetchTemplateBank()])
            .then(([me, units]) => {
                setTemplateUnits(units);
                if (me?.authenticated && me.user) {
                    setAuth(me);
                    setScreen(routeForRole(me));
                }
            })
            .finally(() => setBooting(false));
    }, []);

    const startTemplatePlay = async () => {
        playChime('tap');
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
                <div className="text-center">
                    <div className="font-display text-4xl font-bold text-[#16263E]">
                        Lingua<span className="text-[#D84A2A]">Play</span>
                    </div>
                    <p className="text-sm font-bold text-[#43546D] mt-1">Menyiapkan ruang belajar Bahasa Inggris...</p>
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
                <div className="min-h-screen bg-[#FBF8F1] lp-notebook-grid flex flex-col justify-between">
                    <header className="border-b border-[#DDD4C0] bg-[#FBF8F1]/95">
                        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <img src="/icon.svg" alt="LinguaPlay" className="w-11 h-11 rounded-xl" />
                                <div>
                                    <span className="font-display text-2xl font-bold text-[#16263E] tracking-tight">
                                        Lingua<span className="text-[#D84A2A]">Play</span>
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
                                        const next = !soundOn;
                                        setSoundOn(next);
                                        setSoundEnabled(next);
                                    }}
                                    aria-label={soundOn ? 'Matikan suara' : 'Nyalakan suara'}
                                    className="lp-tile p-2.5 rounded-xl text-[#16263E] cursor-pointer"
                                >
                                    {soundOn ? (
                                        <IconSpeaker className="w-5 h-5" />
                                    ) : (
                                        <IconVolumeOff className="w-5 h-5 text-[#D84A2A]" />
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

                    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                            <div className="lg:col-span-6 space-y-6">
                                <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#16263E] leading-[1.12] tracking-tight">
                                    Belajar Kosakata & Merangkai Kalimat Bahasa Inggris Sambil Bermain
                                </h1>

                                <p className="text-base sm:text-lg text-[#43546D] leading-relaxed max-w-xl">
                                    Dirancang sederhana untuk ruang kelas maupun latihan mandiri di browser Chromium—lengkap
                                    dengan pengucapan suara otomatis, latihan kosakata bergambar, dan permainan menyusun
                                    kalimat.
                                </p>

                                <div className="flex flex-wrap items-center gap-3.5">
                                    <button
                                        type="button"
                                        onClick={startTemplatePlay}
                                        className="lp-btn-primary inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl font-display text-xl font-bold cursor-pointer"
                                    >
                                        <IconPlay className="w-5 h-5" />
                                        <span>Main Sekarang</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setScreen(auth.authenticated ? routeForRole(auth) : 'login')
                                        }
                                        className="lp-tile px-5 py-4 rounded-2xl font-display text-lg font-bold text-[#16263E] cursor-pointer"
                                    >
                                        {auth.authenticated ? 'Buka Ruang Akun' : 'Login Guru & Wali'}
                                    </button>
                                </div>

                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        joinClassroomByCode(classCodeInput, false);
                                    }}
                                    className="lp-sheet rounded-2xl p-4 max-w-lg"
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <label
                                            htmlFor="kode-kelas-input"
                                            className="text-xs font-extrabold text-[#16263E]"
                                        >
                                            Masuk Kelas dengan 4 Digit Kode Guru
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setClassCodeInput('4829');
                                                joinClassroomByCode('4829', false);
                                            }}
                                            className="text-xs font-extrabold text-[#D84A2A] hover:underline cursor-pointer"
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
                                            className="flex-1 px-4 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] font-display text-lg font-bold tracking-widest text-[#16263E] tabular-nums"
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

                        <section className="mt-14 pt-10 border-t border-[#DDD4C0]">
                            <h2 className="font-display text-2xl font-bold text-[#16263E] mb-5">
                                Alur Sederhana untuk Seluruh Peran Sekolah
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="lp-sheet rounded-2xl p-5 space-y-2">
                                    <div className="w-10 h-10 rounded-xl bg-[#FCE7E1] text-[#D84A2A] grid place-items-center">
                                        <IconBook className="w-5 h-5" />
                                    </div>
                                    <h3 className="font-display text-lg font-bold text-[#16263E]">
                                        Siswa & Tamu
                                    </h3>
                                    <p className="text-xs text-[#43546D] leading-relaxed">
                                        Langsung bermain 6 topik Kelas 1–6 tanpa akun, atau masukkan 4 digit Kode Kelas agar
                                        skor otomatis tercatat.
                                    </p>
                                </div>

                                <div className="lp-sheet rounded-2xl p-5 space-y-2">
                                    <div className="w-10 h-10 rounded-xl bg-[#E6F4EE] text-[#157A58] grid place-items-center">
                                        <IconPuzzle className="w-5 h-5" />
                                    </div>
                                    <h3 className="font-display text-lg font-bold text-[#16263E]">Guru Bahasa Inggris</h3>
                                    <p className="text-xs text-[#43546D] leading-relaxed">
                                        Kelola kelas, buat soal Tebak Kosakata & Susun Kalimat, luncurkan sesi kelas, dan
                                        bagikan akun Wali Murid.
                                    </p>
                                </div>

                                <div className="lp-sheet rounded-2xl p-5 space-y-2">
                                    <div className="w-10 h-10 rounded-xl bg-[#EEF3EC] text-[#16263E] grid place-items-center">
                                        <IconUsers className="w-5 h-5" />
                                    </div>
                                    <h3 className="font-display text-lg font-bold text-[#16263E]">Wali Murid</h3>
                                    <p className="text-xs text-[#43546D] leading-relaxed">
                                        Pantau ketepatan Bahasa Inggris anak, peringkat kelas, serta dengarkan kembali
                                        kalimat yang dipelajari anak.
                                    </p>
                                </div>

                                <div className="lp-sheet rounded-2xl p-5 space-y-2">
                                    <div className="w-10 h-10 rounded-xl bg-[#FEF4DC] text-[#8A5A19] grid place-items-center">
                                        <IconSchool className="w-5 h-5" />
                                    </div>
                                    <h3 className="font-display text-lg font-bold text-[#16263E]">
                                        Sekolah & Admin
                                    </h3>
                                    <p className="text-xs text-[#43546D] leading-relaxed">
                                        Akun sekolah mengelola guru dan memantau kelas; Admin Platform mengatur masa aktif
                                        langganan sekolah.
                                    </p>
                                </div>
                            </div>
                        </section>
                    </main>

                    <footer className="border-t border-[#DDD4C0] bg-[#EEF3EC] py-4">
                        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#43546D]">
                            <span>LinguaPlay · Interactive English Learning Game (React + Laravel)</span>
                            <span>Dioptimalkan untuk Chrome, Edge, dan browser berbasis Chromium (Web Speech API)</span>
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
