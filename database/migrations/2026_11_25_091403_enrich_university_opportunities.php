<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Emplacement : database/migrations/2026_11_24_120000_enrich_university_opportunities.php */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('university_opportunities', function (Blueprint $t) {
            $t->string('cover_path')->nullable();
            $t->string('location', 150)->nullable();
            $t->string('duration', 80)->nullable();
            $t->unsignedSmallInteger('positions')->nullable();
            $t->json('skills')->nullable();
            $t->string('contact_email', 150)->nullable();
            $t->string('external_url', 300)->nullable();
            $t->string('attachment_path')->nullable();
            $t->string('attachment_name')->nullable();
            $t->unsignedInteger('views_count')->default(0);
        });

        Schema::create('university_opportunity_applications', function (Blueprint $t) {
            $t->id();
            $t->foreignId('university_opportunity_id')->constrained('university_opportunities')->cascadeOnDelete();
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('application_id')->nullable()->constrained('applications')->nullOnDelete();
            $t->text('cover_letter')->nullable();
            $t->string('cv_path')->nullable();
            // sent · viewed · shortlisted · forwarded · accepted · rejected
            $t->string('status', 20)->default('sent');
            $t->text('university_note')->nullable();
            $t->timestamp('decided_at')->nullable();
            $t->timestamps();
            $t->unique(['university_opportunity_id', 'user_id'], 'uoa_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_opportunity_applications');
        Schema::table('university_opportunities', function (Blueprint $t) {
            $t->dropColumn(['cover_path', 'location', 'duration', 'positions', 'skills', 'contact_email', 'external_url', 'attachment_path', 'attachment_name', 'views_count']);
        });
    }
};