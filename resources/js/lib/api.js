let currentCsrfToken =
    typeof document !== 'undefined'
        ? document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        : '';

export function setCsrfToken(token) {
    if (token) {
        currentCsrfToken = token;
        const meta = typeof document !== 'undefined' ? document.querySelector('meta[name="csrf-token"]') : null;
        if (meta) {
            meta.setAttribute('content', token);
        }
    }
}

export class ApiError extends Error {
    constructor(message, status, payload = {}) {
        super(message);
        this.status = status;
        this.payload = payload;
    }
}

async function request(path, { method = 'GET', body = null } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);

    let response;
    try {
        response = await fetch(`/api${path}`, {
            method,
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                ...(body ? { 'Content-Type': 'application/json' } : {}),
                ...(currentCsrfToken ? { 'X-CSRF-TOKEN': currentCsrfToken } : {}),
            },
            ...(body ? { body: JSON.stringify(body) } : {}),
            signal: controller.signal,
        });
    } catch {
        throw new ApiError('Tidak dapat terhubung ke server LinguaPlay.', 0);
    } finally {
        clearTimeout(timer);
    }

    let data = {};
    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (data && data.csrf_token) {
        setCsrfToken(data.csrf_token);
    }

    if (!response.ok) {
        let message = data.message || 'Terjadi kesalahan pada server.';
        if (data.errors) {
            const firstField = Object.values(data.errors)[0];
            if (Array.isArray(firstField) && firstField[0]) {
                message = firstField[0];
            }
        }
        throw new ApiError(message, response.status, data);
    }

    return data;
}

const TEMPLATE_CACHE_KEY = 'linguaplay-template-bank-v1';

export async function fetchTemplateBank() {
    try {
        const res = await request('/template/bank');
        if (res && Array.isArray(res.units)) {
            try {
                localStorage.setItem(TEMPLATE_CACHE_KEY, JSON.stringify(res.units));
            } catch {
                // ignore storage quota errors
            }
            return res.units;
        }
    } catch {
        try {
            const cached = localStorage.getItem(TEMPLATE_CACHE_KEY);
            if (cached) {
                return JSON.parse(cached);
            }
        } catch {
            // ignore parse errors
        }
    }
    return [];
}

export const apiMe = () => request('/me');
export const apiLogin = (email, password) => request('/login', { method: 'POST', body: { email, password } });
export const apiLogout = () => request('/logout', { method: 'POST' });
export const apiUpdateProfile = (name) => request('/account/profile', { method: 'POST', body: { name } });
export const apiUpdatePassword = (body) => request('/account/password', { method: 'POST', body });

export const apiCheckClassroom = (code) => request(`/classrooms/${encodeURIComponent(code)}`);
export const apiStoreSession = (body) => request('/sessions', { method: 'POST', body });

export const apiAdminSchools = () => request('/admin/schools');
export const apiAdminCreateSchool = (body) => request('/admin/schools', { method: 'POST', body });
export const apiAdminUpdateSchool = (id, body) => request(`/admin/schools/${id}`, { method: 'PUT', body });
export const apiAdminResetSchoolPassword = (id) => request(`/admin/schools/${id}/reset-password`, { method: 'POST' });
export const apiAdminDeleteSchool = (id) => request(`/admin/schools/${id}`, { method: 'DELETE' });

export const apiSchoolOverview = () => request('/school/overview');
export const apiSchoolCreateTeacher = (body) => request('/school/teachers', { method: 'POST', body });
export const apiSchoolResetTeacherPassword = (id) => request(`/school/teachers/${id}/reset-password`, { method: 'POST' });
export const apiSchoolDeleteTeacher = (id) => request(`/school/teachers/${id}`, { method: 'DELETE' });

export const apiTeacherDashboard = () => request('/teacher/dashboard');
export const apiTeacherCreateClassroom = (body) => request('/teacher/classrooms', { method: 'POST', body });
export const apiTeacherUpdateClassroom = (id, body) => request(`/teacher/classrooms/${id}`, { method: 'PUT', body });
export const apiTeacherRegenerateCode = (id) => request(`/teacher/classrooms/${id}/regenerate-code`, { method: 'POST' });
export const apiTeacherPromoteClassroom = (id) => request(`/teacher/classrooms/${id}/promote`, { method: 'POST' });
export const apiTeacherDeleteClassroom = (id) => request(`/teacher/classrooms/${id}`, { method: 'DELETE' });

