<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('schools', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('subscription_status', 20)->default('inactive')->index();
            $table->date('subscription_until')->nullable();
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 20)->default('teacher')->index()->after('email');
            $table->foreignId('school_id')->nullable()->after('role')->constrained('schools')->nullOnDelete();
            $table->unsignedBigInteger('student_id')->nullable()->index()->after('school_id');
        });

        Schema::create('classrooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 100);
            $table->unsignedTinyInteger('grade')->nullable();
            $table->string('class_code', 10)->unique();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('students', function (Blueprint $table) {
            $table->id();
            $table->foreignId('classroom_id')->constrained('classrooms')->cascadeOnDelete();
            $table->string('name', 100);
            $table->unsignedSmallInteger('roll_number')->nullable();
            $table->timestamps();
        });

        Schema::create('units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->foreignId('classroom_id')->nullable()->constrained('classrooms')->nullOnDelete();
            $table->unsignedTinyInteger('grade')->default(1)->index();
            $table->string('title', 120);
            $table->string('subtitle', 160)->nullable();
            $table->string('theme_color', 20)->default('#16263E');
            $table->string('icon_key', 30)->default('book');
            $table->unsignedSmallInteger('sort_order')->default(1);
            $table->boolean('is_locked')->default(false);
            $table->timestamps();
        });

        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('unit_id')->constrained('units')->cascadeOnDelete();
            $table->string('game_type', 20)->index();
            $table->string('prompt_id', 255);
            $table->string('english_text', 255);
            $table->string('phonetic_hint', 255)->nullable();
            $table->json('options');
            $table->string('illustration_key', 40)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(1);
            $table->timestamps();
        });

        Schema::create('game_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('classroom_id')->constrained('classrooms')->cascadeOnDelete();
            $table->foreignId('student_id')->nullable()->constrained('students')->nullOnDelete();
            $table->foreignId('unit_id')->nullable()->constrained('units')->nullOnDelete();
            $table->string('unit_title', 160);
            $table->string('game_type', 20);
            $table->unsignedSmallInteger('correct_count');
            $table->unsignedSmallInteger('total_questions');
            $table->unsignedInteger('score_points')->default(0);
            $table->json('details')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('game_sessions');
        Schema::dropIfExists('questions');
        Schema::dropIfExists('units');
        Schema::dropIfExists('students');
        Schema::dropIfExists('classrooms');

        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('school_id');
            $table->dropColumn(['role', 'student_id']);
        });

        Schema::dropIfExists('schools');
    }
};
