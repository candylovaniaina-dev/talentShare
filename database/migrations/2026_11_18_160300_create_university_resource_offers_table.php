<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('university_resource_offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('university_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('type', 30); // stage, alternance, premier_emploi, mission, autre
            $table->text('description')->nullable();
            $table->json('skills')->nullable();
            $table->date('available_from')->nullable();
            $table->unsignedSmallInteger('duration_months')->nullable();
            $table->date('deadline')->nullable();
            $table->foreignId('target_company_id')->nullable()->constrained('companies')->nullOnDelete();
            $table->unsignedBigInteger('resource_request_id')->nullable();
            $table->string('status', 20)->default('published'); // published, filled, closed
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // Table pivot pour lier les étudiants à une offre de ressource
        Schema::create('university_resource_offer_student', function (Blueprint $table) {
            $table->id();
            $table->foreignId('university_resource_offer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('university_student_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_resource_offer_student');
        Schema::dropIfExists('university_resource_offers');
    }
};