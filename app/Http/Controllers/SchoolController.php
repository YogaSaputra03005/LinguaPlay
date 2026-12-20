<?php

namespace App\Http\Controllers;

use App\Models\Classroom;
use App\Models\GameSession;
use App\Models\Question;
use App\Models\School;
use App\Models\Student;
use App\Models\Unit;
use App\Models\UnitMaterial;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class SchoolController extends Controller
{
    private function currentSchool(Request $request): ?School
    {
        $user = $request->user();
        if (! $user || $user->role !== 'school' || ! $user->school_id) {
            return null;
        }

        return School::find($user->school_id);
    }

    private function generateUniqueClassCode(): string
    {
        do {
            $code = (string) random_int(1000, 9999);
        } while (Classroom::where('class_code', $code)->exists());

        return $code;
    }

    private function generateTempPassword(): string
    {
        $alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
        $password = '';
        for ($i = 0; $i < 10; $i++) {
            $password .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }

        return $password;
    }

    public function overview(Request $request): JsonResponse
    {
        $school = $this->currentSchool($request);
        if (! $school) {
            return response()->json(['message' => 'Akses khusus Akun Sekolah.'], 403);
        }

        $teachers = User::where('school_id', $school->id)
            ->where('role', 'teacher')
            ->orderBy('name')
            ->get();

        $teacherIds = $teachers->pluck('id');
        $classrooms = Classroom::whereIn('teacher_id', $teacherIds)
            ->orderByRaw('grade IS NULL, grade')
            ->orderBy('name')
            ->get();

        $classroomIds = $classrooms->pluck('id');
        $studentsByClass = Student::whereIn('classroom_id', $classroomIds)
            ->orderByRaw('roll_number IS NULL, roll_number')
            ->orderBy('name')
            ->get(['id', 'classroom_id', 'name', 'roll_number'])
            ->groupBy('classroom_id');

        $totalCorrect = (int) GameSession::whereIn('classroom_id', $classroomIds)->sum('correct_count');
        $totalQuestions = (int) GameSession::whereIn('classroom_id', $classroomIds)->sum('total_questions');

        $perTeacher = $teachers->map(function (User $teacher) use ($classrooms) {
            $tClasses = $classrooms->where('teacher_id', $teacher->id)->values();
            $tClassIds = $tClasses->pluck('id');

            return [
                'id' => $teacher->id,
                'name' => $teacher->name,
                'email' => $teacher->email,
                'classrooms' => $tClasses,
                'classrooms_count' => $tClassIds->count(),
                'students_count' => Student::whereIn('classroom_id', $tClassIds)->count(),
                'units_count' => Unit::where('owner_id', $teacher->id)->count(),
                'sessions_count' => GameSession::whereIn('classroom_id', $tClassIds)->count(),
            ];
        })->values();

        $teachersById = $teachers->keyBy('id');

        $perClassroom = $classrooms->map(function (Classroom $classroom) use ($teachersById, $studentsByClass) {
            $teacher = $teachersById->get($classroom->teacher_id);
            $students = $studentsByClass->get($classroom->id, collect());
            $cCorrect = (int) GameSession::where('classroom_id', $classroom->id)->sum('correct_count');
            $cTotal = (int) GameSession::where('classroom_id', $classroom->id)->sum('total_questions');

            return [
                'id' => $classroom->id,
                'name' => $classroom->name,
                'grade' => $classroom->grade,
                'class_code' => $classroom->class_code,
                'is_active' => $classroom->is_active,
                'teacher_name' => $teacher?->name,
                'students_count' => $students->count(),
                'sessions_count' => GameSession::where('classroom_id', $classroom->id)->count(),
                'accuracy' => $cTotal > 0 ? (int) round(($cCorrect / $cTotal) * 100) : null,
                'students' => $students->values(),
            ];
        })->values();

        $sevenDays = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = now()->subDays($i)->toDateString();
            $sevenDays[] = [
                'date' => $date,
                'label' => now()->subDays($i)->format('d M'),
                'sessions' => GameSession::whereIn('classroom_id', $classroomIds)
                    ->whereDate('created_at', $date)
                    ->count(),
            ];
        }

        return response()->json([
            'school' => [
                'id' => $school->id,
                'name' => $school->name,
                'subscription_status' => $school->subscription_status,
                'subscription_until' => $school->subscription_until?->format('Y-m-d'),
                'is_active' => $school->hasActiveSubscription(),
            ],
            'stats' => [
                'teachers' => $teacherIds->count(),
                'classrooms' => $classroomIds->count(),
                'students' => Student::whereIn('classroom_id', $classroomIds)->count(),
                'units' => Unit::whereIn('owner_id', $teacherIds)->count(),
                'sessions' => GameSession::whereIn('classroom_id', $classroomIds)->count(),
                'sessions_this_month' => GameSession::whereIn('classroom_id', $classroomIds)
                    ->where('created_at', '>=', now()->startOfMonth())
                    ->count(),
                'accuracy' => $totalQuestions > 0 ? (int) round(($totalCorrect / $totalQuestions) * 100) : null,
            ],
            'seven_days' => $sevenDays,
            'teachers' => $perTeacher,
            'classrooms' => $perClassroom,
        ]);
    }

    public function teachersStore(Request $request): JsonResponse
    {
        $school = $this->currentSchool($request);
        if (! $school) {
            return response()->json(['message' => 'Akses khusus Akun Sekolah.'], 403);
        }

        if (! $school->hasActiveSubscription()) {
            return response()->json(['message' => 'Langganan sekolah belum aktif.'], 403);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:120', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:72'],
            'classroom_name' => ['nullable', 'string', 'max:100'],
            'grade' => ['nullable', 'integer', 'min:1', 'max:6'],
        ]);

        $result = DB::transaction(function () use ($school, $data) {
            $teacher = User::create([
                'name' => trim($data['name']),
                'email' => strtolower(trim($data['email'])),
                'password' => Hash::make($data['password']),
                'role' => 'teacher',
                'school_id' => $school->id,
            ]);

            $grade = $data['grade'] ?? 4;

            $classroom = Classroom::create([
                'teacher_id' => $teacher->id,
                'name' => ! empty($data['classroom_name']) ? trim($data['classroom_name']) : "Kelas {$grade} English",
                'grade' => $grade,
                'class_code' => $this->generateUniqueClassCode(),
                'is_active' => true,
            ]);

            $templates = Unit::whereNull('owner_id')
                ->where('grade', $grade)
                ->with(['questions', 'materials'])
                ->get();

            foreach ($templates as $source) {
                $copy = Unit::create([
                    'owner_id' => $teacher->id,
                    'classroom_id' => null,
                    'grade' => $source->grade,
                    'semester' => $source->semester ?? 1,
                    'level' => $source->level ?? 'basic',
                    'title' => $source->title,
                    'subtitle' => $source->subtitle,
                    'theme_color' => $source->theme_color,
                    'icon_key' => $source->icon_key,
                    'video_url' => $source->video_url,
                    'summary_notes' => $source->summary_notes,
                    'sort_order' => $source->sort_order,
                    'is_locked' => false,
                ]);

                foreach ($source->questions as $q) {
                    Question::create([
                        'unit_id' => $copy->id,
                        'game_type' => $q->game_type,
                        'prompt_id' => $q->prompt_id,
                        'english_text' => $q->english_text,
                        'phonetic_hint' => $q->phonetic_hint,
                        'options' => $q->options,
                        'illustration_key' => $q->illustration_key,
                        'sort_order' => $q->sort_order,
                    ]);
                }

                foreach ($source->materials as $m) {
                    UnitMaterial::create([
                        'unit_id' => $copy->id,
                        'title' => $m->title,
                        'material_type' => $m->material_type,
                        'content' => $m->content,
                        'file_url' => $m->file_url,
                        'sort_order' => $m->sort_order,
                    ]);
                }
            }

            return [
                'teacher' => $teacher->only(['id', 'name', 'email']),
                'classroom' => $classroom,
            ];
        });

        return response()->json($result, 201);
    }

    public function teachersResetPassword(Request $request, int $id): JsonResponse
    {
        $school = $this->currentSchool($request);
        if (! $school) {
            return response()->json(['message' => 'Akses khusus Akun Sekolah.'], 403);
        }

        $teacher = User::where('id', $id)
            ->where('role', 'teacher')
            ->where('school_id', $school->id)
            ->first();

        if (! $teacher) {
            return response()->json(['message' => 'Guru tidak ditemukan.'], 404);
        }

        $tempPassword = $this->generateTempPassword();
        $teacher->update([
            'password' => Hash::make($tempPassword),
        ]);

        return response()->json([
            'name' => $teacher->name,
            'email' => $teacher->email,
            'temporary_password' => $tempPassword,
        ]);
    }

    public function teachersDestroy(Request $request, int $id): JsonResponse
    {
        $school = $this->currentSchool($request);
        if (! $school) {
            return response()->json(['message' => 'Akses khusus Akun Sekolah.'], 403);
        }

        $teacher = User::where('id', $id)
            ->where('role', 'teacher')
            ->where('school_id', $school->id)
            ->first();

        if (! $teacher) {
            return response()->json(['message' => 'Guru tidak ditemukan.'], 404);
        }

        DB::transaction(function () use ($teacher) {
            $classroomIds = Classroom::where('teacher_id', $teacher->id)->pluck('id');
            $studentIds = Student::whereIn('classroom_id', $classroomIds)->pluck('id');
            User::where('role', 'parent')->whereIn('student_id', $studentIds)->delete();
            Unit::where('owner_id', $teacher->id)->delete();
            $teacher->delete();
        });

        return response()->json(['message' => 'Akun guru berhasil dihapus.']);
    }
}
