<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('university_resource_interests', function (Blueprint $table) {
            $table->id();
            
            // Lien vers l'offre de ressource (offer_id comme défini dans ton modèle)
            $table->foreignId('offer_id')->constrained('university_resource_offers')->cascadeOnDelete();
            
            // Lien vers l'entreprise (company_id)
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            
            $table->text('message')->nullable();
            $table->date('start_date')->nullable();
            
            // Statuts : pending, accepted, declined, withdrawn
            $table->string('status', 20)->default('pending'); 
            
            // Date de réponse (responded_at comme défini dans ton modèle)
            $table->timestamp('responded_at')->nullable();
            
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_resource_interests');
    }
};