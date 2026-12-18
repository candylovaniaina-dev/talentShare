<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Créneaux : format (visio / présentiel / téléphone) + lien Jitsi généré
        Schema::table('university_interview_slots', function (Blueprint $t) {
            $t->string('mode', 20)->default('video')->after('duration_minutes'); // video | onsite | phone
            $t->string('meeting_url', 500)->nullable()->after('location');
            $t->timestamp('booked_at')->nullable();
        });

        // Journal : on y range aussi les échanges (entretiens, messages) pour que l'université suive tout
        Schema::table('university_interest_events', function (Blueprint $t) {
            $t->string('kind', 20)->default('status')->after('student_id'); // status | interview | message
            $t->json('meta')->nullable();
        });

        // Convention tripartite : clauses + dates de cycle de vie
        Schema::table('university_conventions', function (Blueprint $t) {
            $t->json('terms')->nullable();
            $t->timestamp('submitted_at')->nullable();
            $t->timestamp('fully_signed_at')->nullable();
        });

        Schema::create('university_convention_signatures', function (Blueprint $t) {
            $t->id();
            $t->foreignId('convention_id')->constrained('university_conventions')->cascadeOnDelete();
            $t->string('party', 12); // university | company | student
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('signer_name', 160);
            $t->string('document_hash', 64);
            $t->string('ip', 45)->nullable();
            $t->string('user_agent', 255)->nullable();
            $t->timestamp('signed_at')->useCurrent();
            $t->unique(['convention_id', 'party']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_convention_signatures');
        Schema::table('university_conventions', fn (Blueprint $t) => $t->dropColumn(['terms', 'submitted_at', 'fully_signed_at']));
        Schema::table('university_interest_events', fn (Blueprint $t) => $t->dropColumn(['kind', 'meta']));
        Schema::table('university_interview_slots', fn (Blueprint $t) => $t->dropColumn(['mode', 'meeting_url', 'booked_at']));
    }
};