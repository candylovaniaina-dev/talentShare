<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. On supprime l'ancienne table si elle existe (celle avec le mauvais nom)
        Schema::dropIfExists('university_resource_offer_student');

        // 2. On crée la table avec le nom exact attendu par le modèle
        Schema::create('university_resource_offer_students', function (Blueprint $table) {
            $table->id();
            // Le modèle attend 'offer_id'
            $table->foreignId('offer_id')->constrained('university_resource_offers')->cascadeOnDelete();
            // Le modèle attend 'student_id'
            $table->foreignId('student_id')->constrained('university_students')->cascadeOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_resource_offer_students');
    }
};