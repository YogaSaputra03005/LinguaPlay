import React, { useEffect, useState } from 'react';
import {
    apiTeacherAddStudents,
    apiTeacherAttendances,
    apiTeacherBackupExport,
    apiTeacherBackupRestore,
    apiTeacherBulkParents,
    apiTeacherCopySchoolUnit,
    apiTeacherCopyTemplate,
    apiTeacherCreateClassroom,
    apiTeacherCreateMaterial,
    apiTeacherCreateParent,
    apiTeacherCreateQuestion,
    apiTeacherCreateUnit,
    apiTeacherDashboard,
    apiTeacherDeleteClassroom,
    apiTeacherDeleteMaterial,
    apiTeacherDeleteParent,
    apiTeacherDeleteQuestion,
    apiTeacherDeleteSession,
    apiTeacherDeleteStudent,
    apiTeacherDeleteUnit,
    apiTeacherDuplicateUnit,
    apiTeacherPromoteClassroom,
    apiTeacherReassignSession,
    apiTeacherRegenerateCode,
    apiTeacherReorderStudentsRoll,
    apiTeacherResetParentPassword,
    apiTeacherSaveAttendances,
    apiTeacherSchoolUnits,
    apiTeacherStudents,
    apiTeacherUpdateClassroom,
    apiTeacherUpdateQuestion,
    apiTeacherUpdateStudent,
    apiTeacherUpdateUnit,
} from '../lib/api';
import { isSpeechSupported, speakEnglish } from '../lib/speech';
import {
    IconBook,
    IconCheck,
    IconClose,
    IconKey,
    IconLock,
    IconPlay,
    IconPlus,
    IconPuzzle,
    IconRefresh,
    IconSchool,
    IconSpeaker,
    IconTrash,
    IconUnlock,
    IconUsers,
} from './Icons';
import { DashboardHeader, TempCredentialModal } from './RoleDashboards';

const TEACHER_TAB_KEY = 'linguaplay-teacher-tab-v1';

const GAME_TYPE_LABELS = {
    vocab: 'Kosakata',
    sentence: 'Susun Kalimat',
    mixed: 'Paket Lengkap',
    duel: 'Duel Kosakata',
    interactive: 'Kartu Suara & Latihan',
};

const LEVEL_LABELS = {
    basic: 'Dasar',
    intermediate: 'Menengah',
    advanced: 'Mahir',
};

function todayIsoDate() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

