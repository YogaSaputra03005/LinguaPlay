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
        Schema::table('units', function (Blueprint $table) {
            $table->unsignedTinyInteger('semester')->default(1)->after('grade');
            $table->string('level', 20)->default('basic')->after('semester');
            $table->string('video_url', 500)->nullable()->after('icon_key');
            $table->text('summary_notes')->nullable()->after('video_url');
        });

        Schema::create('unit_materials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('unit_id')->constrained('units')->cascadeOnDelete();
            $table->string('title', 160);
            $table->string('material_type', 20)->default('note');
            $table->text('content')->nullable();
            $table->string('file_url', 500)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(1);
            $table->timestamps();
        });

        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('classroom_id')->constrained('classrooms')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->date('attendance_date')->index();
            $table->string('status', 16)->default('hadir');
            $table->string('note', 160)->nullable();
            $table->timestamps();

            $table->unique(['classroom_id', 'student_id', 'attendance_date']);
        });

        Schema::table('game_sessions', function (Blueprint $table) {
            $table->foreignId('second_student_id')
                ->nullable()
                ->after('student_id')
                ->constrained('students')
                ->nullOnDelete();
            $table->foreignId('winner_student_id')
                ->nullable()
                ->after('second_student_id')
                ->constrained('students')
                ->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('game_sessions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('winner_student_id');
            $table->dropConstrainedForeignId('second_student_id');
        });

        Schema::dropIfExists('attendances');
        Schema::dropIfExists('unit_materials');

        Schema::table('units', function (Blueprint $table) {
            $table->dropColumn(['semester', 'level', 'video_url', 'summary_notes']);
        });
    }
};
