<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class CreateAdmin extends Command
{
    protected $signature = 'admin:create {email? : Email de l\'admin} {--name= : Nom complet} {--password= : Mot de passe (min. 10 caractères)}';

    protected $description = 'Crée (ou promeut) un compte administrateur TalentShare';

    public function handle(): int
    {
        $email    = $this->argument('email') ?: $this->ask('Email de l\'administrateur');
        $name     = $this->option('name') ?: $this->ask('Nom complet', 'Administrateur TalentShare');
        $password = $this->option('password') ?: $this->secret('Mot de passe (min. 10 caractères)');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('Email invalide.');
            return self::FAILURE;
        }
        if (strlen((string) $password) < 10) {
            $this->error('Le mot de passe doit contenir au moins 10 caractères.');
            return self::FAILURE;
        }

        $existing = User::withTrashed()->where('email', $email)->first();

        if ($existing) {
            if (!$this->confirm("Un compte existe déjà pour {$email}. Le transformer en administrateur ?")) {
                return self::SUCCESS;
            }
            if ($existing->trashed()) {
                $existing->restore();
            }
            $existing->forceFill([
                'role'              => 'admin',
                'status'            => 'active',
                'password'          => $password, // hashé par le cast
                'email_verified_at' => $existing->email_verified_at ?? now(),
            ])->save();
            $this->info("Compte {$email} promu administrateur.");
            return self::SUCCESS;
        }

        // withoutEvents : pas de profil professionnel pour un admin
        User::withoutEvents(function () use ($email, $name, $password) {
            $user = new User();
            $user->forceFill([
                'name'              => $name,
                'email'             => $email,
                'password'          => $password, // hashé par le cast
                'role'              => 'admin',
                'status'            => 'active',
                'email_verified_at' => now(),
            ])->save();
        });

        $this->info("Administrateur créé : {$email}");
        return self::SUCCESS;
    }
}
