import React, { useEffect, useMemo, useState } from 'react';
import {
    getSlowSpeech,
    getSoundEnabled,
    isSpeechSupported,
    playChime,
    setSlowSpeech,
    setSoundEnabled,
    speakEnglish,
} from '../lib/speech';
import { apiStoreSession } from '../lib/api';
import {
    IconArrowLeft,
    IconBook,
    IconCheck,
    IconClose,
    IconFullscreen,
    IconPlay,
    IconPuzzle,
    IconSpeaker,
    IconStar,
    IconUsers,
    IconVolumeOff,
    IllustrationPlate,
} from './Icons';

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

export default function GameArena({
    units = [],
    classroomContext = null,
    initialStudent = null,
    onExit,
    onSessionRecorded = null,
    onNotify = null,
}) {
    const [stage, setStage] = useState('browse');
    const [selectedMode, setSelectedMode] = useState('mixed');
    const [gradeFilter, setGradeFilter] = useState(
        classroomContext?.classroom?.grade ? Number(classroomContext.classroom.grade) : 0
    );
    const [activePlayer, setActivePlayer] = useState(initialStudent);
    const [playerModalOpen, setPlayerModalOpen] = useState(false);

    const [soundOn, setSoundOn] = useState(() => getSoundEnabled());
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

    const availableGrades = useMemo(() => {
        const set = new Set(units.map((u) => Number(u.grade)).filter(Boolean));
        return Array.from(set).sort((a, b) => a - b);
    }, [units]);

    const filteredUnits = useMemo(() => {
        return units.filter((u) => (gradeFilter === 0 ? true : Number(u.grade) === gradeFilter));
    }, [units, gradeFilter]);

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

    const toggleSound = () => {
        const next = !soundOn;
        setSoundOn(next);
        setSoundEnabled(next);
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
        if (mode === 'mixed') {
            return list;
        }
        return list.filter((q) => q.game_type === mode);
    };

    const startUnitGame = (unit) => {
        const list = questionsForUnitAndMode(unit, selectedMode);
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
        setStage('play');
    };

    const submitEvaluation = (isCorrect, userAnswer) => {
        if (checkedState || !currentQuestion) {
            return;
        }

        const nextStreak = isCorrect ? streak + 1 : 0;
        const gained = isCorrect ? 100 + Math.min(streak * 20, 60) : 0;

        if (isCorrect) {
            playChime('correct');
        } else {
            playChime('wrong');
        }

        speakEnglish(currentQuestion.english_text);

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

    return (
        <div className="min-h-screen bg-[#FBF8F1] lp-notebook-grid text-[#16263E] pb-14">
            <header className="sticky top-0 z-30 bg-[#FBF8F1]/95 border-b border-[#DDD4C0]">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                playChime('tap');
                                if (stage === 'play' || stage === 'result') {
                                    setStage('browse');
                                } else {
                                    onExit();
                                }
                            }}
                            className="lp-tile inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-sm text-[#16263E] cursor-pointer"
                        >
                            <IconArrowLeft className="w-4 h-4" />
                            <span>{stage === 'browse' ? 'Keluar Arena' : 'Pilih Topik'}</span>
                        </button>

                        {classroomContext?.classroom && (
                            <div className="hidden sm:flex items-center gap-2 bg-[#EEF3EC] border border-[#C9D6C5] px-3 py-1.5 rounded-xl text-xs font-bold text-[#16263E]">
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
                                        : 'bg-white text-[#16263E] border-[#D5CBB6]'
                                }`}
                            >
                                Suara: {slowMode ? 'Pelan (0.75x)' : 'Normal'}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={toggleSound}
                            aria-label={soundOn ? 'Matikan suara' : 'Nyalakan suara'}
                            className="lp-tile p-2 rounded-xl text-[#16263E] cursor-pointer"
                        >
                            {soundOn ? <IconSpeaker className="w-5 h-5" /> : <IconVolumeOff className="w-5 h-5 text-[#D84A2A]" />}
                        </button>

                        <button
                            type="button"
                            onClick={toggleFullscreen}
                            aria-label="Layar penuh"
                            className="lp-tile p-2 rounded-xl text-[#16263E] cursor-pointer hidden sm:inline-flex"
                        >
                            <IconFullscreen className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
                {classroomContext?.classroom && stage === 'browse' && (
                    <div className="lp-sheet rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="font-display text-lg font-bold text-[#16263E]">
                                Bermain sebagai:{' '}
                                <span className="text-[#D84A2A]">
                                    {activePlayer ? activePlayer.name : 'Sesi Kelas (Bersama)'}
                                </span>
                            </p>
                            <p className="text-sm text-[#43546D]">
                                {classroomContext.school?.name ? `${classroomContext.school.name} · ` : ''}
                                Setiap sesi yang selesai otomatis masuk ke rekap guru & wali murid.
                            </p>
                        </div>

                        {studentsList.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setPlayerModalOpen(true)}
                                className="lp-btn-ink inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                            >
                                <IconUsers className="w-4 h-4" />
                                <span>Ganti Pemain</span>
                            </button>
                        )}
                    </div>
                )}

                {stage === 'browse' && (
                    <div className="lp-pop">
                        <div className="mb-6">
                            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#16263E] tracking-tight">
                                Pilih Permainan & Topik Bahasa Inggris
                            </h1>
                            <p className="text-[#43546D] mt-1.5 text-base max-w-2xl">
                                Pilih jenis latihan di bawah, lalu ketuk salah satu topik untuk mulai bermain dengan suara pengucapan Bahasa Inggris.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-7">
                            {[
                                {
                                    id: 'mixed',
                                    title: 'Paket Lengkap',
                                    desc: 'Tebak Kosakata + Susun Kalimat dalam satu sesi',
                                    icon: <IconStar className="w-6 h-6 text-[#E09F1F]" filled />,
                                },
                                {
                                    id: 'vocab',
                                    title: 'Tebak Kosakata',
                                    desc: 'Dengar & pilih kata Bahasa Inggris yang benar',
                                    icon: <IconBook className="w-6 h-6 text-[#157A58]" />,
                                },
                                {
                                    id: 'sentence',
                                    title: 'Susun Kalimat',
                                    desc: 'Rangkai kepingan kata menjadi kalimat utuh',
                                    icon: <IconPuzzle className="w-6 h-6 text-[#D84A2A]" />,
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
                                        className={`text-left p-4 rounded-2xl border-2 transition cursor-pointer flex items-start gap-3.5 ${
                                            active
                                                ? 'bg-[#16263E] text-white border-[#16263E] shadow-md'
                                                : 'bg-white text-[#16263E] border-[#DDD4C0] hover:border-[#16263E]'
                                        }`}
                                    >
                                        <div
                                            className={`p-2.5 rounded-xl shrink-0 ${
                                                active ? 'bg-white/15' : 'bg-[#F5EFE0]'
                                            }`}
                                        >
                                            {m.icon}
                                        </div>
                                        <div>
                                            <div className="font-display text-lg font-bold leading-snug">{m.title}</div>
                                            <div
                                                className={`text-xs mt-0.5 leading-relaxed ${
                                                    active ? 'text-[#DCE5F2]' : 'text-[#43546D]'
                                                }`}
                                            >
                                                {m.desc}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {availableGrades.length > 1 && (
                            <div className="flex flex-wrap items-center gap-2 mb-5">
                                <button
                                    type="button"
                                    onClick={() => setGradeFilter(0)}
                                    className={`px-3.5 py-1.5 rounded-full text-sm font-extrabold border cursor-pointer transition ${
                                        gradeFilter === 0
                                            ? 'bg-[#D84A2A] text-white border-[#D84A2A]'
                                            : 'bg-white text-[#16263E] border-[#D5CBB6] hover:border-[#16263E]'
                                    }`}
                                >
                                    Semua Kelas
                                </button>
                                {availableGrades.map((g) => (
                                    <button
                                        key={g}
                                        type="button"
                                        onClick={() => setGradeFilter(g)}
                                        className={`px-3.5 py-1.5 rounded-full text-sm font-extrabold border cursor-pointer transition tabular-nums ${
                                            gradeFilter === g
                                                ? 'bg-[#D84A2A] text-white border-[#D84A2A]'
                                                : 'bg-white text-[#16263E] border-[#D5CBB6] hover:border-[#16263E]'
                                        }`}
                                    >
                                        Kelas {g}
                                    </button>
                                ))}
                            </div>
                        )}

                        {filteredUnits.length === 0 ? (
                            <div className="lp-sheet rounded-2xl p-8 text-center">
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
                                    const vocabCount = (unit.questions || []).filter((q) => q.game_type === 'vocab').length;
                                    const sentCount = (unit.questions || []).filter((q) => q.game_type === 'sentence').length;
                                    const firstIllustration =
                                        unit.questions?.[0]?.illustration_key || unit.icon_key || 'book';

                                    return (
                                        <div
                                            key={unit.id}
                                            className="lp-sheet rounded-2xl p-5 flex flex-col justify-between gap-4"
                                        >
                                            <div className="flex items-start gap-4">
                                                <IllustrationPlate
                                                    name={firstIllustration}
                                                    className="w-20 h-20 shrink-0"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span
                                                            className="px-2.5 py-0.5 rounded-full text-xs font-extrabold text-white tabular-nums"
                                                            style={{ backgroundColor: unit.theme_color || '#16263E' }}
                                                        >
                                                            Kelas {unit.grade}
                                                        </span>
                                                        <span className="text-xs font-bold text-[#43546D] tabular-nums">
                                                            {vocabCount} Kosakata · {sentCount} Kalimat
                                                        </span>
                                                    </div>
                                                    <h2 className="font-display text-xl font-bold text-[#16263E] mt-1.5 leading-snug">
                                                        {unit.title}
                                                    </h2>
                                                    {unit.subtitle && (
                                                        <p className="text-sm text-[#43546D] mt-0.5 leading-relaxed">
                                                            {unit.subtitle}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between pt-3 border-t border-[#EFE8D8]">
                                                <span className="text-xs font-extrabold text-[#43546D] tabular-nums">
                                                    {matchingQs.length} tantangan siap dimainkan
                                                </span>
                                                <button
                                                    type="button"
                                                    disabled={matchingQs.length === 0}
                                                    onClick={() => startUnitGame(unit)}
                                                    className="lp-btn-primary disabled:opacity-45 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer"
                                                >
                                                    <IconPlay className="w-4 h-4" />
                                                    <span>Mulai Main</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {stage === 'play' && currentQuestion && (
                    <div className="max-w-3xl mx-auto lp-pop">
                        <div className="lp-sheet rounded-2xl p-4 sm:p-5 mb-5">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                                <div>
                                    <span className="font-display font-bold text-base text-[#16263E]">
                                        {activeUnit?.title}
                                    </span>
                                    <span className="text-xs font-extrabold text-[#43546D] ml-2.5 tabular-nums">
                                        Soal {currentIndex + 1} / {roundQuestions.length}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3">
                                    {streak >= 2 && (
                                        <span className="px-2.5 py-1 rounded-full bg-[#FEF4DC] border border-[#E09F1F] text-xs font-extrabold text-[#8A5A19] tabular-nums">
                                            Beruntun {streak}x
                                        </span>
                                    )}
                                    <div className="px-3 py-1 rounded-xl bg-[#16263E] text-white font-display font-bold text-sm tabular-nums">
                                        Skor: {scorePoints}
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${roundQuestions.length}, minmax(0, 1fr))` }}>
                                {roundQuestions.map((_, idx) => {
                                    const logItem = answersLog[idx];
                                    const bg = logItem
                                        ? logItem.ok
                                            ? 'bg-[#157A58]'
                                            : 'bg-[#D84A2A]'
                                        : idx === currentIndex
                                          ? 'bg-[#E09F1F]'
                                          : 'bg-[#E8E1D1]';
                                    return <div key={idx} className={`h-2.5 rounded-full transition-colors ${bg}`} />;
                                })}
                            </div>
                        </div>

                        <div className="lp-sheet rounded-3xl p-5 sm:p-8">
                            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pb-6 border-b border-[#EFE8D8]">
                                <IllustrationPlate
                                    name={currentQuestion.illustration_key || activeUnit?.icon_key || 'book'}
                                    className="w-24 h-24 sm:w-28 sm:h-28 shrink-0"
                                />
                                <div className="text-center sm:text-left flex-1">
                                    <span
                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                                            currentQuestion.game_type === 'vocab'
                                                ? 'bg-[#E6F4EE] text-[#157A58]'
                                                : 'bg-[#FCE7E1] text-[#D84A2A]'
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

                                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#16263E] mt-2.5 leading-snug">
                                        {currentQuestion.prompt_id}
                                    </h2>

                                    <p className="text-sm text-[#43546D] mt-1.5">
                                        {currentQuestion.game_type === 'vocab'
                                            ? 'Ketuk jawaban Bahasa Inggris yang tepat. Tombol speaker di tiap kartu dapat ditekan untuk mendengar suaranya.'
                                            : 'Ketuk kata-kata Bahasa Inggris di bawah secara berurutan hingga membentuk kalimat yang benar.'}
                                    </p>
                                </div>
                            </div>

                            {currentQuestion.game_type === 'vocab' ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-6">
                                    {vocabChoices.map((choice, idx) => {
                                        const isRightChoice =
                                            normalizeEnglishSentence(choice) ===
                                            normalizeEnglishSentence(currentQuestion.english_text);
                                        const isPicked = pickedVocab === choice;

                                        let tileClass = 'lp-tile bg-white border-[#D5CBB6] text-[#16263E]';
                                        if (checkedState) {
                                            if (isRightChoice) {
                                                tileClass =
                                                    'bg-[#E6F4EE] border-2 border-[#157A58] text-[#0F5940] shadow-none';
                                            } else if (isPicked) {
                                                tileClass =
                                                    'bg-[#FCE7E1] border-2 border-[#D84A2A] text-[#9E2B12] shadow-none';
                                            } else {
                                                tileClass =
                                                    'bg-[#F8F5EC] border-2 border-[#E5DEC9] text-[#43546D] opacity-70 shadow-none';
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
                                                    className="flex-1 flex items-center gap-3 text-left px-3 py-3 rounded-xl cursor-pointer disabled:cursor-default"
                                                >
                                                    <span className="w-7 h-7 rounded-lg bg-[#F3EDE0] text-[#16263E] font-extrabold text-xs grid place-items-center shrink-0 tabular-nums">
                                                        {idx + 1}
                                                    </span>
                                                    <span className="font-display text-xl font-bold">{choice}</span>
                                                </button>

                                                {isSpeechSupported() && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            speakEnglish(choice, { force: true });
                                                        }}
                                                        title={`Dengarkan pengucapan "${choice}"`}
                                                        aria-label={`Dengarkan ${choice}`}
                                                        className="p-2.5 rounded-xl bg-[#F5EFE0] hover:bg-[#16263E] hover:text-white text-[#16263E] transition cursor-pointer shrink-0"
                                                    >
                                                        <IconSpeaker className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="mt-6">
                                    <div className="rounded-2xl bg-[#FBF8F1] border-2 border-dashed border-[#C7BC9F] p-4 min-h-[86px] flex flex-wrap items-center gap-2.5">
                                        {placedTiles.length === 0 ? (
                                            <span className="text-sm font-bold text-[#43546D]">
                                                Ketuk kata di bawah untuk mulai menyusun kalimat Bahasa Inggris...
                                            </span>
                                        ) : (
                                            placedTiles.map((tile) => (
                                                <button
                                                    key={tile.tileId}
                                                    type="button"
                                                    disabled={!!checkedState}
                                                    onClick={() => handleRemovePlacedTile(tile.tileId)}
                                                    className="px-4 py-2.5 rounded-xl bg-[#16263E] text-white font-display text-lg font-bold shadow-sm hover:bg-[#D84A2A] transition cursor-pointer disabled:cursor-default"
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
                                                className="text-xs font-extrabold text-[#D84A2A] hover:underline cursor-pointer"
                                            >
                                                Kosongkan Semua
                                            </button>
                                        </div>
                                    )}

                                    <div className="mt-5">
                                        <p className="text-xs font-extrabold text-[#43546D] mb-2.5">
                                            Kepingan Kata Bahasa Inggris:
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
                            )}

                            {checkedState && (
                                <div
                                    className={`mt-6 rounded-2xl p-5 border-2 lp-pop ${
                                        checkedState.isCorrect
                                            ? 'bg-[#E6F4EE] border-[#157A58] text-[#0F5940]'
                                            : 'bg-[#FCE7E1] border-[#D84A2A] text-[#7D210D]'
                                    }`}
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`w-7 h-7 rounded-full grid place-items-center text-white ${
                                                        checkedState.isCorrect ? 'bg-[#157A58]' : 'bg-[#D84A2A]'
                                                    }`}
                                                >
                                                    {checkedState.isCorrect ? (
                                                        <IconCheck className="w-4 h-4" />
                                                    ) : (
                                                        <IconClose className="w-4 h-4" />
                                                    )}
                                                </span>
                                                <span className="font-display text-xl font-bold">
                                                    {checkedState.isCorrect
                                                        ? `Benar! +${checkedState.gained} Poin`
                                                        : 'Belum tepat, ayo perhatikan bentuk benarnya:'}
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                                <span className="font-display text-2xl font-bold text-[#16263E]">
                                                    {currentQuestion.english_text}
                                                </span>
                                                {isSpeechSupported() && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            speakEnglish(currentQuestion.english_text, { force: true })
                                                        }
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
                                            className="lp-btn-ink px-6 py-3 rounded-xl font-display text-base font-bold shrink-0 cursor-pointer"
                                        >
                                            {currentIndex + 1 < roundQuestions.length
                                                ? 'Soal Berikutnya →'
                                                : 'Lihat Hasil →'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {stage === 'result' && (
                    <div className="max-w-3xl mx-auto lp-pop">
                        {(() => {
                            const correctTotal = answersLog.filter((a) => a.ok).length;
                            const totalQ = answersLog.length || 1;
                            const accuracy = Math.round((correctTotal / totalQ) * 100);
                            const stars = accuracy >= 85 ? 3 : accuracy >= 55 ? 2 : 1;

                            return (
                                <div className="lp-sheet rounded-3xl p-6 sm:p-8">
                                    <div className="text-center pb-6 border-b border-[#EFE8D8]">
                                        <div className="inline-flex items-center gap-2 mb-3">
                                            {[1, 2, 3].map((n) => (
                                                <IconStar
                                                    key={n}
                                                    filled={n <= stars}
                                                    className={`w-11 h-11 ${
                                                        n <= stars ? 'text-[#E09F1F]' : 'text-[#DFD7C5]'
                                                    }`}
                                                />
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
                                            <div className="rounded-2xl bg-[#FBF8F1] border border-[#DDD4C0] p-3">
                                                <div className="font-display text-2xl font-bold text-[#157A58] tabular-nums">
                                                    {correctTotal}/{answersLog.length}
                                                </div>
                                                <div className="text-xs font-bold text-[#43546D]">Jawaban Benar</div>
                                            </div>
                                            <div className="rounded-2xl bg-[#FBF8F1] border border-[#DDD4C0] p-3">
                                                <div className="font-display text-2xl font-bold text-[#16263E] tabular-nums">
                                                    {accuracy}%
                                                </div>
                                                <div className="text-xs font-bold text-[#43546D]">Ketepatan</div>
                                            </div>
                                            <div className="rounded-2xl bg-[#FBF8F1] border border-[#DDD4C0] p-3">
                                                <div className="font-display text-2xl font-bold text-[#D84A2A] tabular-nums">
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
                                                                    item.ok ? 'bg-[#157A58]' : 'bg-[#D84A2A]'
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
                            <h2 className="font-display text-2xl font-bold text-[#16263E]">Siapa yang Bermain?</h2>
                            <button
                                type="button"
                                onClick={() => setPlayerModalOpen(false)}
                                className="p-2 rounded-xl bg-[#F5EFE0] text-[#16263E] cursor-pointer"
                            >
                                <IconClose className="w-5 h-5" />
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                playChime('tap');
                                setActivePlayer(null);
                                setPlayerModalOpen(false);
                            }}
                            className={`w-full text-left p-4 rounded-2xl border-2 mb-3 cursor-pointer transition ${
                                activePlayer === null
                                    ? 'bg-[#EEF3EC] border-[#16263E]'
                                    : 'bg-white border-[#DDD4C0] hover:border-[#16263E]'
                            }`}
                        >
                            <div className="font-display text-lg font-bold text-[#16263E]">Sesi Kelas (Bersama)</div>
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
                    </div>
                </div>
            )}
        </div>
    );
}
