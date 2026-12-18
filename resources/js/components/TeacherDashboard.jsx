import React, { useEffect, useState } from 'react';
import {
    apiTeacherAddStudents,
    apiTeacherBulkParents,
    apiTeacherCopyTemplate,
    apiTeacherCreateClassroom,
    apiTeacherCreateParent,
    apiTeacherCreateQuestion,
    apiTeacherCreateUnit,
    apiTeacherDashboard,
    apiTeacherDeleteClassroom,
    apiTeacherDeleteParent,
    apiTeacherDeleteQuestion,
    apiTeacherDeleteSession,
    apiTeacherDeleteStudent,
    apiTeacherDeleteUnit,
    apiTeacherRegenerateCode,
    apiTeacherResetParentPassword,
    apiTeacherStudents,
    apiTeacherUpdateClassroom,
    apiTeacherUpdateUnit,
} from '../lib/api';
import { isSpeechSupported, speakEnglish } from '../lib/speech';
import {
    IconBook,
    IconClose,
    IconKey,
    IconLock,
    IconPlay,
    IconPlus,
    IconPuzzle,
    IconRefresh,
    IconSpeaker,
    IconTrash,
    IconUnlock,
    IconUsers,
} from './Icons';
import { DashboardHeader, TempCredentialModal } from './RoleDashboards';

