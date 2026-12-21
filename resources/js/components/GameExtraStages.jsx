import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    isSpeechSupported,
    playChime,
    playPenguinSound,
    playPenguinVoice,
    speakEnglish,
    speakPenguin,
} from '../lib/speech';
import {
    IconBook,
    IconCheck,
    IconClose,
    IconPlay,
    IconPuzzle,
    IconRefresh,
    IconSpeaker,
    IconStar,
    IconTrash,
    IconUsers,
    IllustrationPlate,
} from './Icons';

const CONFETTI_PIECES = [
    { left: '8%', color: '#EE724D', cx: '-22px', cr: '-140deg', delay: '0ms' },
    { left: '18%', color: '#F2B538', cx: '16px', cr: '120deg', delay: '40ms' },
    { left: '30%', color: '#157A58', cx: '-14px', cr: '160deg', delay: '80ms' },
    { left: '44%', color: '#4587EE', cx: '20px', cr: '-160deg', delay: '20ms' },
    { left: '58%', color: '#EE724D', cx: '-18px', cr: '145deg', delay: '60ms' },
    { left: '70%', color: '#F2B538', cx: '24px', cr: '-130deg', delay: '30ms' },
    { left: '82%', color: '#157A58', cx: '-16px', cr: '175deg', delay: '70ms' },
    { left: '92%', color: '#5D66B8', cx: '14px', cr: '-150deg', delay: '50ms' },
];

export function ConfettiBurst({ activeKey }) {
    if (!activeKey) {
        return null;
    }

    return (
        <div
            key={activeKey}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 overflow-hidden z-20"
        >
            {CONFETTI_PIECES.map((p, idx) => (
                <span
                    key={idx}
                    className="lp-confetti-dot absolute top-2 w-2.5 h-2.5 rounded-sm"
                    style={{
                        left: p.left,
                        backgroundColor: p.color,
                        animationDelay: p.delay,
                        '--lp-cx': p.cx,
                        '--lp-cr': p.cr,
                    }}
                />
            ))}
        </div>
    );
}

function normalizeAnswer(text) {
    return String(text || '')
        .trim()
        .replace(/[.?!,;:]+$/g, '')
        .replace(/\s+/g, ' ')
        .toLowerCase();
}