export const apiTeacherCopyTemplate = (grade = null) =>
    request('/teacher/units/copy-template', { method: 'POST', body: { grade } });
export const apiTeacherSchoolUnits = () => request('/teacher/school-units');
export const apiTeacherCopySchoolUnit = (id) => request(`/teacher/school-units/${id}/copy`, { method: 'POST' });
export const apiTeacherCreateUnit = (body) => request('/teacher/units', { method: 'POST', body });
export const apiTeacherUpdateUnit = (id, body) => request(`/teacher/units/${id}`, { method: 'PUT', body });
export const apiTeacherDuplicateUnit = (id) => request(`/teacher/units/${id}/duplicate`, { method: 'POST' });
export const apiTeacherDeleteUnit = (id) => request(`/teacher/units/${id}`, { method: 'DELETE' });

export const apiTeacherCreateMaterial = (unitId, body) =>
    request(`/teacher/units/${unitId}/materials`, { method: 'POST', body });
export const apiTeacherDeleteMaterial = (id) => request(`/teacher/materials/${id}`, { method: 'DELETE' });

export const apiTeacherCreateQuestion = (unitId, body) =>
    request(`/teacher/units/${unitId}/questions`, { method: 'POST', body });
export const apiTeacherUpdateQuestion = (id, body) =>
    request(`/teacher/questions/${id}`, { method: 'PUT', body });
export const apiTeacherDeleteQuestion = (id) => request(`/teacher/questions/${id}`, { method: 'DELETE' });

export const apiTeacherStudents = (classroomId) => request(`/teacher/classrooms/${classroomId}/students`);
export const apiTeacherAddStudents = (classroomId, namesText) =>
    request(`/teacher/classrooms/${classroomId}/students`, { method: 'POST', body: { names_text: namesText } });
export const apiTeacherReorderStudentsRoll = (classroomId) =>
    request(`/teacher/classrooms/${classroomId}/students/reorder-roll`, { method: 'POST' });
export const apiTeacherUpdateStudent = (id, body) => request(`/teacher/students/${id}`, { method: 'PUT', body });
export const apiTeacherDeleteStudent = (id) => request(`/teacher/students/${id}`, { method: 'DELETE' });

export const apiTeacherCreateParent = (studentId, body) =>
    request(`/teacher/students/${studentId}/parent`, { method: 'POST', body });
export const apiTeacherBulkParents = (classroomId) =>
    request(`/teacher/classrooms/${classroomId}/parents-bulk`, { method: 'POST' });
export const apiTeacherResetParentPassword = (studentId) =>
    request(`/teacher/students/${studentId}/parent/reset-password`, { method: 'POST' });
export const apiTeacherDeleteParent = (studentId) =>
    request(`/teacher/students/${studentId}/parent`, { method: 'DELETE' });

export const apiTeacherReassignSession = (id, studentId) =>
    request(`/teacher/sessions/${id}/reassign`, { method: 'PUT', body: { student_id: studentId } });
export const apiTeacherDeleteSession = (id) => request(`/teacher/sessions/${id}`, { method: 'DELETE' });

export const apiTeacherAttendances = (classroomId, date = '', month = '') => {
    const params = new URLSearchParams();
    if (date) {
        params.set('date', date);
    }
    if (month) {
        params.set('month', month);
    }
    const qs = params.toString();
    return request(`/teacher/classrooms/${classroomId}/attendances${qs ? `?${qs}` : ''}`);
};
export const apiTeacherSaveAttendances = (classroomId, body) =>
    request(`/teacher/classrooms/${classroomId}/attendances`, { method: 'POST', body });

export const apiTeacherBackupExport = () => request('/teacher/backup');
export const apiTeacherBackupRestore = (body) => request('/teacher/backup/restore', { method: 'POST', body });

export const apiParentSummary = () => request('/parent/summary');
