import React, { useEffect, useState } from 'react';
import {
    apiAdminCreateSchool,
    apiAdminDeleteSchool,
    apiAdminResetSchoolPassword,
    apiAdminSchools,
    apiAdminUpdateSchool,
    apiParentSummary,
    apiSchoolCreateTeacher,
    apiSchoolDeleteTeacher,
    apiSchoolOverview,
    apiSchoolResetTeacherPassword,
    apiUpdatePassword,
    apiUpdateProfile,
} from '../lib/api';
import { isSpeechSupported, speakEnglish } from '../lib/speech';
import {
    IconClose,
    IconKey,
    IconPlus,
    IconSchool,
    IconSpeaker,
    IconTrash,
    IconUsers,
} from './Icons';

export function DashboardHeader({ user, subtitle, roleLabel, onLogout, onUserUpdated, onGoHome, onNotify }) {
    const [accountOpen, setAccountOpen] = useState(false);

    return (
        <>
            <header className="sticky top-0 z-30 bg-white/95 border-b border-[#E2D9C5] shadow-xs">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setAccountOpen(true)}
                            title="Pengaturan profil & kata sandi"
                            className="w-11 h-11 rounded-xl bg-[#FEF4DC] border-2 border-[#F1D593] p-0.5 overflow-hidden grid place-items-center cursor-pointer shrink-0"
                        >
                            <img
                                src="/images/penguin-avatar.png"
                                alt={user?.name || 'LinguaPlay'}
                                className="w-full h-full object-contain"
                            />
                        </button>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-display text-lg font-bold text-[#16263E]">{user?.name}</span>
                                <span className="px-2.5 py-0.5 rounded-md bg-[#EEF3EC] border border-[#C9D6C5] text-xs font-extrabold text-[#16263E]">
                                    {roleLabel}
                                </span>
                            </div>
                            <p className="text-xs font-semibold text-[#43546D]">{subtitle}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setAccountOpen(true)}
                            className="lp-tile px-3.5 py-2 rounded-xl text-xs font-extrabold text-[#16263E] cursor-pointer"
                        >
                            Profil & Sandi
                        </button>
                        {onGoHome && (
                            <button
                                type="button"
                                onClick={onGoHome}
                                className="lp-tile px-3.5 py-2 rounded-xl text-xs font-extrabold text-[#16263E] cursor-pointer"
                            >
                                Beranda Utama
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onLogout}
                            className="px-4 py-2 rounded-xl bg-[#D84A2A] hover:bg-[#B93A1E] text-white text-xs font-extrabold cursor-pointer transition"
                        >
                            Keluar
                        </button>
                    </div>
                </div>
            </header>

            {accountOpen && (
                <AccountSettingsModal
                    user={user}
                    onClose={() => setAccountOpen(false)}
                    onUserUpdated={onUserUpdated}
                    onNotify={onNotify}
                />
            )}
        </>
    );
}

