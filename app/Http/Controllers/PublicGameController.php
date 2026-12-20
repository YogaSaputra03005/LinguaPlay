<?php

namespace App\Http\Controllers;

use App\Models\Classroom;
use App\Models\GameSession;
use App\Models\School;
use App\Models\Student;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicGameController extends Controller
{
    public function templateBank(): JsonResponse
    {
        $units = Unit::whereNull('owner_id')
            ->with(['questions', 'materials'])
            ->orderBy('grade')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return response()->json([
            'units' => $units,
        ]);
    }

    /**
     * Resolve an active classroom and verify its school subscription.
     *
     * @return array{0: Classroom, 1: User, 2: School}|JsonResponse
     */
    private function resolveActiveClassroom(string $code): array|JsonResponse
    {
        $classroom = Classroom::where('class_code', trim($code))
            ->where('is_active', true)
            ->first();

        if (! $classroom) {
            return response()->json([
                'message' => 'Kode kelas tidak ditemukan atau kelas sedang nonaktif.',
            ], 404);
        }

        $teacher = User::find($classroom->teacher_id);
        $school = $teacher && $teacher->school_id ? School::find($teacher->school_id) : null;

        if (! $teacher || ! $school || ! $school->hasActiveSubscription()) {
            return response()->json([
                'message' => 'Langganan sekolah untuk kelas ini belum aktif.',
            ], 403);
        }

        return [$classroom, $teacher, $school];
    }

    public function checkClassroom(string $code): JsonResponse
    {
        $resolved = $this->resolveActiveClassroom($code);
        if ($resolved instanceof JsonResponse) {
            return $resolved;
        }

        [$classroom, $teacher, $school] = $resolved;

        $units = Unit::where('owner_id', $teacher->id)
            ->where('is_locked', false)
            ->where(function ($query) use ($classroom) {
                $query->whereNull('classroom_id')
                    ->orWhere('classroom_id', $classroom->id);
            })
            ->with(['questions', 'materials'])
            ->orderBy('grade')
            ->orderBy('sort_order')
            ->get();

        if ($units->isEmpty()) {
            $units = Unit::whereNull('owner_id')
                ->when($classroom->grade !== null, fn ($q) => $q->where('grade', $classroom->grade))
                ->with(['questions', 'materials'])
                ->orderBy('grade')
                ->orderBy('sort_order')
                ->get();
        }

        $students = Student::where('classroom_id', $classroom->id)
            ->orderByRaw('roll_number IS NULL, roll_number')
            ->orderBy('name')
            ->get(['id', 'name', 'roll_number']);

        return response()->json([
            'classroom' => [
                'id' => $classroom->id,
                'name' => $classroom->name,
                'grade' => $classroom->grade,
                'class_code' => $classroom->class_code,
            ],
            'teacher' => [
                'id' => $teacher->id,
                'name' => $teacher->name,
            ],
            'school' => [
                'id' => $school->id,
                'name' => $school->name,
            ],
            'units' => $units,
            'students' => $students,
        ]);
    }

    public function storeSession(Request $request): JsonResponse
    {
        $data = $request->validate([
            'class_code' => ['required', 'string', 'max:10'],
            'student_id' => ['nullable', 'integer'],
            'second_student_id' => ['nullable', 'integer'],
            'winner_student_id' => ['nullable', 'integer'],
            'unit_id' => ['nullable', 'integer'],
            'unit_title' => ['required', 'string', 'max:160'],
            'game_type' => ['required', 'string', 'in:vocab,sentence,mixed,duel,interactive'],
            'correct_count' => ['required', 'integer', 'min:0'],
            'total_questions' => ['required', 'integer', 'min:1'],
            'score_points' => ['nullable', 'integer', 'min:0'],
            'details' => ['nullable', 'array', 'max:200'],
            'details.*.q' => ['nullable', 'integer'],
            'details.*.en' => ['required_with:details', 'string', 'max:255'],
            'details.*.id_text' => ['nullable', 'string', 'max:255'],
            'details.*.ok' => ['required_with:details', 'boolean'],
            'details.*.side' => ['nullable', 'string', 'max:16'],
        ]);

        $resolved = $this->resolveActiveClassroom($data['class_code']);
        if ($resolved instanceof JsonResponse) {
            return $resolved;
        }

        [$classroom, $teacher] = $resolved;

        $resolveClassroomStudentId = function (?int $candidateId) use ($classroom): ?int {
            if (! $candidateId) {
                return null;
            }
            $found = Student::where('id', $candidateId)
                ->where('classroom_id', $classroom->id)
                ->first();

            return $found?->id;
        };

        $studentId = $resolveClassroomStudentId($data['student_id'] ?? null);
        $secondStudentId = $resolveClassroomStudentId($data['second_student_id'] ?? null);
        $winnerStudentId = $resolveClassroomStudentId($data['winner_student_id'] ?? null);

        $unitId = null;
        $unitTitle = trim($data['unit_title']);

        if (! empty($data['unit_id'])) {
            $unit = Unit::find($data['unit_id']);
            if ($unit && ($unit->owner_id === null || $unit->owner_id === $teacher->id)) {
                $unitId = $unit->id;
                $unitTitle = $unit->title;
            }
        }

        $details = null;
        if (! empty($data['details'])) {
            $details = array_values(array_map(fn (array $item) => [
                'q' => isset($item['q']) ? (int) $item['q'] : null,
                'en' => mb_substr(trim($item['en']), 0, 255),
                'id_text' => isset($item['id_text']) ? mb_substr(trim($item['id_text']), 0, 255) : null,
                'ok' => (bool) $item['ok'],
                ...(isset($item['side']) ? ['side' => mb_substr(trim($item['side']), 0, 16)] : []),
            ], $data['details']));
        }

        $session = GameSession::create([
            'classroom_id' => $classroom->id,
            'student_id' => $studentId,
            'second_student_id' => $secondStudentId,
            'winner_student_id' => $winnerStudentId,
            'unit_id' => $unitId,
            'unit_title' => $unitTitle,
            'game_type' => $data['game_type'],
            'correct_count' => min((int) $data['correct_count'], (int) $data['total_questions']),
            'total_questions' => (int) $data['total_questions'],
            'score_points' => (int) ($data['score_points'] ?? ($data['correct_count'] * 100)),
            'details' => $details,
        ]);

        return response()->json([
            'message' => 'Hasil permainan berhasil disimpan.',
            'id' => $session->id,
        ], 201);
    }
}
