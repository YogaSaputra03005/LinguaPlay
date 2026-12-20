<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'classroom_id',
    'student_id',
    'second_student_id',
    'winner_student_id',
    'unit_id',
    'unit_title',
    'game_type',
    'correct_count',
    'total_questions',
    'score_points',
    'details',
])]
class GameSession extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'classroom_id' => 'integer',
            'student_id' => 'integer',
            'second_student_id' => 'integer',
            'winner_student_id' => 'integer',
            'unit_id' => 'integer',
            'correct_count' => 'integer',
            'total_questions' => 'integer',
            'score_points' => 'integer',
            'details' => 'array',
        ];
    }

    public function classroom(): BelongsTo
    {
        return $this->belongsTo(Classroom::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function secondStudent(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'second_student_id');
    }

    public function winnerStudent(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'winner_student_id');
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }
}
