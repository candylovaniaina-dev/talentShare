<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request)
    {
        $q = AdminAuditLog::query()->with('admin:id,name,email');

        if ($action = $request->query('action')) {
            // "user" => toutes les actions user.*
            $q->where(fn ($w) => $w->where('action', $action)->orWhere('action', 'like', $action . '.%'));
        }
        if ($adminId = $request->query('admin_id')) {
            $q->where('admin_id', $adminId);
        }
        if ($s = trim((string) $request->query('q', ''))) {
            $q->whereRaw('LOWER(summary) LIKE ?', ['%' . mb_strtolower($s) . '%']);
        }
        if ($from = $request->query('from')) {
            $q->where('created_at', '>=', $from . ' 00:00:00');
        }
        if ($to = $request->query('to')) {
            $q->where('created_at', '<=', $to . ' 23:59:59');
        }

        return $q->orderByDesc('created_at')->paginate(max(10, min(100, (int) $request->query('per_page', 25))));
    }
}