export default function TeacherDashboard({
    auth,
    onLogout,
    onUserUpdated,
    onGoHome,
    onLaunchClassroomGame,
    onNotify,
}) {
    const [tab, setTab] = useState('hub');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [tempInfo, setTempInfo] = useState(null);

    const [newClassName, setNewClassName] = useState('');
    const [newClassGrade, setNewClassGrade] = useState(4);

    const [copyGrade, setCopyGrade] = useState('');
    const [newUnitTitle, setNewUnitTitle] = useState('');
    const [newUnitSubtitle, setNewUnitSubtitle] = useState('');
    const [newUnitGrade, setNewUnitGrade] = useState(4);
    const [activeUnitId, setActiveUnitId] = useState(null);

    const [qType, setQType] = useState('vocab');
    const [qPromptId, setQPromptId] = useState('');
    const [qEnglish, setQEnglish] = useState('');
    const [qHint, setQHint] = useState('');
    const [qDistractors, setQDistractors] = useState('');
    const [qIllustration, setQIllustration] = useState('book');

    const [selectedClassroomId, setSelectedClassroomId] = useState(null);
    const [students, setStudents] = useState([]);
    const [namesText, setNamesText] = useState('');
    const [parentFormStudent, setParentFormStudent] = useState(null);
    const [parentEmail, setParentEmail] = useState('');

    const [inspectedSession, setInspectedSession] = useState(null);

    const loadDashboard = async () => {
        setLoading(true);
        try {
            const res = await apiTeacherDashboard();
            setData(res);
            if (!selectedClassroomId && res.classrooms?.length > 0) {
                setSelectedClassroomId(res.classrooms[0].id);
            }
            if (!activeUnitId && res.units?.length > 0) {
                setActiveUnitId(res.units[0].id);
            }
        } catch (err) {
            onNotify?.(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    const loadStudents = async (classroomId) => {
        if (!classroomId) {
            setStudents([]);
            return;
        }
        try {
            setStudents(await apiTeacherStudents(classroomId));
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    useEffect(() => {
        if (tab === 'students' && selectedClassroomId) {
            loadStudents(selectedClassroomId);
        }
    }, [tab, selectedClassroomId]);

    const activeUnit = (data?.units || []).find((u) => u.id === activeUnitId) || data?.units?.[0] || null;

    const handleCreateClassroom = async (e) => {
        e.preventDefault();
        try {
            await apiTeacherCreateClassroom({
                name: newClassName,
                grade: Number(newClassGrade),
            });
            setNewClassName('');
            onNotify?.('Kelas baru berhasil dibuat.');
            await loadDashboard();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const handleCreateUnit = async (e) => {
        e.preventDefault();
        try {
            const created = await apiTeacherCreateUnit({
                title: newUnitTitle,
                subtitle: newUnitSubtitle,
                grade: Number(newUnitGrade),
            });
            setNewUnitTitle('');
            setNewUnitSubtitle('');
            setActiveUnitId(created.id);
            onNotify?.('Topik Bahasa Inggris berhasil dibuat.');
            await loadDashboard();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const handleAddQuestion = async (e) => {
        e.preventDefault();
        if (!activeUnit) {
            return;
        }
        const extraOptions = qDistractors
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

        try {
            await apiTeacherCreateQuestion(activeUnit.id, {
                game_type: qType,
                prompt_id: qPromptId,
                english_text: qEnglish,
                phonetic_hint: qHint,
                options: extraOptions,
                illustration_key: qIllustration,
            });
            setQPromptId('');
            setQEnglish('');
            setQHint('');
            setQDistractors('');
            onNotify?.('Soal Bahasa Inggris berhasil ditambahkan.');
            await loadDashboard();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const handleAddStudents = async (e) => {
        e.preventDefault();
        if (!selectedClassroomId) {
            return;
        }
        try {
            const res = await apiTeacherAddStudents(selectedClassroomId, namesText);
            setNamesText('');
            onNotify?.(res.message);
            await loadStudents(selectedClassroomId);
            await loadDashboard();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const handleCreateParent = async (e) => {
        e.preventDefault();
        if (!parentFormStudent) {
            return;
        }
        try {
            const res = await apiTeacherCreateParent(parentFormStudent.id, {
                email: parentEmail,
            });
            setParentFormStudent(null);
            setParentEmail('');
            setTempInfo({
                title: `Akun Wali — ${res.student_name}`,
                name: res.parent.name,
                email: res.parent.email,
                temporary_password: res.temporary_password,
            });
            await loadStudents(selectedClassroomId);
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    return (
        <div className="min-h-screen bg-[#FBF8F1] pb-16">
            <DashboardHeader
                user={auth.user}
                roleLabel="Guru"
                subtitle={auth.school?.name || 'Ruang Guru LinguaPlay'}
                onLogout={onLogout}
                onUserUpdated={onUserUpdated}
                onGoHome={onGoHome}
                onNotify={onNotify}
            />

            <div className="bg-[#EEF3EC] border-b border-[#D5DEC9]">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex gap-2 overflow-x-auto">
                    {[
                        ['hub', 'Beranda & Main Kelas'],
                        ['classrooms', 'Kelas & Kode'],
                        ['units', 'Topik & Soal Inggris'],
                        ['students', 'Siswa & Wali Murid'],
                    ].map(([id, label]) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setTab(id)}
                            className={`px-4 py-2 rounded-xl text-sm font-extrabold whitespace-nowrap cursor-pointer transition ${
                                tab === id
                                    ? 'bg-[#16263E] text-white shadow-sm'
                                    : 'bg-white text-[#16263E] border border-[#D5CBB6] hover:border-[#16263E]'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 space-y-6">
                {loading && !data ? (
                    <div className="lp-sheet rounded-2xl p-6 text-sm font-bold text-[#43546D]">
                        Memuat ruang kerja guru...
                    </div>
                ) : (
                    <>
                        {tab === 'hub' && data && (
                            <div className="space-y-6 lp-pop">
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
                                    {[
                                        ['Kelas Aktif', data.stats.classrooms, 'text-[#16263E]'],
                                        ['Total Siswa', data.stats.students, 'text-[#16263E]'],
                                        ['Topik Inggris', data.stats.units, 'text-[#16263E]'],
                                        ['Sesi Tercatat', data.stats.sessions, 'text-[#D84A2A]'],
                                        [
                                            'Ketepatan Kelas',
                                            data.stats.accuracy !== null ? `${data.stats.accuracy}%` : '-',
                                            'text-[#157A58]',
                                        ],
                                    ].map(([label, val, color]) => (
                                        <div key={label} className="lp-sheet rounded-2xl p-4">
                                            <div className={`font-display text-2xl font-bold tabular-nums ${color}`}>
                                                {val}
                                            </div>
                                            <div className="text-xs font-bold text-[#43546D]">{label}</div>
                                        </div>
                                    ))}
                                </div>

                                <div>
                                    <h2 className="font-display text-2xl font-bold text-[#16263E] mb-3">
                                        Luncurkan Permainan per Kelas
                                    </h2>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {data.classrooms.map((c) => (
                                            <div
                                                key={c.id}
                                                className="lp-sheet rounded-2xl p-5 flex flex-col justify-between gap-4"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <h3 className="font-display text-xl font-bold text-[#16263E]">
                                                            {c.name}
                                                        </h3>
                                                        <p className="text-xs font-semibold text-[#43546D] mt-0.5 tabular-nums">
                                                            {c.grade ? `Tingkat Kelas ${c.grade} · ` : ''}
                                                            {c.students_count} Siswa · {c.sessions_count} Sesi Main
                                                        </p>
                                                    </div>
                                                    <div className="px-3 py-1.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-right">
                                                        <span className="block text-[10px] font-extrabold text-[#43546D]">
                                                            KODE KELAS
                                                        </span>
                                                        <span className="font-display text-xl font-bold text-[#D84A2A] tabular-nums tracking-wider">
                                                            {c.class_code}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between pt-3 border-t border-[#EFE8D8]">
                                                    <span className="text-xs font-bold text-[#43546D]">
                                                        Bisa dimainkan bersama atau per siswa
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => onLaunchClassroomGame(c.class_code)}
                                                        className="lp-btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer"
                                                    >
                                                        <IconPlay className="w-4 h-4" />
                                                        <span>Main di Kelas Ini</span>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="lp-sheet rounded-2xl p-5">
                                    <h2 className="font-display text-xl font-bold text-[#16263E] mb-3">
                                        Terakhir Dimainkan Siswa
                                    </h2>
                                    {data.recent_sessions.length === 0 ? (
                                        <p className="text-sm text-[#43546D]">
                                            Belum ada sesi permainan tercatat. Klik "Main di Kelas Ini" atau bagikan 4 digit
                                            Kode Kelas ke siswa.
                                        </p>
                                    ) : (
                                        <div className="space-y-2.5">
                                            {data.recent_sessions.map((s) => (
                                                <div
                                                    key={s.id}
                                                    className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex flex-wrap items-center justify-between gap-3"
                                                >
                                                    <div>
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="font-display font-bold text-base text-[#16263E]">
                                                                {s.student_name}
                                                            </span>
                                                            <span className="px-2 py-0.5 rounded bg-[#EEF3EC] text-xs font-extrabold text-[#16263E]">
                                                                {s.classroom_name}
                                                            </span>
                                                            <span className="text-xs font-bold text-[#43546D]">
                                                                {s.unit_title} ({s.game_type === 'vocab' ? 'Kosakata' : s.game_type === 'sentence' ? 'Susun Kalimat' : 'Campuran'})
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-[#43546D] mt-0.5 tabular-nums">
                                                            {s.played_at} · Benar {s.correct_count}/{s.total_questions} ({s.accuracy}%)
                                                        </p>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        {s.details?.length > 0 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setInspectedSession(s)}
                                                                className="lp-tile px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                                            >
                                                                Rincian Soal
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={async () => {
                                                                try {
                                                                    await apiTeacherDeleteSession(s.id);
                                                                    onNotify?.('Riwayat sesi dihapus.');
                                                                    await loadDashboard();
                                                                } catch (err) {
                                                                    onNotify?.(err.message);
                                                                }
                                                            }}
                                                            className="p-2 rounded-xl bg-[#FCE7E1] text-[#D84A2A] cursor-pointer"
                                                            title="Hapus riwayat sesi"
                                                        >
                                                            <IconTrash className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {tab === 'classrooms' && data && (
                            <div className="space-y-6 lp-pop">
                                <form onSubmit={handleCreateClassroom} className="lp-sheet rounded-2xl p-5">
                                    <h2 className="font-display text-xl font-bold text-[#16263E] mb-3">
                                        Buat Kelas Baru
                                    </h2>
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <input
                                            type="text"
                                            required
                                            placeholder="Nama Kelas (mis. Kelas 5B English Club)"
                                            value={newClassName}
                                            onChange={(e) => setNewClassName(e.target.value)}
                                            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                                        />
                                        <select
                                            value={newClassGrade}
                                            onChange={(e) => setNewClassGrade(Number(e.target.value))}
                                            className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-bold"
                                        >
                                            {[1, 2, 3, 4, 5, 6].map((g) => (
                                                <option key={g} value={g}>
                                                    Kelas {g}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="submit"
                                            className="lp-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                                        >
                                            <IconPlus className="w-4 h-4" />
                                            <span>Tambah Kelas</span>
                                        </button>
                                    </div>
                                </form>

                                <div className="space-y-3">
                                    {data.classrooms.map((c) => (
                                        <div
                                            key={c.id}
                                            className="lp-sheet rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2.5">
                                                    <h3 className="font-display text-xl font-bold text-[#16263E]">
                                                        {c.name}
                                                    </h3>
                                                    <span
                                                        className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold text-white ${
                                                            c.is_active ? 'bg-[#157A58]' : 'bg-[#43546D]'
                                                        }`}
                                                    >
                                                        {c.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </span>
                                                </div>
                                                <p className="text-xs font-semibold text-[#43546D] mt-1 tabular-nums">
                                                    Kode Masuk Siswa:{' '}
                                                    <strong className="text-[#D84A2A] text-sm">{c.class_code}</strong> ·{' '}
                                                    {c.grade ? `Tingkat Kelas ${c.grade} · ` : ''}
                                                    {c.students_count} Siswa
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        await apiTeacherRegenerateCode(c.id);
                                                        onNotify?.('Kode kelas berhasil diacak ulang.');
                                                        await loadDashboard();
                                                    }}
                                                    className="lp-tile inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                                >
                                                    <IconRefresh className="w-3.5 h-3.5" />
                                                    <span>Acak Kode</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        await apiTeacherUpdateClassroom(c.id, {
                                                            is_active: !c.is_active,
                                                        });
                                                        await loadDashboard();
                                                    }}
                                                    className="lp-tile px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                                >
                                                    {c.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        await apiTeacherDeleteClassroom(c.id);
                                                        onNotify?.('Kelas dihapus.');
                                                        await loadDashboard();
                                                    }}
                                                    className="p-2 rounded-xl bg-[#FCE7E1] text-[#D84A2A] cursor-pointer"
                                                >
                                                    <IconTrash className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {tab === 'units' && data && (
                            <div className="space-y-6 lp-pop">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div className="lp-sheet rounded-2xl p-5 flex flex-col justify-between gap-3">
                                        <div>
                                            <h2 className="font-display text-lg font-bold text-[#16263E]">
                                                Salin Kurikulum Template Bawaan
                                            </h2>
                                            <p className="text-xs text-[#43546D] mt-0.5">
                                                Ambil topik kosakata & susun kalimat siap pakai ke bank soal Anda untuk diedit.
                                            </p>
                                        </div>
                                        <div className="flex gap-2">
                                            <select
                                                value={copyGrade}
                                                onChange={(e) => setCopyGrade(e.target.value)}
                                                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-bold"
                                            >
                                                <option value="">Semua Tingkat (Kelas 1–6)</option>
                                                {[1, 2, 3, 4, 5, 6].map((g) => (
                                                    <option key={g} value={g}>
                                                        Khusus Kelas {g}
                                                    </option>
                                                ))}
                                            </select>
                                            <button
                                                type="button"
                                                onClick={async () => {
                                                    const res = await apiTeacherCopyTemplate(
                                                        copyGrade ? Number(copyGrade) : null
                                                    );
                                                    onNotify?.(res.message);
                                                    await loadDashboard();
                                                }}
                                                className="lp-btn-ink px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                                            >
                                                Salin Template
                                            </button>
                                        </div>
                                    </div>

                                    <form onSubmit={handleCreateUnit} className="lp-sheet rounded-2xl p-5 space-y-3">
                                        <h2 className="font-display text-lg font-bold text-[#16263E]">
                                            Buat Topik Bahasa Inggris Baru
                                        </h2>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                required
                                                placeholder="Judul Topik (mis. My Pets & Toys)"
                                                value={newUnitTitle}
                                                onChange={(e) => setNewUnitTitle(e.target.value)}
                                                className="flex-1 px-3.5 py-2 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                                            />
                                            <select
                                                value={newUnitGrade}
                                                onChange={(e) => setNewUnitGrade(Number(e.target.value))}
                                                className="px-3 py-2 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-bold"
                                            >
                                                {[1, 2, 3, 4, 5, 6].map((g) => (
                                                    <option key={g} value={g}>
                                                        Kelas {g}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                placeholder="Deskripsi singkat Bahasa Indonesia"
                                                value={newUnitSubtitle}
                                                onChange={(e) => setNewUnitSubtitle(e.target.value)}
                                                className="flex-1 px-3.5 py-2 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                                            />
                                            <button
                                                type="submit"
                                                className="lp-btn-primary px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
                                            >
                                                Buat Topik
                                            </button>
                                        </div>
                                    </form>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                    <div className="lg:col-span-5 space-y-2.5">
                                        <h3 className="font-display text-lg font-bold text-[#16263E]">
                                            Daftar Topik Anda ({data.units.length})
                                        </h3>
                                        {data.units.map((u) => {
                                            const selected = activeUnit?.id === u.id;
                                            return (
                                                <div
                                                    key={u.id}
                                                    onClick={() => setActiveUnitId(u.id)}
                                                    className={`p-4 rounded-2xl border-2 cursor-pointer transition ${
                                                        selected
                                                            ? 'bg-[#16263E] text-white border-[#16263E]'
                                                            : 'bg-white text-[#16263E] border-[#DDD4C0] hover:border-[#16263E]'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div>
                                                            <span
                                                                className={`text-xs font-extrabold ${
                                                                    selected ? 'text-[#E09F1F]' : 'text-[#D84A2A]'
                                                                }`}
                                                            >
                                                                Kelas {u.grade} · {u.vocab_count} Kosakata ·{' '}
                                                                {u.sentence_count} Kalimat
                                                            </span>
                                                            <h4 className="font-display text-lg font-bold leading-snug">
                                                                {u.title}
                                                            </h4>
                                                        </div>
                                                        <div
                                                            className="flex items-center gap-1"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <button
                                                                type="button"
                                                                title={u.is_locked ? 'Buka kunci topik' : 'Kunci topik'}
                                                                onClick={async () => {
                                                                    await apiTeacherUpdateUnit(u.id, {
                                                                        is_locked: !u.is_locked,
                                                                    });
                                                                    await loadDashboard();
                                                                }}
                                                                className={`p-1.5 rounded-lg cursor-pointer ${
                                                                    u.is_locked
                                                                        ? 'bg-[#D84A2A] text-white'
                                                                        : selected
                                                                          ? 'bg-white/15 text-white'
                                                                          : 'bg-[#F5EFE0] text-[#16263E]'
                                                                }`}
                                                            >
                                                                {u.is_locked ? <IconLock /> : <IconUnlock />}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={async () => {
                                                                    await apiTeacherDeleteUnit(u.id);
                                                                    if (activeUnitId === u.id) {
                                                                        setActiveUnitId(null);
                                                                    }
                                                                    await loadDashboard();
                                                                }}
                                                                className="p-1.5 rounded-lg bg-[#FCE7E1] text-[#D84A2A] cursor-pointer"
                                                            >
                                                                <IconTrash />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="lg:col-span-7">
                                        {activeUnit ? (
                                            <div className="lp-sheet rounded-2xl p-5 space-y-5">
                                                <div>
                                                    <h3 className="font-display text-xl font-bold text-[#16263E]">
                                                        Kelola Soal: {activeUnit.title}
                                                    </h3>
                                                    <p className="text-xs text-[#43546D]">
                                                        Tambahkan soal Tebak Kosakata atau Susun Kalimat. Pengucapan suara
                                                        otomatis dibaca oleh browser Chromium dari teks Bahasa Inggris.
                                                    </p>
                                                </div>

                                                <form
                                                    onSubmit={handleAddQuestion}
                                                    className="p-4 rounded-2xl bg-[#FBF8F1] border border-[#DDD4C0] space-y-3"
                                                >
                                                    <div className="flex flex-wrap gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setQType('vocab')}
                                                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                                                                qType === 'vocab'
                                                                    ? 'bg-[#157A58] text-white'
                                                                    : 'bg-white border border-[#D5CBB6] text-[#16263E]'
                                                            }`}
                                                        >
                                                            <IconBook className="w-3.5 h-3.5" />
                                                            <span>Tebak Kosakata</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setQType('sentence')}
                                                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                                                                qType === 'sentence'
                                                                    ? 'bg-[#D84A2A] text-white'
                                                                    : 'bg-white border border-[#D5CBB6] text-[#16263E]'
                                                            }`}
                                                        >
                                                            <IconPuzzle className="w-3.5 h-3.5" />
                                                            <span>Susun Kalimat</span>
                                                        </button>

                                                        <select
                                                            value={qIllustration}
                                                            onChange={(e) => setQIllustration(e.target.value)}
                                                            className="ml-auto px-3 py-1.5 rounded-xl bg-white border border-[#D5CBB6] text-xs font-bold"
                                                        >
                                                            {[
                                                                ['book', 'Ilustrasi: Buku'],
                                                                ['pencil', 'Ilustrasi: Pensil'],
                                                                ['chair', 'Ilustrasi: Kursi'],
                                                                ['apple', 'Ilustrasi: Apel'],
                                                                ['milk', 'Ilustrasi: Susu'],
                                                                ['bread', 'Ilustrasi: Roti'],
                                                                ['cat', 'Ilustrasi: Kucing'],
                                                                ['bird', 'Ilustrasi: Burung'],
                                                                ['fish', 'Ilustrasi: Ikan'],
                                                                ['tree', 'Ilustrasi: Pohon'],
                                                                ['clock', 'Ilustrasi: Jam'],
                                                                ['bicycle', 'Ilustrasi: Sepeda'],
                                                                ['backpack', 'Ilustrasi: Ransel'],
                                                                ['library', 'Ilustrasi: Gedung'],
                                                                ['globe', 'Ilustrasi: Bola Dunia'],
                                                            ].map(([val, lbl]) => (
                                                                <option key={val} value={val}>
                                                                    {lbl}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>

                                                    <input
                                                        type="text"
                                                        required
                                                        placeholder={
                                                            qType === 'vocab'
                                                                ? 'Pertanyaan Indonesia (mis. Apa bahasa Inggris dari "Kucing"?)'
                                                                : 'Instruksi Indonesia (mis. Susun menjadi bahasa Inggris: "Saya suka membaca buku")'
                                                        }
                                                        value={qPromptId}
                                                        onChange={(e) => setQPromptId(e.target.value)}
                                                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-sm font-semibold"
                                                    />

                                                    <div className="flex gap-2">
                                                        <input
                                                            type="text"
                                                            required
                                                            placeholder={
                                                                qType === 'vocab'
                                                                    ? 'Jawaban Kata Inggris (mis. Cat)'
                                                                    : 'Kalimat Bahasa Inggris Utuh (mis. I like reading books)'
                                                            }
                                                            value={qEnglish}
                                                            onChange={(e) => setQEnglish(e.target.value)}
                                                            className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-sm font-bold"
                                                        />
                                                        {isSpeechSupported() && qEnglish.trim() && (
                                                            <button
                                                                type="button"
                                                                onClick={() => speakEnglish(qEnglish, { force: true })}
                                                                className="lp-tile px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                                                            >
                                                                <IconSpeaker className="w-4 h-4" />
                                                                <span>Tes Suara</span>
                                                            </button>
                                                        )}
                                                    </div>

                                                    <input
                                                        type="text"
                                                        placeholder={
                                                            qType === 'vocab'
                                                                ? '3 pilihan pengecoh dipisah koma (mis. Dog, Bird, Fish)'
                                                                : 'Kata pengecoh opsional dipisah koma (mis. sleeps, fast)'
                                                        }
                                                        value={qDistractors}
                                                        onChange={(e) => setQDistractors(e.target.value)}
                                                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-sm font-semibold"
                                                    />

                                                    <div className="flex gap-2">
                                                        <input
                                                            type="text"
                                                            placeholder="Tips lafal / penjelasan singkat (opsional)"
                                                            value={qHint}
                                                            onChange={(e) => setQHint(e.target.value)}
                                                            className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-sm font-semibold"
                                                        />
                                                        <button
                                                            type="submit"
                                                            className="lp-btn-primary px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
                                                        >
                                                            + Simpan Soal
                                                        </button>
                                                    </div>
                                                </form>

                                                <div className="space-y-2">
                                                    {(activeUnit.questions || []).map((q, idx) => (
                                                        <div
                                                            key={q.id}
                                                            className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex items-center justify-between gap-3"
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <span className="text-xs font-extrabold text-[#43546D] tabular-nums">
                                                                        #{idx + 1}
                                                                    </span>
                                                                    <span
                                                                        className={`px-2 py-0.5 rounded text-[11px] font-extrabold ${
                                                                            q.game_type === 'vocab'
                                                                                ? 'bg-[#E6F4EE] text-[#157A58]'
                                                                                : 'bg-[#FCE7E1] text-[#D84A2A]'
                                                                        }`}
                                                                    >
                                                                        {q.game_type === 'vocab'
                                                                            ? 'Kosakata'
                                                                            : 'Susun Kalimat'}
                                                                    </span>
                                                                    <span className="font-display font-bold text-base text-[#16263E]">
                                                                        {q.english_text}
                                                                    </span>
                                                                </div>
                                                                <p className="text-xs text-[#43546D] mt-0.5">
                                                                    {q.prompt_id}
                                                                </p>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                {isSpeechSupported() && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            speakEnglish(q.english_text, { force: true })
                                                                        }
                                                                        className="p-2 rounded-lg bg-white border border-[#D5CBB6] cursor-pointer"
                                                                    >
                                                                        <IconSpeaker className="w-4 h-4" />
                                                                    </button>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    onClick={async () => {
                                                                        await apiTeacherDeleteQuestion(q.id);
                                                                        await loadDashboard();
                                                                    }}
                                                                    className="p-2 rounded-lg bg-[#FCE7E1] text-[#D84A2A] cursor-pointer"
                                                                >
                                                                    <IconTrash className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="lp-sheet rounded-2xl p-6 text-sm font-bold text-[#43546D]">
                                                Pilih atau salin topik terlebih dahulu di sebelah kiri.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {tab === 'students' && data && (
                            <div className="space-y-5 lp-pop">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-sm font-extrabold text-[#16263E]">Pilih Kelas:</span>
                                        {data.classrooms.map((c) => (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => setSelectedClassroomId(c.id)}
                                                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                                                    selectedClassroomId === c.id
                                                        ? 'bg-[#16263E] text-white'
                                                        : 'bg-white border border-[#D5CBB6] text-[#16263E]'
                                                }`}
                                            >
                                                {c.name} ({c.students_count})
                                            </button>
                                        ))}
                                    </div>

                                    {selectedClassroomId && students.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                try {
                                                    const res = await apiTeacherBulkParents(selectedClassroomId);
                                                    if (res.credentials?.length > 0) {
                                                        setTempInfo({
                                                            title: 'Akun Wali Murid Baru',
                                                            list: res.credentials,
                                                        });
                                                    } else {
                                                        onNotify?.(res.message);
                                                    }
                                                    await loadStudents(selectedClassroomId);
                                                } catch (err) {
                                                    onNotify?.(err.message);
                                                }
                                            }}
                                            className="lp-btn-ink inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                        >
                                            <IconUsers className="w-4 h-4" />
                                            <span>Buat Akun Wali Otomatis Sekelas</span>
                                        </button>
                                    )}
                                </div>

                                {selectedClassroomId && (
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                        <form
                                            onSubmit={handleAddStudents}
                                            className="lg:col-span-4 lp-sheet rounded-2xl p-5 space-y-3 h-fit"
                                        >
                                            <h3 className="font-display text-lg font-bold text-[#16263E]">
                                                Tambah Siswa (Satuan / Massal)
                                            </h3>
                                            <p className="text-xs text-[#43546D]">
                                                Tulis satu nama per baris. Anda dapat menempelkan daftar nama siswa langsung
                                                dari absen kelas.
                                            </p>
                                            <textarea
                                                rows={5}
                                                required
                                                placeholder={'Contoh:\nRaka Pratama\nAlya Zahra\nDimas Putra'}
                                                value={namesText}
                                                onChange={(e) => setNamesText(e.target.value)}
                                                className="w-full p-3 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                                            />
                                            <button
                                                type="submit"
                                                className="lp-btn-primary w-full py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                                            >
                                                Tambahkan ke Kelas
                                            </button>
                                        </form>

                                        <div className="lg:col-span-8 lp-sheet rounded-2xl p-5 space-y-3">
                                            <h3 className="font-display text-lg font-bold text-[#16263E]">
                                                Daftar Siswa & Akses Wali Murid ({students.length})
                                            </h3>
                                            {students.length === 0 ? (
                                                <p className="text-sm text-[#43546D]">
                                                    Belum ada siswa terdaftar di kelas ini.
                                                </p>
                                            ) : (
                                                <div className="space-y-2.5">
                                                    {students.map((s) => (
                                                        <div
                                                            key={s.id}
                                                            className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex flex-wrap items-center justify-between gap-3"
                                                        >
                                                            <div>
                                                                <div className="font-display font-bold text-base text-[#16263E]">
                                                                    {s.roll_number ? `${s.roll_number}. ` : ''}
                                                                    {s.name}
                                                                </div>
                                                                <div className="text-xs font-semibold text-[#43546D] tabular-nums">
                                                                    {s.sessions_count} sesi main · Ketepatan:{' '}
                                                                    <strong className="text-[#157A58]">
                                                                        {s.accuracy !== null ? `${s.accuracy}%` : '-'}
                                                                    </strong>
                                                                    {s.parent && (
                                                                        <span className="ml-2 text-[#16263E]">
                                                                            · Wali: {s.parent.email}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center gap-2">
                                                                {!s.parent ? (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setParentFormStudent(s);
                                                                            setParentEmail('');
                                                                        }}
                                                                        className="lp-tile px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                    >
                                                                        + Akun Wali
                                                                    </button>
                                                                ) : (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            onClick={async () => {
                                                                                const res =
                                                                                    await apiTeacherResetParentPassword(
                                                                                        s.id
                                                                                    );
                                                                                setTempInfo({
                                                                                    title: `Sandi Baru Wali — ${s.name}`,
                                                                                    name: res.name,
                                                                                    email: res.email,
                                                                                    temporary_password:
                                                                                        res.temporary_password,
                                                                                });
                                                                            }}
                                                                            className="lp-tile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                        >
                                                                            <IconKey className="w-3.5 h-3.5" />
                                                                            <span>Reset Wali</span>
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={async () => {
                                                                                await apiTeacherDeleteParent(s.id);
                                                                                onNotify?.('Akun wali dicabut.');
                                                                                await loadStudents(selectedClassroomId);
                                                                            }}
                                                                            className="lp-tile px-2.5 py-1.5 rounded-xl text-xs font-extrabold text-[#D84A2A] cursor-pointer"
                                                                        >
                                                                            Cabut Wali
                                                                        </button>
                                                                    </>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    onClick={async () => {
                                                                        await apiTeacherDeleteStudent(s.id);
                                                                        await loadStudents(selectedClassroomId);
                                                                        await loadDashboard();
                                                                    }}
                                                                    className="p-2 rounded-xl bg-[#FCE7E1] text-[#D84A2A] cursor-pointer"
                                                                >
                                                                    <IconTrash className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}
            </main>

            {parentFormStudent && (
                <div
                    className="fixed inset-0 z-50 bg-[#16263E]/50 flex items-center justify-center p-4"
                    onClick={() => setParentFormStudent(null)}
                >
                    <form
                        onSubmit={handleCreateParent}
                        onClick={(e) => e.stopPropagation()}
                        className="lp-sheet rounded-3xl p-6 w-full max-w-md space-y-4 lp-pop"
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="font-display text-xl font-bold text-[#16263E]">
                                Buat Akun Wali — {parentFormStudent.name}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setParentFormStudent(null)}
                                className="p-1.5 rounded-xl bg-[#F5EFE0] cursor-pointer"
                            >
                                <IconClose className="w-4 h-4" />
                            </button>
                        </div>
                        <input
                            type="email"
                            required
                            placeholder="Email Orang Tua / Wali Murid"
                            value={parentEmail}
                            onChange={(e) => setParentEmail(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                        />
                        <p className="text-xs text-[#43546D]">
                            Sistem akan membuatkan kata sandi sementara 10 karakter secara otomatis.
                        </p>
                        <button
                            type="submit"
                            className="lp-btn-primary w-full py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                        >
                            Buat Akun Wali
                        </button>
                    </form>
                </div>
            )}

            {inspectedSession && (
                <div
                    className="fixed inset-0 z-50 bg-[#16263E]/50 flex items-center justify-center p-4"
                    onClick={() => setInspectedSession(null)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="lp-sheet rounded-3xl p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto lp-pop"
                    >
                        <div className="flex items-center justify-between mb-3">
                            <div>
                                <h3 className="font-display text-xl font-bold text-[#16263E]">
                                    {inspectedSession.student_name} · {inspectedSession.unit_title}
                                </h3>
                                <p className="text-xs text-[#43546D]">{inspectedSession.played_at}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspectedSession(null)}
                                className="p-2 rounded-xl bg-[#F5EFE0] cursor-pointer"
                            >
                                <IconClose className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="space-y-2">
                            {(inspectedSession.details || []).map((d, idx) => (
                                <div
                                    key={idx}
                                    className="p-3 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex items-center justify-between gap-2"
                                >
                                    <div>
                                        <span
                                            className={`px-2 py-0.5 rounded text-xs font-extrabold text-white mr-2 ${
                                                d.ok ? 'bg-[#157A58]' : 'bg-[#D84A2A]'
                                            }`}
                                        >
                                            {d.ok ? 'Benar' : 'Salah'}
                                        </span>
                                        <span className="font-display font-bold text-[#16263E]">{d.en}</span>
                                        {d.id_text && <p className="text-xs text-[#43546D] mt-0.5">{d.id_text}</p>}
                                    </div>
                                    {isSpeechSupported() && (
                                        <button
                                            type="button"
                                            onClick={() => speakEnglish(d.en, { force: true })}
                                            className="p-2 rounded-lg bg-white border border-[#D5CBB6] cursor-pointer"
                                        >
                                            <IconSpeaker className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <TempCredentialModal info={tempInfo} onClose={() => setTempInfo(null)} onNotify={onNotify} />
        </div>
    );
}
