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
}
