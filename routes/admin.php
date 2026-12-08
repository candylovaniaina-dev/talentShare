<?php

use App\Http\Controllers\Api\Admin\AuditLogController;
use App\Http\Controllers\Api\Admin\ModerationController;
use App\Http\Controllers\Api\Admin\OrganizationController;
use App\Http\Controllers\Api\Admin\SkillController as AdminSkillController;
use App\Http\Controllers\Api\Admin\StatsController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\Admin\VerificationController as AdminVerificationController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| ROUTES ADMIN  →  /api/admin/...
| Chargé depuis routes/api.php avec :  require __DIR__.'/admin.php';
|--------------------------------------------------------------------------
*/

Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {

    // Tableau de bord
    Route::get('/stats', [StatsController::class, 'overview']);

    // Utilisateurs
    Route::get('/users/export', [AdminUserController::class, 'export']);
    Route::get('/users', [AdminUserController::class, 'index']);
    Route::post('/users', [AdminUserController::class, 'store']); // créer un admin
    Route::get('/users/{id}', [AdminUserController::class, 'show'])->whereNumber('id');
    Route::patch('/users/{id}/status', [AdminUserController::class, 'updateStatus'])->whereNumber('id');
    Route::post('/users/{id}/revoke-sessions', [AdminUserController::class, 'revokeSessions'])->whereNumber('id');
    Route::post('/users/{id}/verify-email', [AdminUserController::class, 'verifyEmail'])->whereNumber('id');
    Route::delete('/users/{id}', [AdminUserController::class, 'destroy'])->whereNumber('id');
    Route::post('/users/{id}/restore', [AdminUserController::class, 'restore'])->whereNumber('id');

    // Entreprises
    Route::get('/companies', [OrganizationController::class, 'companies']);
    Route::get('/companies/{id}', [OrganizationController::class, 'showCompany'])->whereNumber('id');
    Route::patch('/companies/{id}/verify', [OrganizationController::class, 'verifyCompany'])->whereNumber('id');
    Route::delete('/companies/{id}', [OrganizationController::class, 'destroyCompany'])->whereNumber('id');
    Route::post('/companies/{id}/restore', [OrganizationController::class, 'restoreCompany'])->whereNumber('id');

    // Universités
    Route::get('/universities', [OrganizationController::class, 'universities']);
    Route::get('/universities/{id}', [OrganizationController::class, 'showUniversity'])->whereNumber('id');
    Route::patch('/universities/{id}/verify', [OrganizationController::class, 'verifyUniversity'])->whereNumber('id');

    // Demandes de vérification (le paramètre DOIT s'appeler verificationRequest)
    Route::get('/verification-requests', [AdminVerificationController::class, 'index']);
    Route::patch('/verification-requests/{verificationRequest}/review', [AdminVerificationController::class, 'review'])
        ->whereNumber('verificationRequest');

    // Modération des contenus
    Route::get('/job-offers', [ModerationController::class, 'jobOffers']);
    Route::patch('/job-offers/{id}/status', [ModerationController::class, 'setJobOfferStatus'])->whereNumber('id');
    Route::get('/resource-requests', [ModerationController::class, 'resourceRequests']);
    Route::patch('/resource-requests/{id}/status', [ModerationController::class, 'setResourceRequestStatus'])->whereNumber('id');
    Route::get('/resource-offers', [ModerationController::class, 'resourceOffers']);
    Route::patch('/resource-offers/{id}/status', [ModerationController::class, 'setResourceOfferStatus'])->whereNumber('id');

    // Suivi (lecture seule)
    Route::get('/missions', [ModerationController::class, 'missions']);
    Route::get('/conventions', [ModerationController::class, 'conventions']);

    // Référentiel de compétences
    Route::get('/skills', [AdminSkillController::class, 'index']);
    Route::post('/skills', [AdminSkillController::class, 'storeSkill']);
    Route::put('/skills/{id}', [AdminSkillController::class, 'updateSkill'])->whereNumber('id');
    Route::delete('/skills/{id}', [AdminSkillController::class, 'destroySkill'])->whereNumber('id');
    Route::post('/skill-categories', [AdminSkillController::class, 'storeCategory']);
    Route::put('/skill-categories/{id}', [AdminSkillController::class, 'updateCategory'])->whereNumber('id');
    Route::delete('/skill-categories/{id}', [AdminSkillController::class, 'destroyCategory'])->whereNumber('id');

    // Journal d'audit
    Route::get('/audit-logs', [AuditLogController::class, 'index']);
});
