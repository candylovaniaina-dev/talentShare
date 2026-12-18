<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AccountController extends Controller
{
    /** PATCH /api/account — Mise à jour des infos de base */
    public function update(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'name'  => ['sometimes', 'string', 'min:2', 'max:120'],
            'email' => [
                'sometimes', 'email:rfc', 'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
        ]);

        if (isset($data['email']) && $data['email'] !== $user->email) {
            $data['email_verified_at'] = null;
        }

        $user->update($data);

        return ['user' => $user->fresh()];
    }

    /** PATCH /api/account/password — Changement de mot de passe */
    public function changePassword(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password'         => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        if (! Hash::check($data['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Le mot de passe actuel est incorrect.',
                'errors'  => ['current_password' => ['Mot de passe actuel incorrect.']],
            ], 422);
        }

        $user->update([
            'password' => Hash::make($data['password']),
        ]);

        return ['ok' => true];
    }

    /** POST /api/account/deactivate — Désactivation du compte */
    public function deactivate(Request $request)
    {
        $user = $request->user();

        $user->update([
            'is_active' => false,
        ]);

        // Optionnel : révoquer les tokens
        $user->tokens()->delete();

        return ['ok' => true];
    }

    /** DELETE /api/account — Suppression définitive */
    public function destroy(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'password' => ['required', 'string'],
        ]);

        if (! Hash::check($data['password'], $user->password)) {
            return response()->json([
                'message' => 'Mot de passe incorrect.',
            ], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->noContent();
    }

    /** PATCH /api/account/profile — Mise à jour du profil (rôle-specific) */
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'name'    => ['sometimes', 'string', 'min:2', 'max:120'],
            'phone'   => ['sometimes', 'nullable', 'string', 'max:40'],
            'bio'     => ['sometimes', 'nullable', 'string', 'max:2000'],
            'city'    => ['sometimes', 'nullable', 'string', 'max:120'],
            'country' => ['sometimes', 'nullable', 'string', 'max:80'],
        ]);

        $user->update($data);

        return ['user' => $user->fresh()];
    }

    /** PATCH /api/account/preferences — Préférences utilisateur */
    public function updatePreferences(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'locale'              => ['sometimes', 'string', 'max:10'],
            'timezone'            => ['sometimes', 'string', 'max:64'],
            'notifications_email' => ['sometimes', 'boolean'],
            'notifications_push'  => ['sometimes', 'boolean'],
            'theme'               => ['sometimes', 'string', 'max:20'],
        ]);

        // Si les préférences sont stockées dans une colonne JSON `preferences`
        $prefs = is_array($user->preferences) ? $user->preferences : [];
        $user->update(['preferences' => array_merge($prefs, $data)]);

        return ['user' => $user->fresh()];
    }
}