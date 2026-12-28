import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    getMusicEnabled,
    getSlowSpeech,
    getSoundEnabled,
    isSpeechSupported,
    playChime,
    playPenguinSound,
    playPenguinVoice,
    setMusicEnabled,
    setMusicScene,
    setSlowSpeech,
    setSoundEnabled,
    speakEnglish,
    speakPenguin,
    stopPenguinVoice,
} from '../lib/speech';
import { apiStoreSession } from '../lib/api';
import ClassroomBackdrop from './ClassroomBackdrop';
import {
    ConfettiBurst,
    DuelTugArena,
    InteractiveStudyStage,
    MaterialBoardStage,
} from './GameExtraStages';
import {
    IconArrowLeft,
    IconBook,
    IconCheck,
    IconClose,
    IconFullscreen,
    IconMusic,
    IconPlay,
    IconPuzzle,
    IconSpeaker,
    IconStar,
    IconUsers,
    IconVolumeOff,
    IllustrationPlate,
} from './Icons';

const SENTENCE_PILL_TONES = [
    'bg-[#EE774D] text-white hover:bg-[#D85E34]',
    'bg-[#56A3E6] text-white hover:bg-[#3F8DD1]',
    'bg-[#38A57B] text-white hover:bg-[#2B8C66]',
    'bg-[#E6A325] text-white hover:bg-[#CC8D17]',
    'bg-[#5D66B8] text-white hover:bg-[#4952A3]',
];

