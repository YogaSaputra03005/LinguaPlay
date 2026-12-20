<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\Classroom;
use App\Models\GameSession;
use App\Models\Student;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ParentController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->role !== 'parent' || ! $user->student_id) {
            return response()->json(['message' => 'Akses khusus Wali Murid.'], 403);
        }

        $student = Student::with('classroom')->find($user->student_id);
        if (! $student) {
            return response()->json(['message' => 'Data siswa tidak ditemukan.'], 404);
        }

        $teacher = $student->classroom
            ? User::find($student->classroom->teacher_id)
            : null;

        $sessions = GameSession::where(function ($q) use ($student) {
            $q->where('student_id', $student->id)
                ->orWhere('second_student_id', $student->id);
        })
            ->orderByDesc('created_at')
            ->get();

        $totalCorrect = (int) $sessions->sum('correct_count');
        $totalQuestions = (int) $sessions->sum('total_questions');

        $perUnit = $sessions
            ->groupBy('unit_title')
            ->map(function ($group, string $unitTitle) {
                $correct = (int) $group->sum('correct_count');
                $total = (int) $group->sum('total_questions');
                $latest = $group->first();

                return [
                    'unit_title' => $unitTitle,
                    'sessions_count' => $group->count(),
                    'correct_count' => $correct,
                    'total_questions' => $total,
                    'accuracy' => $total > 0 ? (int) round(($correct / $total) * 100) : 0,
                    'last_played' => $latest?->created_at?->format('Y-m-d H:i'),
                    'details' => $latest?->details ?? [],
                ];
            })
            ->values();

        $classmateIds = Student::where('classroom_id', $student->classroom_id)->pluck('id');
        $aggregates = GameSession::whereIn('student_id', $classmateIds)
            ->selectRaw('student_id, SUM(correct_count) as correct_sum, SUM(total_questions) as total_sum')
            ->groupBy('student_id')
            ->get();

        $rank = null;
        if ($aggregates->contains('student_id', $student->id)) {
            $sorted = $aggregates
                ->sortByDesc(fn ($row) => $row->total_sum > 0 ? ($row->correct_sum / $row->total_sum) : 0)
                ->values();

            $foundIndex = $sorted->search(fn ($row) => (int) $row->student_id === (int) $student->id);
            if ($foundIndex !== false) {
                $rank = $foundIndex + 1;
            }
        }

        $attendanceCounts = Attendance::where('student_id', $student->id)
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return response()->json([
            'student' => [
                'id' => $student->id,
                'name' => $student->name,
                'roll_number' => $student->roll_number,
                'classroom_name' => $student->classroom?->name,
                'grade' => $student->classroom?->grade,
                'teacher_name' => $teacher?->name,
            ],
            'stats' => [
                'sessions_count' => $sessions->count(),
                'correct_count' => $totalCorrect,
                'total_questions' => $totalQuestions,
                'accuracy' => $totalQuestions > 0 ? (int) round(($totalCorrect / $totalQuestions) * 100) : 0,
                'rank' => $rank,
                'classmates_count' => $classmateIds->count(),
            ],
            'attendance' => [
                'hadir' => (int) ($attendanceCounts['hadir'] ?? 0),
                'izin' => (int) ($attendanceCounts['izin'] ?? 0),
                'sakit' => (int) ($attendanceCounts['sakit'] ?? 0),
                'alpa' => (int) ($attendanceCounts['alpa'] ?? 0),
            ],
            'per_unit' => $perUnit,
            'recent_sessions' => $sessions->take(15)->map(fn (GameSession $s) => [
                'id' => $s->id,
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
            ])->values(),
        ]);
    }
}