function AccountSettingsModal({ user, onClose, onUserUpdated, onNotify }) {
    const [name, setName] = useState(user?.name || '');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const saveName = async (e) => {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            const res = await apiUpdateProfile(name);
            onUserUpdated?.(res);
            onNotify?.('Nama profil berhasil diperbarui.');
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    const savePassword = async (e) => {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            await apiUpdatePassword({
                current_password: currentPassword,
                new_password: newPassword,
                new_password_confirmation: confirmPassword,
            });
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            onNotify?.('Kata sandi berhasil diperbarui.');
            onClose();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-[#16263E]/50 flex items-center justify-center p-4" onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                className="lp-sheet rounded-3xl p-6 w-full max-w-md lp-pop"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-2xl font-bold text-[#16263E]">Pengaturan Akun</h2>
                    <button type="button" onClick={onClose} className="p-2 rounded-xl bg-[#F5EFE0] cursor-pointer">
                        <IconClose className="w-5 h-5" />
                    </button>
                </div>

                {error && (
                    <div className="mb-4 p-3 rounded-xl bg-[#FCE7E1] border border-[#D84A2A] text-xs font-bold text-[#8A230D]">
                        {error}
                    </div>
                )}

                <form onSubmit={saveName} className="space-y-3 pb-5 border-b border-[#EFE8D8]">
                    <div>
                        <label className="block text-xs font-extrabold text-[#43546D] mb-1">Nama Tampil</label>
                        <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] font-bold text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={busy}
                        className="lp-btn-ink w-full py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                    >
                        Simpan Nama
                    </button>
                </form>

                <form onSubmit={savePassword} className="space-y-3 pt-4">
                    <h3 className="font-display text-base font-bold text-[#16263E]">Ubah Kata Sandi</h3>
                    <input
                        type="password"
                        required
                        placeholder="Kata sandi lama"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                    />
                    <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="Kata sandi baru (min. 8 karakter)"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                    />
                    <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="Ulangi kata sandi baru"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                    />
                    <button
                        type="submit"
                        disabled={busy}
                        className="lp-btn-primary w-full py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                    >
                        Perbarui Kata Sandi
                    </button>
                </form>
            </div>
        </div>
    );
}

export function TempCredentialModal({ info, onClose, onNotify }) {
    if (!info) {
        return null;
    }

    const copyText = () => {
        const text = Array.isArray(info.list)
            ? info.list
                  .map((r) => `${r.student_name}: ${r.email} / ${r.temporary_password}`)
                  .join('\n')
            : `Email: ${info.email}\nSandi Sementara: ${info.temporary_password}`;
        navigator.clipboard?.writeText(text);
        onNotify?.('Data akun disalin ke papan klip.');
    };

    return (
        <div className="fixed inset-0 z-50 bg-[#16263E]/55 flex items-center justify-center p-4">
            <div
                role="dialog"
                aria-modal="true"
                data-no-esc="true"
                className="lp-sheet rounded-3xl p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto lp-pop"
            >
                <h2 className="font-display text-2xl font-bold text-[#16263E]">{info.title || 'Kata Sandi Sementara'}</h2>
                <p className="text-sm text-[#43546D] mt-1">
                    Simpan atau bagikan kredensial ini sekarang. Kata sandi sementara hanya ditampilkan satu kali.
                </p>

                {Array.isArray(info.list) ? (
                    <div className="mt-4 space-y-2 max-h-64 overflow-y-auto">
                        {info.list.map((row, idx) => (
                            <div
                                key={idx}
                                className="p-3 rounded-xl bg-[#FBF8F1] border border-[#DDD4C0] text-xs font-bold space-y-0.5"
                            >
                                <div className="text-[#16263E] text-sm">{row.student_name}</div>
                                <div className="text-[#43546D]">Email: {row.email}</div>
                                <div className="text-[#D84A2A] font-mono text-sm">
                                    Sandi: {row.temporary_password}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="mt-4 p-4 rounded-2xl bg-[#FBF8F1] border-2 border-[#DDD4C0] space-y-1.5">
                        {info.name && <div className="text-sm font-bold text-[#16263E]">Akun: {info.name}</div>}
                        {info.email && <div className="text-xs font-bold text-[#43546D]">Email: {info.email}</div>}
                        <div className="pt-1">
                            <span className="text-xs font-extrabold text-[#43546D] block">Sandi Sementara:</span>
                            <code className="font-mono text-2xl font-extrabold text-[#D84A2A] tracking-wider">
                                {info.temporary_password}
                            </code>
                        </div>
                    </div>
                )}

                <div className="mt-5 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={copyText}
                        className="lp-tile px-4 py-2.5 rounded-xl text-sm font-extrabold text-[#16263E] cursor-pointer"
                    >
                        Salin Kredensial
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="lp-btn-ink px-5 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
                    >
                        Selesai
                    </button>
                </div>
            </div>
        </div>
    );
}

export function SubscriptionLockedScreen({ auth, onLogout, onGoHome }) {
    return (
        <div className="min-h-screen bg-[#FBF8F1] flex flex-col">
            <DashboardHeader
                user={auth.user}
                roleLabel="Guru"
                subtitle={auth.school?.name || 'Sekolah'}
                onLogout={onLogout}
                onGoHome={onGoHome}
            />
            <div className="flex-1 grid place-items-center p-6">
                <div className="lp-sheet rounded-3xl p-8 max-w-md text-center">
                    <div className="w-14 h-14 rounded-2xl bg-[#FCE7E1] text-[#D84A2A] grid place-items-center mx-auto mb-4">
                        <IconSchool className="w-7 h-7" />
                    </div>
                    <h1 className="font-display text-2xl font-bold text-[#16263E]">
                        Langganan Sekolah Belum Aktif
                    </h1>
                    <p className="text-sm text-[#43546D] mt-2 leading-relaxed">
                        Akun guru untuk <strong>{auth.school?.name || 'sekolah Anda'}</strong> sedang menunggu aktivasi
                        atau perpanjangan langganan dari Admin Platform LinguaPlay.
                    </p>
                    <div className="mt-6 flex justify-center gap-3">
                        <button
                            type="button"
                            onClick={onGoHome}
                            className="lp-tile px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                        >
                            Coba Mode Template
                        </button>
                        <button
                            type="button"
                            onClick={onLogout}
                            className="lp-btn-primary px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                        >
                            Keluar Akun
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function AdminDashboard({ auth, onLogout, onUserUpdated, onGoHome, onNotify }) {
    const [schools, setSchools] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [customSchoolId, setCustomSchoolId] = useState(null);
    const [customAmount, setCustomAmount] = useState('3');
    const [customUnit, setCustomUnit] = useState('months');
    const [createOpen, setCreateOpen] = useState(false);

    const [schoolName, setSchoolName] = useState('');
    const [operatorName, setOperatorName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [tempInfo, setTempInfo] = useState(null);

    const loadSchools = async () => {
        setLoading(true);
        try {
            setSchools(await apiAdminSchools());
        } catch (err) {
            onNotify?.(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSchools();
    }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            await apiAdminCreateSchool({
                school_name: schoolName,
                operator_name: operatorName,
                email,
                password,
            });
            setSchoolName('');
            setOperatorName('');
            setEmail('');
            setPassword('');
            setCreateOpen(false);
            onNotify?.('Sekolah baru berhasil didaftarkan.');
            await loadSchools();
        } catch (err) {
            onNotify?.(err.message);
        } finally {
            setBusy(false);
        }
    };

    const extendSubscription = async (school, months) => {
        const base =
            school.subscription_until && new Date(school.subscription_until) > new Date()
                ? new Date(school.subscription_until)
                : new Date();
        base.setMonth(base.getMonth() + months);
        const until = base.toISOString().slice(0, 10);

        try {
            await apiAdminUpdateSchool(school.id, {
                subscription_status: 'active',
                subscription_until: until,
            });
            onNotify?.(`Langganan ${school.name} aktif sampai ${until}.`);
            await loadSchools();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const setStatus = async (school, status) => {
        try {
            await apiAdminUpdateSchool(school.id, {
                subscription_status: status,
                subscription_until: status === 'inactive' ? null : school.subscription_until,
            });
            onNotify?.(`Status ${school.name} diperbarui.`);
            await loadSchools();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const handleResetPassword = async (school) => {
        try {
            const res = await apiAdminResetSchoolPassword(school.id);
            setTempInfo({
                title: `Sandi Baru — ${school.name}`,
                name: res.name,
                email: res.email,
                temporary_password: res.temporary_password,
            });
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const handleDelete = async (school) => {
        try {
            await apiAdminDeleteSchool(school.id);
            onNotify?.('Sekolah berhasil dihapus.');
            await loadSchools();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const applyCustomDuration = async (school) => {
        const amount = parseInt(customAmount, 10);
        if (!amount || amount <= 0) {
            onNotify?.('Masukkan jumlah durasi yang valid.');
            return;
        }
        const base =
            school.subscription_until && new Date(school.subscription_until) > new Date()
                ? new Date(school.subscription_until)
                : new Date();
        if (customUnit === 'days') {
            base.setDate(base.getDate() + amount);
        } else if (customUnit === 'years') {
            base.setFullYear(base.getFullYear() + amount);
        } else {
            base.setMonth(base.getMonth() + amount);
        }
        const until = base.toISOString().slice(0, 10);

        try {
            await apiAdminUpdateSchool(school.id, {
                subscription_status: 'active',
                subscription_until: until,
            });
            setCustomSchoolId(null);
            onNotify?.(`Langganan ${school.name} diperpanjang sampai ${until}.`);
            await loadSchools();
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    const visibleSchools = schools.filter((s) => {
        const matchesStatus =
            filter === 'active'
                ? s.is_active
                : filter === 'inactive'
                  ? s.subscription_status === 'inactive'
                  : filter === 'expired'
                    ? !s.is_active && s.subscription_status !== 'inactive'
                    : true;
        if (!matchesStatus) {
            return false;
        }
        if (!searchQuery.trim()) {
            return true;
        }
        const hay = `${s.name} ${s.account_name || ''} ${s.account_email || ''}`.toLowerCase();
        return hay.includes(searchQuery.trim().toLowerCase());
    });

    return (
        <div className="min-h-screen bg-[#FBF8F1] pb-16">
            <DashboardHeader
                user={auth.user}
                roleLabel="Admin Platform"
                subtitle="Manajemen Sekolah & Langganan LinguaPlay"
                onLogout={onLogout}
                onUserUpdated={onUserUpdated}
                onGoHome={onGoHome}
                onNotify={onNotify}
            />

            <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-bold text-[#16263E]">Panel Admin Platform</h1>
                        <p className="text-sm text-[#43546D] mt-1">
                            Kelola pendaftaran akun sekolah, aktivasi masa langganan, dan reset akses operator sekolah.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setCreateOpen((v) => !v)}
                        className="lp-btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                    >
                        <IconPlus className="w-4 h-4" />
                        <span>Tambah Sekolah</span>
                    </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div className="lp-sheet rounded-2xl p-4">
                        <div className="font-display text-2xl font-bold text-[#16263E] tabular-nums">{schools.length}</div>
                        <div className="text-xs font-bold text-[#43546D]">Total Sekolah</div>
                    </div>
                    <div className="lp-sheet rounded-2xl p-4">
                        <div className="font-display text-2xl font-bold text-[#157A58] tabular-nums">
                            {schools.filter((s) => s.is_active).length}
                        </div>
                        <div className="text-xs font-bold text-[#43546D]">Langganan Aktif</div>
                    </div>
                    <div className="lp-sheet rounded-2xl p-4">
                        <div className="font-display text-2xl font-bold text-[#16263E] tabular-nums">
                            {schools.reduce((sum, s) => sum + (s.teachers_count || 0), 0)}
                        </div>
                        <div className="text-xs font-bold text-[#43546D]">Total Guru</div>
                    </div>
                    <div className="lp-sheet rounded-2xl p-4">
                        <div className="font-display text-2xl font-bold text-[#D84A2A] tabular-nums">
                            {schools.reduce((sum, s) => sum + (s.students_count || 0), 0)}
                        </div>
                        <div className="text-xs font-bold text-[#43546D]">Total Siswa</div>
                    </div>
                </div>

                {createOpen && (
                    <form onSubmit={handleCreate} className="lp-sheet rounded-2xl p-5 space-y-4 lp-pop">
                        <h2 className="font-display text-xl font-bold text-[#16263E]">Daftarkan Sekolah Baru</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <input
                                type="text"
                                required
                                placeholder="Nama Sekolah (mis. SD Negeri 1 Merdeka)"
                                value={schoolName}
                                onChange={(e) => setSchoolName(e.target.value)}
                                className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                            />
                            <input
                                type="text"
                                required
                                placeholder="Nama Kepala Sekolah / Operator"
                                value={operatorName}
                                onChange={(e) => setOperatorName(e.target.value)}
                                className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                            />
                            <input
                                type="email"
                                required
                                placeholder="Email Login Sekolah"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                            />
                            <input
                                type="password"
                                required
                                minLength={8}
                                placeholder="Kata Sandi Awal (min. 8 karakter)"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setCreateOpen(false)}
                                className="lp-tile px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={busy}
                                className="lp-btn-ink px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
                            >
                                Simpan Sekolah
                            </button>
                        </div>
                    </form>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                        {[
                            ['all', 'Semua Sekolah'],
                            ['active', 'Aktif'],
                            ['inactive', 'Belum Aktif'],
                            ['expired', 'Habis'],
                        ].map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setFilter(key)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer ${
                                    filter === key
                                        ? 'bg-[#16263E] text-white border-[#16263E]'
                                        : 'bg-white text-[#16263E] border-[#D5CBB6]'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <input
                        type="search"
                        placeholder="Cari nama sekolah atau email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full sm:w-64 px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-bold text-[#16263E]"
                    />
                </div>

                {loading ? (
                    <div className="lp-sheet rounded-2xl p-6 text-sm font-bold text-[#43546D]">Memuat daftar sekolah...</div>
                ) : (
                    <div className="space-y-3.5">
                        {visibleSchools.map((school) => (
                            <div
                                key={school.id}
                                className="lp-sheet rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                            >
                                <div>
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        <h3 className="font-display text-xl font-bold text-[#16263E]">{school.name}</h3>
                                        <span
                                            className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold text-white ${
                                                school.is_active
                                                    ? 'bg-[#157A58]'
                                                    : school.subscription_status === 'inactive'
                                                      ? 'bg-[#E09F1F]'
                                                      : 'bg-[#D84A2A]'
                                            }`}
                                        >
                                            {school.is_active
                                                ? `Aktif s/d ${school.subscription_until || 'Selamanya'}`
                                                : school.subscription_status === 'inactive'
                                                  ? 'Belum Aktif'
                                                  : 'Langganan Habis'}
                                        </span>
                                    </div>
                                    <p className="text-xs font-semibold text-[#43546D] mt-1">
                                        Operator: {school.account_name || '-'} ({school.account_email || '-'}) ·{' '}
                                        <span className="tabular-nums">
                                            {school.teachers_count} Guru · {school.classrooms_count} Kelas ·{' '}
                                            {school.students_count} Siswa
                                        </span>
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => extendSubscription(school, 1)}
                                        className="lp-tile px-3 py-2 rounded-xl text-xs font-extrabold text-[#157A58] cursor-pointer"
                                    >
                                        +1 Bulan
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => extendSubscription(school, 12)}
                                        className="lp-btn-ink px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                    >
                                        +1 Tahun
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCustomSchoolId((cur) => (cur === school.id ? null : school.id))
                                        }
                                        className="lp-tile px-3 py-2 rounded-xl text-xs font-extrabold text-[#16263E] cursor-pointer"
                                    >
                                        Durasi Kustom
                                    </button>
                                    {school.is_active && (
                                        <button
                                            type="button"
                                            onClick={() => setStatus(school, 'expired')}
                                            className="lp-tile px-3 py-2 rounded-xl text-xs font-extrabold text-[#D84A2A] cursor-pointer"
                                        >
                                            Hentikan
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => handleResetPassword(school)}
                                        className="lp-tile inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold text-[#16263E] cursor-pointer"
                                    >
                                        <IconKey className="w-3.5 h-3.5" />
                                        <span>Reset Sandi</span>
                                    </button>
                                    {school.subscription_status === 'inactive' && (
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(school)}
                                            className="p-2 rounded-xl bg-[#FCE7E1] text-[#D84A2A] cursor-pointer"
                                            title="Hapus sekolah yang belum pernah aktif"
                                        >
                                            <IconTrash className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>

                                {customSchoolId === school.id && (
                                    <div className="w-full pt-3 mt-2 border-t border-[#EFE8D8] flex flex-wrap items-center justify-end gap-2">
                                        <span className="text-xs font-bold text-[#43546D]">Tambah Durasi:</span>
                                        <input
                                            type="number"
                                            min="1"
                                            max="3650"
                                            value={customAmount}
                                            onChange={(e) => setCustomAmount(e.target.value)}
                                            className="w-20 px-2.5 py-1.5 rounded-lg bg-[#FBF8F1] border border-[#D5CBB6] text-xs font-extrabold tabular-nums"
                                        />
                                        <select
                                            value={customUnit}
                                            onChange={(e) => setCustomUnit(e.target.value)}
                                            className="px-2.5 py-1.5 rounded-lg bg-[#FBF8F1] border border-[#D5CBB6] text-xs font-extrabold"
                                        >
                                            <option value="days">Hari</option>
                                            <option value="months">Bulan</option>
                                            <option value="years">Tahun</option>
                                        </select>
                                        <button
                                            type="button"
                                            onClick={() => applyCustomDuration(school)}
                                            className="lp-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer"
                                        >
                                            Terapkan
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </main>

            <TempCredentialModal info={tempInfo} onClose={() => setTempInfo(null)} onNotify={onNotify} />
        </div>
    );
}

export function SchoolDashboard({ auth, onLogout, onUserUpdated, onGoHome, onNotify }) {
    const [data, setData] = useState(null);
    const [tab, setTab] = useState('teachers');
    const [classGradeFilter, setClassGradeFilter] = useState(0);
    const [classSearch, setClassSearch] = useState('');
    const [addOpen, setAddOpen] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [classroomName, setClassroomName] = useState('');
    const [grade, setGrade] = useState(4);
    const [busy, setBusy] = useState(false);
    const [tempInfo, setTempInfo] = useState(null);

    const loadOverview = async () => {
        try {
            setData(await apiSchoolOverview());
        } catch (err) {
            onNotify?.(err.message);
        }
    };

    useEffect(() => {
        loadOverview();
    }, []);

    const handleAddTeacher = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            await apiSchoolCreateTeacher({
                name,
                email,
                password,
                classroom_name: classroomName,
                grade: Number(grade),
            });
            setName('');
            setEmail('');
            setPassword('');
            setClassroomName('');
            setAddOpen(false);
            onNotify?.('Akun guru dan kelas pertamanya berhasil dibuat.');
            await loadOverview();
        } catch (err) {
            onNotify?.(err.message);
        } finally {
            setBusy(false);
        }
    };

    const schoolInfo = data?.school || auth.school;

    return (
        <div className="min-h-screen bg-[#FBF8F1] pb-16">
            <DashboardHeader
                user={auth.user}
                roleLabel="Akun Sekolah"
                subtitle={schoolInfo?.name || 'Dashboard Sekolah'}
                onLogout={onLogout}
                onUserUpdated={onUserUpdated}
                onGoHome={onGoHome}
                onNotify={onNotify}
            />

            <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 space-y-6">
                <div className="lp-sheet rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#16263E]">
                            {schoolInfo?.name}
                        </h1>
                        <p className="text-sm text-[#43546D] mt-0.5">
                            Pantau aktivitas pembelajaran Bahasa Inggris lintas guru dan kelas.
                        </p>
                    </div>
                    <span
                        className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold text-white ${
                            schoolInfo?.is_active ? 'bg-[#157A58]' : 'bg-[#D84A2A]'
                        }`}
                    >
                        {schoolInfo?.is_active
                            ? `Langganan Aktif s/d ${schoolInfo.subscription_until || 'Selamanya'}`
                            : 'Langganan Belum Aktif'}
                    </span>
                </div>

                {data && (
                    <>
                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3.5">
                            {[
                                ['Guru', data.stats.teachers, 'text-[#16263E]'],
                                ['Kelas', data.stats.classrooms, 'text-[#16263E]'],
                                ['Siswa', data.stats.students, 'text-[#16263E]'],
                                ['Total Sesi', data.stats.sessions, 'text-[#D84A2A]'],
                                ['Sesi Bulan Ini', data.stats.sessions_this_month ?? 0, 'text-[#2563EB]'],
                                [
                                    'Ketepatan',
                                    data.stats.accuracy !== null ? `${data.stats.accuracy}%` : '-',
                                    'text-[#157A58]',
                                ],
                            ].map(([label, val, color]) => (
                                <div key={label} className="lp-sheet rounded-2xl p-4">
                                    <div className={`font-display text-2xl font-bold tabular-nums ${color}`}>{val}</div>
                                    <div className="text-xs font-bold text-[#43546D]">{label}</div>
                                </div>
                            ))}
                        </div>

                        {Array.isArray(data.seven_days) && data.seven_days.length > 0 && (
                            <div className="lp-sheet rounded-2xl p-5">
                                <div className="flex items-center justify-between gap-2 mb-4">
                                    <div>
                                        <h2 className="font-display text-base sm:text-lg font-bold text-[#16263E]">
                                            Aktivitas Sesi Belajar 7 Hari Terakhir
                                        </h2>
                                        <p className="text-xs text-[#43546D]">
                                            Jumlah sesi permainan & latihan Bahasa Inggris yang tercatat di sekolah ini
                                        </p>
                                    </div>
                                </div>
                                {(() => {
                                    const maxVal = Math.max(1, ...data.seven_days.map((d) => d.sessions || 0));
                                    return (
                                        <div className="grid grid-cols-7 gap-2.5 items-end h-28 pt-4">
                                            {data.seven_days.map((d) => {
                                                const pct = Math.max(10, Math.round(((d.sessions || 0) / maxVal) * 100));
                                                return (
                                                    <div
                                                        key={d.date}
                                                        className="flex flex-col items-center justify-end h-full gap-1.5"
                                                    >
                                                        <span className="text-[11px] font-extrabold text-[#16263E] tabular-nums">
                                                            {d.sessions}
                                                        </span>
                                                        <div className="w-full max-w-[42px] bg-[#EFE9DA] rounded-xl h-16 flex items-end p-0.5">
                                                            <div
                                                                className={`w-full rounded-lg transition-all ${
                                                                    d.sessions > 0 ? 'bg-[#EE724D]' : 'bg-[#D8D0BE]'
                                                                }`}
                                                                style={{ height: `${pct}%` }}
                                                            />
                                                        </div>
                                                        <span className="text-[10px] font-bold text-[#64748B] tabular-nums">
                                                            {d.label}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    );
                                })()}
                            </div>
                        )}
                    </>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                        {[
                            ['teachers', 'Guru Pengajar'],
                            ['classrooms', 'Pemantauan Kelas'],
                            ['recap', 'Rekap Sekolah'],
                        ].map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setTab(id)}
                                className={`px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer ${
                                    tab === id
                                        ? 'bg-[#16263E] text-white'
                                        : 'bg-white border border-[#D5CBB6] text-[#16263E]'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    {tab === 'teachers' && schoolInfo?.is_active && (
                        <button
                            type="button"
                            onClick={() => setAddOpen((v) => !v)}
                            className="lp-btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
                        >
                            <IconPlus className="w-4 h-4" />
                            <span>Tambah Guru</span>
                        </button>
                    )}
                </div>

                {addOpen && tab === 'teachers' && (
                    <form onSubmit={handleAddTeacher} className="lp-sheet rounded-2xl p-5 space-y-4 lp-pop">
                        <h2 className="font-display text-xl font-bold text-[#16263E]">
                            Buat Akun Guru & Kelas Awal
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <input
                                type="text"
                                required
                                placeholder="Nama Guru (mis. Mr. Dimas Saputra)"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                            />
                            <input
                                type="email"
                                required
                                placeholder="Email Login Guru"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                            />
                            <input
                                type="password"
                                required
                                minLength={8}
                                placeholder="Kata Sandi Awal (min. 8 karakter)"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                            />
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="Nama Kelas Awal (opsional)"
                                    value={classroomName}
                                    onChange={(e) => setClassroomName(e.target.value)}
                                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-semibold"
                                />
                                <select
                                    value={grade}
                                    onChange={(e) => setGrade(Number(e.target.value))}
                                    className="px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#D5CBB6] text-sm font-bold"
                                >
                                    {[1, 2, 3, 4, 5, 6].map((g) => (
                                        <option key={g} value={g}>
                                            Kelas {g}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setAddOpen(false)}
                                className="lp-tile px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={busy}
                                className="lp-btn-ink px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
                            >
                                Simpan Guru
                            </button>
                        </div>
                    </form>
                )}

                {tab === 'teachers' && (
                    <div className="space-y-3">
                        {(data?.teachers || []).map((t) => (
                            <div
                                key={t.id}
                                className="lp-sheet rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
                            >
                                <div>
                                    <h3 className="font-display text-lg font-bold text-[#16263E]">{t.name}</h3>
                                    <p className="text-xs font-semibold text-[#43546D]">
                                        {t.email} ·{' '}
                                        <span className="tabular-nums">
                                            {t.classrooms_count} Kelas · {t.students_count} Siswa · {t.units_count} Topik ·{' '}
                                            {t.sessions_count} Sesi Main
                                        </span>
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            try {
                                                const res = await apiSchoolResetTeacherPassword(t.id);
                                                setTempInfo({
                                                    title: `Sandi Baru Guru — ${t.name}`,
                                                    name: res.name,
                                                    email: res.email,
                                                    temporary_password: res.temporary_password,
                                                });
                                            } catch (err) {
                                                onNotify?.(err.message);
                                            }
                                        }}
                                        className="lp-tile inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                                    >
                                        <IconKey className="w-3.5 h-3.5" />
                                        <span>Reset Sandi</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            try {
                                                await apiSchoolDeleteTeacher(t.id);
                                                onNotify?.('Akun guru dihapus.');
                                                await loadOverview();
                                            } catch (err) {
                                                onNotify?.(err.message);
                                            }
                                        }}
                                        className="p-2 rounded-xl bg-[#FCE7E1] text-[#D84A2A] cursor-pointer"
                                        title="Hapus guru"
                                    >
                                        <IconTrash className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {tab === 'classrooms' && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-1.5">
                                {[0, 1, 2, 3, 4, 5, 6].map((g) => (
                                    <button
                                        key={g}
                                        type="button"
                                        onClick={() => setClassGradeFilter(g)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer ${
                                            classGradeFilter === g
                                                ? 'bg-[#EE724D] text-white border-[#EE724D]'
                                                : 'bg-white text-[#16263E] border-[#D5CBB6]'
                                        }`}
                                    >
                                        {g === 0 ? 'Semua Tingkat' : `Kelas ${g}`}
                                    </button>
                                ))}
                            </div>
                            <input
                                type="search"
                                placeholder="Cari kelas atau guru..."
                                value={classSearch}
                                onChange={(e) => setClassSearch(e.target.value)}
                                className="w-full sm:w-60 px-3.5 py-2 rounded-xl bg-white border border-[#D5CBB6] text-xs font-bold"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {(data?.classrooms || [])
                                .filter((c) => (classGradeFilter === 0 ? true : Number(c.grade) === classGradeFilter))
                                .filter((c) =>
                                    !classSearch.trim()
                                        ? true
                                        : `${c.name} ${c.teacher_name || ''} ${c.class_code}`
                                              .toLowerCase()
                                              .includes(classSearch.trim().toLowerCase())
                                )
                                .map((c) => (
                                    <div key={c.id} className="lp-sheet rounded-2xl p-5 space-y-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <h3 className="font-display text-xl font-bold text-[#16263E]">
                                                    {c.name}
                                                </h3>
                                                <p className="text-xs font-semibold text-[#43546D]">
                                                    Pengampu: {c.teacher_name} · Kode Kelas:{' '}
                                                    <strong className="text-[#16263E] tabular-nums">
                                                        {c.class_code}
                                                    </strong>
                                                </p>
                                            </div>
                                            {c.grade && (
                                                <span className="px-2.5 py-1 rounded-full bg-[#EEF3EC] text-xs font-extrabold text-[#16263E] tabular-nums">
                                                    Kelas {c.grade}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4 text-xs font-extrabold text-[#43546D] tabular-nums">
                                            <span>{c.students_count} Siswa</span>
                                            <span>·</span>
                                            <span>{c.sessions_count} Sesi</span>
                                            <span>·</span>
                                            <span className="text-[#157A58]">
                                                Ketepatan: {c.accuracy !== null ? `${c.accuracy}%` : '-'}
                                            </span>
                                        </div>
                                        {c.students?.length > 0 && (
                                            <div className="pt-2 border-t border-[#EFE8D8] flex flex-wrap gap-1.5">
                                                {c.students.map((s) => (
                                                    <span
                                                        key={s.id}
                                                        className="px-2.5 py-1 rounded-lg bg-[#FBF8F1] border border-[#E3DAC6] text-xs font-bold text-[#16263E]"
                                                    >
                                                        {s.roll_number ? `${s.roll_number}. ` : ''}
                                                        {s.name}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                        </div>
                    </div>
                )}

                {tab === 'recap' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lp-pop">
                        <div className="lp-sheet rounded-2xl p-5 space-y-3">
                            <h2 className="font-display text-lg font-bold text-[#16263E]">Rekap Keaktifan per Guru</h2>
                            {(data?.teachers || []).map((t) => (
                                <div
                                    key={t.id}
                                    className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex items-center justify-between gap-3"
                                >
                                    <div>
                                        <div className="font-display font-bold text-base text-[#16263E]">{t.name}</div>
                                        <div className="text-xs text-[#43546D] tabular-nums">
                                            {t.classrooms_count} Kelas · {t.students_count} Siswa · {t.units_count} Topik
                                        </div>
                                    </div>
                                    <span className="px-3 py-1 rounded-full bg-[#16263E] text-white text-xs font-extrabold tabular-nums">
                                        {t.sessions_count} Sesi
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="lp-sheet rounded-2xl p-5 space-y-3">
                            <h2 className="font-display text-lg font-bold text-[#16263E]">Rekap Ketepatan per Kelas</h2>
                            {(data?.classrooms || []).map((c) => (
                                <div
                                    key={c.id}
                                    className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex items-center justify-between gap-3"
                                >
                                    <div>
                                        <div className="font-display font-bold text-base text-[#16263E]">{c.name}</div>
                                        <div className="text-xs text-[#43546D] tabular-nums">
                                            {c.teacher_name} · {c.sessions_count} Sesi
                                        </div>
                                    </div>
                                    <span className="px-3 py-1 rounded-full bg-[#157A58] text-white text-xs font-extrabold tabular-nums">
                                        {c.accuracy !== null ? `${c.accuracy}%` : 'Belum main'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>

            <TempCredentialModal info={tempInfo} onClose={() => setTempInfo(null)} onNotify={onNotify} />
        </div>
    );
}

export function ParentDashboard({ auth, onLogout, onUserUpdated, onGoHome, onNotify }) {
    const [data, setData] = useState(null);
    const [selectedSession, setSelectedSession] = useState(null);

    useEffect(() => {
        apiParentSummary()
            .then(setData)
            .catch((err) => onNotify?.(err.message));
    }, []);

    return (
        <div className="min-h-screen bg-[#FBF8F1] pb-16">
            <DashboardHeader
                user={auth.user}
                roleLabel="Wali Murid"
                subtitle={
                    data
                        ? `${data.student.name} · ${data.student.classroom_name || ''}`
                        : 'Laporan Belajar Bahasa Inggris Anak'
                }
                onLogout={onLogout}
                onUserUpdated={onUserUpdated}
                onGoHome={onGoHome}
                onNotify={onNotify}
            />

            <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-7 space-y-6">
                {!data ? (
                    <div className="lp-sheet rounded-2xl p-6 text-sm font-bold text-[#43546D]">
                        Memuat perkembangan belajar anak...
                    </div>
                ) : (
                    <>
                        <div className="lp-sheet rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#16263E]">
                                    Perkembangan Belajar {data.student.name}
                                </h1>
                                <p className="text-sm text-[#43546D] mt-0.5">
                                    {data.student.classroom_name} · Guru: {data.student.teacher_name || '-'}
                                </p>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-extrabold text-[#157A58] bg-[#E6F4EE] px-3.5 py-2 rounded-xl">
                                <IconUsers className="w-4 h-4" />
                                <span className="tabular-nums">
                                    {data.stats.rank
                                        ? `Peringkat #${data.stats.rank} dari ${data.stats.classmates_count} siswa`
                                        : `${data.stats.classmates_count} siswa sekelas`}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                            <div className="lp-sheet rounded-2xl p-4">
                                <div className="font-display text-2xl font-bold text-[#16263E] tabular-nums">
                                    {data.stats.sessions_count}
                                </div>
                                <div className="text-xs font-bold text-[#43546D]">Total Sesi Main</div>
                            </div>
                            <div className="lp-sheet rounded-2xl p-4">
                                <div className="font-display text-2xl font-bold text-[#157A58] tabular-nums">
                                    {data.stats.accuracy}%
                                </div>
                                <div className="text-xs font-bold text-[#43546D]">Ketepatan Jawaban</div>
                            </div>
                            <div className="lp-sheet rounded-2xl p-4">
                                <div className="font-display text-2xl font-bold text-[#D84A2A] tabular-nums">
                                    {data.stats.correct_count}/{data.stats.total_questions}
                                </div>
                                <div className="text-xs font-bold text-[#43546D]">Soal Dijawab Benar</div>
                            </div>
                            <div className="lp-sheet rounded-2xl p-4">
                                <div className="font-display text-2xl font-bold text-[#2563EB] tabular-nums">
                                    {data.attendance ? data.attendance.hadir : 0} Hari
                                </div>
                                <div className="text-xs font-bold text-[#43546D]">
                                    Hadir Kelas
                                    {data.attendance &&
                                        (data.attendance.izin + data.attendance.sakit > 0
                                            ? ` (${data.attendance.izin}I/${data.attendance.sakit}S)`
                                            : '')}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="lp-sheet rounded-2xl p-5">
                                <h2 className="font-display text-xl font-bold text-[#16263E] mb-3">
                                    Penguasaan per Topik
                                </h2>
                                {data.per_unit.length === 0 ? (
                                    <p className="text-sm text-[#43546D]">Belum ada sesi bermain yang tercatat.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {data.per_unit.map((u, idx) => (
                                            <div
                                                key={idx}
                                                className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex items-center justify-between gap-3"
                                            >
                                                <div>
                                                    <div className="font-display font-bold text-base text-[#16263E]">
                                                        {u.unit_title}
                                                    </div>
                                                    <div className="text-xs text-[#43546D] tabular-nums">
                                                        {u.sessions_count} sesi · Benar {u.correct_count}/{u.total_questions}
                                                    </div>
                                                </div>
                                                <span className="px-3 py-1 rounded-full bg-[#157A58] text-white text-xs font-extrabold tabular-nums">
                                                    {u.accuracy}%
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="lp-sheet rounded-2xl p-5">
                                <h2 className="font-display text-xl font-bold text-[#16263E] mb-3">
                                    Riwayat Sesi Terbaru
                                </h2>
                                {data.recent_sessions.length === 0 ? (
                                    <p className="text-sm text-[#43546D]">Belum ada riwayat sesi.</p>
                                ) : (
                                    <div className="space-y-2.5">
                                        {data.recent_sessions.map((s) => (
                                            <button
                                                key={s.id}
                                                type="button"
                                                onClick={() => setSelectedSession(s)}
                                                className="w-full text-left p-3.5 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] hover:border-[#16263E] transition cursor-pointer flex items-center justify-between gap-3"
                                            >
                                                <div>
                                                    <div className="font-bold text-sm text-[#16263E]">{s.unit_title}</div>
                                                    <div className="text-xs text-[#43546D]">
                                                        {s.game_type === 'vocab'
                                                            ? 'Tebak Kosakata'
                                                            : s.game_type === 'sentence'
                                                              ? 'Susun Kalimat'
                                                              : s.game_type === 'duel'
                                                                ? 'Duel Kosakata'
                                                                : s.game_type === 'interactive'
                                                                  ? 'Kartu Suara & Latihan'
                                                                  : 'Latihan Lengkap'}{' '}
                                                        · {s.played_at}
                                                    </div>
                                                </div>
                                                <span className="text-xs font-extrabold text-[#16263E] tabular-nums">
                                                    {s.correct_count}/{s.total_questions} ({s.accuracy}%) →
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {selectedSession && (
                            <div className="lp-sheet rounded-2xl p-5 lp-pop">
                                <div className="flex items-center justify-between gap-3 mb-3">
                                    <div>
                                        <h3 className="font-display text-xl font-bold text-[#16263E]">
                                            Rincian Jawaban: {selectedSession.unit_title}
                                        </h3>
                                        <p className="text-xs text-[#43546D]">
                                            Ketuk ikon speaker untuk mendengarkan kata/kalimat bersama anak di rumah.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedSession(null)}
                                        className="p-2 rounded-xl bg-[#F5EFE0] cursor-pointer"
                                    >
                                        <IconClose className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="space-y-2">
                                    {(selectedSession.details || []).map((d, idx) => (
                                        <div
                                            key={idx}
                                            className="p-3 rounded-xl bg-[#FBF8F1] border border-[#E3DAC6] flex items-center justify-between gap-3"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`px-2 py-0.5 rounded text-xs font-extrabold text-white ${
                                                            d.ok ? 'bg-[#157A58]' : 'bg-[#D84A2A]'
                                                        }`}
                                                    >
                                                        {d.ok ? 'Benar' : 'Salah'}
                                                    </span>
                                                    <span className="font-display font-bold text-base text-[#16263E]">
                                                        {d.en}
                                                    </span>
                                                </div>
                                                {d.id_text && (
                                                    <p className="text-xs text-[#43546D] mt-0.5">{d.id_text}</p>
                                                )}
                                            </div>
                                            {isSpeechSupported() && (
                                                <button
                                                    type="button"
                                                    onClick={() => speakEnglish(d.en, { force: true })}
                                                    className="lp-tile p-2 rounded-xl cursor-pointer"
                                                >
                                                    <IconSpeaker className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
