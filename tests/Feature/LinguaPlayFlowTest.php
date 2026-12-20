<?php

namespace Tests\Feature;

use App\Models\Classroom;
use App\Models\School;
use App\Models\Student;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LinguaPlayFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_template_bank_and_classroom_game_session_flow(): void
    {
        $this->seed(DatabaseSeeder::class);

        $bankResponse = $this->getJson('/api/template/bank');
        $bankResponse->assertOk()
            ->assertJsonCount(6, 'units');

        $classResponse = $this->getJson('/api/classrooms/4829');
        $classResponse->assertOk()
            ->assertJsonPath('classroom.class_code', '4829');

        $studentId = $classResponse->json('students.0.id');
        $unitId = $classResponse->json('units.0.id');

        $saveResponse = $this->postJson('/api/sessions', [
            'class_code' => '4829',
            'student_id' => $studentId,
            'unit_id' => $unitId,
            'unit_title' => 'Family & Daily Routines',
            'game_type' => 'sentence',
            'correct_count' => 4,
            'total_questions' => 4,
            'score_points' => 440,
            'details' => [
                [
                    'q' => null,
                    'en' => 'I wake up at six',
                    'id_text' => 'Saya bangun tidur pada pukul enam',
                    'ok' => true,
                ],
            ],
        ]);

        $saveResponse->assertCreated();
        $this->assertDatabaseHas('game_sessions', [
            'student_id' => $studentId,
            'game_type' => 'sentence',
            'correct_count' => 4,
        ]);
    }

    public function test_multi_role_hierarchy_admin_school_teacher_and_parent(): void
    {
        $this->seed(DatabaseSeeder::class);

        $admin = User::where('role', 'admin')->firstOrFail();

        $createSchool = $this->actingAs($admin)->postJson('/api/admin/schools', [
            'school_name' => 'SD Harapan Bangsa',
            'operator_name' => 'Pak Hendra',
            'email' => 'operator@harapan.sch.id',
            'password' => 'password123',
        ]);
        $createSchool->assertCreated();
        $schoolId = $createSchool->json('id');

        $activateSchool = $this->actingAs($admin)->putJson("/api/admin/schools/{$schoolId}", [
            'subscription_status' => 'active',
            'subscription_until' => now()->addMonths(6)->toDateString(),
        ]);
        $activateSchool->assertOk()->assertJsonPath('is_active', true);

        $schoolOperator = User::where('email', 'operator@harapan.sch.id')->firstOrFail();

        $createTeacher = $this->actingAs($schoolOperator)->postJson('/api/school/teachers', [
            'name' => 'Mr. Bagus',
            'email' => 'bagus@harapan.sch.id',
            'password' => 'password123',
            'classroom_name' => 'Kelas 3B English',
            'grade' => 3,
        ]);
        $createTeacher->assertCreated();

        $teacher = User::where('email', 'bagus@harapan.sch.id')->firstOrFail();
        $classroom = Classroom::where('teacher_id', $teacher->id)->firstOrFail();

        $createUnit = $this->actingAs($teacher)->postJson('/api/teacher/units', [
            'title' => 'My Favorite Toys',
            'subtitle' => 'Mainan kesukaan dan kalimat sederhana',
            'grade' => 3,
        ]);
        $createUnit->assertCreated();
        $unitId = $createUnit->json('id');

        $createSentenceQ = $this->actingAs($teacher)->postJson("/api/teacher/units/{$unitId}/questions", [
            'game_type' => 'sentence',
            'prompt_id' => 'Susun menjadi bahasa Inggris: "Saya bermain bola biru"',
            'english_text' => 'I play with a blue ball',
            'options' => ['sleep'],
        ]);
        $createSentenceQ->assertCreated();
        $this->assertContains('blue', $createSentenceQ->json('options'));
        $this->assertContains('sleep', $createSentenceQ->json('options'));

        $this->actingAs($teacher)->postJson("/api/teacher/classrooms/{$classroom->id}/students", [
            'names_text' => "Alya Putri\nRafi Ahmad",
        ])->assertCreated();

        $alya = Student::where('classroom_id', $classroom->id)->where('name', 'Alya Putri')->firstOrFail();

        $parentRes = $this->actingAs($teacher)->postJson("/api/teacher/students/{$alya->id}/parent", [
            'email' => 'wali.alya@harapan.sch.id',
        ]);
        $parentRes->assertCreated();

        $this->postJson('/api/sessions', [
            'class_code' => $classroom->class_code,
            'student_id' => $alya->id,
            'unit_id' => $unitId,
            'unit_title' => 'My Favorite Toys',
            'game_type' => 'sentence',
            'correct_count' => 1,
            'total_questions' => 1,
            'score_points' => 100,
        ])->assertCreated();

        $parentUser = User::where('email', 'wali.alya@harapan.sch.id')->firstOrFail();

        $parentSummary = $this->actingAs($parentUser)->getJson('/api/parent/summary');
        $parentSummary->assertOk()
            ->assertJsonPath('student.name', 'Alya Putri')
            ->assertJsonPath('stats.accuracy', 100)
            ->assertJsonPath('stats.rank', 1);
    }

    public function test_inactive_school_locks_teacher_and_classroom_code(): void
    {
        $this->seed(DatabaseSeeder::class);

        $school = School::firstOrFail();
        $school->update(['subscription_status' => 'expired']);

        $teacher = User::where('email', 'guru@linguaplay.id')->firstOrFail();

        $this->actingAs($teacher)
            ->getJson('/api/teacher/dashboard')
            ->assertForbidden()
            ->assertJsonPath('subscription_locked', true);

        $this->getJson('/api/classrooms/4829')
            ->assertForbidden();
    }

    public function test_duel_interactive_sessions_and_parent_attendance_summary(): void
    {
        $this->seed(DatabaseSeeder::class);

        $teacher = User::where('email', 'guru@linguaplay.id')->firstOrFail();
        $classroom = Classroom::where('class_code', '4829')->firstOrFail();
        $students = Student::where('classroom_id', $classroom->id)->orderBy('id')->get();
        $firstStudent = $students[0];
        $secondStudent = $students[1];

        $duelRes = $this->postJson('/api/sessions', [
            'class_code' => '4829',
            'student_id' => $firstStudent->id,
            'second_student_id' => $secondStudent->id,
            'winner_student_id' => $secondStudent->id,
            'unit_title' => 'Greetings & Classroom',
            'game_type' => 'duel',
            'correct_count' => 6,
            'total_questions' => 8,
            'score_points' => 620,
        ]);
        $duelRes->assertCreated();

        $interactiveRes = $this->postJson('/api/sessions', [
            'class_code' => '4829',
            'student_id' => $secondStudent->id,
            'unit_title' => 'Greetings & Classroom',
            'game_type' => 'interactive',
            'correct_count' => 4,
            'total_questions' => 4,
            'score_points' => 400,
        ]);
        $interactiveRes->assertCreated();

        $targetDate = now()->addDay()->toDateString();
        $this->actingAs($teacher)
            ->postJson("/api/teacher/classrooms/{$classroom->id}/attendances", [
                'date' => $targetDate,
                'entries' => [
                    ['student_id' => $firstStudent->id, 'status' => 'hadir', 'note' => null],
                    ['student_id' => $secondStudent->id, 'status' => 'izin', 'note' => 'Lomba Bahasa Inggris'],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('saved_count', 2);

        $this->actingAs($teacher)
            ->getJson("/api/teacher/classrooms/{$classroom->id}/attendances?date={$targetDate}")
            ->assertOk()
            ->assertJsonPath('recorded_count', 2);

        $parentRes = $this->actingAs($teacher)
            ->postJson("/api/teacher/students/{$secondStudent->id}/parent", [
                'email' => 'wali.duel@linguaplay.id',
            ]);
        $parentRes->assertCreated();

        $parentUser = User::where('email', 'wali.duel@linguaplay.id')->firstOrFail();
        $summary = $this->actingAs($parentUser)->getJson('/api/parent/summary');
        $summary->assertOk()
            ->assertJsonPath('student.id', $secondStudent->id);

        $this->assertGreaterThanOrEqual(1, $summary->json('attendance.izin'));
    }

    public function test_teacher_parity_features_materials_promotion_colleague_copy_and_backup(): void
    {
        $this->seed(DatabaseSeeder::class);

        $teacher = User::where('email', 'guru@linguaplay.id')->firstOrFail();
        $classroom = Classroom::where('teacher_id', $teacher->id)->firstOrFail();
        $initialGrade = (int) ($classroom->grade ?? 4);

        if ($initialGrade >= 6) {
            $classroom->update(['grade' => 4]);
            $initialGrade = 4;
        }

        $this->actingAs($teacher)
            ->postJson("/api/teacher/classrooms/{$classroom->id}/promote")
            ->assertOk()
            ->assertJsonPath('classroom.grade', $initialGrade + 1);

        $unitRes = $this->actingAs($teacher)->postJson('/api/teacher/units', [
            'title' => 'Numbers & Shapes',
            'subtitle' => 'Angka dan bentuk dasar',
            'grade' => 2,
            'semester' => 2,
            'level' => 'intermediate',
            'video_url' => 'https://example.com/english-shapes.mp4',
            'summary_notes' => 'One, two, three — circle, square, triangle.',
        ]);
        $unitRes->assertCreated();
        $unitId = $unitRes->json('id');

        $matRes = $this->actingAs($teacher)->postJson("/api/teacher/units/{$unitId}/materials", [
            'title' => 'Shapes Song Video',
            'material_type' => 'video',
            'file_url' => 'https://example.com/shapes-song',
            'content' => 'Nyanyikan bersama di kelas.',
        ]);
        $matRes->assertCreated();
        $materialId = $matRes->json('id');

        $qRes = $this->actingAs($teacher)->postJson("/api/teacher/units/{$unitId}/questions", [
            'game_type' => 'vocab',
            'prompt_id' => 'Apa bahasa Inggris dari "Lingkaran"?',
            'english_text' => 'Circle',
            'options' => ['Square', 'Triangle', 'Star'],
        ]);
        $qRes->assertCreated();
        $questionId = $qRes->json('id');

        $this->actingAs($teacher)
            ->putJson("/api/teacher/questions/{$questionId}", [
                'english_text' => 'Triangle',
                'prompt_id' => 'Apa bahasa Inggris dari "Segitiga"?',
                'options' => ['Circle', 'Square', 'Star'],
            ])
            ->assertOk()
            ->assertJsonPath('english_text', 'Triangle');

        $dupRes = $this->actingAs($teacher)
            ->postJson("/api/teacher/units/{$unitId}/duplicate");
        $dupRes->assertCreated();

        $colleague = User::create([
            'name' => 'Ms. Rina',
            'email' => 'rina@linguaplay.id',
            'password' => bcrypt('password123'),
            'role' => 'teacher',
            'school_id' => $teacher->school_id,
        ]);

        $schoolUnits = $this->actingAs($colleague)
            ->getJson('/api/teacher/school-units')
            ->assertOk();
        $this->assertNotEmpty($schoolUnits->json());

        $this->actingAs($colleague)
            ->postJson("/api/teacher/school-units/{$unitId}/copy")
            ->assertCreated();

        $this->actingAs($teacher)
            ->deleteJson("/api/teacher/materials/{$materialId}")
            ->assertOk();

        $this->actingAs($teacher)
            ->postJson("/api/teacher/classrooms/{$classroom->id}/students/reorder-roll")
            ->assertOk();

        $backup = $this->actingAs($teacher)
            ->getJson('/api/teacher/backup')
            ->assertOk()
            ->json();

        $this->actingAs($colleague)
            ->postJson('/api/teacher/backup/restore', [
                'units' => $backup['units'],
                'classrooms' => $backup['classrooms'],
            ])
            ->assertOk();
    }
}