function shuffleArray(items) {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function normalizeEnglishSentence(text) {
    return String(text || '')
        .trim()
        .replace(/[.?!,;:]+$/g, '')
        .replace(/\s+/g, ' ')
        .toLowerCase();
}

function getResultCelebrationSpeech(accuracy) {
    if (accuracy >= 85) {
        return 'You did a great job! Excellent work! You earned three stars! Keep it up!';
    }
    if (accuracy >= 55) {
        return 'Good job! Keep practicing and you will get three stars!';
    }
    return "Nice try! Let's play again and learn together!";
}

export default function GameArena({
    units = [],
    classroomContext = null,
    initialStudent = null,
    onExit,
    onSessionRecorded = null,
    onNotify = null,
    onAudioChange = null,
}) {
    const [stage, setStage] = useState('browse');
    const [selectedMode, setSelectedMode] = useState('mixed');
    const [gradeFilter, setGradeFilter] = useState(
        classroomContext?.classroom?.grade ? Number(classroomContext.classroom.grade) : 0
    );
    const [browseMascotExcited, setBrowseMascotExcited] = useState(false);
    const [activePlayer, setActivePlayer] = useState(initialStudent);
    const [secondPlayer, setSecondPlayer] = useState(null);
    const [playerModalOpen, setPlayerModalOpen] = useState(false);
    const [floatPointKey, setFloatPointKey] = useState('');
    const [floatPointValue, setFloatPointValue] = useState(0);
    const [speakingPulse, setSpeakingPulse] = useState(false);

    const [soundOn, setSoundOn] = useState(() => getSoundEnabled());
    const [musicOn, setMusicOn] = useState(() => getMusicEnabled());
    const [slowMode, setSlowMode] = useState(() => getSlowSpeech());

    const [activeUnit, setActiveUnit] = useState(null);
    const [roundQuestions, setRoundQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);

    const [vocabChoices, setVocabChoices] = useState([]);
    const [pickedVocab, setPickedVocab] = useState('');

    const [wordBank, setWordBank] = useState([]);
    const [placedTileIds, setPlacedTileIds] = useState([]);

    const [checkedState, setCheckedState] = useState(null);
    const [scorePoints, setScorePoints] = useState(0);
    const [streak, setStreak] = useState(0);
    const [answersLog, setAnswersLog] = useState([]);
    const [savingResult, setSavingResult] = useState(false);
    const [savedNotice, setSavedNotice] = useState('');
    const [celebratePhase, setCelebratePhase] = useState('idle');
    const celebrateTimersRef = useRef([]);

    const availableGrades = useMemo(() => {
        const set = new Set(units.map((u) => Number(u.grade)).filter(Boolean));
        return Array.from(set).sort((a, b) => a - b);
    }, [units]);

    const filteredUnits = useMemo(() => {
        return units
            .filter((u) => (gradeFilter === 0 ? true : Number(u.grade) === gradeFilter))
            .sort((a, b) => (Number(a.grade) || 0) - (Number(b.grade) || 0));
    }, [units, gradeFilter]);

    const triggerBrowseGreeting = () => {
        playPenguinVoice('invite', { force: true });
        setBrowseMascotExcited(true);
        setTimeout(() => setBrowseMascotExcited(false), 1650);
    };

    const currentQuestion = roundQuestions[currentIndex] || null;

    useEffect(() => {
        if (stage !== 'play' || !currentQuestion) {
            return;
        }

        setCheckedState(null);
        setPickedVocab('');
        setPlacedTileIds([]);

        const rawOpts = Array.isArray(currentQuestion.options) ? currentQuestion.options : [];

        if (currentQuestion.game_type === 'vocab') {
            const base = rawOpts.length > 0 ? rawOpts : [currentQuestion.english_text];
            setVocabChoices(shuffleArray(base));
            setWordBank([]);
        } else {
            const targetWords = String(currentQuestion.english_text || '')
                .trim()
                .split(/\s+/)
                .filter(Boolean);
            const pool = rawOpts.length >= targetWords.length ? rawOpts : targetWords;
            const tiles = shuffleArray(
                pool.map((word, idx) => ({
                    tileId: `t-${currentQuestion.id || currentIndex}-${idx}`,
                    word: String(word),
                }))
            );
            setWordBank(tiles);
            setVocabChoices([]);
        }
    }, [stage, currentIndex, currentQuestion]);

    useEffect(() => {
        const playScenes = ['play', 'duel', 'interactive'];
        setMusicScene(playScenes.includes(stage) ? 'play' : 'classroom');
    }, [stage]);

    const clearCelebrateTimers = () => {
        celebrateTimersRef.current.forEach((id) => clearTimeout(id));
        celebrateTimersRef.current = [];
    };

    const triggerResultCelebration = (accuracy, force = false) => {
        clearCelebrateTimers();
        if (!force && !getSoundEnabled()) {
            setCelebratePhase('idle');
            return;
        }

        if (accuracy >= 85) {
            setCelebratePhase('talk');
            const cheerTimer = setTimeout(() => {
                setCelebratePhase((prev) => (prev === 'talk' ? 'cheer' : prev));
            }, 5700);
            celebrateTimersRef.current.push(cheerTimer);

            playPenguinVoice('celebrate', {
                force,
                onEnded: () => {
                    clearCelebrateTimers();
                    setCelebratePhase('idle');
                },
            });
        } else {
            setCelebratePhase('cheer');
            speakPenguin(getResultCelebrationSpeech(accuracy), { force });
            const endTimer = setTimeout(() => {
                setCelebratePhase('idle');
            }, 3600);
            celebrateTimersRef.current.push(endTimer);
        }
    };

    useEffect(() => {
        if (stage !== 'result') {
            clearCelebrateTimers();
            setCelebratePhase('idle');
            return;
        }
        const correctTotal = answersLog.filter((a) => a.ok).length;
        const totalQ = answersLog.length || 1;
        const accuracy = Math.round((correctTotal / totalQ) * 100);
        const startTimer = setTimeout(() => {
            triggerResultCelebration(accuracy, false);
        }, 480);
        return () => {
            clearTimeout(startTimer);
            clearCelebrateTimers();
            stopPenguinVoice();
        };
    }, [stage]);

    const toggleSound = () => {
        const next = !soundOn;
        setSoundOn(next);
        setSoundEnabled(next);
        onAudioChange?.();
    };

    const toggleMusic = () => {
        const next = !musicOn;
        setMusicOn(next);
        setMusicEnabled(next);
        onAudioChange?.();
    };

    const toggleSlow = () => {
        const next = !slowMode;
        setSlowMode(next);
        setSlowSpeech(next);
    };

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
            document.exitFullscreen?.().catch(() => {});
        }
    };

    const questionsForUnitAndMode = (unit, mode) => {
        const list = Array.isArray(unit.questions) ? unit.questions : [];
        if (mode === 'mixed' || mode === 'duel' || mode === 'interactive' || mode === 'material') {
            return list;
        }
        return list.filter((q) => q.game_type === mode);
    };

    const startUnitGame = (unit, forcedMode = null) => {
        const targetMode = forcedMode || selectedMode;
        if (targetMode === 'material') {
            playChime('tap');
            setActiveUnit(unit);
            setStage('material');
            return;
        }

        const list = questionsForUnitAndMode(unit, targetMode);
        if (list.length === 0) {
            onNotify?.('Topik ini belum memiliki soal untuk mode permainan tersebut.');
            return;
        }

        playChime('tap');
        setActiveUnit(unit);
        setRoundQuestions(list);
        setCurrentIndex(0);
        setScorePoints(0);
        setStreak(0);
        setAnswersLog([]);
        setSavedNotice('');

        if (targetMode === 'duel') {
            setStage('duel');
        } else if (targetMode === 'interactive') {
            setStage('interactive');
        } else {
            setStage('play');
        }
    };

    const recordSpecialSession = async ({ gameType, unit, log, scorePoints: pts, secondStudent = null, winnerStudent = null }) => {
        if (!classroomContext?.classroom?.class_code) {
            return;
        }
        const correctCount = log.filter((item) => item.ok).length;
        try {
            await apiStoreSession({
                class_code: classroomContext.classroom.class_code,
                student_id: activePlayer ? activePlayer.id : null,
                second_student_id: secondStudent ? secondStudent.id : null,
                winner_student_id: winnerStudent ? winnerStudent.id : null,
                unit_id: unit?.id || null,
                unit_title: unit?.title || 'English Practice',
                game_type: gameType,
                correct_count: correctCount,
                total_questions: Math.max(1, log.length),
                score_points: pts,
                details: log,
            });
            onNotify?.(`Sesi ${gameType === 'duel' ? 'Duel Kosakata' : 'Kartu Suara & Latihan'} tersimpan ke kelas.`);
            onSessionRecorded?.();
        } catch (err) {
            onNotify?.(err.message || 'Gagal menyimpan hasil sesi.');
        }
    };

    const triggerSpeakPrompt = (text) => {
        if (!text) {
            return;
        }
        setSpeakingPulse(true);
        speakEnglish(text, { force: true });
        setTimeout(() => setSpeakingPulse(false), 1250);
    };

    const submitEvaluation = (isCorrect, userAnswer) => {
        if (checkedState || !currentQuestion) {
            return;
        }

        const nextStreak = isCorrect ? streak + 1 : 0;
        const gained = isCorrect ? 100 + Math.min(streak * 20, 60) : 0;

        if (isCorrect) {
            playPenguinSound('happy');
            playChime('correct');
            setFloatPointValue(gained);
            setFloatPointKey(`pt-${currentIndex}-${Date.now()}`);
            setTimeout(() => {
                speakEnglish(currentQuestion.english_text);
            }, 220);
        } else {
            playChime('wrong');
            playPenguinVoice('encourage', {
                onEnded: () => {
                    speakEnglish(currentQuestion.english_text);
                },
            });
        }

        setStreak(nextStreak);
        setScorePoints((prev) => prev + gained);
        setCheckedState({
            isCorrect,
            userAnswer,
            gained,
        });

        setAnswersLog((prev) => [
            ...prev,
            {
                q: currentQuestion.id || null,
                en: currentQuestion.english_text,
                id_text: currentQuestion.prompt_id,
                phonetic_hint: currentQuestion.phonetic_hint || '',
                game_type: currentQuestion.game_type,
                user_answer: userAnswer,
                ok: isCorrect,
            },
        ]);
    };

    const handlePickVocab = (choice) => {
        if (checkedState || !currentQuestion) {
            return;
        }
        setPickedVocab(choice);
        const isCorrect =
            normalizeEnglishSentence(choice) === normalizeEnglishSentence(currentQuestion.english_text);
        submitEvaluation(isCorrect, choice);
    };

    const placedTiles = useMemo(() => {
        const map = new Map(wordBank.map((t) => [t.tileId, t]));
        return placedTileIds.map((id) => map.get(id)).filter(Boolean);
    }, [wordBank, placedTileIds]);

    const handleTapBankTile = (tile) => {
        if (checkedState || placedTileIds.includes(tile.tileId)) {
            return;
        }
        playChime('tap');
        speakEnglish(tile.word);
        setPlacedTileIds((prev) => [...prev, tile.tileId]);
    };

    const handleRemovePlacedTile = (tileId) => {
        if (checkedState) {
            return;
        }
        playChime('tap');
        setPlacedTileIds((prev) => prev.filter((id) => id !== tileId));
    };

    const handleCheckSentence = () => {
        if (checkedState || !currentQuestion || placedTiles.length === 0) {
            return;
        }
        const assembled = placedTiles.map((t) => t.word).join(' ');
        const isCorrect =
            normalizeEnglishSentence(assembled) === normalizeEnglishSentence(currentQuestion.english_text);
        submitEvaluation(isCorrect, assembled);
    };

    const finishRound = async (finalLog, finalPoints) => {
        playPenguinSound('celebrate');
        playChime('win');
        setStage('result');

        if (!classroomContext?.classroom?.class_code) {
            return;
        }

        const correctCount = finalLog.filter((item) => item.ok).length;
        setSavingResult(true);
        try {
            await apiStoreSession({
                class_code: classroomContext.classroom.class_code,
                student_id: activePlayer ? activePlayer.id : null,
                unit_id: activeUnit?.id || null,
                unit_title: activeUnit?.title || 'English Practice',
                game_type: selectedMode,
                correct_count: correctCount,
                total_questions: finalLog.length,
                score_points: finalPoints,
                details: finalLog.map((item) => ({
                    q: item.q,
                    en: item.en,
                    id_text: item.id_text,
                    ok: item.ok,
                })),
            });
            setSavedNotice(
                `Tersimpan ke kelas ${classroomContext.classroom.name} (${activePlayer ? activePlayer.name : 'Sesi Kelas'}).`
            );
            onSessionRecorded?.();
        } catch (err) {
            onNotify?.(err.message || 'Gagal menyimpan hasil ke server.');
        } finally {
            setSavingResult(false);
        }
    };

    const handleNextQuestion = () => {
        if (!checkedState) {
            return;
        }
        playChime('tap');
        if (currentIndex + 1 < roundQuestions.length) {
            setCurrentIndex((i) => i + 1);
        } else {
            finishRound(answersLog, scorePoints);
        }
    };

    useEffect(() => {
        if (stage !== 'play' || !currentQuestion) {
            return;
        }

        const onKeyDown = (e) => {
            if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
                return;
            }
            if (checkedState) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    handleNextQuestion();
                }
                return;
            }

            if (currentQuestion.game_type === 'vocab') {
                const idx = ['1', '2', '3', '4'].indexOf(e.key);
                if (idx !== -1 && vocabChoices[idx]) {
                    e.preventDefault();
                    handlePickVocab(vocabChoices[idx]);
                }
            } else {
                if (e.key === 'Backspace' && placedTileIds.length > 0) {
                    e.preventDefault();
                    setPlacedTileIds((prev) => prev.slice(0, -1));
                } else if (e.key === 'Enter' && placedTileIds.length > 0) {
                    e.preventDefault();
                    handleCheckSentence();
                }
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    });

    const studentsList = classroomContext?.students || [];

    const mascotMessage = checkedState
        ? checkedState.isCorrect
            ? 'Awesome! Jawabanmu benar sekali!'
            : 'Tidak apa-apa, ayo simak jawaban benarnya bersama!'
        : currentQuestion?.game_type === 'vocab'
          ? 'Ketuk tombol speaker untuk mendengar pengucapan tiap kata ya!'
          : 'Susun kata Bahasa Inggris di bawah sesuai urutannya ya!';

    return (
        <div className="relative min-h-screen text-[#16263E] pb-14">
            <ClassroomBackdrop variant="soft" />

            <header className="sticky top-3 z-30 px-4 sm:px-6 pt-4">
                <div className="max-w-6xl mx-auto bg-white/95 backdrop-blur-md border border-[#EDE5D5] rounded-2xl shadow-[0_8px_24px_rgba(22,38,62,0.08)] px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                if (stage !== 'browse') {
                                    playChime('tap');
                                    setStage('browse');
                                } else {
                                    playPenguinVoice('bye');
                                    onExit();
                                }
                            }}
                            className="lp-tile inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-sm text-[#16263E] cursor-pointer"
                        >
                            <IconArrowLeft className="w-4 h-4" />
                            <span>{stage === 'browse' ? 'Keluar Arena' : 'Pilih Topik'}</span>
                        </button>

                        <div className="hidden md:flex items-center gap-2.5">
                            <img
                                src="/images/penguin-avatar.png"
                                alt=""
                                className="w-9 h-9 rounded-xl bg-[#FEF4DC] border border-[#F1D593] p-0.5 object-contain"
                            />
                            <div className="leading-tight">
                                <span className="block font-display font-bold text-base text-[#16263E]">
                                    Lingua<span className="text-[#E86441]">Play</span>
                                </span>
                                <span className="block text-[10px] font-bold text-[#64748B]">
                                    Interactive English Workbook
                                </span>
                            </div>
                        </div>

                        {classroomContext?.classroom && (
                            <div className="hidden sm:flex items-center gap-2 bg-[#E6F7F1] border border-[#B2E1D1] px-3 py-1.5 rounded-xl text-xs font-bold text-[#16263E]">
                                <span>{classroomContext.classroom.name}</span>
                                <span className="text-[#43546D]">·</span>
                                <span className="tabular-nums">Kode {classroomContext.classroom.class_code}</span>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        {isSpeechSupported() && (
                            <button
                                type="button"
                                onClick={toggleSlow}
                                title="Atur kecepatan pengucapan suara Bahasa Inggris"
                                className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                                    slowMode
                                        ? 'bg-[#16263E] text-white border-[#16263E]'
                                        : 'bg-white text-[#16263E] border-[#E4DCCA] hover:border-[#16263E]'
                                }`}
                            >
                                Suara: {slowMode ? 'Pelan (0.75x)' : 'Normal'}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={toggleMusic}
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
                            onClick={toggleSound}
                            aria-label={soundOn ? 'Matikan suara' : 'Nyalakan suara'}
                            className={`lp-tile p-2 rounded-full cursor-pointer ${
                                soundOn ? 'text-[#2563EB]' : 'text-[#E86441]'
                            }`}
                        >
                            {soundOn ? (
                                <IconSpeaker className="w-4 h-4" />
                            ) : (
                                <IconVolumeOff className="w-4 h-4" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={toggleFullscreen}
                            aria-label="Layar penuh"
                            className="lp-tile p-2 rounded-full text-[#16263E] cursor-pointer hidden sm:inline-flex"
                        >
                            <IconFullscreen className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5">
                {classroomContext?.classroom && stage === 'browse' && (
                    <div className="lp-sheet rounded-2xl p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="font-display text-lg font-bold text-[#16263E]">
                                {selectedMode === 'duel' ? (
                                    <>
                                        Penantang Duel:{' '}
                                        <span className="text-[#E86441]">
                                            {activePlayer ? activePlayer.name : 'Tim Oranye'}
                                        </span>{' '}
                                        vs{' '}
                                        <span className="text-[#157A58]">
                                            {secondPlayer ? secondPlayer.name : 'Tim Mint'}
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        Bermain sebagai:{' '}
                                        <span className="text-[#E86441]">
                                            {activePlayer ? activePlayer.name : 'Sesi Kelas (Bersama)'}
                                        </span>
                                    </>
                                )}
                            </p>
                            <p className="text-sm text-[#43546D]">
                                {classroomContext.school?.name ? `${classroomContext.school.name} · ` : ''}
                                Setiap sesi permainan, duel kosakata, & kartu suara otomatis tercatat ke rekap guru.
                            </p>
                        </div>

                        {studentsList.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setPlayerModalOpen(true)}
                                className="lp-btn-ink inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                            >
                                <IconUsers className="w-4 h-4" />
                                <span>{selectedMode === 'duel' ? 'Pilih 2 Penantang' : 'Ganti Pemain'}</span>
                            </button>
                        )}
                    </div>
                )}

                {stage === 'browse' && (
                    <div className="lp-pop grid grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)] gap-6 items-start">
                        {/* Left Sidebar Panel: Mascot + Mode Latihan + Pilih Kelas */}
                        <aside className="bg-white/95 backdrop-blur-md rounded-[26px] border border-[#EDE6D6] shadow-[0_14px_34px_rgba(22,38,62,0.08)] p-5 lg:sticky lg:top-24">
                            {/* Mascot & Speech Bubble */}
                            <div className="flex items-center gap-2.5 pb-4 border-b border-[#F2ECE0]">
                                <button
                                    type="button"
                                    onClick={triggerBrowseGreeting}
                                    title="Ketuk maskot Penguin untuk mendengarkan sapaan!"
                                    className="relative w-20 sm:w-[88px] aspect-[3/4] shrink-0 cursor-pointer bg-transparent border-0 p-0"
                                >
                                    <video
                                        src="/video/penguin-idle.webm?v=1"
                                        poster="/images/penguin-greet-poster.png?v=clean"
                                        muted
                                        autoPlay
                                        loop
                                        playsInline
                                        aria-label="Maskot Penguin LinguaPlay berkedip"
                                        className={`absolute inset-0 w-full h-full object-contain pointer-events-none transform-gpu drop-shadow-[0_4px_10px_rgba(22,38,62,0.14)] transition-opacity duration-150 ${
                                            browseMascotExcited ? 'opacity-0' : 'opacity-100'
                                        }`}
                                    />
                                    <video
                                        key={browseMascotExcited ? 'side-enc-on' : 'side-enc-off'}
                                        src="/video/penguin-encourage.webm?v=1"
                                        muted
                                        autoPlay={browseMascotExcited}
                                        playsInline
                                        aria-label="Maskot Penguin menyemangati"
                                        className={`absolute inset-0 w-full h-full object-contain pointer-events-none transform-gpu drop-shadow-[0_4px_10px_rgba(22,38,62,0.14)] transition-opacity duration-150 ${
                                            browseMascotExcited ? 'opacity-100' : 'opacity-0'
                                        }`}
                                    />
                                </button>

                                <button
                                    type="button"
                                    onClick={triggerBrowseGreeting}
                                    className="relative flex-1 bg-white border border-[#ECE4D4] hover:border-[#EE724D] rounded-2xl px-3 py-2.5 shadow-xs text-left cursor-pointer transition"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 bg-white border-l border-b border-[#ECE4D4] rotate-45"
                                    />
                                    <span className="block font-display text-xs font-bold text-[#16263E] relative">
                                        Siap Berpetualang?
                                    </span>
                                    <span className="block text-[11px] font-semibold text-[#43546D] leading-snug mt-0.5 pr-5 relative">
                                        Ketuk aku untuk mendengarkan sapaan!
                                    </span>
                                    <span
                                        aria-hidden="true"
                                        className="absolute right-2 bottom-2 text-[#E86441]"
                                    >
                                        <IconSpeaker className="w-4 h-4" />
                                    </span>
                                </button>
                            </div>

                            {/* Mode Latihan (Sendiri, Duel Berdua, Belajar & Materi) */}
                            <div className="pt-4 pb-5 border-b border-[#F2ECE0] space-y-3.5">
                                <div>
                                    <h2 className="font-display text-sm font-bold text-[#16263E] mb-2.5">
                                        Mode Latihan
                                    </h2>
                                    <div className="space-y-2">
                                        {[
                                            {
                                                id: 'mixed',
                                                title: 'Paket Lengkap',
                                                desc: 'Tebak Kosakata + Susun Kalimat',
                                                icon: <IconStar className="w-5 h-5 text-[#E09F1F]" filled />,
                                                idleTone: 'bg-[#FEF9EC] border-[#F2DC9F]',
                                            },
                                            {
                                                id: 'vocab',
                                                title: 'Tebak Kosakata',
                                                desc: 'Dengar & pilih kata Bahasa Inggris yang benar',
                                                icon: <IconBook className="w-5 h-5 text-[#157A58]" />,
                                                idleTone: 'bg-[#E8F8F4] border-[#C1E8DF]',
                                            },
                                            {
                                                id: 'sentence',
                                                title: 'Susun Kalimat',
                                                desc: 'Rangkai kepingan kata menjadi kalimat utuh',
                                                icon: <IconPuzzle className="w-5 h-5 text-[#E86441]" />,
                                                idleTone: 'bg-[#FEF2EE] border-[#F6CFC3]',
                                            },
                                            {
                                                id: 'duel',
                                                title: 'Duel Kosakata',
                                                desc: 'Adu cepat 2 pemain tebak & terjemah kata',
                                                icon: <IconUsers className="w-5 h-5 text-[#5D66B8]" />,
                                                idleTone: 'bg-[#F0EFFD] border-[#CFCBF4]',
                                            },
                                            {
                                                id: 'interactive',
                                                title: 'Kartu Suara & Latihan',
                                                desc: 'Dengar pelafalan lalu latihan bertahap',
                                                icon: <IconSpeaker className="w-5 h-5 text-[#2563EB]" />,
                                                idleTone: 'bg-[#EDF6FE] border-[#C2DDF8]',
                                            },
                                            {
                                                id: 'material',
                                                title: 'Buku Materi & Catatan',
                                                desc: 'Baca ringkasan Inggris, kosakata & papan',
                                                icon: <IconBook className="w-5 h-5 text-[#B45309]" />,
                                                idleTone: 'bg-[#FDF6EA] border-[#EDD6AE]',
                                            },
                                        ].map((m) => {
                                            const active = selectedMode === m.id;
                                            return (
                                                <button
                                                    key={m.id}
                                                    type="button"
                                                    onClick={() => {
                                                        playChime('tap');
                                                        setSelectedMode(m.id);
                                                    }}
                                                    className={`w-full text-left p-2.5 rounded-2xl border transition cursor-pointer flex items-center gap-3 ${
                                                        active
                                                            ? 'bg-[#16263E] text-white border-[#16263E] shadow-sm'
                                                            : `${m.idleTone} text-[#16263E] hover:border-[#16263E]/50`
                                                    }`}
                                                >
                                                    <div
                                                        className={`p-2 rounded-xl shrink-0 ${
                                                            active ? 'bg-white/12' : 'bg-white shadow-2xs'
                                                        }`}
                                                    >
                                                        {m.icon}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="font-display text-sm font-bold leading-snug">
                                                            {m.title}
                                                        </div>
                                                        <div
                                                            className={`text-[11px] mt-0.5 leading-snug ${
                                                                active ? 'text-[#DCE5F2]' : 'text-[#43546D]'
                                                            }`}
                                                        >
                                                            {m.desc}
                                                        </div>
                                                    </div>
                                                    {active && (
                                                        <span
                                                            aria-hidden="true"
                                                            className="w-5 h-5 rounded-full bg-[#F8EFE2] text-[#16263E] grid place-items-center shrink-0"
                                                        >
                                                            <IconCheck className="w-3 h-3" />
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Pilih Kelas */}
                            {availableGrades.length > 1 && (
                                <div className="pt-4">
                                    <h2 className="font-display text-sm font-bold text-[#16263E] mb-3">
                                        Pilih Kelas
                                    </h2>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                playChime('tap');
                                                setGradeFilter(0);
                                            }}
                                            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer transition ${
                                                gradeFilter === 0
                                                    ? 'bg-[#EE724D] text-white border-[#EE724D] shadow-xs'
                                                    : 'bg-white text-[#16263E] border-[#E6DECE] hover:border-[#16263E]'
                                            }`}
                                        >
                                            Semua Kelas
                                        </button>
                                        {availableGrades.map((g) => (
                                            <button
                                                key={g}
                                                type="button"
                                                onClick={() => {
                                                    playChime('tap');
                                                    setGradeFilter(g);
                                                }}
                                                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer transition tabular-nums ${
                                                    gradeFilter === g
                                                        ? 'bg-[#EE724D] text-white border-[#EE724D] shadow-xs'
                                                        : 'bg-white text-[#16263E] border-[#E6DECE] hover:border-[#16263E]'
                                                }`}
                                            >
                                                Kelas {g}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </aside>

                        {/* Right Column: Heading + 2-Column Topic Cards Grid */}
                        <section className="min-w-0">
                            <div className="mb-5">
                                <h1 className="font-display text-2xl sm:text-[32px] font-bold text-[#16263E] tracking-tight leading-tight">
                                    Pilih Permainan & Topik Bahasa Inggris
                                </h1>
                                <p className="text-[#3C4B62] font-semibold mt-1.5 text-sm sm:text-[15px] max-w-2xl">
                                    Pilih jenis latihan di bawah, lalu ketuk salah satu topik untuk mulai bermain bersama
                                    maskot Penguin LinguaPlay.
                                </p>
                            </div>

                            {filteredUnits.length === 0 ? (
                                <div className="bg-white/95 rounded-2xl border border-[#ECE4D4] p-8 text-center shadow-sm">
                                    <p className="font-display text-xl font-bold text-[#16263E]">
                                        Belum ada topik tersedia pada filter ini
                                    </p>
                                    <p className="text-sm text-[#43546D] mt-1">
                                        Pilih tingkat kelas lain atau minta guru membuka topik pelajaran.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {filteredUnits.map((unit) => {
                                        const matchingQs = questionsForUnitAndMode(unit, selectedMode);
                                        const vocabCount = (unit.questions || []).filter(
                                            (q) => q.game_type === 'vocab'
                                        ).length;
                                        const sentCount = (unit.questions || []).filter(
                                            (q) => q.game_type === 'sentence'
                                        ).length;
                                        const firstIllustration =
                                            unit.questions?.[0]?.illustration_key || unit.icon_key || 'book';
                                        const accentColor = unit.theme_color || '#16263E';

                                        return (
                                            <div
                                                key={unit.id}
                                                className="bg-white rounded-2xl border border-[#ECE4D4] shadow-[0_8px_22px_rgba(22,38,62,0.07)] hover:shadow-[0_12px_28px_rgba(22,38,62,0.11)] hover:-translate-y-0.5 transition overflow-hidden flex flex-col justify-between"
                                            >
                                                {/* Colored Top Accent Strip */}
                                                <div
                                                    className="h-1.5 w-full"
                                                    style={{ backgroundColor: accentColor }}
                                                />

                                                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                                                    <div className="flex items-start gap-3.5">
                                                        <IllustrationPlate
                                                            name={firstIllustration}
                                                            className="w-14 h-14 shrink-0"
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span
                                                                    className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white tabular-nums"
                                                                    style={{ backgroundColor: accentColor }}
                                                                >
                                                                    Kelas {unit.grade}
                                                                </span>
                                                                <span className="text-[11px] font-bold text-[#64748B] tabular-nums">
                                                                    {vocabCount} Kosakata · {sentCount} Kalimat
                                                                </span>
                                                            </div>
                                                            <h3 className="font-display text-base sm:text-lg font-bold text-[#16263E] mt-1.5 leading-snug">
                                                                {unit.title}
                                                            </h3>
                                                            {unit.subtitle && (
                                                                <p className="text-xs text-[#43546D] mt-0.5 leading-relaxed">
                                                                    {unit.subtitle}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#F4EFE4]">
                                                        <span className="text-xs font-bold text-[#64748B] tabular-nums">
                                                            {selectedMode === 'material'
                                                                ? `${(unit.materials || []).length + 2} kartu bahan ajar`
                                                                : `${matchingQs.length} tantangan siap dimainkan`}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                selectedMode !== 'material' && matchingQs.length === 0
                                                            }
                                                            onClick={() => startUnitGame(unit)}
                                                            className="lp-btn-primary disabled:opacity-45 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer shrink-0"
                                                        >
                                                            <IconPlay className="w-3.5 h-3.5" />
                                                            <span>
                                                                {selectedMode === 'duel'
                                                                    ? 'Mulai Duel'
                                                                    : selectedMode === 'interactive'
                                                                      ? 'Mulai Latihan'
                                                                      : selectedMode === 'material'
                                                                        ? 'Buka Materi'
                                                                        : 'Mulai Main'}
                                                            </span>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </div>
                )}

                {stage === 'duel' && activeUnit && (
                    <DuelTugArena
                        unit={activeUnit}
                        leftPlayer={activePlayer}
                        rightPlayer={secondPlayer}
                        hasRoster={studentsList.length > 0}
                        onOpenDuelPlayers={() => setPlayerModalOpen(true)}
                        onFinishDuel={({ log, leftScore, rightScore, winnerStudent }) =>
                            recordSpecialSession({
                                gameType: 'duel',
                                unit: activeUnit,
                                log,
                                scorePoints: Math.max(leftScore, rightScore),
                                secondStudent: secondPlayer,
                                winnerStudent,
                            })
                        }
                        onBackToBrowse={() => {
                            playChime('tap');
                            setStage('browse');
                        }}
                    />
                )}

                {stage === 'interactive' && activeUnit && (
                    <InteractiveStudyStage
                        unit={activeUnit}
                        onCompleteInteractive={(completedQs) =>
                            recordSpecialSession({
                                gameType: 'interactive',
                                unit: activeUnit,
                                log: completedQs.map((q) => ({
                                    q: q.id || null,
                                    en: q.english_text,
                                    id_text: q.prompt_id,
                                    ok: true,
                                })),
                                scorePoints: completedQs.length * 100,
                            })
                        }
                        onBackToBrowse={() => {
                            playChime('tap');
                            setStage('browse');
                        }}
                    />
                )}

                {stage === 'material' && activeUnit && (
                    <MaterialBoardStage
                        unit={activeUnit}
                        onStartPractice={() => startUnitGame(activeUnit, 'mixed')}
                        onBackToBrowse={() => {
                            playChime('tap');
                            setStage('browse');
                        }}
                    />
                )}

                {stage === 'play' && currentQuestion && (() => {
                    const renderModeBadge = () => (
                        <span
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold ${
                                currentQuestion.game_type === 'vocab'
                                    ? 'bg-[#E6F7F1] text-[#157A58]'
                                    : 'bg-[#FDEEE8] text-[#E86441]'
                            }`}
                        >
                            {currentQuestion.game_type === 'vocab' ? (
                                <>
                                    <IconBook className="w-3.5 h-3.5" />
                                    <span>Tebak Kosakata</span>
                                </>
                            ) : (
                                <>
                                    <IconPuzzle className="w-3.5 h-3.5" />
                                    <span>Susun Kalimat Sederhana</span>
                                </>
                            )}
                        </span>
                    );

                    const renderVocabGrid = () => (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-6">
                            {vocabChoices.map((choice, idx) => {
                                const isRightChoice =
                                    normalizeEnglishSentence(choice) ===
                                    normalizeEnglishSentence(currentQuestion.english_text);
                                const isPicked = pickedVocab === choice;

                                const letterThemes = [
                                    [
                                        'A',
                                        'bg-[#EE6F4E] text-white border-[#EE6F4E]',
                                        'bg-[#FFF6F4] border-2 border-[#F19A82] hover:border-[#EE6F4E] text-[#16263E]',
                                    ],
                                    [
                                        'B',
                                        'bg-[#59A2E4] text-white border-[#59A2E4]',
                                        'bg-[#F3F9FE] border-2 border-[#8EC0EE] hover:border-[#59A2E4] text-[#16263E]',
                                    ],
                                    [
                                        'C',
                                        'bg-[#3BB285] text-white border-[#3BB285]',
                                        'bg-[#F1FBF6] border-2 border-[#7ED0AF] hover:border-[#3BB285] text-[#16263E]',
                                    ],
                                    [
                                        'D',
                                        'bg-[#E9A92C] text-white border-[#E9A92C]',
                                        'bg-[#FEF9EC] border-2 border-[#ECC46A] hover:border-[#E9A92C] text-[#16263E]',
                                    ],
                                ];
                                const [badgeLetter, badgeTone, idleCardTone] = letterThemes[idx % letterThemes.length];

                                let tileClass = `shadow-xs transition ${idleCardTone}`;
                                if (checkedState) {
                                    if (isRightChoice) {
                                        tileClass = 'bg-[#E6F4EE] border-2 border-[#157A58] text-[#0F5940] shadow-xs';
                                    } else if (isPicked) {
                                        tileClass = 'bg-[#FCE7E1] border-2 border-[#E86441] text-[#9E2B12] shadow-none';
                                    } else {
                                        tileClass =
                                            'bg-[#F8F5EC] border-2 border-[#E5DEC9] text-[#43546D] opacity-65 shadow-none';
                                    }
                                }

                                return (
                                    <div
                                        key={`${choice}-${idx}`}
                                        className={`rounded-2xl p-2 flex items-center gap-2 ${tileClass}`}
                                    >
                                        <button
                                            type="button"
                                            disabled={!!checkedState}
                                            onClick={() => handlePickVocab(choice)}
                                            className="flex-1 flex items-center gap-3 text-left px-2.5 py-2.5 rounded-xl cursor-pointer disabled:cursor-default"
                                        >
                                            <span
                                                className={`w-9 h-9 rounded-xl border font-display font-bold text-sm grid place-items-center shrink-0 ${
                                                    checkedState && isRightChoice
                                                        ? 'bg-[#157A58] text-white border-[#157A58]'
                                                        : badgeTone
                                                }`}
                                            >
                                                {checkedState && isRightChoice ? (
                                                    <IconCheck className="w-4 h-4" />
                                                ) : (
                                                    badgeLetter
                                                )}
                                            </span>
                                            <span className="font-display text-xl font-bold">{choice}</span>
                                        </button>

                                        {isSpeechSupported() && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    triggerSpeakPrompt(choice);
                                                }}
                                                title={`Dengarkan pengucapan "${choice}"`}
                                                aria-label={`Dengarkan ${choice}`}
                                                className="p-2.5 rounded-full bg-[#59A2E4] hover:bg-[#16263E] text-white shadow-xs transition cursor-pointer shrink-0"
                                            >
                                                <IconSpeaker className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    );

                    const renderSentenceStage = () => (
                        <div className="mt-6">
                            <div
                                className={`rounded-2xl p-4 min-h-[92px] border-2 flex flex-wrap items-center gap-2.5 transition ${
                                    checkedState
                                        ? checkedState.isCorrect
                                            ? 'bg-[#E6F4EE] border-[#157A58]'
                                            : 'bg-[#FCE7E1] border-[#E86441]'
                                        : 'lp-magnetic-tray border-dashed border-[#A8C4DC]'
                                }`}
                            >
                                {placedTiles.length === 0 ? (
                                    <span className="text-sm font-bold text-[#43546D]">
                                        Ketuk kepingan magnet kata di bawah untuk mulai merangkai kalimat...
                                    </span>
                                ) : (
                                    placedTiles.map((tile, idx) => (
                                        <button
                                            key={tile.tileId}
                                            type="button"
                                            disabled={!!checkedState}
                                            onClick={() => handleRemovePlacedTile(tile.tileId)}
                                            className={`lp-pop px-4 py-2.5 rounded-xl font-display text-lg font-bold shadow-sm transition cursor-pointer disabled:cursor-default ${
                                                SENTENCE_PILL_TONES[idx % SENTENCE_PILL_TONES.length]
                                            }`}
                                        >
                                            {tile.word}
                                        </button>
                                    ))
                                )}
                            </div>

                            {!checkedState && placedTiles.length > 0 && (
                                <div className="flex items-center justify-end gap-3 mt-2.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            playChime('tap');
                                            setPlacedTileIds((prev) => prev.slice(0, -1));
                                        }}
                                        className="text-xs font-extrabold text-[#43546D] hover:text-[#16263E] cursor-pointer"
                                    >
                                        Hapus Kata Terakhir
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            playChime('tap');
                                            setPlacedTileIds([]);
                                        }}
                                        className="text-xs font-extrabold text-[#E86441] hover:underline cursor-pointer"
                                    >
                                        Kosongkan Semua
                                    </button>
                                </div>
                            )}

                            <div className="mt-5">
                                <p className="text-xs font-extrabold text-[#43546D] mb-2.5">
                                    Kepingan Magnet Kata Bahasa Inggris:
                                </p>
                                <div className="flex flex-wrap gap-2.5">
                                    {wordBank.map((tile) => {
                                        const used = placedTileIds.includes(tile.tileId);
                                        return (
                                            <button
                                                key={tile.tileId}
                                                type="button"
                                                disabled={used || !!checkedState}
                                                onClick={() => handleTapBankTile(tile)}
                                                className={`px-4 py-2.5 rounded-xl font-display text-lg font-bold transition ${
                                                    used
                                                        ? 'bg-[#EFEADE] text-transparent border-2 border-dashed border-[#D5CBB6] cursor-default select-none'
                                                        : 'lp-tile text-[#16263E] cursor-pointer'
                                                }`}
                                            >
                                                {tile.word}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {!checkedState && (
                                <div className="mt-6 flex justify-end">
                                    <button
                                        type="button"
                                        disabled={placedTiles.length === 0}
                                        onClick={handleCheckSentence}
                                        className="lp-btn-primary disabled:opacity-45 px-6 py-3 rounded-xl font-display text-lg font-bold cursor-pointer"
                                    >
                                        Periksa Kalimat
                                    </button>
                                </div>
                            )}
                        </div>
                    );

                    const renderFeedbackBanner = () =>
                        checkedState && (
                            <div
                                className={`mt-5 rounded-2xl p-4 sm:p-5 border-2 lp-pop ${
                                    checkedState.isCorrect
                                        ? 'bg-[#E6F4EE] border-[#157A58] text-[#0F5940]'
                                        : 'bg-[#FCE7E1] border-[#E86441] text-[#7D210D]'
                                }`}
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`w-7 h-7 rounded-full grid place-items-center text-white shrink-0 ${
                                                    checkedState.isCorrect ? 'bg-[#157A58]' : 'bg-[#E86441]'
                                                }`}
                                            >
                                                {checkedState.isCorrect ? (
                                                    <IconCheck className="w-4 h-4" />
                                                ) : (
                                                    <IconClose className="w-4 h-4" />
                                                )}
                                            </span>
                                            <span className="font-display text-lg sm:text-xl font-bold">
                                                {checkedState.isCorrect
                                                    ? `Benar! +${checkedState.gained} Poin`
                                                    : 'Belum tepat, ayo perhatikan bentuk benarnya:'}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                            <span className="font-display text-xl sm:text-2xl font-bold text-[#16263E]">
                                                {currentQuestion.english_text}
                                            </span>
                                            {isSpeechSupported() && (
                                                <button
                                                    type="button"
                                                    onClick={() => triggerSpeakPrompt(currentQuestion.english_text)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#D5CBB6] text-xs font-extrabold text-[#16263E] cursor-pointer hover:border-[#16263E]"
                                                >
                                                    <IconSpeaker className="w-3.5 h-3.5" />
                                                    <span>Dengar Ulang</span>
                                                </button>
                                            )}
                                        </div>

                                        {currentQuestion.phonetic_hint && (
                                            <p className="text-sm font-semibold text-[#16263E]/85 pt-0.5">
                                                {currentQuestion.phonetic_hint}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleNextQuestion}
                                        className="lp-btn-ink px-5 py-3 rounded-xl font-display text-base font-bold shrink-0 cursor-pointer"
                                    >
                                        {currentIndex + 1 < roundQuestions.length
                                            ? 'Soal Berikutnya →'
                                            : 'Lihat Hasil →'}
                                    </button>
                                </div>
                            </div>
                        );

                    const renderPenguinVideos = (sizeClass = 'w-20 sm:w-24') => (
                        <button
                            type="button"
                            onClick={() => {
                                if (currentQuestion?.english_text && checkedState) {
                                    triggerSpeakPrompt(currentQuestion.english_text);
                                } else {
                                    playPenguinVoice('encourage', { force: true });
                                }
                            }}
                            title="Ketuk maskot penguin!"
                            className="cursor-pointer bg-transparent border-0 p-0 shrink-0"
                        >
                            <div
                                className={`relative ${sizeClass} aspect-[3/4] select-none pointer-events-none drop-shadow-[0_6px_12px_rgba(22,38,62,0.16)]`}
                            >
                                <video
                                    src="/video/penguin-idle.webm?v=1"
                                    poster="/images/penguin-greet-poster.png?v=clean"
                                    muted
                                    autoPlay
                                    loop
                                    playsInline
                                    aria-label="Maskot Penguin LinguaPlay berkedip"
                                    className={`absolute inset-0 w-full h-full object-contain transform-gpu transition-opacity duration-150 ${
                                        checkedState ? 'opacity-0' : 'opacity-100'
                                    }`}
                                />
                                <video
                                    key={
                                        checkedState
                                            ? `enc-${currentIndex}-${checkedState.isCorrect ? 'ok' : 'try'}`
                                            : 'enc-wait'
                                    }
                                    src="/video/penguin-encourage.webm?v=1"
                                    muted
                                    autoPlay={!!checkedState}
                                    playsInline
                                    aria-label="Maskot Penguin memberi semangat"
                                    className={`absolute inset-0 w-full h-full object-contain transform-gpu transition-opacity duration-150 ${
                                        checkedState ? 'opacity-100' : 'opacity-0'
                                    }`}
                                />
                            </div>
                        </button>
                    );

                    return (
                        <div className="max-w-5xl mx-auto lp-pop">
                            {/* Compact Circular Milestone Progress & Score Banner */}
                            <div className="max-w-2xl mx-auto lp-sheet rounded-3xl overflow-hidden mb-6">
                                <div
                                    className="h-1.5 w-full"
                                    style={{ backgroundColor: activeUnit?.theme_color || '#16263E' }}
                                />
                                <div className="px-4 py-3.5 sm:px-6 sm:py-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                                        <div className="flex items-center gap-2.5 flex-wrap">
                                            <span
                                                className="px-3 py-0.5 rounded-full text-xs font-extrabold text-white tabular-nums"
                                                style={{ backgroundColor: activeUnit?.theme_color || '#16263E' }}
                                            >
                                                Kelas {activeUnit?.grade || 1}
                                            </span>
                                            <span className="font-display font-bold text-base sm:text-lg text-[#16263E]">
                                                {activeUnit?.title}
                                            </span>
                                        </div>

                                        <div className="relative flex items-center gap-2">
                                            {floatPointKey && (
                                                <span
                                                    key={floatPointKey}
                                                    className="lp-float-points pointer-events-none absolute -top-7 right-1 px-2.5 py-0.5 rounded-full bg-[#157A58] text-white font-display font-bold text-xs shadow-sm"
                                                >
                                                    +{floatPointValue} Poin!
                                                </span>
                                            )}
                                            {streak >= 2 && (
                                                <span className="px-3 py-1 rounded-full bg-[#FEF4DC] border-2 border-[#E09F1F] text-xs font-extrabold text-[#8A5A19] tabular-nums shadow-2xs lp-pop">
                                                    Kombo {streak}x
                                                </span>
                                            )}
                                            <div className="px-3.5 py-1 rounded-full bg-gradient-to-b from-[#F4B942] to-[#E59724] text-white font-display font-bold text-sm tabular-nums shadow-xs flex items-center gap-1.5">
                                                <IconStar className="w-4 h-4 text-white" filled />
                                                <span>{scorePoints} Poin</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Circular Stepping-Stone Milestone Track */}
                                    <div className="flex items-center justify-between px-1">
                                        {roundQuestions.map((_, idx) => {
                                            const logItem = answersLog[idx];
                                            const isCurrent = idx === currentIndex;
                                            let nodeClass =
                                                'bg-[#F4EFE4] text-[#64748B] border-[#DDD4C0]';
                                            if (logItem) {
                                                nodeClass = logItem.ok
                                                    ? 'bg-[#157A58] text-white border-[#157A58]'
                                                    : 'bg-[#E86441] text-white border-[#E86441]';
                                            } else if (isCurrent) {
                                                nodeClass =
                                                    'bg-gradient-to-b from-[#F7AF41] to-[#E87A2F] text-white border-[#E09F1F] ring-4 ring-[#FAD79E] scale-110 shadow-sm';
                                            }
                                            return (
                                                <React.Fragment key={idx}>
                                                    <div
                                                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 font-display text-xs sm:text-sm font-bold grid place-items-center transition-all tabular-nums shrink-0 ${nodeClass}`}
                                                    >
                                                        {logItem ? (
                                                            logItem.ok ? (
                                                                <IconCheck className="w-4 h-4" />
                                                            ) : (
                                                                idx + 1
                                                            )
                                                        ) : (
                                                            idx + 1
                                                        )}
                                                    </div>
                                                    {idx < roundQuestions.length - 1 && (
                                                        <div
                                                            className={`flex-1 h-0.5 mx-1 border-t-2 border-dashed ${
                                                                logItem?.ok
                                                                    ? 'border-[#157A58]'
                                                                    : 'border-[#D7CEBA]'
                                                            }`}
                                                        />
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* 2-Column Stage: Left Penguin on Circular Pedestal + Right Question Card */}
                            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr] gap-6 items-end">
                                {/* Left Column: Speech Bubble + Mascot on Pedestal */}
                                <div className="order-2 md:order-1 flex flex-col items-center">
                                    <div className="relative bg-white border-2 border-[#E2D9C5] rounded-2xl px-4 py-3 shadow-md max-w-[230px] text-center mb-2">
                                        <span
                                            aria-hidden="true"
                                            className="hidden md:block absolute left-1/2 -translate-x-1/2 -bottom-2 w-3.5 h-3.5 bg-white border-r-2 border-b-2 border-[#E2D9C5] rotate-45"
                                        />
                                        <p className="text-xs font-extrabold text-[#16263E] relative leading-snug">
                                            {checkedState
                                                ? mascotMessage
                                                : currentQuestion.game_type === 'vocab'
                                                  ? 'Ketuk tombol speaker untuk mendengar pengucapan tiap kata ya!'
                                                  : mascotMessage}
                                        </p>
                                    </div>

                                    <div className="relative flex flex-col items-center">
                                        <div className="relative z-10">
                                            {renderPenguinVideos('w-36 sm:w-44 md:w-48')}
                                        </div>
                                        <div
                                            aria-hidden="true"
                                            className="-mt-4 w-40 sm:w-44 h-8 rounded-full bg-gradient-to-b from-[#E5F0E7] to-[#C6D9CB] border-2 border-[#B6CCB9] shadow-[0_8px_16px_rgba(22,38,62,0.14)]"
                                        />
                                    </div>
                                </div>

                                {/* Right Column: Main Question Stage Card */}
                                <div className="order-1 md:order-2 relative lp-sheet rounded-3xl overflow-hidden">
                                    <ConfettiBurst
                                        activeKey={checkedState?.isCorrect ? `ok-confetti-${currentIndex}` : ''}
                                    />
                                    <div
                                        className="h-2.5 w-full"
                                        style={{ backgroundColor: activeUnit?.theme_color || '#16263E' }}
                                    />

                                    <div className="p-5 sm:p-7">
                                        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pb-5 border-b border-[#EFE8D8]">
                                            <div className="relative p-1.5 rounded-3xl bg-gradient-to-b from-[#FFFDF9] to-[#F7EFE0] border-2 border-[#E7DEC9] shadow-xs shrink-0">
                                                <IllustrationPlate
                                                    name={
                                                        currentQuestion.illustration_key ||
                                                        activeUnit?.icon_key ||
                                                        'book'
                                                    }
                                                    className="w-28 h-28 sm:w-32 sm:h-32"
                                                />
                                            </div>

                                            <div className="text-center sm:text-left flex-1">
                                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                                    {renderModeBadge()}

                                                    {isSpeechSupported() && checkedState && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                triggerSpeakPrompt(currentQuestion.english_text)
                                                            }
                                                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDF8FC] border border-[#BBE0EE] text-xs font-extrabold text-[#1E6091] cursor-pointer ${
                                                                speakingPulse ? 'lp-sound-ring' : ''
                                                            }`}
                                                        >
                                                            <IconSpeaker className="w-3.5 h-3.5" />
                                                            <span>Dengarkan Pelafalan</span>
                                                        </button>
                                                    )}
                                                </div>

                                                <h2
                                                    key={`q-title-${currentIndex}`}
                                                    className="lp-pop font-display text-2xl sm:text-3xl font-bold text-[#16263E] mt-2.5 leading-snug"
                                                >
                                                    {currentQuestion.prompt_id}
                                                </h2>

                                                <p className="text-sm text-[#43546D] mt-1.5">
                                                    {currentQuestion.game_type === 'vocab'
                                                        ? 'Ketuk kartu kosakata yang tepat. Tekan ikon speaker di tiap kartu untuk mendengar pelafalannya!'
                                                        : 'Susun kepingan magnet kata di bawah hingga membentuk kalimat Bahasa Inggris yang utuh!'}
                                                </p>
                                            </div>
                                        </div>

                                        {currentQuestion.game_type === 'vocab'
                                            ? renderVocabGrid()
                                            : renderSentenceStage()}

                                        {renderFeedbackBanner()}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {stage === 'result' && (
                    <div className="max-w-3xl mx-auto lp-pop">
                        {(() => {
                            const correctTotal = answersLog.filter((a) => a.ok).length;
                            const totalQ = answersLog.length || 1;
                            const accuracy = Math.round((correctTotal / totalQ) * 100);
                            const stars = accuracy >= 85 ? 3 : accuracy >= 55 ? 2 : 1;

                            return (
                                <div className="relative lp-sheet rounded-3xl p-6 sm:p-8 overflow-hidden">
                                    <ConfettiBurst activeKey={`result-${scorePoints}-${correctTotal}`} />
                                    <div
                                        className="h-2 -mx-6 sm:-mx-8 -mt-6 sm:-mt-8 mb-6"
                                        style={{ backgroundColor: activeUnit?.theme_color || '#EE724D' }}
                                    />

                                    <div className="text-center pb-6 border-b border-[#EFE8D8]">
                                        <button
                                            type="button"
                                            onClick={() => triggerResultCelebration(accuracy, true)}
                                            title="Ketuk Penguin untuk mendengarkan ucapan selamat"
                                            className="cursor-pointer bg-transparent border-0 p-0 mx-auto block group"
                                        >
                                            <div
                                                className={`relative w-32 sm:w-36 aspect-[3/4] mx-auto mb-2 pointer-events-none drop-shadow-[0_8px_16px_rgba(22,38,62,0.16)] transition-transform group-hover:scale-105 ${
                                                    celebratePhase === 'cheer'
                                                        ? 'lp-mascot-cheer'
                                                        : celebratePhase === 'talk'
                                                          ? 'lp-mascot-float'
                                                          : ''
                                                }`}
                                            >
                                                <video
                                                    src="/video/penguin-idle.webm?v=1"
                                                    poster="/images/penguin-greet-poster.png?v=clean"
                                                    muted
                                                    autoPlay
                                                    loop
                                                    playsInline
                                                    aria-label="Maskot Penguin berkedip"
                                                    className={`absolute inset-0 w-full h-full object-contain transform-gpu transition-opacity duration-200 ${
                                                        celebratePhase === 'idle' ? 'opacity-100' : 'opacity-0'
                                                    }`}
                                                />
                                                <video
                                                    key={celebratePhase === 'talk' ? 'res-talk-on' : 'res-talk-off'}
                                                    src="/video/penguin-greet.webm?v=1"
                                                    muted
                                                    autoPlay={celebratePhase === 'talk'}
                                                    loop
                                                    playsInline
                                                    aria-label="Maskot Penguin mengucapkan selamat"
                                                    className={`absolute inset-0 w-full h-full object-contain transform-gpu transition-opacity duration-200 ${
                                                        celebratePhase === 'talk' ? 'opacity-100' : 'opacity-0'
                                                    }`}
                                                />
                                                <video
                                                    key={celebratePhase === 'cheer' ? 'res-cheer-on' : 'res-cheer-off'}
                                                    src="/video/penguin-encourage.webm?v=1"
                                                    muted
                                                    autoPlay={celebratePhase === 'cheer'}
                                                    loop
                                                    playsInline
                                                    aria-label="Maskot Penguin memberi jempol"
                                                    className={`absolute inset-0 w-full h-full object-contain transform-gpu transition-opacity duration-200 ${
                                                        celebratePhase === 'cheer' ? 'opacity-100' : 'opacity-0'
                                                    }`}
                                                />
                                            </div>
                                        </button>

                                        {(accuracy >= 85 || isSpeechSupported()) && (
                                            <div className="mb-3">
                                                <button
                                                    type="button"
                                                    onClick={() => triggerResultCelebration(accuracy, true)}
                                                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEF8E6] border border-[#F0D99B] text-xs font-extrabold text-[#7A5411] hover:border-[#16263E] cursor-pointer transition ${
                                                        celebratePhase !== 'idle' ? 'lp-sound-ring' : ''
                                                    }`}
                                                >
                                                    <IconSpeaker className="w-3.5 h-3.5" />
                                                    <span>“{getResultCelebrationSpeech(accuracy)}”</span>
                                                </button>
                                            </div>
                                        )}
                                        <div className="inline-flex items-center gap-2.5 mb-2">
                                            {[1, 2, 3].map((n) => (
                                                <span
                                                    key={n}
                                                    className="lp-star-pop inline-block"
                                                    style={{ animationDelay: `${(n - 1) * 140}ms` }}
                                                >
                                                    <IconStar
                                                        filled={n <= stars}
                                                        className={`w-11 h-11 ${
                                                            n <= stars
                                                                ? 'text-[#E09F1F] drop-shadow-[0_3px_6px_rgba(224,159,31,0.35)]'
                                                                : 'text-[#DFD7C5]'
                                                        }`}
                                                    />
                                                </span>
                                            ))}
                                        </div>

                                        <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#16263E]">
                                            {accuracy >= 85
                                                ? 'Excellent Work!'
                                                : accuracy >= 55
                                                  ? 'Good Effort!'
                                                  : 'Keep Practicing!'}
                                        </h2>
                                        <p className="text-[#43546D] mt-1 font-semibold">
                                            Topik: <strong className="text-[#16263E]">{activeUnit?.title}</strong>
                                        </p>

                                        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto mt-5">
                                            <div className="rounded-2xl bg-[#E6F7F1] border border-[#B2E1D1] p-3">
                                                <div className="font-display text-2xl font-bold text-[#157A58] tabular-nums">
                                                    {correctTotal}/{answersLog.length}
                                                </div>
                                                <div className="text-xs font-bold text-[#43546D]">Jawaban Benar</div>
                                            </div>
                                            <div className="rounded-2xl bg-[#EDF8FC] border border-[#BBE0EE] p-3">
                                                <div className="font-display text-2xl font-bold text-[#16263E] tabular-nums">
                                                    {accuracy}%
                                                </div>
                                                <div className="text-xs font-bold text-[#43546D]">Ketepatan</div>
                                            </div>
                                            <div className="rounded-2xl bg-[#FDEEE8] border border-[#F2C4B5] p-3">
                                                <div className="font-display text-2xl font-bold text-[#E86441] tabular-nums">
                                                    {scorePoints}
                                                </div>
                                                <div className="text-xs font-bold text-[#43546D]">Total Poin</div>
                                            </div>
                                        </div>

                                        {savingResult && (
                                            <p className="text-xs font-bold text-[#43546D] mt-4">
                                                Menyimpan hasil permainan ke kelas...
                                            </p>
                                        )}
                                        {savedNotice && (
                                            <p className="inline-block mt-4 px-4 py-1.5 rounded-full bg-[#E6F4EE] text-[#157A58] text-xs font-extrabold">
                                                {savedNotice}
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-6">
                                        <h3 className="font-display text-lg font-bold text-[#16263E] mb-3">
                                            Ringkasan Kata & Kalimat Bahasa Inggris
                                        </h3>
                                        <div className="space-y-2.5">
                                            {answersLog.map((item, idx) => (
                                                <div
                                                    key={idx}
                                                    className="rounded-2xl bg-[#FBF8F1] border border-[#E3DAC6] p-3.5 flex items-center justify-between gap-3"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span
                                                                className={`px-2 py-0.5 rounded-md text-xs font-extrabold text-white ${
                                                                    item.ok ? 'bg-[#157A58]' : 'bg-[#E86441]'
                                                                }`}
                                                            >
                                                                {item.ok ? 'Benar' : 'Perlu Latihan'}
                                                            </span>
                                                            <span className="font-display text-lg font-bold text-[#16263E]">
                                                                {item.en}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-[#43546D] mt-0.5">{item.id_text}</p>
                                                    </div>

                                                    {isSpeechSupported() && (
                                                        <button
                                                            type="button"
                                                            onClick={() => speakEnglish(item.en, { force: true })}
                                                            className="lp-tile p-2.5 rounded-xl text-[#16263E] shrink-0 cursor-pointer"
                                                            title={`Dengarkan "${item.en}"`}
                                                        >
                                                            <IconSpeaker className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => startUnitGame(activeUnit)}
                                            className="lp-btn-primary px-6 py-3 rounded-xl font-display text-base font-bold cursor-pointer"
                                        >
                                            Main Ulang Topik Ini
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                playChime('tap');
                                                setStage('browse');
                                            }}
                                            className="lp-btn-ink px-6 py-3 rounded-xl font-display text-base font-bold cursor-pointer"
                                        >
                                            Pilih Topik Lain
                                        </button>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                )}
            </main>

            {playerModalOpen && (
                <div
                    className="fixed inset-0 z-50 bg-[#16263E]/50 flex items-center justify-center p-4"
                    onClick={() => setPlayerModalOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Pilih pemain"
                        className="lp-sheet rounded-3xl p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto lp-pop"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between gap-3 mb-4">
                            <h2 className="font-display text-2xl font-bold text-[#16263E]">
                                {selectedMode === 'duel' || stage === 'duel'
                                    ? 'Pilih 2 Siswa Penantang Duel'
                                    : 'Siapa yang Bermain?'}
                            </h2>
                            <button
                                type="button"
                                aria-label="Tutup dialog"
                                onClick={() => setPlayerModalOpen(false)}
                                className="p-2 rounded-xl bg-[#F5EFE0] text-[#16263E] cursor-pointer"
                            >
                                <IconClose className="w-5 h-5" />
                            </button>
                        </div>

                        {selectedMode === 'duel' || stage === 'duel' ? (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="p-3.5 rounded-2xl bg-[#FEF0ED] border border-[#F4C2B4]">
                                        <div className="text-xs font-extrabold text-[#D84A2A] mb-2">
                                            Pemain Kiri (Tim Oranye)
                                        </div>
                                        <div className="space-y-1.5 max-h-52 overflow-y-auto">
                                            {studentsList.map((st) => (
                                                <button
                                                    key={`L-${st.id}`}
                                                    type="button"
                                                    disabled={secondPlayer?.id === st.id}
                                                    onClick={() => {
                                                        playChime('tap');
                                                        setActivePlayer(st);
                                                    }}
                                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-40 ${
                                                        activePlayer?.id === st.id
                                                            ? 'bg-[#EE724D] text-white'
                                                            : 'bg-white text-[#16263E]'
                                                    }`}
                                                >
                                                    {st.roll_number ? `${st.roll_number}. ` : ''}
                                                    {st.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F7F1] border border-[#B2E1D1]">
                                        <div className="text-xs font-extrabold text-[#157A58] mb-2">
                                            Pemain Kanan (Tim Mint)
                                        </div>
                                        <div className="space-y-1.5 max-h-52 overflow-y-auto">
                                            {studentsList.map((st) => (
                                                <button
                                                    key={`R-${st.id}`}
                                                    type="button"
                                                    disabled={activePlayer?.id === st.id}
                                                    onClick={() => {
                                                        playChime('tap');
                                                        setSecondPlayer(st);
                                                    }}
                                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-40 ${
                                                        secondPlayer?.id === st.id
                                                            ? 'bg-[#157A58] text-white'
                                                            : 'bg-white text-[#16263E]'
                                                    }`}
                                                >
                                                    {st.roll_number ? `${st.roll_number}. ` : ''}
                                                    {st.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setPlayerModalOpen(false)}
                                        className="lp-btn-ink px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                                    >
                                        Selesai Pilih Penantang
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => {
                                        playChime('tap');
                                        setActivePlayer(null);
                                        setPlayerModalOpen(false);
                                    }}
                                    className={`w-full text-left p-4 rounded-2xl border-2 mb-3 cursor-pointer transition ${
                                        activePlayer === null
                                            ? 'bg-[#E6F7F1] border-[#16263E]'
                                            : 'bg-white border-[#DDD4C0] hover:border-[#16263E]'
                                    }`}
                                >
                                    <div className="font-display text-lg font-bold text-[#16263E]">
                                        Sesi Kelas (Bersama)
                                    </div>
                                    <div className="text-xs text-[#43546D]">
                                        Dimainkan bersama-sama di proyektor atau layar kelas
                                    </div>
                                </button>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {studentsList.map((student) => {
                                        const selected = activePlayer?.id === student.id;
                                        return (
                                            <button
                                                key={student.id}
                                                type="button"
                                                onClick={() => {
                                                    playChime('tap');
                                                    setActivePlayer(student);
                                                    setPlayerModalOpen(false);
                                                }}
                                                className={`text-left px-4 py-3 rounded-xl border-2 cursor-pointer transition flex items-center justify-between gap-2 ${
                                                    selected
                                                        ? 'bg-[#16263E] text-white border-[#16263E]'
                                                        : 'bg-white text-[#16263E] border-[#DDD4C0] hover:border-[#16263E]'
                                                }`}
                                            >
                                                <span className="font-bold text-sm truncate">
                                                    {student.roll_number ? `${student.roll_number}. ` : ''}
                                                    {student.name}
                                                </span>
                                                {selected && <IconCheck className="w-4 h-4 shrink-0" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
