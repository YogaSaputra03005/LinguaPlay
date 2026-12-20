<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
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
            ->with(['questions', 'materials'])
            ->orderBy('grade')
            ->orderBy('semester')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (Unit $u) => [
                'id' => $u->id,
                'owner_id' => $u->owner_id,
                'classroom_id' => $u->classroom_id,
                'grade' => $u->grade,
                'semester' => $u->semester ?? 1,
                'level' => $u->level ?? 'basic',
                'title' => $u->title,
                'subtitle' => $u->subtitle,
                'theme_color' => $u->theme_color,
                'icon_key' => $u->icon_key,
                'video_url' => $u->video_url,
                'summary_notes' => $u->summary_notes,
                'sort_order' => $u->sort_order,
                'is_locked' => $u->is_locked,
                'vocab_count' => $u->questions->where('game_type', 'vocab')->count(),
                'sentence_count' => $u->questions->where('game_type', 'sentence')->count(),
                'materials_count' => $u->materials->count(),
                'questions' => $u->questions->values(),
                'materials' => $u->materials->values(),
            ])->values();

        $allSessions = GameSession::with([
            'student:id,name',
            'secondStudent:id,name',
            'winnerStudent:id,name',
            'classroom:id,name',
        ])
            ->whereIn('classroom_id', $classroomIds)
            ->orderByDesc('created_at')
            ->limit(60)
            ->get();

        $recentSessions = $allSessions
            ->take(30)
            ->map(fn (GameSession $s) => [
                'id' => $s->id,
                'classroom_id' => $s->classroom_id,
                'classroom_name' => $s->classroom?->name,
                'student_id' => $s->student_id,
                'student_name' => $s->student?->name ?? 'Sesi Kelas',
                'second_student_id' => $s->second_student_id,
                'second_student_name' => $s->secondStudent?->name,
                'winner_student_id' => $s->winner_student_id,
                'winner_student_name' => $s->winnerStudent?->name,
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

        $questionTallies = [];
        foreach ($allSessions as $s) {
            foreach (($s->details ?? []) as $d) {
                $key = mb_strtolower(trim((string) ($d['en'] ?? '')));
                if ($key === '') {
                    continue;
                }
                if (! isset($questionTallies[$key])) {
                    $questionTallies[$key] = [
                        'english_text' => (string) $d['en'],
                        'prompt_id' => (string) ($d['id_text'] ?? ''),
                        'unit_title' => $s->unit_title,
                        'attempts' => 0,
                        'wrong' => 0,
                    ];
                }
                $questionTallies[$key]['attempts']++;
                if (empty($d['ok'])) {
                    $questionTallies[$key]['wrong']++;
                }
            }
        }

        $hardestQuestions = collect(array_values($questionTallies))
            ->filter(fn (array $item) => $item['attempts'] >= 1)
            ->map(function (array $item) {
                $correct = $item['attempts'] - $item['wrong'];
                $item['accuracy'] = (int) round(($correct / $item['attempts']) * 100);

                return $item;
            })
            ->sortBy([
                ['accuracy', 'asc'],
                ['wrong', 'desc'],
            ])
            ->take(8)
            ->values();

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
            'hardest_questions' => $hardestQuestions,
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
            ->with(['questions', 'materials'])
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

                $this->cloneUnitForTeacher($source, $teacher->id);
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
            'semester' => ['nullable', 'integer', 'min:1', 'max:2'],
            'level' => ['nullable', 'string', 'in:basic,intermediate,advanced'],
            'classroom_id' => ['nullable', 'integer'],
            'theme_color' => ['nullable', 'string', 'max:20'],
            'icon_key' => ['nullable', 'string', 'max:30'],
            'video_url' => ['nullable', 'string', 'max:500'],
            'summary_notes' => ['nullable', 'string', 'max:4000'],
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
            'semester' => (int) ($data['semester'] ?? 1),
            'level' => $data['level'] ?? 'basic',
            'title' => trim($data['title']),
            'subtitle' => ! empty($data['subtitle']) ? trim($data['subtitle']) : null,
            'theme_color' => $data['theme_color'] ?? '#16263E',
            'icon_key' => $data['icon_key'] ?? 'book',
            'video_url' => ! empty($data['video_url']) ? trim($data['video_url']) : null,
            'summary_notes' => ! empty($data['summary_notes']) ? trim($data['summary_notes']) : null,
            'sort_order' => Unit::where('owner_id', $request->user()->id)->count() + 1,
            'is_locked' => false,
        ]);

        return response()->json($unit->load(['questions', 'materials']), 201);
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
            'semester' => ['nullable', 'integer', 'min:1', 'max:2'],
            'level' => ['nullable', 'string', 'in:basic,intermediate,advanced'],
            'classroom_id' => ['nullable', 'integer'],
            'video_url' => ['nullable', 'string', 'max:500'],
            'summary_notes' => ['nullable', 'string', 'max:4000'],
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
            'semester' => isset($data['semester']) ? (int) $data['semester'] : $unit->semester,
            'level' => $data['level'] ?? $unit->level,
            'classroom_id' => $classroomId,
            'video_url' => array_key_exists('video_url', $data)
                ? ($data['video_url'] ? trim($data['video_url']) : null)
                : $unit->video_url,
            'summary_notes' => array_key_exists('summary_notes', $data)
                ? ($data['summary_notes'] ? trim($data['summary_notes']) : null)
                : $unit->summary_notes,
            'is_locked' => isset($data['is_locked']) ? (bool) $data['is_locked'] : $unit->is_locked,
        ]);

        return response()->json($unit->fresh()->load(['questions', 'materials']));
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

    private function cloneUnitForTeacher(Unit $source, int $teacherId, ?string $customTitle = null): Unit
    {
        $source->loadMissing(['questions', 'materials']);

        $copy = Unit::create([
            'owner_id' => $teacherId,
            'classroom_id' => null,
            'grade' => $source->grade,
            'semester' => $source->semester ?? 1,
            'level' => $source->level ?? 'basic',
            'title' => $customTitle ?? $source->title,
            'subtitle' => $source->subtitle,
            'theme_color' => $source->theme_color ?? '#16263E',
            'icon_key' => $source->icon_key ?? 'book',
            'video_url' => $source->video_url,
            'summary_notes' => $source->summary_notes,
            'sort_order' => Unit::where('owner_id', $teacherId)->count() + 1,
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

        return $copy;
    }

    public function classroomsPromote(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $id);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $currentGrade = (int) ($classroom->grade ?? 1);
        if ($currentGrade >= 6) {
            return response()->json([
                'message' => 'Kelas 6 sudah berada di tingkat tertinggi SD.',
            ], 422);
        }

        $nextGrade = $currentGrade + 1;
        $updatedName = preg_replace('/\b'.$currentGrade.'([A-Za-z]?)\b/', $nextGrade.'$1', $classroom->name, 1);
        if (! $updatedName || $updatedName === $classroom->name) {
            $updatedName = $classroom->name." (Kelas {$nextGrade})";
        }

        $classroom->update([
            'grade' => $nextGrade,
            'name' => mb_substr($updatedName, 0, 100),
        ]);

        return response()->json([
            'message' => "Kelas berhasil dinaikkan ke Tingkat Kelas {$nextGrade}.",
            'classroom' => $classroom->fresh(),
        ]);
    }

    public function unitsDuplicate(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $unit = $this->ownedUnit($request, $id);
        if (! $unit) {
            return response()->json(['message' => 'Topik tidak ditemukan.'], 404);
        }

        $copy = DB::transaction(fn () => $this->cloneUnitForTeacher(
            $unit,
            $request->user()->id,
            mb_substr($unit->title.' (Salinan)', 0, 120)
        ));

        return response()->json([
            'message' => 'Topik berhasil diduplikat.',
            'unit' => $copy->load(['questions', 'materials']),
        ], 201);
    }

    public function schoolUnitsIndex(Request $request): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        /** @var User $teacher */
        $teacher = $request->user();
        $colleagueIds = User::where('school_id', $teacher->school_id)
            ->where('role', 'teacher')
            ->where('id', '!=', $teacher->id)
            ->pluck('id');

        $units = Unit::with(['owner:id,name'])
            ->withCount(['questions', 'materials'])
            ->whereIn('owner_id', $colleagueIds)
            ->where('is_locked', false)
            ->orderBy('grade')
            ->orderBy('title')
            ->get()
            ->map(fn (Unit $u) => [
                'id' => $u->id,
                'grade' => $u->grade,
                'semester' => $u->semester ?? 1,
                'title' => $u->title,
                'subtitle' => $u->subtitle,
                'teacher_name' => $u->owner?->name ?? 'Guru Rekan',
                'questions_count' => $u->questions_count,
                'materials_count' => $u->materials_count,
            ])->values();

        return response()->json($units);
    }

    public function copySchoolUnit(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        /** @var User $teacher */
        $teacher = $request->user();
        $source = Unit::with(['owner:id,school_id', 'questions', 'materials'])->find($id);

        if (
            ! $source
            || ! $source->owner
            || (int) $source->owner->school_id !== (int) $teacher->school_id
            || $source->is_locked
        ) {
            return response()->json(['message' => 'Topik rekan sekolah tidak ditemukan atau terkunci.'], 404);
        }

        $copy = DB::transaction(fn () => $this->cloneUnitForTeacher($source, $teacher->id));

        return response()->json([
            'message' => "Topik \"{$source->title}\" berhasil disalin ke bank topik Anda.",
            'unit' => $copy->load(['questions', 'materials']),
        ], 201);
    }

    public function materialsStore(Request $request, int $unitId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $unit = $this->ownedUnit($request, $unitId);
        if (! $unit) {
            return response()->json(['message' => 'Topik tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'material_type' => ['required', 'string', 'in:note,link,pdf,video'],
            'content' => ['nullable', 'string', 'max:5000'],
            'file_url' => ['nullable', 'string', 'max:500'],
        ]);

        $material = UnitMaterial::create([
            'unit_id' => $unit->id,
            'title' => trim($data['title']),
            'material_type' => $data['material_type'],
            'content' => ! empty($data['content']) ? trim($data['content']) : null,
            'file_url' => ! empty($data['file_url']) ? trim($data['file_url']) : null,
            'sort_order' => UnitMaterial::where('unit_id', $unit->id)->count() + 1,
        ]);

        return response()->json($material, 201);
    }

    public function materialsDestroy(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $material = UnitMaterial::find($id);
        if (! $material || ! $this->ownedUnit($request, $material->unit_id)) {
            return response()->json(['message' => 'Materi tidak ditemukan.'], 404);
        }

        $material->delete();

        return response()->json(['message' => 'Materi berhasil dihapus.']);
    }

    public function questionsUpdate(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $question = Question::find($id);
        if (! $question || ! $this->ownedUnit($request, $question->unit_id)) {
            return response()->json(['message' => 'Soal tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'game_type' => ['sometimes', 'required', 'string', 'in:vocab,sentence'],
            'prompt_id' => ['sometimes', 'required', 'string', 'max:255'],
            'english_text' => ['sometimes', 'required', 'string', 'max:255'],
            'phonetic_hint' => ['nullable', 'string', 'max:255'],
            'options' => ['nullable', 'array'],
            'options.*' => ['nullable', 'string', 'max:100'],
            'illustration_key' => ['nullable', 'string', 'max:40'],
        ]);

        $gameType = $data['game_type'] ?? $question->game_type;
        $rawEnglish = $data['english_text'] ?? $question->english_text;
        $englishText = trim(preg_replace('/\s+/', ' ', $rawEnglish) ?? $rawEnglish);
        $options = array_key_exists('options', $data)
            ? $this->normalizeQuestionOptions($gameType, $englishText, $data['options'] ?? [])
            : $this->normalizeQuestionOptions($gameType, $englishText, $question->options ?? []);

        $question->update([
            'game_type' => $gameType,
            'prompt_id' => isset($data['prompt_id']) ? trim($data['prompt_id']) : $question->prompt_id,
            'english_text' => $englishText,
            'phonetic_hint' => array_key_exists('phonetic_hint', $data)
                ? ($data['phonetic_hint'] ? trim($data['phonetic_hint']) : null)
                : $question->phonetic_hint,
            'options' => $options,
            'illustration_key' => $data['illustration_key'] ?? $question->illustration_key,
        ]);

        return response()->json($question->fresh());
    }

    public function studentsUpdate(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $student = Student::find($id);
        if (! $student || ! $this->ownedClassroom($request, $student->classroom_id)) {
            return response()->json(['message' => 'Siswa tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'roll_number' => ['nullable', 'integer', 'min:1', 'max:500'],
        ]);

        $student->update([
            'name' => trim($data['name']),
            'roll_number' => $data['roll_number'] ?? null,
        ]);

        return response()->json($student->fresh());
    }

    public function studentsReorderRoll(Request $request, int $classroomId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $classroomId);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $students = Student::where('classroom_id', $classroom->id)
            ->orderBy('name')
            ->get();

        DB::transaction(function () use ($students) {
            foreach ($students as $idx => $s) {
                $s->update(['roll_number' => $idx + 1]);
            }
        });

        return response()->json(['message' => 'Nomor absen siswa berhasil diurutkan sesuai abjad.']);
    }

    public function sessionsReassign(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $session = GameSession::find($id);
        if (! $session || ! $this->ownedClassroom($request, $session->classroom_id)) {
            return response()->json(['message' => 'Riwayat sesi tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'student_id' => ['nullable', 'integer'],
        ]);

        $studentId = null;
        if (! empty($data['student_id'])) {
            $student = Student::where('id', $data['student_id'])
                ->where('classroom_id', $session->classroom_id)
                ->first();
            if (! $student) {
                return response()->json(['message' => 'Siswa bukan anggota kelas sesi ini.'], 422);
            }
            $studentId = $student->id;
        }

        $session->update(['student_id' => $studentId]);

        return response()->json(['message' => 'Kepemilikan siswa pada sesi berhasil diperbarui.']);
    }

    public function attendancesIndex(Request $request, int $classroomId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $classroomId);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $date = $request->query('date', now()->toDateString());
        $month = $request->query('month', substr((string) $date, 0, 7));

        $students = Student::where('classroom_id', $classroom->id)
            ->orderByRaw('roll_number IS NULL, roll_number')
            ->orderBy('name')
            ->get(['id', 'name', 'roll_number']);

        $dailyMap = Attendance::where('classroom_id', $classroom->id)
            ->whereDate('attendance_date', $date)
            ->get()
            ->keyBy('student_id');

        $monthStart = "{$month}-01";
        $monthEnd = date('Y-m-t', strtotime($monthStart));

        $monthlyRows = Attendance::where('classroom_id', $classroom->id)
            ->whereBetween('attendance_date', [$monthStart, $monthEnd])
            ->get();

        $monthlyByStudent = $monthlyRows->groupBy('student_id');

        $records = $students->map(function (Student $s) use ($dailyMap, $monthlyByStudent) {
            $today = $dailyMap->get($s->id);
            $mGroup = $monthlyByStudent->get($s->id, collect());
            $hadir = $mGroup->where('status', 'hadir')->count();
            $izin = $mGroup->where('status', 'izin')->count();
            $sakit = $mGroup->where('status', 'sakit')->count();
            $alpa = $mGroup->where('status', 'alpa')->count();
            $totalDays = $hadir + $izin + $sakit + $alpa;

            return [
                'student_id' => $s->id,
                'name' => $s->name,
                'roll_number' => $s->roll_number,
                'status' => $today?->status ?? 'hadir',
                'recorded' => $today !== null,
                'note' => $today?->note ?? '',
                'monthly' => [
                    'hadir' => $hadir,
                    'izin' => $izin,
                    'sakit' => $sakit,
                    'alpa' => $alpa,
                    'total' => $totalDays,
                    'rate' => $totalDays > 0 ? (int) round(($hadir / $totalDays) * 100) : null,
                ],
            ];
        })->values();

        return response()->json([
            'date' => $date,
            'month' => $month,
            'recorded_count' => $dailyMap->count(),
            'records' => $records,
        ]);
    }

    public function attendancesStore(Request $request, int $classroomId): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $classroom = $this->ownedClassroom($request, $classroomId);
        if (! $classroom) {
            return response()->json(['message' => 'Kelas tidak ditemukan.'], 404);
        }

        $data = $request->validate([
            'date' => ['required', 'date'],
            'entries' => ['required', 'array', 'min:1'],
            'entries.*.student_id' => ['required', 'integer'],
            'entries.*.status' => ['required', 'string', 'in:hadir,izin,sakit,alpa'],
            'entries.*.note' => ['nullable', 'string', 'max:160'],
        ]);

        $validIds = Student::where('classroom_id', $classroom->id)
            ->pluck('id')
            ->all();

        $savedCount = 0;

        DB::transaction(function () use ($classroom, $data, $validIds, &$savedCount) {
            foreach ($data['entries'] as $entry) {
                $sid = (int) $entry['student_id'];
                if (! in_array($sid, $validIds, true)) {
                    continue;
                }

                Attendance::updateOrCreate(
                    [
                        'classroom_id' => $classroom->id,
                        'student_id' => $sid,
                        'attendance_date' => $data['date'],
                    ],
                    [
                        'status' => $entry['status'],
                        'note' => ! empty($entry['note']) ? trim($entry['note']) : null,
                    ]
                );
                $savedCount++;
            }
        });

        return response()->json([
            'message' => "Absensi tanggal {$data['date']} berhasil disimpan ({$savedCount} siswa).",
            'saved_count' => $savedCount,
        ]);
    }

    public function backupExport(Request $request): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        /** @var User $teacher */
        $teacher = $request->user();

        $classrooms = Classroom::where('teacher_id', $teacher->id)
            ->orderBy('id')
            ->get()
            ->map(function (Classroom $c) {
                $students = Student::where('classroom_id', $c->id)
                    ->orderByRaw('roll_number IS NULL, roll_number')
                    ->get(['name', 'roll_number']);

                return [
                    'name' => $c->name,
                    'grade' => $c->grade,
                    'is_active' => $c->is_active,
                    'students' => $students,
                ];
            })->values();

        $units = Unit::where('owner_id', $teacher->id)
            ->with(['questions', 'materials'])
            ->orderBy('grade')
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Unit $u) => [
                'grade' => $u->grade,
                'semester' => $u->semester ?? 1,
                'level' => $u->level ?? 'basic',
                'title' => $u->title,
                'subtitle' => $u->subtitle,
                'theme_color' => $u->theme_color,
                'icon_key' => $u->icon_key,
                'video_url' => $u->video_url,
                'summary_notes' => $u->summary_notes,
                'is_locked' => $u->is_locked,
                'questions' => $u->questions->map(fn (Question $q) => [
                    'game_type' => $q->game_type,
                    'prompt_id' => $q->prompt_id,
                    'english_text' => $q->english_text,
                    'phonetic_hint' => $q->phonetic_hint,
                    'options' => $q->options,
                    'illustration_key' => $q->illustration_key,
                    'sort_order' => $q->sort_order,
                ])->values(),
                'materials' => $u->materials->map(fn (UnitMaterial $m) => [
                    'title' => $m->title,
                    'material_type' => $m->material_type,
                    'content' => $m->content,
                    'file_url' => $m->file_url,
                    'sort_order' => $m->sort_order,
                ])->values(),
            ])->values();

        return response()->json([
            'app' => 'LinguaPlay',
            'version' => 2,
            'exported_at' => now()->toIso8601String(),
            'teacher' => [
                'name' => $teacher->name,
                'email' => $teacher->email,
            ],
            'classrooms' => $classrooms,
            'units' => $units,
        ]);
    }

    public function backupRestore(Request $request): JsonResponse
    {
        if ($denied = $this->authorizeTeacher($request)) {
            return $denied;
        }

        $data = $request->validate([
            'units' => ['nullable', 'array', 'max:100'],
            'units.*.title' => ['required_with:units', 'string', 'max:120'],
            'units.*.grade' => ['required_with:units', 'integer', 'min:1', 'max:6'],
            'units.*.semester' => ['nullable', 'integer', 'min:1', 'max:2'],
            'units.*.level' => ['nullable', 'string', 'max:20'],
            'units.*.subtitle' => ['nullable', 'string', 'max:160'],
            'units.*.theme_color' => ['nullable', 'string', 'max:20'],
            'units.*.icon_key' => ['nullable', 'string', 'max:30'],
            'units.*.video_url' => ['nullable', 'string', 'max:500'],
            'units.*.summary_notes' => ['nullable', 'string', 'max:4000'],
            'units.*.questions' => ['nullable', 'array'],
            'units.*.materials' => ['nullable', 'array'],
            'classrooms' => ['nullable', 'array', 'max:50'],
            'classrooms.*.name' => ['required_with:classrooms', 'string', 'max:100'],
            'classrooms.*.grade' => ['nullable', 'integer', 'min:1', 'max:6'],
            'classrooms.*.students' => ['nullable', 'array'],
        ]);

        /** @var User $teacher */
        $teacher = $request->user();
        $restoredUnits = 0;
        $restoredClassrooms = 0;

        DB::transaction(function () use ($data, $teacher, &$restoredUnits, &$restoredClassrooms) {
            foreach (($data['classrooms'] ?? []) as $cData) {
                $existsClass = Classroom::where('teacher_id', $teacher->id)
                    ->where('name', trim($cData['name']))
                    ->first();

                if (! $existsClass) {
                    $existsClass = Classroom::create([
                        'teacher_id' => $teacher->id,
                        'name' => trim($cData['name']),
                        'grade' => $cData['grade'] ?? null,
                        'class_code' => $this->generateUniqueClassCode(),
                        'is_active' => true,
                    ]);
                    $restoredClassrooms++;
                }

                foreach (($cData['students'] ?? []) as $sIdx => $sData) {
                    $sName = trim((string) ($sData['name'] ?? ''));
                    if ($sName === '') {
                        continue;
                    }
                    Student::firstOrCreate(
                        ['classroom_id' => $existsClass->id, 'name' => mb_substr($sName, 0, 100)],
                        ['roll_number' => $sData['roll_number'] ?? ($sIdx + 1)]
                    );
                }
            }

            foreach (($data['units'] ?? []) as $uData) {
                $existsUnit = Unit::where('owner_id', $teacher->id)
                    ->where('grade', (int) $uData['grade'])
                    ->where('title', trim($uData['title']))
                    ->exists();

                if ($existsUnit) {
                    continue;
                }

                $unit = Unit::create([
                    'owner_id' => $teacher->id,
                    'classroom_id' => null,
                    'grade' => (int) $uData['grade'],
                    'semester' => (int) ($uData['semester'] ?? 1),
                    'level' => in_array(($uData['level'] ?? 'basic'), ['basic', 'intermediate', 'advanced'], true)
                        ? $uData['level']
                        : 'basic',
                    'title' => trim($uData['title']),
                    'subtitle' => ! empty($uData['subtitle']) ? trim($uData['subtitle']) : null,
                    'theme_color' => $uData['theme_color'] ?? '#16263E',
                    'icon_key' => $uData['icon_key'] ?? 'book',
                    'video_url' => ! empty($uData['video_url']) ? trim($uData['video_url']) : null,
                    'summary_notes' => ! empty($uData['summary_notes']) ? trim($uData['summary_notes']) : null,
                    'sort_order' => Unit::where('owner_id', $teacher->id)->count() + 1,
                    'is_locked' => false,
                ]);

                foreach (($uData['questions'] ?? []) as $qIdx => $qData) {
                    $gType = in_array(($qData['game_type'] ?? 'vocab'), ['vocab', 'sentence'], true)
                        ? $qData['game_type']
                        : 'vocab';
                    $en = trim((string) ($qData['english_text'] ?? ''));
                    $prompt = trim((string) ($qData['prompt_id'] ?? ''));
                    if ($en === '' || $prompt === '') {
                        continue;
                    }

                    Question::create([
                        'unit_id' => $unit->id,
                        'game_type' => $gType,
                        'prompt_id' => mb_substr($prompt, 0, 255),
                        'english_text' => mb_substr($en, 0, 255),
                        'phonetic_hint' => ! empty($qData['phonetic_hint'])
                            ? mb_substr(trim((string) $qData['phonetic_hint']), 0, 255)
                            : null,
                        'options' => $this->normalizeQuestionOptions(
                            $gType,
                            $en,
                            is_array($qData['options'] ?? null) ? $qData['options'] : []
                        ),
                        'illustration_key' => $qData['illustration_key'] ?? 'book',
                        'sort_order' => $qIdx + 1,
                    ]);
                }

                foreach (($uData['materials'] ?? []) as $mIdx => $mData) {
                    $mTitle = trim((string) ($mData['title'] ?? ''));
                    if ($mTitle === '') {
                        continue;
                    }
                    UnitMaterial::create([
                        'unit_id' => $unit->id,
                        'title' => mb_substr($mTitle, 0, 160),
                        'material_type' => in_array(($mData['material_type'] ?? 'note'), ['note', 'link', 'pdf', 'video'], true)
                            ? $mData['material_type']
                            : 'note',
                        'content' => ! empty($mData['content']) ? trim((string) $mData['content']) : null,
                        'file_url' => ! empty($mData['file_url']) ? trim((string) $mData['file_url']) : null,
                        'sort_order' => $mIdx + 1,
                    ]);
                }

                $restoredUnits++;
            }
        });

        return response()->json([
            'message' => "Pemulihan selesai: {$restoredUnits} topik baru dan {$restoredClassrooms} kelas baru ditambahkan.",
            'restored_units' => $restoredUnits,
            'restored_classrooms' => $restoredClassrooms,
        ]);
    }
}
