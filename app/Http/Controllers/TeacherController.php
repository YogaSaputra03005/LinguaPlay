<?php

namespace App\Http\Controllers;

use App\Models\Classroom;
use App\Models\GameSession;
use App\Models\Question;
use App\Models\School;
use App\Models\Student;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class TeacherController extends Controller
{
    /**
     * Gate every teacher endpoint on role === teacher and active school subscription.
     */
    private function authorizeTeacher(Request $request): ?JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->role !== 'teacher') {
            return response()->json(['message' => 'Akses khusus Akun Guru.'], 403);
        }

        $school = $user->school_id ? School::find($user->school_id) : null;
        if (! $school || ! $school->hasActiveSubscription()) {
            return response()->json([
                'message' => 'Langganan sekolah Anda belum aktif atau telah berakhir.',
                'subscription_locked' => true,
            ], 403);
        }

        return null;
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

    private function ownedClassroom(Request $request, int $id): ?Classroom
    {
        return Classroom::where('id', $id)
            ->where('teacher_id', $request->user()->id)
            ->first();
    }

    private function ownedUnit(Request $request, int $id): ?Unit
    {
        return Unit::where('id', $id)
            ->where('owner_id', $request->user()->id)
            ->first();
    }

    public function dashboard(Request $request): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        /** @var User $teacher */
        $teacher = $request->user();

        $classrooms = Classroom::where('teacher_id', $teacher->id)
            ->orderBy('id')
            ->get();

        $classroomIds = $classrooms->pluck('id');

        $studentCounts = Student::whereIn('classroom_id', $classroomIds)
            ->selectRaw('classroom_id, COUNT(*) as total')
            ->groupBy('classroom_id')
            ->pluck('total', 'classroom_id');

        $sessionCounts = GameSession::whereIn('classroom_id', $classroomIds)
            ->selectRaw('classroom_id, COUNT(*) as total')
            ->groupBy('classroom_id')
            ->pluck('total', 'classroom_id');

        $studentsByClassroom = Student::whereIn('classroom_id', $classroomIds)
            ->orderByRaw('roll_number IS NULL, roll_number')
            ->orderBy('name')
            ->get(['id', 'classroom_id', 'name', 'roll_number'])
            ->groupBy('classroom_id');

        $formattedClassrooms = $classrooms->map(fn (Classroom $c) => [
            'id' => $c->id,
            'name' => $c->name,
            'grade' => $c->grade,
            'class_code' => $c->class_code,
            'is_active' => $c->is_active,
            'students_count' => (int) ($studentCounts[$c->id] ?? 0),
            'sessions_count' => (int) ($sessionCounts[$c->id] ?? 0),
            'students' => ($studentsByClassroom[$c->id] ?? collect())->values(),
        ])->values();

        $units = Unit::where('owner_id', $teacher->id)
            ->with('questions')
            ->orderBy('grade')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (Unit $u) => [
                'id' => $u->id,
                'owner_id' => $u->owner_id,
                'classroom_id' => $u->classroom_id,
                'grade' => $u->grade,
                'title' => $u->title,
                'subtitle' => $u->subtitle,
                'theme_color' => $u->theme_color,
                'icon_key' => $u->icon_key,
                'sort_order' => $u->sort_order,
                'is_locked' => $u->is_locked,
                'vocab_count' => $u->questions->where('game_type', 'vocab')->count(),
                'sentence_count' => $u->questions->where('game_type', 'sentence')->count(),
                'questions' => $u->questions->values(),
            ])->values();

        $recentSessions = GameSession::with(['student:id,name', 'classroom:id,name'])
            ->whereIn('classroom_id', $classroomIds)
            ->orderByDesc('created_at')
            ->limit(25)
            ->get()
            ->map(fn (GameSession $s) => [
                'id' => $s->id,
                'classroom_id' => $s->classroom_id,
                'classroom_name' => $s->classroom?->name,
                'student_id' => $s->student_id,
                'student_name' => $s->student?->name ?? 'Sesi Kelas',
                'unit_title' => $s->unit_title,
                'game_type' => $s->game_type,
                'correct_count' => $s->correct_count,
                'total_questions' => $s->total_questions,
                'score_points' => $s->score_points,
                'accuracy' => $s->total_questions > 0
                    ? (int) round(($s->correct_count / $s->total_questions) * 100)
                    : 0,
                'played_at' => $s->created_at?->format('Y-m-d H:i'),
                'details' => $s->details ?? [],
            ])->values();

        $totalCorrect = (int) GameSession::whereIn('classroom_id', $classroomIds)->sum('correct_count');
        $totalQuestions = (int) GameSession::whereIn('classroom_id', $classroomIds)->sum('total_questions');

        return response()->json([
            'stats' => [
                'classrooms' => $classrooms->count(),
                'students' => Student::whereIn('classroom_id', $classroomIds)->count(),
                'units' => $units->count(),
                'sessions' => GameSession::whereIn('classroom_id', $classroomIds)->count(),
                'accuracy' => $totalQuestions > 0 ? (int) round(($totalCorrect / $totalQuestions) * 100) : null,
            ],
            'classrooms' => $formattedClassrooms,
            'units' => $units,
            'recent_sessions' => $recentSessions,
        ]);
    }

    public function classroomsStore(Request $request): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'grade' => ['nullable', 'integer', 'min:1', 'max:6'],
        ]);

        $classroom = Classroom::create([
            'teacher_id' => $request->user()->id,
            'name' => trim($data['name']),
            'grade' => $data['grade'] ?? null,
            'class_code' => $this->generateUniqueClassCode(),
            'is_active' => true,
        ]);

        return response()->json($classroom, 201);
    }

    public function classroomsUpdate(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $id);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'grade' => ['nullable', 'integer', 'min:1', 'max:6'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $classroom->update([
            'name' => isset($data['name']) ? trim($data['name']) : $classroom->name,
            'grade' => array_key_exists('grade', $data) ? $data['grade'] : $classroom->grade,
            'is_active' => isset($data['is_active']) ? (bool) $data['is_active'] : $classroom->is_active,
        ]);

        return response()->json($classroom->fresh());
    }

    public function classroomsRegenerateCode(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $id);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $classroom->update([
            'class_code' => $this->generateUniqueClassCode(),
        ]);

        return response()->json($classroom->fresh());
    }

    public function classroomsDestroy(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $id);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $studentIds = Student::where('classroom_id', $classroom->id)->pluck('id');
        User::where('role', 'parent')->whereIn('student_id', $studentIds)->delete();
        $classroom->delete();

        return response()->json(['message' => 'Kelas berhasil dihapus.']);
    }

    public function copyTemplate(Request $request): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $data = $request->validate([
            'grade' => ['nullable', 'integer', 'min:1', 'max:6'],
        ]);

        /** @var User $teacher */
        $teacher = $request->user();

        $templates = Unit::whereNull('owner_id')
            ->when(! empty($data['grade']), fn ($q) => $q->where('grade', $data['grade']))
            ->with('questions')
            ->orderBy('grade')
            ->orderBy('sort_order')
            ->get();

        $copiedCount = 0;

        DB::transaction(function () use ($templates, $teacher, &$copiedCount) {
            foreach ($templates as $source) {
                $exists = Unit::where('owner_id', $teacher->id)
                    ->where('grade', $source->grade)
                    ->where('title', $source->title)
                    ->exists();

                if ($exists) {
                    continue;
                }

                $copy = Unit::create([
                    'owner_id' => $teacher->id,
                    'classroom_id' => null,
                    'grade' => $source->grade,
                    'title' => $source->title,
                    'subtitle' => $source->subtitle,
                    'theme_color' => $source->theme_color,
                    'icon_key' => $source->icon_key,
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

                $copiedCount++;
            }
        });

        return response()->json([
            'message' => $copiedCount > 0
                ? "{$copiedCount} topik template Bahasa Inggris berhasil disalin."
                : 'Semua topik template terpilih sudah ada di bank soal Anda.',
            'copied_count' => $copiedCount,
        ]);
    }

    public function unitsStore(Request $request): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'subtitle' => ['nullable', 'string', 'max:160'],
            'grade' => ['required', 'integer', 'min:1', 'max:6'],
            'classroom_id' => ['nullable', 'integer'],
            'theme_color' => ['nullable', 'string', 'max:20'],
            'icon_key' => ['nullable', 'string', 'max:30'],
        ]);

        $classroomId = null;
        if (! empty($data['classroom_id'])) {
            $owned = $this->ownedClassroom($request, (int) $data['classroom_id']);
            $classroomId = $owned?->id;
        }

        $unit = Unit::create([
            'owner_id' => $request->user()->id,
            'classroom_id' => $classroomId,
            'grade' => (int) $data['grade'],
            'title' => trim($data['title']),
            'subtitle' => ! empty($data['subtitle']) ? trim($data['subtitle']) : null,
            'theme_color' => $data['theme_color'] ?? '#16263E',
            'icon_key' => $data['icon_key'] ?? 'book',
            'sort_order' => Unit::where('owner_id', $request->user()->id)->count() + 1,
            'is_locked' => false,
        ]);

        return response()->json($unit->load('questions'), 201);
    }

    public function unitsUpdate(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $unit = $this->ownedUnit($request, $id);
        if (! $unit) {
            return response()->json(['message' => 'Topik tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:120'],
            'subtitle' => ['nullable', 'string', 'max:160'],
            'grade' => ['sometimes', 'required', 'integer', 'min:1', 'max:6'],
            'classroom_id' => ['nullable', 'integer'],
            'is_locked' => ['sometimes', 'boolean'],
        ]);

        $classroomId = $unit->classroom_id;
        if (array_key_exists('classroom_id', $data)) {
            $classroomId = ! empty($data['classroom_id'])
                ? $this->ownedClassroom($request, (int) $data['classroom_id'])?->id
                : null;
        }

        $unit->update([
            'title' => isset($data['title']) ? trim($data['title']) : $unit->title,
            'subtitle' => array_key_exists('subtitle', $data)
                ? ($data['subtitle'] ? trim($data['subtitle']) : null)
                : $unit->subtitle,
            'grade' => isset($data['grade']) ? (int) $data['grade'] : $unit->grade,
            'classroom_id' => $classroomId,
            'is_locked' => isset($data['is_locked']) ? (bool) $data['is_locked'] : $unit->is_locked,
        ]);

        return response()->json($unit->fresh()->load('questions'));
    }

    public function unitsDestroy(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $unit = $this->ownedUnit($request, $id);
        if (! $unit) {
            return response()->json(['message' => 'Topik tidak ditemukan.'], 404);
        }

        $unit->delete();

        return response()->json(['message' => 'Topik beserta soalnya berhasil dihapus.']);
    }

    /**
     * Normalize options array so teacher-authored vocab and sentence puzzles are always solvable.
     *
     * @param  array<int, string>  $rawOptions
     * @return array<int, string>
     */
    private function normalizeQuestionOptions(string $gameType, string $englishText, array $rawOptions): array
    {
        $cleaned = array_values(array_filter(array_map(
            fn ($item) => trim((string) $item),
            $rawOptions
        ), fn (string $item) => $item !== ''));

        if ($gameType === 'sentence') {
            $sentenceWords = preg_split('/\s+/', trim($englishText)) ?: [];
            $merged = $sentenceWords;

            foreach ($cleaned as $extra) {
                $parts = preg_split('/[\s,]+/', $extra) ?: [];
                foreach ($parts as $word) {
                    $trimmedWord = trim($word);
                    if ($trimmedWord !== '' && ! in_array($trimmedWord, $merged, true)) {
                        $merged[] = $trimmedWord;
                    }
                }
            }

            return array_values($merged);
        }

        $unique = [];
        $unique[] = trim($englishText);

        foreach ($cleaned as $choice) {
            $alreadyExists = collect($unique)->contains(
                fn (string $existing) => mb_strtolower($existing) === mb_strtolower($choice)
            );
            if (! $alreadyExists) {
                $unique[] = $choice;
            }
        }

        $fallbacks = ['Book', 'Apple', 'Chair', 'School', 'Water'];
        foreach ($fallbacks as $fb) {
            if (count($unique) >= 4) {
                break;
            }
            if (! collect($unique)->contains(fn (string $e) => mb_strtolower($e) === mb_strtolower($fb))) {
                $unique[] = $fb;
            }
        }

        return array_slice($unique, 0, 4);
    }

    public function questionsStore(Request $request, int $unitId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $unit = $this->ownedUnit($request, $unitId);
        if (! $unit) {
            return response()->json(['message' => 'Topik tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'game_type' => ['required', 'string', 'in:vocab,sentence'],
            'prompt_id' => ['required', 'string', 'max:255'],
            'english_text' => ['required', 'string', 'max:255'],
            'phonetic_hint' => ['nullable', 'string', 'max:255'],
            'options' => ['nullable', 'array'],
            'options.*' => ['nullable', 'string', 'max:100'],
            'illustration_key' => ['nullable', 'string', 'max:40'],
        ]);

        $englishText = trim(preg_replace('/\s+/', ' ', $data['english_text']) ?? $data['english_text']);
        $options = $this->normalizeQuestionOptions(
            $data['game_type'],
            $englishText,
            $data['options'] ?? []
        );

        $question = Question::create([
            'unit_id' => $unit->id,
            'game_type' => $data['game_type'],
            'prompt_id' => trim($data['prompt_id']),
            'english_text' => $englishText,
            'phonetic_hint' => ! empty($data['phonetic_hint']) ? trim($data['phonetic_hint']) : null,
            'options' => $options,
            'illustration_key' => $data['illustration_key'] ?? 'book',
            'sort_order' => Question::where('unit_id', $unit->id)->count() + 1,
        ]);

        return response()->json($question, 201);
    }

    public function questionsDestroy(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $question = Question::find($id);
        if (! $question) {
            return response()->json(['message' => 'Soal tidak ditemukan.'], 404);
        }

        $unit = $this->ownedUnit($request, $question->unit_id);
        if (! $unit) {
            return response()->json(['message' => 'Anda tidak berhak menghapus soal ini.'], 403);
        }

        $question->delete();

        return response()->json(['message' => 'Soal berhasil dihapus.']);
    }

    public function studentsIndex(Request $request, int $classroomId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $classroomId);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $students = Student::where('classroom_id', $classroom->id)
            ->orderByRaw('roll_number IS NULL, roll_number')
            ->orderBy('name')
            ->get();

        $parentsByStudent = User::where('role', 'parent')
            ->whereIn('student_id', $students->pluck('id'))
            ->get(['id', 'name', 'email', 'student_id'])
            ->keyBy('student_id');

        $sessionStats = GameSession::where('classroom_id', $classroom->id)
            ->whereNotNull('student_id')
            ->selectRaw('student_id, COUNT(*) as sessions_count, SUM(correct_count) as correct_sum, SUM(total_questions) as total_sum')
            ->groupBy('student_id')
            ->get()
            ->keyBy('student_id');

        $payload = $students->map(function (Student $s) use ($parentsByStudent, $sessionStats) {
            $parent = $parentsByStudent->get($s->id);
            $stat = $sessionStats->get($s->id);
            $totalQ = $stat ? (int) $stat->total_sum : 0;
            $correctQ = $stat ? (int) $stat->correct_sum : 0;

            return [
                'id' => $s->id,
                'classroom_id' => $s->classroom_id,
                'name' => $s->name,
                'roll_number' => $s->roll_number,
                'sessions_count' => $stat ? (int) $stat->sessions_count : 0,
                'accuracy' => $totalQ > 0 ? (int) round(($correctQ / $totalQ) * 100) : null,
                'parent' => $parent ? [
                    'id' => $parent->id,
                    'name' => $parent->name,
                    'email' => $parent->email,
                ] : null,
            ];
        })->values();

        return response()->json($payload);
    }

    public function studentsStore(Request $request, int $classroomId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $classroomId);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'names_text' => ['required', 'string', 'max:3000'],
        ]);

        $lines = preg_split('/\r\n|\r|\n/', $data['names_text']) ?: [];
        $currentMaxRoll = (int) Student::where('classroom_id', $classroom->id)->max('roll_number');
        $created = [];

        foreach ($lines as $line) {
            $cleanName = trim(preg_replace('/^\d+[\.\)\-\s]+/', '', trim($line)) ?? '');
            if ($cleanName === '') {
                continue;
            }

            $currentMaxRoll++;
            $created[] = Student::create([
                'classroom_id' => $classroom->id,
                'name' => mb_substr($cleanName, 0, 100),
                'roll_number' => $currentMaxRoll,
            ]);
        }

        if (empty($created)) {
            return response()->json(['message' => 'Masukkan minimal satu nama siswa.'], 422);
        }

        return response()->json([
            'message' => count($created).' siswa berhasil ditambahkan.',
            'created_count' => count($created),
        ], 201);
    }

    public function studentsDestroy(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $student = Student::find($id);
        if (! $student || ! $this->ownedClassroom($request, $student->classroom_id)) {
            return response()->json(['message' => 'Siswa tidak ditemukan.'], 404);
        }

        User::where('role', 'parent')->where('student_id', $student->id)->delete();
        $student->delete();

        return response()->json(['message' => 'Data siswa berhasil dihapus.']);
    }

    public function parentStore(Request $request, int $studentId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $student = Student::find($studentId);
        if (! $student || ! $this->ownedClassroom($request, $student->classroom_id)) {
            return response()->json(['message' => 'Siswa tidak ditemukan.'], 404);
        }

        if (User::where('role', 'parent')->where('student_id', $student->id)->exists()) {
            return response()->json(['message' => 'Siswa ini sudah memiliki akun wali murid.'], 422);
        }

        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:120', 'unique:users,email'],
            'password' => ['nullable', 'string', 'min:8', 'max:72'],
        ]);

        $plainPassword = ! empty($data['password']) ? $data['password'] : $this->generateTempPassword();

        $parent = User::create([
            'name' => ! empty($data['name']) ? trim($data['name']) : 'Wali '.$student->name,
            'email' => strtolower(trim($data['email'])),
            'password' => Hash::make($plainPassword),
            'role' => 'parent',
            'school_id' => $request->user()->school_id,
            'student_id' => $student->id,
        ]);

        return response()->json([
            'parent' => $parent->only(['id', 'name', 'email']),
            'student_name' => $student->name,
            'temporary_password' => $plainPassword,
        ], 201);
    }

    public function parentsBulk(Request $request, int $classroomId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $classroomId);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $students = Student::where('classroom_id', $classroom->id)->orderBy('roll_number')->get();
        $existingStudentIds = User::where('role', 'parent')
            ->whereIn('student_id', $students->pluck('id'))
            ->pluck('student_id')
            ->all();

        $credentials = [];

        foreach ($students as $student) {
            if (in_array($student->id, $existingStudentIds, true)) {
                continue;
            }

            $slug = Str::slug($student->name) ?: 'siswa';
            $email = "wali.{$slug}.{$student->id}@linguaplay.id";
            $tempPassword = $this->generateTempPassword();

            User::create([
                'name' => 'Wali '.$student->name,
                'email' => $email,
                'password' => Hash::make($tempPassword),
                'role' => 'parent',
                'school_id' => $request->user()->school_id,
                'student_id' => $student->id,
            ]);

            $credentials[] = [
                'student_name' => $student->name,
                'email' => $email,
                'temporary_password' => $tempPassword,
            ];
        }

        return response()->json([
            'message' => count($credentials) > 0
                ? count($credentials).' akun wali murid berhasil dibuat.'
                : 'Seluruh siswa di kelas ini sudah memiliki akun wali murid.',
            'credentials' => $credentials,
        ]);
    }

    public function parentResetPassword(Request $request, int $studentId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $student = Student::find($studentId);
        if (! $student || ! $this->ownedClassroom($request, $student->classroom_id)) {
            return response()->json(['message' => 'Siswa tidak ditemukan.'], 404);
        }

        $parent = User::where('role', 'parent')->where('student_id', $student->id)->first();
        if (! $parent) {
            return response()->json(['message' => 'Akun wali murid belum dibuat.'], 404);
        }

        $tempPassword = $this->generateTempPassword();
        $parent->update([
            'password' => Hash::make($tempPassword),
        ]);

        return response()->json([
            'name' => $parent->name,
            'email' => $parent->email,
            'temporary_password' => $tempPassword,
        ]);
    }

    public function parentDestroy(Request $request, int $studentId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $student = Student::find($studentId);
        if (! $student || ! $this->ownedClassroom($request, $student->classroom_id)) {
            return response()->json(['message' => 'Siswa tidak ditemukan.'], 404);
        }

        User::where('role', 'parent')->where('student_id', $student->id)->delete();

        return response()->json(['message' => 'Akses wali murid berhasil dicabut.']);
    }

    public function sessionsDestroy(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $session = GameSession::find($id);
        if (! $session || ! $this->ownedClassroom($request, $session->classroom_id)) {
            return response()->json(['message' => 'Riwayat sesi tidak ditemukan.'], 404);
        }

        $session->delete();

        return response()->json(['message' => 'Riwayat sesi berhasil dihapus.']);
    }
}
