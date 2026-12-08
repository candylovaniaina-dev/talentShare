<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Assistant\AssistantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use RuntimeException;

class AssistantController extends Controller
{
    /** Nombre maximum de messages par utilisateur et par jour. */
    private const DAILY_LIMIT = 60;

    public function chat(Request $request, AssistantService $assistant): JsonResponse
    {
        $data = $request->validate([
            'messages'           => ['required', 'array', 'min:1', 'max:40'],
            'messages.*.role'    => ['required', 'in:user,assistant'],
            'messages.*.content' => ['required', 'string', 'max:4000'],
        ]);

        if (!config('services.gemini.key')) {
            return response()->json([
                'message' => "L'assistant n'est pas encore configuré.",
            ], 503);
        }

        $user = $request->user();
        $key  = "assistant:day:{$user->id}";

        if (RateLimiter::tooManyAttempts($key, self::DAILY_LIMIT)) {
            return response()->json([
                'message' => "Tu as atteint la limite de messages pour aujourd'hui. Reviens demain !",
            ], 429);
        }

        try {
            $reply = $assistant->chat($user, $data['messages']);
        } catch (RuntimeException $e) {
            // 429 = quota gratuit Gemini atteint (global) ; 503 = modèle surchargé
            if (in_array($e->getCode(), [429, 503], true)) {
                return response()->json([
                    'message' => $this->withDebug("Tali est très sollicité en ce moment. Réessaie dans une minute.", $e),
                ], 429);
            }

            report($e);

            return response()->json([
                'message' => $this->withDebug('Tali est momentanément indisponible. Réessaie dans un instant.', $e),
            ], 503);
        } catch (\Throwable $e) {
            report($e);

            return response()->json([
                'message' => $this->withDebug('Tali est momentanément indisponible. Réessaie dans un instant.', $e),
            ], 503);
        }

        // On ne compte que les échanges réussis, avec une fenêtre de 24 h
        RateLimiter::hit($key, 86400);

        return response()->json(['reply' => $reply]);
    }

    /**
     * En développement (APP_DEBUG=true), ajoute la vraie cause de l'erreur au message
     * pour la voir directement dans le chat. En production, rien n'est ajouté.
     */
    private function withDebug(string $message, \Throwable $e): string
    {
        return config('app.debug')
            ? $message . ' [DEBUG : ' . mb_substr($e->getMessage(), 0, 300) . ']'
            : $message;
    }
}