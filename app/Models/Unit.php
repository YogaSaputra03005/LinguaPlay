<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'owner_id',
    'classroom_id',
    'grade',
    'semester',
    'level',
    'title',
    'subtitle',
    'theme_color',
    'icon_key',
    'video_url',
    'summary_notes',
    'sort_order',
    'is_locked',
])]
class Unit extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'owner_id' => 'integer',
            'classroom_id' => 'integer',
            'grade' => 'integer',
            'semester' => 'integer',
            'sort_order' => 'integer',
            'is_locked' => 'boolean',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function classroom(): BelongsTo
    {
        return $this->belongsTo(Classroom::class);
    }

    public function questions(): HasMany
    {
        return $this->hasMany(Question::class)->orderBy('sort_order')->orderBy('id');
    }

    public function materials(): HasMany
    {
        return $this->hasMany(UnitMaterial::class)->orderBy('sort_order')->orderBy('id');
    }
}