function shuffleList(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function buildVocabChoicesForQuestion(question, allUnitQuestions) {
    const answer = String(question.english_text || '').trim();
    const rawOpts = Array.isArray(question.options) ? question.options : [];

    if (question.game_type === 'vocab' && rawOpts.length >= 2) {
        return shuffleList(rawOpts);
    }

    const pool = [answer];
    for (const q of allUnitQuestions) {
        const candidate = String(q.english_text || '').trim();
        if (
            candidate &&
            !pool.some((existing) => normalizeAnswer(existing) === normalizeAnswer(candidate))
        ) {
            pool.push(candidate);
        }
        if (pool.length >= 4) {
            break;
        }
    }

    const fallbacks = ['Good morning', 'My book', 'Red pencil', 'Thank you'];
    for (const fb of fallbacks) {
        if (pool.length >= 4) {
            break;
        }
        if (!pool.some((existing) => normalizeAnswer(existing) === normalizeAnswer(fb))) {
            pool.push(fb);
        }
    }

    return shuffleList(pool.slice(0, 4));
}

export function DuelTugArena({
    unit,
    leftPlayer,
    rightPlayer,
    onOpenDuelPlayers,
    hasRoster = false,
    onFinishDuel,
    onBackToBrowse,
}) {
    const questions = useMemo(() => {
        const list = Array.isArray(unit?.questions) ? unit.questions : [];
        return shuffleList(list);
    }, [unit]);

    const [roundIdx, setRoundIdx] = useState(0);
    const [ropePos, setRopePos] = useState(0); // -3 (Left wins) .. +3 (Right wins)
    const [leftScore, setLeftScore] = useState(0);
    const [rightScore, setRightScore] = useState(0);
    const [roundWinner, setRoundWinner] = useState(null); // 'left' | 'right' | null
    const [leftCooldown, setLeftCooldown] = useState(false);
    const [rightCooldown, setRightCooldown] = useState(false);
    const [duelLog, setDuelLog] = useState([]);
    const [finished, setFinished] = useState(null);
    const [burstKey, setBurstKey] = useState('');

    const currentQ = questions[roundIdx] || null;
    const choices = useMemo(() => {
        if (!currentQ) {
            return [];
        }
        return buildVocabChoicesForQuestion(currentQ, questions);
    }, [currentQ, questions]);

    const leftName = leftPlayer ? leftPlayer.name : 'Tim Oranye (Kiri)';
    const rightName = rightPlayer ? rightPlayer.name : 'Tim Mint (Kanan)';

    const concludeDuel = (nextLog, finalLeftScore, finalRightScore, finalRope) => {
        let winnerSide = 'draw';
        if (finalRope <= -3 || finalLeftScore > finalRightScore) {
            winnerSide = 'left';
        } else if (finalRope >= 3 || finalRightScore > finalLeftScore) {
            winnerSide = 'right';
        }

        const winnerStudent =
            winnerSide === 'left' ? leftPlayer : winnerSide === 'right' ? rightPlayer : null;

        playPenguinSound('celebrate');
        playChime('win');
        setBurstKey(`duel-win-${Date.now()}`);
        setFinished({
            winnerSide,
            winnerName:
                winnerSide === 'left'
                    ? leftName
                    : winnerSide === 'right'
                      ? rightName
                      : 'Seri! Sama Hebat!',
            leftScore: finalLeftScore,
            rightScore: finalRightScore,
        });

        onFinishDuel?.({
            log: nextLog,
            leftScore: finalLeftScore,
            rightScore: finalRightScore,
            winnerStudent,
        });
    };

    const handleSidePick = (side, pickedChoice) => {
        if (!currentQ || roundWinner || finished) {
            return;
        }
        if (side === 'left' && leftCooldown) {
            return;
        }
        if (side === 'right' && rightCooldown) {
            return;
        }

        const isCorrect = normalizeAnswer(pickedChoice) === normalizeAnswer(currentQ.english_text);

        if (!isCorrect) {
            playChime('wrong');
            if (side === 'left') {
                setLeftCooldown(true);
                setTimeout(() => setLeftCooldown(false), 1100);
            } else {
                setRightCooldown(true);
                setTimeout(() => setRightCooldown(false), 1100);
            }
            return;
        }

        playPenguinSound('happy');
        playChime('correct');
        speakEnglish(currentQ.english_text);
        setRoundWinner(side);
        setBurstKey(`round-${roundIdx}-${side}`);

        const nextRope = side === 'left' ? Math.max(-3, ropePos - 1) : Math.min(3, ropePos + 1);
        const nextLeftScore = side === 'left' ? leftScore + 100 : leftScore;
        const nextRightScore = side === 'right' ? rightScore + 100 : rightScore;

        setRopePos(nextRope);
        setLeftScore(nextLeftScore);
        setRightScore(nextRightScore);

        const nextLog = [
            ...duelLog,
            {
                q: currentQ.id || null,
                en: currentQ.english_text,
                id_text: currentQ.prompt_id,
                ok: true,
                side,
            },
        ];
        setDuelLog(nextLog);

        setTimeout(() => {
            if (Math.abs(nextRope) >= 3 || roundIdx + 1 >= questions.length) {
                concludeDuel(nextLog, nextLeftScore, nextRightScore, nextRope);
            } else {
                setRoundWinner(null);
                setLeftCooldown(false);
                setRightCooldown(false);
                setRoundIdx((r) => r + 1);
            }
        }, 1250);
    };

    useEffect(() => {
        if (finished || !currentQ) {
            return;
        }
        const onKey = (e) => {
            if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
                return;
            }
            const k = e.key.toLowerCase();
            const leftKeys = ['a', 's', 'd', 'f'];
            const rightKeys = ['j', 'k', 'l', ';'];
            const lIdx = leftKeys.indexOf(k);
            if (lIdx !== -1 && choices[lIdx]) {
                e.preventDefault();
                handleSidePick('left', choices[lIdx]);
                return;
            }
            const rIdx = rightKeys.indexOf(k);
            if (rIdx !== -1 && choices[rIdx]) {
                e.preventDefault();
                handleSidePick('right', choices[rIdx]);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    if (finished) {
        return (
            <div className="max-w-3xl mx-auto lp-pop">
                <div className="relative lp-sheet rounded-3xl p-6 sm:p-8 text-center overflow-hidden">
                    <ConfettiBurst activeKey={burstKey} />
                    <div className="h-2 -mx-6 sm:-mx-8 -mt-6 sm:-mt-8 mb-6 bg-[#EE724D]" />

                    <video
                        src="/video/penguin-encourage.webm?v=1"
                        poster="/images/penguin-greet-poster.png?v=clean"
                        muted
                        autoPlay
                        loop
                        playsInline
                        className="w-28 aspect-[3/4] object-contain mx-auto mb-2 pointer-events-none"
                    />

                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FEF4DC] border border-[#F0D18A] text-xs font-extrabold text-[#8A5A19] mb-2">
                        <IconStar className="w-4 h-4 text-[#E09F1F]" filled />
                        <span>Hasil Duel Kosakata Bahasa Inggris</span>
                    </div>

                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#16263E]">
                        {finished.winnerSide === 'draw'
                            ? 'Pertandingan Seri!'
                            : `Pemenang: ${finished.winnerName}!`}
                    </h2>
                    <p className="text-sm font-semibold text-[#43546D] mt-1">
                        Topik: <strong className="text-[#16263E]">{unit?.title}</strong>
                    </p>

                    <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mt-6">
                        <div
                            className={`rounded-2xl p-4 border-2 ${
                                finished.winnerSide === 'left'
                                    ? 'bg-[#FEF0ED] border-[#EE724D]'
                                    : 'bg-[#FBF8F1] border-[#E3DAC6]'
                            }`}
                        >
                            <div className="text-xs font-extrabold text-[#E86441] truncate">{leftName}</div>
                            <div className="font-display text-3xl font-bold text-[#16263E] mt-1 tabular-nums">
                                {finished.leftScore}
                            </div>
                            <div className="text-[11px] font-bold text-[#43546D]">Poin Tim Kiri</div>
                        </div>

                        <div
                            className={`rounded-2xl p-4 border-2 ${
                                finished.winnerSide === 'right'
                                    ? 'bg-[#E6F7F1] border-[#157A58]'
                                    : 'bg-[#FBF8F1] border-[#E3DAC6]'
                            }`}
                        >
                            <div className="text-xs font-extrabold text-[#157A58] truncate">{rightName}</div>
                            <div className="font-display text-3xl font-bold text-[#16263E] mt-1 tabular-nums">
                                {finished.rightScore}
                            </div>
                            <div className="text-[11px] font-bold text-[#43546D]">Poin Tim Kanan</div>
                        </div>
                    </div>

                    <div className="mt-7 flex flex-wrap justify-center gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                playChime('tap');
                                setRoundIdx(0);
                                setRopePos(0);
                                setLeftScore(0);
                                setRightScore(0);
                                setRoundWinner(null);
                                setDuelLog([]);
                                setFinished(null);
                            }}
                            className="lp-btn-primary px-6 py-3 rounded-xl font-display text-base font-bold cursor-pointer"
                        >
                            Tanding Ulang
                        </button>
                        <button
                            type="button"
                            onClick={onBackToBrowse}
                            className="lp-btn-ink px-6 py-3 rounded-xl font-display text-base font-bold cursor-pointer"
                        >
                            Pilih Topik Lain
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const flagPercent = 50 + (ropePos / 3) * 38;

    return (
        <div className="max-w-5xl mx-auto space-y-4 lp-pop">
            {/* Tug-of-War Header & Animated Rope Meter */}
            <div className="relative lp-sheet rounded-3xl p-4 sm:p-6 overflow-hidden">
                <ConfettiBurst activeKey={burstKey} />

                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                        <span className="px-3 py-1 rounded-full bg-[#FEF0ED] border border-[#F5C5B8] text-xs font-extrabold text-[#D84A2A]">
                            Duel Berdua · Ronde {roundIdx + 1}/{questions.length}
                        </span>
                        <span className="font-display font-bold text-base text-[#16263E]">{unit?.title}</span>
                    </div>

                    {hasRoster && (
                        <button
                            type="button"
                            onClick={onOpenDuelPlayers}
                            className="lp-tile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#16263E] cursor-pointer"
                        >
                            <IconUsers className="w-3.5 h-3.5" />
                            <span>Pilih 2 Siswa Penantang</span>
                        </button>
                    )}
                </div>

                {/* Score & Tug Rope Visual Track */}
                <div className="grid grid-cols-12 items-center gap-3">
                    <div className="col-span-3 rounded-2xl bg-[#FEF0ED] border-2 border-[#F4C2B4] p-3 text-left">
                        <div className="text-[11px] font-extrabold text-[#D84A2A] truncate">{leftName}</div>
                        <div className="font-display text-2xl font-bold text-[#16263E] tabular-nums">{leftScore}</div>
                    </div>

                    <div className="col-span-6 px-2">
                        <div className="relative h-12 flex items-center">
                            {/* Center line */}
                            <div className="absolute left-1/2 -translate-x-1/2 top-1 bottom-1 w-0.5 border-l-2 border-dashed border-[#BFB5A0]" />
                            {/* Left & Right victory zones */}
                            <div className="w-full h-3.5 rounded-full bg-gradient-to-r from-[#FAD5C8] via-[#EFE7D6] to-[#C5EBDD] border border-[#D8CEB8] relative overflow-visible">
                                {/* Knot / Penguin Flag */}
                                <div
                                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-300 ease-out flex flex-col items-center"
                                    style={{ left: `${flagPercent}%` }}
                                >
                                    <img
                                        src="/images/penguin-avatar.png"
                                        alt=""
                                        className="w-10 h-10 rounded-full bg-white border-2 border-[#16263E] p-0.5 shadow-md object-contain"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-between text-[10px] font-extrabold text-[#64748B] px-1">
                            <span>← Tarik ke Kiri</span>
                            <span>Tarik ke Kanan →</span>
                        </div>
                    </div>

                    <div className="col-span-3 rounded-2xl bg-[#E6F7F1] border-2 border-[#B2E1D1] p-3 text-right">
                        <div className="text-[11px] font-extrabold text-[#157A58] truncate">{rightName}</div>
                        <div className="font-display text-2xl font-bold text-[#16263E] tabular-nums">{rightScore}</div>
                    </div>
                </div>
            </div>

            {/* Center Prompt Stage */}
            {currentQ && (
                <div className="lp-sheet rounded-3xl p-5 sm:p-6 text-center">
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <IllustrationPlate
                            name={currentQ.illustration_key || unit?.icon_key || 'book'}
                            className="w-24 h-24 sm:w-28 sm:h-28 shrink-0"
                        />
                        <div className="text-center sm:text-left">
                            <span className="text-xs font-extrabold text-[#E86441]">
                                Siapa paling cepat memilih Bahasa Inggris yang tepat?
                            </span>
                            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16263E] mt-1">
                                {currentQ.prompt_id}
                            </h2>
                            {roundWinner && (
                                <p className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF4DC] text-xs font-extrabold text-[#8A5A19] lp-pop">
                                    <IconCheck className="w-3.5 h-3.5" />
                                    <span>
                                        Poin untuk {roundWinner === 'left' ? leftName : rightName}! Jawaban:{' '}
                                        <strong>{currentQ.english_text}</strong>
                                    </span>
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Split Dual Answer Pads */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                    {
                        side: 'left',
                        name: leftName,
                        cooldown: leftCooldown,
                        keys: ['A', 'S', 'D', 'F'],
                        panelClass: 'bg-[#FFF8F6] border-[#F4C2B4]',
                        badgeClass: 'bg-[#EE724D] text-white',
                    },
                    {
                        side: 'right',
                        name: rightName,
                        cooldown: rightCooldown,
                        keys: ['J', 'K', 'L', ';'],
                        panelClass: 'bg-[#F4FBF8] border-[#B2E1D1]',
                        badgeClass: 'bg-[#157A58] text-white',
                    },
                ].map((pad) => (
                    <div
                        key={pad.side}
                        className={`rounded-3xl border-2 p-4 sm:p-5 shadow-sm transition ${pad.panelClass} ${
                            pad.cooldown ? 'opacity-55' : ''
                        }`}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <span className="font-display font-bold text-base text-[#16263E] truncate">
                                {pad.name}
                            </span>
                            <span className="text-[11px] font-extrabold text-[#64748B]">
                                {pad.cooldown ? 'Tunggu sebentar...' : `Tombol ${pad.keys.join(' / ')}`}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5">
                            {choices.map((choice, idx) => {
                                const isRight =
                                    roundWinner && normalizeAnswer(choice) === normalizeAnswer(currentQ?.english_text);
                                return (
                                    <button
                                        key={`${pad.side}-${choice}-${idx}`}
                                        type="button"
                                        disabled={pad.cooldown || !!roundWinner}
                                        onClick={() => handleSidePick(pad.side, choice)}
                                        className={`w-full text-left px-4 py-3 rounded-2xl border-2 font-display font-bold text-base sm:text-lg flex items-center gap-3 cursor-pointer transition ${
                                            isRight
                                                ? 'bg-[#E6F4EE] border-[#157A58] text-[#0F5940]'
                                                : 'lp-tile bg-white border-[#DDD4C0] text-[#16263E]'
                                        }`}
                                    >
                                        <span
                                            className={`w-7 h-7 rounded-lg text-xs font-extrabold grid place-items-center shrink-0 ${pad.badgeClass}`}
                                        >
                                            {pad.keys[idx]}
                                        </span>
                                        <span className="truncate">{choice}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function InteractiveStudyStage({ unit, onCompleteInteractive, onBackToBrowse }) {
    const questions = Array.isArray(unit?.questions) ? unit.questions : [];
    const [stepIdx, setStepIdx] = useState(0);
    const [phase, setPhase] = useState('learn'); // 'learn' | 'practice' | 'done'
    const [practiceFeedback, setPracticeFeedback] = useState(null);
    const [speakingNow, setSpeakingNow] = useState(false);

    const currentItem = questions[stepIdx] || null;
    const practiceChoices = useMemo(() => {
        if (!currentItem) {
            return [];
        }
        return buildVocabChoicesForQuestion(currentItem, questions);
    }, [currentItem, questions]);

    const triggerSpeak = (text, slow = false) => {
        setSpeakingNow(true);
        speakEnglish(text, { force: true, slow });
        setTimeout(() => setSpeakingNow(false), 1200);
    };

    if (questions.length === 0) {
        return (
            <div className="max-w-xl mx-auto lp-sheet rounded-3xl p-8 text-center">
                <p className="font-display text-xl font-bold text-[#16263E]">Belum ada kartu belajar di topik ini.</p>
                <button
                    type="button"
                    onClick={onBackToBrowse}
                    className="mt-4 lp-btn-ink px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                >
                    Kembali ke Daftar Topik
                </button>
            </div>
        );
    }

    if (phase === 'done') {
        return (
            <div className="max-w-2xl mx-auto lp-sheet rounded-3xl p-7 sm:p-9 text-center lp-pop relative overflow-hidden">
                <ConfettiBurst activeKey="interactive-done" />
                <video
                    src="/video/penguin-encourage.webm?v=1"
                    poster="/images/penguin-greet-poster.png?v=clean"
                    muted
                    autoPlay
                    loop
                    playsInline
                    className="w-28 aspect-[3/4] object-contain mx-auto mb-2 pointer-events-none"
                />
                <h2 className="font-display text-3xl font-bold text-[#16263E]">Kartu Suara & Latihan Selesai!</h2>
                <p className="text-sm font-semibold text-[#43546D] mt-1">
                    Kamu sudah mempelajari dan melafalkan seluruh <strong>{questions.length}</strong> materi pada topik{' '}
                    <strong className="text-[#16263E]">{unit?.title}</strong>.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <button
                        type="button"
                        onClick={() => {
                            setStepIdx(0);
                            setPhase('learn');
                            setPracticeFeedback(null);
                        }}
                        className="lp-btn-primary px-6 py-3 rounded-xl font-display font-bold text-sm cursor-pointer"
                    >
                        Ulangi Belajar
                    </button>
                    <button
                        type="button"
                        onClick={onBackToBrowse}
                        className="lp-btn-ink px-6 py-3 rounded-xl font-display font-bold text-sm cursor-pointer"
                    >
                        Pilih Topik Lain
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-4 lp-pop">
            <div className="lp-sheet rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <span className="px-3 py-1 rounded-full bg-[#EDF8FC] border border-[#BBE0EE] text-xs font-extrabold text-[#1E6091]">
                        {phase === 'learn' ? 'Tahap 1: Kenali & Lafalkan' : 'Tahap 2: Cek Pemahaman'}
                    </span>
                    <span className="font-display font-bold text-base text-[#16263E] ml-2.5">
                        Kartu {stepIdx + 1} / {questions.length}
                    </span>
                </div>
                <div className="flex gap-1.5">
                    {questions.map((_, idx) => (
                        <span
                            key={idx}
                            className={`w-6 h-2.5 rounded-full transition ${
                                idx < stepIdx
                                    ? 'bg-[#157A58]'
                                    : idx === stepIdx
                                      ? 'bg-[#EE724D]'
                                      : 'bg-[#E5DEC9]'
                            }`}
                        />
                    ))}
                </div>
            </div>

            {phase === 'learn' && currentItem && (
                <div className="lp-sheet rounded-3xl overflow-hidden">
                    <div className="h-2 w-full" style={{ backgroundColor: unit?.theme_color || '#16263E' }} />
                    <div className="p-6 sm:p-8 text-center space-y-5">
                        <IllustrationPlate
                            name={currentItem.illustration_key || unit?.icon_key || 'book'}
                            className="w-36 h-36 sm:w-40 sm:h-40 mx-auto"
                        />

                        <div>
                            <p className="text-xs font-extrabold text-[#64748B]">Ungkapan Bahasa Inggris:</p>
                            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#16263E] mt-1">
                                {currentItem.english_text}
                            </h2>
                            <p className="text-base font-bold text-[#E86441] mt-2">{currentItem.prompt_id}</p>
                            {currentItem.phonetic_hint && (
                                <p className="inline-block mt-2 px-3.5 py-1 rounded-full bg-[#FEF8E6] border border-[#F0D99B] text-xs font-bold text-[#7A5411]">
                                    {currentItem.phonetic_hint}
                                </p>
                            )}
                        </div>

                        {isSpeechSupported() && (
                            <div className="flex flex-wrap justify-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => triggerSpeak(currentItem.english_text, false)}
                                    className={`lp-tile inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl font-display font-bold text-sm text-[#16263E] cursor-pointer ${
                                        speakingNow ? 'lp-sound-ring border-[#EE724D]' : ''
                                    }`}
                                >
                                    <IconSpeaker className="w-4 h-4 text-[#EE724D]" />
                                    <span>Dengarkan Suara</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => triggerSpeak(currentItem.english_text, true)}
                                    className="lp-tile inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs text-[#43546D] cursor-pointer"
                                >
                                    <span>Suara Pelan (0.75x)</span>
                                </button>
                            </div>
                        )}

                        <div className="pt-4 border-t border-[#EFE8D8] flex items-center justify-between gap-3">
                            <button
                                type="button"
                                disabled={stepIdx === 0}
                                onClick={() => {
                                    playChime('tap');
                                    setStepIdx((i) => Math.max(0, i - 1));
                                }}
                                className="lp-tile disabled:opacity-40 px-4 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                            >
                                ← Sebelumnya
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    playChime('tap');
                                    setPracticeFeedback(null);
                                    setPhase('practice');
                                }}
                                className="lp-btn-primary px-6 py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer"
                            >
                                Coba Latihan Kartu Ini →
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {phase === 'practice' && currentItem && (
                <div className="lp-sheet rounded-3xl p-6 sm:p-8 space-y-5 relative overflow-hidden">
                    <ConfettiBurst activeKey={practiceFeedback === 'ok' ? `int-ok-${stepIdx}` : ''} />
                    <div className="flex items-center gap-4">
                        <IllustrationPlate
                            name={currentItem.illustration_key || unit?.icon_key || 'book'}
                            className="w-24 h-24 shrink-0"
                        />
                        <div>
                            <span className="text-xs font-extrabold text-[#157A58]">Pilih Bahasa Inggris yang sesuai:</span>
                            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#16263E] mt-0.5">
                                {currentItem.prompt_id}
                            </h3>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {practiceChoices.map((choice, idx) => (
                            <button
                                key={`${choice}-${idx}`}
                                type="button"
                                disabled={practiceFeedback === 'ok'}
                                onClick={() => {
                                    const ok = normalizeAnswer(choice) === normalizeAnswer(currentItem.english_text);
                                    if (ok) {
                                        playPenguinSound('happy');
                                        playChime('correct');
                                        speakEnglish(currentItem.english_text);
                                        setPracticeFeedback('ok');
                                    } else {
                                        playChime('wrong');
                                        playPenguinVoice('encourage');
                                        setPracticeFeedback('retry');
                                    }
                                }}
                                className={`text-left p-4 rounded-2xl border-2 font-display font-bold text-lg cursor-pointer transition ${
                                    practiceFeedback === 'ok' &&
                                    normalizeAnswer(choice) === normalizeAnswer(currentItem.english_text)
                                        ? 'bg-[#E6F4EE] border-[#157A58] text-[#0F5940]'
                                        : 'lp-tile bg-white border-[#DDD4C0] text-[#16263E]'
                                }`}
                            >
                                {choice}
                            </button>
                        ))}
                    </div>

                    {practiceFeedback === 'retry' && (
                        <p className="text-xs font-extrabold text-[#D84A2A] bg-[#FCE7E1] px-4 py-2.5 rounded-xl">
                            Hampir tepat! Coba pilih sekali lagi ya—kamu pasti bisa!
                        </p>
                    )}

                    {practiceFeedback === 'ok' && (
                        <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#E6F4EE] border border-[#157A58]">
                            <span className="font-display font-bold text-base text-[#0F5940]">
                                Hebat! &ldquo;{currentItem.english_text}&rdquo;
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    if (stepIdx + 1 < questions.length) {
                                        playChime('tap');
                                        setStepIdx((i) => i + 1);
                                        setPracticeFeedback(null);
                                        setPhase('learn');
                                    } else {
                                        setPhase('done');
                                        onCompleteInteractive?.(questions);
                                    }
                                }}
                                className="lp-btn-ink px-5 py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer"
                            >
                                {stepIdx + 1 < questions.length ? 'Kartu Berikutnya →' : 'Selesai Belajar →'}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export function MaterialBoardStage({ unit, onStartPractice, onBackToBrowse }) {
    const [boardOpen, setBoardOpen] = useState(false);
    const [penColor, setPenColor] = useState('#E86441');
    const [penWidth, setPenWidth] = useState(4);
    const canvasRef = useRef(null);
    const drawingRef = useRef(false);

    const materials = Array.isArray(unit?.materials) ? unit.materials : [];
    const questions = Array.isArray(unit?.questions) ? unit.questions : [];
    const vocabList = questions.filter((q) => q.game_type === 'vocab');
    const sentenceList = questions.filter((q) => q.game_type === 'sentence');

    useEffect(() => {
        if (!boardOpen || !canvasRef.current) {
            return;
        }
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.max(300, Math.floor(rect.width * dpr));
        canvas.height = Math.max(240, Math.floor(rect.height * dpr));
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.scale(dpr, dpr);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
        }
    }, [boardOpen]);

    const getPos = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
    };

    const startDraw = (e) => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        drawingRef.current = true;
        const ctx = canvas.getContext('2d');
        const p = getPos(e);
        ctx.strokeStyle = penColor;
        ctx.lineWidth = penWidth;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
    };

    const moveDraw = (e) => {
        if (!drawingRef.current || !canvasRef.current) {
            return;
        }
        const ctx = canvasRef.current.getContext('2d');
        const p = getPos(e);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
    };

    const stopDraw = () => {
        drawingRef.current = false;
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    return (
        <div className="max-w-4xl mx-auto space-y-5 lp-pop">
            {/* Header Card */}
            <div className="lp-sheet rounded-3xl overflow-hidden">
                <div className="h-2 w-full" style={{ backgroundColor: unit?.theme_color || '#16263E' }} />
                <div className="p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span
                                className="px-3 py-0.5 rounded-full text-xs font-extrabold text-white"
                                style={{ backgroundColor: unit?.theme_color || '#16263E' }}
                            >
                                Materi Kelas {unit?.grade} · Semester {unit?.semester || 1}
                            </span>
                            <span className="text-xs font-bold text-[#64748B]">
                                Baca ringkasan Inggris, dengarkan pelafalan, atau buka Papan Catatan Kelas
                            </span>
                        </div>
                        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#16263E] mt-2">
                            {unit?.title}
                        </h1>
                        {(unit?.summary_notes || unit?.subtitle) && (
                            <p className="text-sm text-[#43546D] mt-1">{unit?.summary_notes || unit?.subtitle}</p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setBoardOpen((v) => !v)}
                            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 cursor-pointer transition ${
                                boardOpen
                                    ? 'bg-[#16263E] text-white border-[#16263E]'
                                    : 'bg-[#FEF8E6] text-[#16263E] border-[#F0D99B] hover:border-[#16263E]'
                            }`}
                        >
                            {boardOpen ? 'Tutup Papan Catatan' : 'Papan Catatan Kelas'}
                        </button>
                        <button
                            type="button"
                            onClick={onStartPractice}
                            className="lp-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer"
                        >
                            <IconPlay className="w-3.5 h-3.5" />
                            <span>Latihan Soal Topik Ini</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Interactive Classroom Scratchboard / Whiteboard */}
            {boardOpen && (
                <div className="lp-sheet rounded-3xl p-4 sm:p-5 space-y-3 lp-pop">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm text-[#16263E]">
                            Papan Catatan Guru & Siswa (Tulis contoh kata / garis bawahi di layar kelas)
                        </span>
                        <div className="flex items-center gap-2">
                            {[
                                ['#E86441', 'Oranye'],
                                ['#16263E', 'Tinta'],
                                ['#157A58', 'Hijau'],
                                ['#2563EB', 'Biru'],
                            ].map(([hex, label]) => (
                                <button
                                    key={hex}
                                    type="button"
                                    title={label}
                                    onClick={() => {
                                        setPenColor(hex);
                                        setPenWidth(4);
                                    }}
                                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                                        penColor === hex && penWidth === 4
                                            ? 'border-[#16263E] scale-110'
                                            : 'border-white shadow-xs'
                                    }`}
                                    style={{ backgroundColor: hex }}
                                />
                            ))}
                            <button
                                type="button"
                                onClick={() => {
                                    setPenColor('#FFFFFF');
                                    setPenWidth(18);
                                }}
                                className="lp-tile px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer"
                            >
                                Penghapus
                            </button>
                            <button
                                type="button"
                                onClick={clearCanvas}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FCE7E1] text-[#D84A2A] text-xs font-extrabold cursor-pointer"
                            >
                                <IconTrash className="w-3.5 h-3.5" />
                                <span>Bersihkan</span>
                            </button>
                        </div>
                    </div>

                    <canvas
                        ref={canvasRef}
                        onPointerDown={startDraw}
                        onPointerMove={moveDraw}
                        onPointerUp={stopDraw}
                        onPointerLeave={stopDraw}
                        className="w-full h-64 rounded-2xl bg-white border-2 border-dashed border-[#D5CBB6] touch-none cursor-crosshair lp-notebook-grid"
                    />
                </div>
            )}

            {/* Video Link & Teacher Materials if available */}
            {(unit?.video_url || materials.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {unit?.video_url && (
                        <div className="lp-sheet rounded-2xl p-5 flex flex-col justify-between gap-3">
                            <div>
                                <span className="px-2.5 py-0.5 rounded-full bg-[#FCE7E1] text-[#D84A2A] text-[11px] font-extrabold">
                                    Video Pembelajaran
                                </span>
                                <h3 className="font-display text-lg font-bold text-[#16263E] mt-2">
                                    Tonton Video Pelafalan & Lagu Inggris
                                </h3>
                                <p className="text-xs text-[#43546D] mt-1 break-all">{unit.video_url}</p>
                            </div>
                            <a
                                href={unit.video_url}
                                target="_blank"
                                rel="noreferrer"
                                className="lp-btn-ink inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold"
                            >
                                <IconPlay className="w-3.5 h-3.5" />
                                <span>Buka Video di Tab Baru</span>
                            </a>
                        </div>
                    )}

                    {materials.map((m) => (
                        <div key={m.id} className="lp-sheet rounded-2xl p-5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="font-display text-base font-bold text-[#16263E]">{m.title}</h3>
                                <span className="px-2.5 py-0.5 rounded-full bg-[#EEF3EC] text-[11px] font-extrabold text-[#157A58] uppercase">
                                    {m.material_type}
                                </span>
                            </div>
                            {m.content && (
                                <p className="text-xs sm:text-sm text-[#3C4B62] whitespace-pre-line leading-relaxed">
                                    {m.content}
                                </p>
                            )}
                            {m.file_url && (
                                <a
                                    href={m.file_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#E86441] hover:underline pt-1"
                                >
                                    <span>Buka Lampiran / PDF Materi →</span>
                                </a>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Interactive Audio Vocabulary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="lp-sheet rounded-2xl p-5 space-y-3">
                    <div className="flex items-center gap-2">
                        <IconBook className="w-5 h-5 text-[#157A58]" />
                        <h2 className="font-display text-lg font-bold text-[#16263E]">
                            Kartu Suara Kosakata ({vocabList.length})
                        </h2>
                    </div>
                    <div className="space-y-2.5">
                        {vocabList.map((q) => (
                            <button
                                key={q.id}
                                type="button"
                                onClick={() => speakEnglish(q.english_text, { force: true })}
                                className="w-full text-left p-3 rounded-2xl bg-[#FBF8F1] border border-[#E3DAC6] hover:border-[#157A58] flex items-center gap-3 cursor-pointer transition"
                            >
                                <IllustrationPlate
                                    name={q.illustration_key || unit?.icon_key || 'book'}
                                    className="w-12 h-12 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="font-display font-bold text-lg text-[#16263E]">{q.english_text}</div>
                                    <div className="text-xs text-[#43546D]">{q.phonetic_hint || q.prompt_id}</div>
                                </div>
                                <span className="p-2 rounded-xl bg-white border border-[#DDD4C0] text-[#157A58] shrink-0">
                                    <IconSpeaker className="w-4 h-4" />
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="lp-sheet rounded-2xl p-5 space-y-3">
                    <div className="flex items-center gap-2">
                        <IconPuzzle className="w-5 h-5 text-[#E86441]" />
                        <h2 className="font-display text-lg font-bold text-[#16263E]">
                            Contoh Kalimat Utuh ({sentenceList.length})
                        </h2>
                    </div>
                    <div className="space-y-2.5">
                        {sentenceList.map((q) => (
                            <button
                                key={q.id}
                                type="button"
                                onClick={() => speakEnglish(q.english_text, { force: true })}
                                className="w-full text-left p-3.5 rounded-2xl bg-[#FBF8F1] border border-[#E3DAC6] hover:border-[#E86441] flex items-center justify-between gap-3 cursor-pointer transition"
                            >
                                <div className="min-w-0">
                                    <div className="font-display font-bold text-base text-[#16263E]">
                                        &ldquo;{q.english_text}&rdquo;
                                    </div>
                                    <div className="text-xs text-[#43546D] mt-0.5">{q.prompt_id}</div>
                                    {q.phonetic_hint && (
                                        <div className="text-[11px] font-semibold text-[#8A5A19] mt-0.5">
                                            {q.phonetic_hint}
                                        </div>
                                    )}
                                </div>
                                <span className="p-2 rounded-xl bg-white border border-[#DDD4C0] text-[#E86441] shrink-0">
                                    <IconSpeaker className="w-4 h-4" />
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
