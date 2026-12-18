<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'subscription_status', 'subscription_until'])]
class School extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'subscription_until' => 'date',
        ];
    }

    public function hasActiveSubscription(): bool
    {
        if ($this->subscription_status !== 'active') {
            return false;
        }

        if ($this->subscription_until === null) {
            return true;
        }

        return $this->subscription_until->gte(now()->startOfDay());
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