export default function TeacherDashboard({
    auth,
    onLogout,
    onUserUpdated,
    onGoHome,
    onLaunchClassroomGame,
    onNotify,
}) {
    const [tab, setTab] = useState(() => {
        try {
            const saved = sessionStorage.getItem(TEACHER_TAB_KEY);
            if (saved && ['hub', 'classrooms', 'units', 'students', 'attendance', 'backup'].includes(saved)) {
                return saved;
            }
        } catch {
            // ignore storage errors
        }
        return 'hub';
    });

    const changeTab = (nextTab) => {
        setTab(nextTab);
        try {
            sessionStorage.setItem(TEACHER_TAB_KEY, nextTab);
        } catch {
            // ignore storage errors
        }
    };

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [tempInfo, setTempInfo] = useState(null);

    // Tab 2: Classrooms state
    const [newClassName, setNewClassName] = useState('');
    const [newClassGrade, setNewClassGrade] = useState(4);
    const [editingClassroomId, setEditingClassroomId] = useState(null);
    const [editClassName, setEditClassName] = useState('');
    const [editClassGrade, setEditClassGrade] = useState(4);

    // Tab 3: Units, Questions & Materials state
    const [copyGrade, setCopyGrade] = useState('');
    const [schoolUnitsModalOpen, setSchoolUnitsModalOpen] = useState(false);
    const [schoolUnits, setSchoolUnits] = useState([]);
    const [loadingSchoolUnits, setLoadingSchoolUnits] = useState(false);

    const [newUnitTitle, setNewUnitTitle] = useState('');
    const [newUnitSubtitle, setNewUnitSubtitle] = useState('');
    const [newUnitGrade, setNewUnitGrade] = useState(4);
    const [newUnitSemester, setNewUnitSemester] = useState(1);
    const [newUnitLevel, setNewUnitLevel] = useState('basic');
    const [activeUnitId, setActiveUnitId] = useState(null);
    const [unitSubTab, setUnitSubTab] = useState('questions');

    const [editingQuestionId, setEditingQuestionId] = useState(null);
    const [qType, setQType] = useState('vocab');
    const [qPromptId, setQPromptId] = useState('');
    const [qEnglish, setQEnglish] = useState('');
    const [qHint, setQHint] = useState('');
    const [qDistractors, setQDistractors] = useState('');
    const [qIllustration, setQIllustration] = useState('book');

    const [unitVideoUrl, setUnitVideoUrl] = useState('');
    const [unitSummaryNotes, setUnitSummaryNotes] = useState('');
    const [unitSemesterEdit, setUnitSemesterEdit] = useState(1);
    const [unitLevelEdit, setUnitLevelEdit] = useState('basic');

    const [matTitle, setMatTitle] = useState('');
    const [matType, setMatType] = useState('note');
    const [matUrl, setMatUrl] = useState('');
    const [matContent, setMatContent] = useState('');

    // Tab 4: Students & Parents state
    const [selectedClassroomId, setSelectedClassroomId] = useState(null);
    const [students, setStudents] = useState([]);
    const [namesText, setNamesText] = useState('');
    const [editingStudentId, setEditingStudentId] = useState(null);
    const [editStudentName, setEditStudentName] = useState('');
    const [editStudentRoll, setEditStudentRoll] = useState('');
    const [parentFormStudent, setParentFormStudent] = useState(null);
    const [parentEmail, setParentEmail] = useState('');

    // Tab 1: Session inspection & reassign
    const [inspectedSession, setInspectedSession] = useState(null);
    const [reassigningSessionId, setReassigningSessionId] = useState(null);

    // Tab 5: Daily Attendance state
    const [attendanceDate, setAttendanceDate] = useState(todayIsoDate);
    const [attendanceData, setAttendanceData] = useState(null);
    const [attendanceDraft, setAttendanceDraft] = useState([]);
    const [loadingAttendance, setLoadingAttendance] = useState(false);
    const [savingAttendance, setSavingAttendance] = useState(false);

    // Tab 6: Backup & Restore state
    const [exportingBackup, setExportingBackup] = useState(false);
    const [restorePreview, setRestorePreview] = useState(null);
    const [restoringBackup, setRestoringBackup] = useState(false);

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

    const activeUnit = (data?.units || []).find((u) => u.id === activeUnitId) || data?.units?.[0] || null;

    useEffect(() => {
        if (activeUnit) {
            setUnitVideoUrl(activeUnit.video_url || '');
            setUnitSummaryNotes(activeUnit.summary_notes || '');
            setUnitSemesterEdit(activeUnit.semester || 1);
            setUnitLevelEdit(activeUnit.level || 'basic');
        }
    }, [activeUnit?.id, activeUnit?.video_url, activeUnit?.summary_notes, activeUnit?.semester, activeUnit?.level]);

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

    const loadAttendances = async (classroomId, dateStr) => {
        if (!classroomId || !dateStr) {
            setAttendanceData(null);
            setAttendanceDraft([]);
            return;
        }
        setLoadingAttendance(true);
        try {
            const monthStr = dateStr.slice(0, 7);
            const res = await apiTeacherAttendances(classroomId, dateStr, monthStr);
            setAttendanceData(res);
            setAttendanceDraft(
                (res.records || []).map((r) => ({
                    student_id: r.student_id,
                    name: r.name,
                    roll_number: r.roll_number,
                    status: r.status || 'hadir',
                    note: r.note || '',
                    recorded: r.recorded,
                    monthly: r.monthly,
                }))
            );
        } catch (err) {
            onNotify?.(err.message);
        } finally {
            setLoadingAttendance(false);
        }
    };

    useEffect(() => {
        if (tab === 'attendance' && selectedClassroomId && attendanceDate) {
            loadAttendances(selectedClassroomId, attendanceDate);
        }
    }, [tab, selectedClassroomId, attendanceDate]);

    const resetQuestionForm = () => {
        setEditingQuestionId(null);
        setQPromptId('');
        setQEnglish('');
        setQHint('');
        setQDistractors('');
        setQIllustration('book');
    };

    const startEditQuestion = (q) => {
        setEditingQuestionId(q.id);
        setQType(q.game_type || 'vocab');
        setQPromptId(q.prompt_id || '');
        setQEnglish(q.english_text || '');
        setQHint(q.phonetic_hint || '');
        setQIllustration(q.illustration_key || 'book');

        const opts = Array.isArray(q.options) ? q.options : [];
        if (q.game_type === 'sentence') {
            const words = (q.english_text || '')
                .trim()
                .split(/\s+/)
                .map((w) => w.toLowerCase());
            const extras = opts.filter((o) => !words.includes(String(o).toLowerCase()));
            setQDistractors(extras.join(', '));
        } else {
            const target = (q.english_text || '').trim().toLowerCase();
            const extras = opts.filter((o) => String(o).trim().toLowerCase() !== target);
            setQDistractors(extras.join(', '));
        }
    };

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

    const handleSaveClassroomEdit = async (classroomId) => {
        if (!editClassName.trim()) {
            return;
        }
        try {
            await apiTeacherUpdateClassroom(classroomId, {
                name: editClassName.trim(),
                grade: Number(editClassGrade),
            });
            setEditingClassroomId(null);
            onNotify?.('Data kelas berhasil diperbarui.');
            await loadDashboard();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const handleOpenSchoolUnits = async () => {
        setSchoolUnitsModalOpen(true);
        setLoadingSchoolUnits(true);
        try {
            setSchoolUnits(await apiTeacherSchoolUnits());
        } catch (err) {
            onNotify?.(err.message);
        } finally {
            setLoadingSchoolUnits(false);
        }
    };

    const handleCreateUnit = async (e) => {
        e.preventDefault();
        try {
            const created = await apiTeacherCreateUnit({
                title: newUnitTitle,
                subtitle: newUnitSubtitle,
                grade: Number(newUnitGrade),
                semester: Number(newUnitSemester),
                level: newUnitLevel,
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

    const handleSaveQuestion = async (e) => {
        e.preventDefault();
        if (!activeUnit) {
            return;
        }
        const extraOptions = qDistractors
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

        const payload = {
            game_type: qType,
            prompt_id: qPromptId,
            english_text: qEnglish,
            phonetic_hint: qHint,
            options: extraOptions,
            illustration_key: qIllustration,
        };

        try {
            if (editingQuestionId) {
                await apiTeacherUpdateQuestion(editingQuestionId, payload);
                onNotify?.('Soal Bahasa Inggris berhasil diperbarui.');
            } else {
                await apiTeacherCreateQuestion(activeUnit.id, payload);
                onNotify?.('Soal Bahasa Inggris berhasil ditambahkan.');
            }
            resetQuestionForm();
            await loadDashboard();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const handleSaveUnitNotes = async (e) => {
        e.preventDefault();
        if (!activeUnit) {
            return;
        }
        try {
            await apiTeacherUpdateUnit(activeUnit.id, {
                semester: Number(unitSemesterEdit),
                level: unitLevelEdit,
                video_url: unitVideoUrl,
                summary_notes: unitSummaryNotes,
            });
            onNotify?.('Ringkasan materi & tautan video topik berhasil disimpan.');
            await loadDashboard();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const handleAddMaterial = async (e) => {
        e.preventDefault();
        if (!activeUnit) {
            return;
        }
        try {
            await apiTeacherCreateMaterial(activeUnit.id, {
                title: matTitle,
                material_type: matType,
                file_url: matUrl,
                content: matContent,
            });
            setMatTitle('');
            setMatUrl('');
            setMatContent('');
            onNotify?.('Lampiran materi berhasil ditambahkan.');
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

    const handleSaveStudentEdit = async (studentId) => {
        if (!editStudentName.trim()) {
            return;
        }
        try {
            await apiTeacherUpdateStudent(studentId, {
                name: editStudentName.trim(),
                roll_number: editStudentRoll ? Number(editStudentRoll) : null,
            });
            setEditingStudentId(null);
            onNotify?.('Data siswa diperbarui.');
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

    const handleSaveAttendance = async () => {
        if (!selectedClassroomId || attendanceDraft.length === 0) {
            return;
        }
        setSavingAttendance(true);
        try {
            const res = await apiTeacherSaveAttendances(selectedClassroomId, {
                date: attendanceDate,
                entries: attendanceDraft.map((row) => ({
                    student_id: row.student_id,
                    status: row.status,
                    note: row.note || null,
                })),
            });
            onNotify?.(res.message);
            await loadAttendances(selectedClassroomId, attendanceDate);
        } catch (err) {
            onNotify?.(err.message);
        } finally {
            setSavingAttendance(false);
        }
    };

    const handleDownloadBackup = async () => {
        setExportingBackup(true);
        try {
            const payload = await apiTeacherBackupExport();
            const jsonText = JSON.stringify(payload, null, 2);
            const blob = new Blob([jsonText], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `linguaplay-cadangan-guru-${todayIsoDate()}.json`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            URL.revokeObjectURL(url);
            onNotify?.('File cadangan JSON berhasil diunduh.');
        } catch (err) {
            onNotify?.(err.message);
        } finally {
            setExportingBackup(false);
        }
    };

    const handleSelectBackupFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!Array.isArray(parsed.units) && !Array.isArray(parsed.classrooms)) {
                onNotify?.('Format file cadangan tidak dikenali.');
                return;
            }
            setRestorePreview({
                fileName: file.name,
                exportedAt: parsed.exported_at || '-',
                unitsCount: Array.isArray(parsed.units) ? parsed.units.length : 0,
                classroomsCount: Array.isArray(parsed.classrooms) ? parsed.classrooms.length : 0,
                payload: {
                    units: Array.isArray(parsed.units) ? parsed.units : [],
                    classrooms: Array.isArray(parsed.classrooms) ? parsed.classrooms : [],
                },
            });
        } catch {
            onNotify?.('Gagal membaca file JSON. Pastikan file cadangan valid.');
        } finally {
            e.target.value = '';
        }
    };

    const handleConfirmRestore = async () => {
        if (!restorePreview?.payload) {
            return;
        }
        setRestoringBackup(true);
        try {
            const res = await apiTeacherBackupRestore(restorePreview.payload);
            onNotify?.(res.message);
            setRestorePreview(null);
            await loadDashboard();
        } catch (err) {
            onNotify?.(err.message);
        } finally {
            setRestoringBackup(false);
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
                        ['classrooms', 'Kelas & Promosi'],
                        ['units', 'Topik, Materi & Soal'],
                        ['students', 'Siswa, Wali & Analisis'],
                        ['attendance', 'Absensi Harian'],
                        ['backup', 'Cadangan Data'],
                    ].map(([id, label]) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => changeTab(id)}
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
                                                        Tersedia Paket Lengkap, Duel Kosakata & Materi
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
                                            {data.recent_sessions.map((s) => {
                                                const sessionClassroom = (data.classrooms || []).find(
                                                    (c) => c.id === s.classroom_id
                                                );
                                                const roster = sessionClassroom?.students || [];

                                                return (
                                                    <div
                                                        key={s.id}
                                                        className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex flex-wrap items-center justify-between gap-3"
                                                    >
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span className="font-display font-bold text-base text-[#16263E]">
                                                                    {s.student_name}
                                                                    {s.second_student_name
                                                                        ? ` vs ${s.second_student_name}`
                                                                        : ''}
                                                                </span>
                                                                <span className="px-2 py-0.5 rounded bg-[#EEF3EC] text-xs font-extrabold text-[#16263E]">
                                                                    {s.classroom_name}
                                                                </span>
                                                                <span
                                                                    className={`px-2 py-0.5 rounded text-[11px] font-extrabold ${
                                                                        s.game_type === 'duel'
                                                                            ? 'bg-[#FCE7E1] text-[#D84A2A]'
                                                                            : s.game_type === 'interactive'
                                                                              ? 'bg-[#E6F4EE] text-[#157A58]'
                                                                              : 'bg-white border border-[#D5CBB6] text-[#43546D]'
                                                                    }`}
                                                                >
                                                                    {GAME_TYPE_LABELS[s.game_type] || 'Campuran'}
                                                                </span>
                                                                <span className="text-xs font-bold text-[#43546D]">
                                                                    {s.unit_title}
                                                                </span>
                                                            </div>
                                                            <p className="text-xs text-[#43546D] mt-0.5 tabular-nums">
                                                                {s.played_at} · Benar {s.correct_count}/{s.total_questions} (
                                                                {s.accuracy}%) · {s.score_points} poin
                                                                {s.game_type === 'duel' && (
                                                                    <span className="ml-2 font-extrabold text-[#157A58]">
                                                                        · Pemenang: {s.winner_student_name || 'Seri'}
                                                                    </span>
                                                                )}
                                                            </p>
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-2">
                                                            {reassigningSessionId === s.id ? (
                                                                <select
                                                                    value={s.student_id || ''}
                                                                    onChange={async (e) => {
                                                                        const val = e.target.value
                                                                            ? Number(e.target.value)
                                                                            : null;
                                                                        try {
                                                                            await apiTeacherReassignSession(s.id, val);
                                                                            setReassigningSessionId(null);
                                                                            onNotify?.('Siswa pada sesi diperbarui.');
                                                                            await loadDashboard();
                                                                        } catch (err) {
                                                                            onNotify?.(err.message);
                                                                        }
                                                                    }}
                                                                    className="px-2.5 py-1.5 rounded-xl bg-white border border-[#16263E] text-xs font-bold"
                                                                >
                                                                    <option value="">Sesi Kelas Bersama</option>
                                                                    {roster.map((stu) => (
                                                                        <option key={stu.id} value={stu.id}>
                                                                            {stu.roll_number ? `${stu.roll_number}. ` : ''}
                                                                            {stu.name}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            ) : (
                                                                roster.length > 0 && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setReassigningSessionId(s.id)}
                                                                        className="lp-tile px-2.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                    >
                                                                        Ubah Siswa
                                                                    </button>
                                                                )
                                                            )}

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
                                                );
                                            })}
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
                                            placeholder="Nama Kelas (mis. Kelas 4A English Fun)"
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
                                    {data.classrooms.map((c) => {
                                        const isEditing = editingClassroomId === c.id;
                                        const canPromote = (c.grade || 1) < 6;

                                        return (
                                            <div
                                                key={c.id}
                                                className="lp-sheet rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
                                            >
                                                {isEditing ? (
                                                    <div className="flex flex-wrap items-center gap-2 flex-1">
                                                        <input
                                                            type="text"
                                                            value={editClassName}
                                                            onChange={(e) => setEditClassName(e.target.value)}
                                                            className="px-3 py-2 rounded-xl bg-[#FBF8F1] border border-[#16263E] text-sm font-bold"
                                                        />
                                                        <select
                                                            value={editClassGrade}
                                                            onChange={(e) => setEditClassGrade(Number(e.target.value))}
                                                            className="px-3 py-2 rounded-xl bg-[#FBF8F1] border border-[#16263E] text-sm font-bold"
                                                        >
                                                            {[1, 2, 3, 4, 5, 6].map((g) => (
                                                                <option key={g} value={g}>
                                                                    Kelas {g}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSaveClassroomEdit(c.id)}
                                                            className="lp-btn-ink px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                                        >
                                                            Simpan
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingClassroomId(null)}
                                                            className="lp-tile px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                                        >
                                                            Batal
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div>
                                                        <div className="flex items-center gap-2.5 flex-wrap">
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
                                                            <strong className="text-[#D84A2A] text-sm">
                                                                {c.class_code}
                                                            </strong>{' '}
                                                            · {c.grade ? `Tingkat Kelas ${c.grade} · ` : ''}
                                                            {c.students_count} Siswa
                                                        </p>
                                                    </div>
                                                )}

                                                <div className="flex flex-wrap items-center gap-2">
                                                    {!isEditing && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingClassroomId(c.id);
                                                                setEditClassName(c.name);
                                                                setEditClassGrade(c.grade || 1);
                                                            }}
                                                            className="lp-tile px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                                        >
                                                            Ubah Nama
                                                        </button>
                                                    )}

                                                    {canPromote && (
                                                        <button
                                                            type="button"
                                                            onClick={async () => {
                                                                try {
                                                                    const res = await apiTeacherPromoteClassroom(c.id);
                                                                    onNotify?.(res.message);
                                                                    await loadDashboard();
                                                                } catch (err) {
                                                                    onNotify?.(err.message);
                                                                }
                                                            }}
                                                            className="px-3 py-2 rounded-xl bg-[#E6F4EE] border border-[#B7DFCE] text-[#157A58] text-xs font-extrabold cursor-pointer hover:bg-[#D7EEE3]"
                                                        >
                                                            Naik ke Kelas {(c.grade || 1) + 1}
                                                        </button>
                                                    )}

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
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {tab === 'units' && data && (
                            <div className="space-y-6 lp-pop">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div className="lp-sheet rounded-2xl p-5 flex flex-col justify-between gap-3">
                                        <div>
                                            <h2 className="font-display text-lg font-bold text-[#16263E]">
                                                Salin Kurikulum & Bank Topik Sekolah
                                            </h2>
                                            <p className="text-xs text-[#43546D] mt-0.5">
                                                Ambil topik bawaan LinguaPlay atau salin topik Bahasa Inggris yang dibagikan
                                                rekan guru satu sekolah.
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <select
                                                value={copyGrade}
                                                onChange={(e) => setCopyGrade(e.target.value)}
                                                className="flex-1 min-w-[150px] px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-bold"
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
                                                    try {
                                                        const res = await apiTeacherCopyTemplate(
                                                            copyGrade ? Number(copyGrade) : null
                                                        );
                                                        onNotify?.(res.message);
                                                        await loadDashboard();
                                                    } catch (err) {
                                                        onNotify?.(err.message);
                                                    }
                                                }}
                                                className="lp-btn-ink px-4 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                            >
                                                Salin Template
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleOpenSchoolUnits}
                                                className="lp-tile inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                            >
                                                <IconSchool className="w-4 h-4" />
                                                <span>Topik Guru Sekolah</span>
                                            </button>
                                        </div>
                                    </div>

                                    <form onSubmit={handleCreateUnit} className="lp-sheet rounded-2xl p-5 space-y-3">
                                        <h2 className="font-display text-lg font-bold text-[#16263E]">
                                            Buat Topik Bahasa Inggris Baru
                                        </h2>
                                        <div className="flex flex-wrap gap-2">
                                            <input
                                                type="text"
                                                required
                                                placeholder="Judul Topik (mis. My Pets & Toys)"
                                                value={newUnitTitle}
                                                onChange={(e) => setNewUnitTitle(e.target.value)}
                                                className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                                            />
                                            <select
                                                value={newUnitGrade}
                                                onChange={(e) => setNewUnitGrade(Number(e.target.value))}
                                                className="px-3 py-2 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-xs font-extrabold"
                                            >
                                                {[1, 2, 3, 4, 5, 6].map((g) => (
                                                    <option key={g} value={g}>
                                                        Kelas {g}
                                                    </option>
                                                ))}
                                            </select>
                                            <select
                                                value={newUnitSemester}
                                                onChange={(e) => setNewUnitSemester(Number(e.target.value))}
                                                className="px-3 py-2 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-xs font-extrabold"
                                            >
                                                <option value={1}>Sem 1</option>
                                                <option value={2}>Sem 2</option>
                                            </select>
                                            <select
                                                value={newUnitLevel}
                                                onChange={(e) => setNewUnitLevel(e.target.value)}
                                                className="px-3 py-2 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-xs font-extrabold"
                                            >
                                                <option value="basic">Dasar</option>
                                                <option value="intermediate">Menengah</option>
                                                <option value="advanced">Mahir</option>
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
                                                    onClick={() => {
                                                        setActiveUnitId(u.id);
                                                        resetQuestionForm();
                                                    }}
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
                                                                Kelas {u.grade} · Sem {u.semester || 1} ·{' '}
                                                                {LEVEL_LABELS[u.level] || 'Dasar'}
                                                            </span>
                                                            <h4 className="font-display text-lg font-bold leading-snug">
                                                                {u.title}
                                                            </h4>
                                                            <span
                                                                className={`text-[11px] font-bold ${
                                                                    selected ? 'text-white/80' : 'text-[#43546D]'
                                                                }`}
                                                            >
                                                                {u.vocab_count} Kosakata · {u.sentence_count} Kalimat ·{' '}
                                                                {u.materials_count || 0} Materi
                                                            </span>
                                                        </div>
                                                        <div
                                                            className="flex items-center gap-1"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <button
                                                                type="button"
                                                                title="Duplikat topik ini"
                                                                onClick={async () => {
                                                                    try {
                                                                        const res = await apiTeacherDuplicateUnit(u.id);
                                                                        onNotify?.(res.message);
                                                                        setActiveUnitId(res.unit.id);
                                                                        await loadDashboard();
                                                                    } catch (err) {
                                                                        onNotify?.(err.message);
                                                                    }
                                                                }}
                                                                className={`px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                                                                    selected
                                                                        ? 'bg-white/15 text-white'
                                                                        : 'bg-[#EEF3EC] text-[#16263E]'
                                                                }`}
                                                            >
                                                                Salin
                                                            </button>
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
                                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8D8] pb-3.5">
                                                    <div>
                                                        <h3 className="font-display text-xl font-bold text-[#16263E]">
                                                            {activeUnit.title}
                                                        </h3>
                                                        <p className="text-xs text-[#43546D]">
                                                            Kelas {activeUnit.grade} · Semester {activeUnit.semester || 1} ·
                                                            Tingkat {LEVEL_LABELS[activeUnit.level] || 'Dasar'}
                                                        </p>
                                                    </div>
                                                    <div className="flex gap-1.5 bg-[#FBF8F1] p-1 rounded-xl border border-[#DDD4C0]">
                                                        <button
                                                            type="button"
                                                            onClick={() => setUnitSubTab('questions')}
                                                            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                                                                unitSubTab === 'questions'
                                                                    ? 'bg-[#16263E] text-white'
                                                                    : 'text-[#16263E]'
                                                            }`}
                                                        >
                                                            Soal Permainan ({(activeUnit.questions || []).length})
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setUnitSubTab('materials')}
                                                            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                                                                unitSubTab === 'materials'
                                                                    ? 'bg-[#16263E] text-white'
                                                                    : 'text-[#16263E]'
                                                            }`}
                                                        >
                                                            Materi & Video ({(activeUnit.materials || []).length})
                                                        </button>
                                                    </div>
                                                </div>

                                                {unitSubTab === 'questions' ? (
                                                    <>
                                                        <form
                                                            onSubmit={handleSaveQuestion}
                                                            className="p-4 rounded-2xl bg-[#FBF8F1] border border-[#DDD4C0] space-y-3"
                                                        >
                                                            <div className="flex flex-wrap items-center gap-2">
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
                                                                            ? 'Jawaban Inggris (mis. Cat)'
                                                                            : 'Kalimat Inggris Benar (mis. I like reading books)'
                                                                    }
                                                                    value={qEnglish}
                                                                    onChange={(e) => setQEnglish(e.target.value)}
                                                                    className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-sm font-bold"
                                                                />
                                                                {isSpeechSupported() && qEnglish.trim() && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            speakEnglish(qEnglish, { force: true })
                                                                        }
                                                                        className="lp-tile px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                                                                    >
                                                                        <IconSpeaker className="w-4 h-4" />
                                                                        <span>Uji Suara</span>
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                                <input
                                                                    type="text"
                                                                    placeholder="Petunjuk baca / arti singkat (opsional)"
                                                                    value={qHint}
                                                                    onChange={(e) => setQHint(e.target.value)}
                                                                    className="px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-semibold"
                                                                />
                                                                <input
                                                                    type="text"
                                                                    placeholder={
                                                                        qType === 'vocab'
                                                                            ? 'Pengecoh dipisah koma (mis. Dog, Bird, Fish)'
                                                                            : 'Kata pengecoh tambahan (opsional)'
                                                                    }
                                                                    value={qDistractors}
                                                                    onChange={(e) => setQDistractors(e.target.value)}
                                                                    className="px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-semibold"
                                                                />
                                                            </div>

                                                            <div className="flex justify-end gap-2">
                                                                {editingQuestionId && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={resetQuestionForm}
                                                                        className="lp-tile px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                    >
                                                                        Batal Edit
                                                                    </button>
                                                                )}
                                                                <button
                                                                    type="submit"
                                                                    className="lp-btn-ink px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                >
                                                                    {editingQuestionId
                                                                        ? 'Perbarui Soal'
                                                                        : '+ Simpan Soal'}
                                                                </button>
                                                            </div>
                                                        </form>

                                                        <div className="space-y-2">
                                                            {(activeUnit.questions || []).map((q, idx) => (
                                                                <div
                                                                    key={q.id}
                                                                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                                                                        editingQuestionId === q.id
                                                                            ? 'bg-[#FFF5EC] border-[#EE724D]'
                                                                            : 'bg-[#FBF8F1] border-[#E3DAC6]'
                                                                    }`}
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
                                                                                    speakEnglish(q.english_text, {
                                                                                        force: true,
                                                                                    })
                                                                                }
                                                                                className="p-2 rounded-lg bg-white border border-[#D5CBB6] cursor-pointer"
                                                                            >
                                                                                <IconSpeaker className="w-4 h-4" />
                                                                            </button>
                                                                        )}
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => startEditQuestion(q)}
                                                                            className="px-2.5 py-1.5 rounded-lg bg-white border border-[#D5CBB6] text-xs font-extrabold text-[#16263E] cursor-pointer"
                                                                        >
                                                                            Edit
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={async () => {
                                                                                if (editingQuestionId === q.id) {
                                                                                    resetQuestionForm();
                                                                                }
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
                                                    </>
                                                ) : (
                                                    <div className="space-y-4">
                                                        <form
                                                            onSubmit={handleSaveUnitNotes}
                                                            className="p-4 rounded-2xl bg-[#FBF8F1] border border-[#DDD4C0] space-y-3"
                                                        >
                                                            <h4 className="font-display text-base font-bold text-[#16263E]">
                                                                Ringkasan Materi & Video Pengantar Kelas
                                                            </h4>
                                                            <div className="grid grid-cols-2 gap-2">
                                                                <select
                                                                    value={unitSemesterEdit}
                                                                    onChange={(e) =>
                                                                        setUnitSemesterEdit(Number(e.target.value))
                                                                    }
                                                                    className="px-3 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-extrabold"
                                                                >
                                                                    <option value={1}>Semester 1</option>
                                                                    <option value={2}>Semester 2</option>
                                                                </select>
                                                                <select
                                                                    value={unitLevelEdit}
                                                                    onChange={(e) => setUnitLevelEdit(e.target.value)}
                                                                    className="px-3 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-extrabold"
                                                                >
                                                                    <option value="basic">Tingkat Dasar</option>
                                                                    <option value="intermediate">Tingkat Menengah</option>
                                                                    <option value="advanced">Tingkat Mahir</option>
                                                                </select>
                                                            </div>
                                                            <input
                                                                type="url"
                                                                placeholder="Tautan Video Pembelajaran / YouTube (opsional)"
                                                                value={unitVideoUrl}
                                                                onChange={(e) => setUnitVideoUrl(e.target.value)}
                                                                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-semibold"
                                                            />
                                                            <textarea
                                                                rows={3}
                                                                placeholder="Catatan ringkas materi Bahasa Inggris (ditampilkan pada mode Buku Materi & Catatan di kelas)"
                                                                value={unitSummaryNotes}
                                                                onChange={(e) => setUnitSummaryNotes(e.target.value)}
                                                                className="w-full p-3 rounded-xl bg-white border border-[#D5CBB6] text-xs font-semibold"
                                                            />
                                                            <div className="flex justify-end">
                                                                <button
                                                                    type="submit"
                                                                    className="lp-btn-ink px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                >
                                                                    Simpan Ringkasan Topik
                                                                </button>
                                                            </div>
                                                        </form>

                                                        <form
                                                            onSubmit={handleAddMaterial}
                                                            className="p-4 rounded-2xl bg-[#FBF8F1] border border-[#DDD4C0] space-y-3"
                                                        >
                                                            <h4 className="font-display text-base font-bold text-[#16263E]">
                                                                Tambah Kartu Materi / PDF / Tautan Video
                                                            </h4>
                                                            <div className="flex flex-wrap gap-2">
                                                                <input
                                                                    type="text"
                                                                    required
                                                                    placeholder="Judul Materi (mis. Lagu ABC / Modul PDF)"
                                                                    value={matTitle}
                                                                    onChange={(e) => setMatTitle(e.target.value)}
                                                                    className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-bold"
                                                                />
                                                                <select
                                                                    value={matType}
                                                                    onChange={(e) => setMatType(e.target.value)}
                                                                    className="px-3 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-extrabold"
                                                                >
                                                                    <option value="note">Catatan Kelas</option>
                                                                    <option value="video">Tautan Video</option>
                                                                    <option value="pdf">Dokumen PDF</option>
                                                                    <option value="link">Tautan Web</option>
                                                                </select>
                                                            </div>
                                                            {matType !== 'note' && (
                                                                <input
                                                                    type="url"
                                                                    placeholder="URL Video / PDF / Sumber Belajar (https://...)"
                                                                    value={matUrl}
                                                                    onChange={(e) => setMatUrl(e.target.value)}
                                                                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-semibold"
                                                                />
                                                            )}
                                                            <textarea
                                                                rows={2}
                                                                placeholder="Isi catatan atau penjelasan singkat untuk siswa"
                                                                value={matContent}
                                                                onChange={(e) => setMatContent(e.target.value)}
                                                                className="w-full p-3 rounded-xl bg-white border border-[#D5CBB6] text-xs font-semibold"
                                                            />
                                                            <div className="flex justify-end">
                                                                <button
                                                                    type="submit"
                                                                    className="lp-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                >
                                                                    + Tambah Materi
                                                                </button>
                                                            </div>
                                                        </form>

                                                        <div className="space-y-2">
                                                            {(activeUnit.materials || []).length === 0 ? (
                                                                <p className="text-xs text-[#43546D]">
                                                                    Belum ada lampiran materi tambahan pada topik ini.
                                                                </p>
                                                            ) : (
                                                                (activeUnit.materials || []).map((m) => (
                                                                    <div
                                                                        key={m.id}
                                                                        className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex items-start justify-between gap-3"
                                                                    >
                                                                        <div className="space-y-1">
                                                                            <div className="flex items-center gap-2">
                                                                                <span className="px-2 py-0.5 rounded bg-[#EEF3EC] text-[10px] font-extrabold uppercase text-[#16263E]">
                                                                                    {m.material_type}
                                                                                </span>
                                                                                <span className="font-display font-bold text-sm text-[#16263E]">
                                                                                    {m.title}
                                                                                </span>
                                                                            </div>
                                                                            {m.content && (
                                                                                <p className="text-xs text-[#43546D]">
                                                                                    {m.content}
                                                                                </p>
                                                                            )}
                                                                            {m.file_url && (
                                                                                <a
                                                                                    href={m.file_url}
                                                                                    target="_blank"
                                                                                    rel="noreferrer"
                                                                                    className="inline-block text-xs font-extrabold text-[#D84A2A] underline"
                                                                                >
                                                                                    Buka Tautan Materi
                                                                                </a>
                                                                            )}
                                                                        </div>
                                                                        <button
                                                                            type="button"
                                                                            onClick={async () => {
                                                                                await apiTeacherDeleteMaterial(m.id);
                                                                                onNotify?.('Materi dihapus.');
                                                                                await loadDashboard();
                                                                            }}
                                                                            className="p-2 rounded-lg bg-[#FCE7E1] text-[#D84A2A] cursor-pointer"
                                                                        >
                                                                            <IconTrash className="w-4 h-4" />
                                                                        </button>
                                                                    </div>
                                                                ))
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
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
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={async () => {
                                                    try {
                                                        const res = await apiTeacherReorderStudentsRoll(
                                                            selectedClassroomId
                                                        );
                                                        onNotify?.(res.message);
                                                        await loadStudents(selectedClassroomId);
                                                        await loadDashboard();
                                                    } catch (err) {
                                                        onNotify?.(err.message);
                                                    }
                                                }}
                                                className="lp-tile px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                            >
                                                Urutkan Absen A–Z
                                            </button>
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
                                        </div>
                                    )}
                                </div>

                                {selectedClassroomId && (
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                        <div className="lg:col-span-4 space-y-5">
                                            <form
                                                onSubmit={handleAddStudents}
                                                className="lp-sheet rounded-2xl p-5 space-y-3 h-fit"
                                            >
                                                <h3 className="font-display text-lg font-bold text-[#16263E]">
                                                    Tambah Siswa (Satuan / Massal)
                                                </h3>
                                                <p className="text-xs text-[#43546D]">
                                                    Tulis satu nama per baris. Anda dapat menempelkan daftar nama siswa
                                                    langsung dari absen kelas.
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

                                            <div className="lp-sheet rounded-2xl p-5 space-y-3">
                                                <div>
                                                    <h3 className="font-display text-lg font-bold text-[#16263E]">
                                                        Analisis Soal Tersulit
                                                    </h3>
                                                    <p className="text-xs text-[#43546D]">
                                                        Kosakata & kalimat Bahasa Inggris yang paling sering dijawab keliru
                                                        oleh siswa.
                                                    </p>
                                                </div>
                                                {(data.hardest_questions || []).length === 0 ? (
                                                    <p className="text-xs text-[#43546D]">
                                                        Belum ada data analisis soal dari sesi permainan.
                                                    </p>
                                                ) : (
                                                    <div className="space-y-2">
                                                        {data.hardest_questions.map((hq, idx) => (
                                                            <div
                                                                key={`${hq.english_text}-${idx}`}
                                                                className="p-3 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex items-center justify-between gap-2"
                                                            >
                                                                <div className="min-w-0">
                                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                                        <span className="px-2 py-0.5 rounded bg-[#FCE7E1] text-[#D84A2A] text-[11px] font-extrabold tabular-nums">
                                                                            {hq.accuracy}% benar
                                                                        </span>
                                                                        <span className="font-display font-bold text-sm text-[#16263E]">
                                                                            {hq.english_text}
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-[11px] text-[#43546D] mt-0.5">
                                                                        {hq.unit_title} · Keliru {hq.wrong}/{hq.attempts}x
                                                                    </p>
                                                                </div>
                                                                {isSpeechSupported() && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            speakEnglish(hq.english_text, {
                                                                                force: true,
                                                                            })
                                                                        }
                                                                        className="p-1.5 rounded-lg bg-white border border-[#D5CBB6] cursor-pointer shrink-0"
                                                                    >
                                                                        <IconSpeaker className="w-3.5 h-3.5" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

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
                                                    {students.map((s) => {
                                                        const isEditingStu = editingStudentId === s.id;

                                                        return (
                                                            <div
                                                                key={s.id}
                                                                className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex flex-wrap items-center justify-between gap-3"
                                                            >
                                                                {isEditingStu ? (
                                                                    <div className="flex flex-wrap items-center gap-2 flex-1">
                                                                        <input
                                                                            type="number"
                                                                            min={1}
                                                                            max={500}
                                                                            placeholder="No"
                                                                            value={editStudentRoll}
                                                                            onChange={(e) =>
                                                                                setEditStudentRoll(e.target.value)
                                                                            }
                                                                            className="w-16 px-2.5 py-1.5 rounded-xl bg-white border border-[#16263E] text-xs font-bold"
                                                                        />
                                                                        <input
                                                                            type="text"
                                                                            value={editStudentName}
                                                                            onChange={(e) =>
                                                                                setEditStudentName(e.target.value)
                                                                            }
                                                                            className="flex-1 min-w-[150px] px-3 py-1.5 rounded-xl bg-white border border-[#16263E] text-xs font-bold"
                                                                        />
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleSaveStudentEdit(s.id)}
                                                                            className="lp-btn-ink px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                        >
                                                                            Simpan
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setEditingStudentId(null)}
                                                                            className="lp-tile px-2.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                        >
                                                                            Batal
                                                                        </button>
                                                                    </div>
                                                                ) : (
                                                                    <div>
                                                                        <div className="font-display font-bold text-base text-[#16263E]">
                                                                            {s.roll_number ? `${s.roll_number}. ` : ''}
                                                                            {s.name}
                                                                        </div>
                                                                        <div className="text-xs font-semibold text-[#43546D] tabular-nums">
                                                                            {s.sessions_count} sesi main · Ketepatan:{' '}
                                                                            <strong className="text-[#157A58]">
                                                                                {s.accuracy !== null
                                                                                    ? `${s.accuracy}%`
                                                                                    : '-'}
                                                                            </strong>
                                                                            {s.parent && (
                                                                                <span className="ml-2 text-[#16263E]">
                                                                                    · Wali: {s.parent.email}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    {!isEditingStu && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setEditingStudentId(s.id);
                                                                                setEditStudentName(s.name);
                                                                                setEditStudentRoll(
                                                                                    s.roll_number
                                                                                        ? String(s.roll_number)
                                                                                        : ''
                                                                                );
                                                                            }}
                                                                            className="lp-tile px-2.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                                                        >
                                                                            Ubah
                                                                        </button>
                                                                    )}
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
                                                                                    await loadStudents(
                                                                                        selectedClassroomId
                                                                                    );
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
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {tab === 'attendance' && data && (
                            <div className="space-y-5 lp-pop">
                                <div className="lp-sheet rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-extrabold text-[#16263E]">Kelas:</span>
                                        {data.classrooms.map((c) => (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => setSelectedClassroomId(c.id)}
                                                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                                                    selectedClassroomId === c.id
                                                        ? 'bg-[#16263E] text-white'
                                                        : 'bg-[#FBF8F1] border border-[#D5CBB6] text-[#16263E]'
                                                }`}
                                            >
                                                {c.name}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <label className="text-xs font-extrabold text-[#43546D]">Tanggal:</label>
                                        <input
                                            type="date"
                                            value={attendanceDate}
                                            onChange={(e) => setAttendanceDate(e.target.value)}
                                            className="px-3 py-2 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-xs font-extrabold text-[#16263E]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setAttendanceDraft((prev) =>
                                                    prev.map((row) => ({ ...row, status: 'hadir' }))
                                                )
                                            }
                                            className="lp-tile px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                        >
                                            Tandai Hadir Semua
                                        </button>
                                        <button
                                            type="button"
                                            disabled={savingAttendance || attendanceDraft.length === 0}
                                            onClick={handleSaveAttendance}
                                            className="lp-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
                                        >
                                            <IconCheck className="w-4 h-4" />
                                            <span>{savingAttendance ? 'Menyimpan...' : 'Simpan Absensi'}</span>
                                        </button>
                                    </div>
                                </div>

                                {loadingAttendance ? (
                                    <div className="lp-sheet rounded-2xl p-6 text-sm font-bold text-[#43546D]">
                                        Memuat daftar kehadiran siswa...
                                    </div>
                                ) : attendanceDraft.length === 0 ? (
                                    <div className="lp-sheet rounded-2xl p-6 text-sm font-bold text-[#43546D]">
                                        Belum ada siswa pada kelas ini. Tambahkan siswa di tab "Siswa, Wali & Analisis".
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                        <div className="lg:col-span-7 lp-sheet rounded-2xl p-5 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <h3 className="font-display text-lg font-bold text-[#16263E]">
                                                    Input Absensi Tanggal {attendanceDate}
                                                </h3>
                                                <span className="text-xs font-extrabold text-[#157A58]">
                                                    {attendanceData?.recorded_count > 0
                                                        ? 'Tersimpan di Sistem'
                                                        : 'Belum Disimpan'}
                                                </span>
                                            </div>

                                            <div className="space-y-2.5">
                                                {attendanceDraft.map((row) => (
                                                    <div
                                                        key={row.student_id}
                                                        className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] space-y-2"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <span className="font-display font-bold text-sm text-[#16263E]">
                                                                {row.roll_number ? `${row.roll_number}. ` : ''}
                                                                {row.name}
                                                            </span>

                                                            <div className="flex items-center gap-1.5">
                                                                {[
                                                                    ['hadir', 'Hadir', 'bg-[#157A58] text-white'],
                                                                    ['izin', 'Izin', 'bg-[#236AD4] text-white'],
                                                                    ['sakit', 'Sakit', 'bg-[#D99116] text-white'],
                                                                    ['alpa', 'Alpa', 'bg-[#D84A2A] text-white'],
                                                                ].map(([stKey, stLabel, activeCls]) => (
                                                                    <button
                                                                        key={stKey}
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setAttendanceDraft((prev) =>
                                                                                prev.map((item) =>
                                                                                    item.student_id === row.student_id
                                                                                        ? { ...item, status: stKey }
                                                                                        : item
                                                                                )
                                                                            )
                                                                        }
                                                                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                                                                            row.status === stKey
                                                                                ? activeCls
                                                                                : 'bg-white border border-[#D5CBB6] text-[#43546D]'
                                                                        }`}
                                                                    >
                                                                        {stLabel}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <input
                                                            type="text"
                                                            placeholder="Catatan opsional (mis. izin lomba / surat dokter)"
                                                            value={row.note}
                                                            onChange={(e) =>
                                                                setAttendanceDraft((prev) =>
                                                                    prev.map((item) =>
                                                                        item.student_id === row.student_id
                                                                            ? { ...item, note: e.target.value }
                                                                            : item
                                                                    )
                                                                )
                                                            }
                                                            className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E3DAC6] text-xs font-semibold"
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="lg:col-span-5 lp-sheet rounded-2xl p-5 space-y-3 h-fit">
                                            <div>
                                                <h3 className="font-display text-lg font-bold text-[#16263E]">
                                                    Rekap Bulan {attendanceData?.month || attendanceDate.slice(0, 7)}
                                                </h3>
                                                <p className="text-xs text-[#43546D]">
                                                    Ringkasan kehadiran bulanan otomatis terhubung ke dasbor Wali Murid.
                                                </p>
                                            </div>
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-xs">
                                                    <thead>
                                                        <tr className="border-b border-[#E3DAC6] text-[#43546D] font-extrabold">
                                                            <th className="py-2 pr-2">Siswa</th>
                                                            <th className="py-2 px-1.5 text-center text-[#157A58]">H</th>
                                                            <th className="py-2 px-1.5 text-center text-[#236AD4]">I</th>
                                                            <th className="py-2 px-1.5 text-center text-[#D99116]">S</th>
                                                            <th className="py-2 px-1.5 text-center text-[#D84A2A]">A</th>
                                                            <th className="py-2 pl-2 text-right">%</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-[#EFE8D8] font-bold tabular-nums">
                                                        {attendanceDraft.map((row) => (
                                                            <tr key={row.student_id}>
                                                                <td className="py-2 pr-2 text-[#16263E]">
                                                                    {row.roll_number ? `${row.roll_number}. ` : ''}
                                                                    {row.name}
                                                                </td>
                                                                <td className="py-2 px-1.5 text-center">
                                                                    {row.monthly?.hadir ?? 0}
                                                                </td>
                                                                <td className="py-2 px-1.5 text-center">
                                                                    {row.monthly?.izin ?? 0}
                                                                </td>
                                                                <td className="py-2 px-1.5 text-center">
                                                                    {row.monthly?.sakit ?? 0}
                                                                </td>
                                                                <td className="py-2 px-1.5 text-center">
                                                                    {row.monthly?.alpa ?? 0}
                                                                </td>
                                                                <td className="py-2 pl-2 text-right font-extrabold text-[#157A58]">
                                                                    {row.monthly?.rate !== null &&
                                                                    row.monthly?.rate !== undefined
                                                                        ? `${row.monthly.rate}%`
                                                                        : '-'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {tab === 'backup' && data && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lp-pop">
                                <div className="lp-sheet rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                                    <div className="space-y-2">
                                        <span className="inline-block px-2.5 py-1 rounded-lg bg-[#E6F4EE] text-[#157A58] text-xs font-extrabold">
                                            EKSPOR DATA GURU
                                        </span>
                                        <h2 className="font-display text-xl font-bold text-[#16263E]">
                                            Unduh Cadangan Kelas & Topik (.JSON)
                                        </h2>
                                        <p className="text-xs text-[#43546D] leading-relaxed">
                                            Simpan seluruh daftar kelas, nama siswa, topik Bahasa Inggris, soal Tebak
                                            Kosakata, Susun Kalimat, serta lampiran materi Anda ke komputer sebagai arsip
                                            mandiri.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={exportingBackup}
                                        onClick={handleDownloadBackup}
                                        className="lp-btn-ink w-full py-3 rounded-xl font-display font-bold text-sm cursor-pointer disabled:opacity-60"
                                    >
                                        {exportingBackup ? 'Menyiapkan File...' : 'Unduh Cadangan JSON Sekarang'}
                                    </button>
                                </div>

                                <div className="lp-sheet rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                                    <div className="space-y-2">
                                        <span className="inline-block px-2.5 py-1 rounded-lg bg-[#FCE7E1] text-[#D84A2A] text-xs font-extrabold">
                                            IMPOR / PULIHKAN DATA
                                        </span>
                                        <h2 className="font-display text-xl font-bold text-[#16263E]">
                                            Pulihkan dari File Cadangan (.JSON)
                                        </h2>
                                        <p className="text-xs text-[#43546D] leading-relaxed">
                                            Unggah file cadangan LinguaPlay (.json). Topik dan kelas yang belum ada akan
                                            ditambahkan secara aman tanpa menghapus data Anda yang sudah berjalan.
                                        </p>
                                    </div>

                                    {restorePreview ? (
                                        <div className="p-4 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] space-y-3">
                                            <div className="text-xs font-bold text-[#16263E]">
                                                File dipilih: <span className="font-extrabold">{restorePreview.fileName}</span>
                                            </div>
                                            <div className="text-xs text-[#43546D] tabular-nums">
                                                Berisi <strong>{restorePreview.unitsCount}</strong> topik Bahasa Inggris dan{' '}
                                                <strong>{restorePreview.classroomsCount}</strong> kelas.
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    disabled={restoringBackup}
                                                    onClick={handleConfirmRestore}
                                                    className="lp-btn-primary flex-1 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                                >
                                                    {restoringBackup ? 'Memulihkan...' : 'Jalankan Pemulihan'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setRestorePreview(null)}
                                                    className="lp-tile px-3.5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                                                >
                                                    Batal
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <label className="lp-tile w-full py-3 rounded-xl font-display font-bold text-sm text-center cursor-pointer block">
                                            <span>Pilih File Cadangan (.json)</span>
                                            <input
                                                type="file"
                                                accept=".json,application/json"
                                                onChange={handleSelectBackupFile}
                                                className="hidden"
                                            />
                                        </label>
                                    )}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>

            {schoolUnitsModalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-50 bg-[#16263E]/50 flex items-center justify-center p-4"
                    onClick={() => setSchoolUnitsModalOpen(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="lp-sheet rounded-3xl p-6 w-full max-w-xl max-h-[82vh] overflow-y-auto space-y-4 lp-pop"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="font-display text-xl font-bold text-[#16263E]">
                                    Bank Topik Rekan Guru Satu Sekolah
                                </h3>
                                <p className="text-xs text-[#43546D]">
                                    Topik tidak terkunci milik guru lain di sekolah Anda dapat disalin dan disesuaikan.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSchoolUnitsModalOpen(false)}
                                className="p-2 rounded-xl bg-[#F5EFE0] cursor-pointer"
                            >
                                <IconClose className="w-4 h-4" />
                            </button>
                        </div>

                        {loadingSchoolUnits ? (
                            <p className="text-sm font-bold text-[#43546D]">Memuat daftar topik sekolah...</p>
                        ) : schoolUnits.length === 0 ? (
                            <p className="text-sm text-[#43546D]">
                                Belum ada topik terbuka dari rekan guru lain di sekolah ini.
                            </p>
                        ) : (
                            <div className="space-y-2.5">
                                {schoolUnits.map((su) => (
                                    <div
                                        key={su.id}
                                        className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex items-center justify-between gap-3"
                                    >
                                        <div>
                                            <span className="text-[11px] font-extrabold text-[#D84A2A]">
                                                Kelas {su.grade} · Sem {su.semester} · Oleh {su.teacher_name}
                                            </span>
                                            <h4 className="font-display font-bold text-base text-[#16263E]">
                                                {su.title}
                                            </h4>
                                            <p className="text-xs text-[#43546D]">
                                                {su.questions_count} Soal · {su.materials_count} Materi
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                try {
                                                    const res = await apiTeacherCopySchoolUnit(su.id);
                                                    onNotify?.(res.message);
                                                    setSchoolUnitsModalOpen(false);
                                                    setActiveUnitId(res.unit.id);
                                                    await loadDashboard();
                                                } catch (err) {
                                                    onNotify?.(err.message);
                                                }
                                            }}
                                            className="lp-btn-primary px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer shrink-0"
                                        >
                                            Salin Topik
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {parentFormStudent && (
                <div
                    role="dialog"
                    aria-modal="true"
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
                    role="dialog"
                    aria-modal="true"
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
