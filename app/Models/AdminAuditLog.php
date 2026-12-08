<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class AdminAuditLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'admin_id', 'action', 'target_type', 'target_id', 'summary', 'meta', 'ip', 'created_at',
    ];

    protected $casts = [
        'meta'       => 'array',
        'created_at' => 'datetime',
    ];

    public function admin()
    {
        return $this->belongsTo(User::class, 'admin_id');
    }

    /**
     * Enregistre une action admin.
     * Usage : AdminAuditLog::record($request, 'user.suspend', $user, 'Compte suspendu', ['reason' => '...']);
     */
    public static function record(?Request $request, string $action, ?Model $target, string $summary, array $meta = []): self
    {
        return static::create([
            'admin_id'    => $request?->user()?->id,
            'action'      => $action,
            'target_type' => $target ? class_basename($target) : null,
            'target_id'   => $target?->getKey(),
            'summary'     => mb_substr($summary, 0, 255),
            'meta'        => $meta ?: null,
            'ip'          => $request?->ip(),
            'created_at'  => now(),
        ]);
    }
}
