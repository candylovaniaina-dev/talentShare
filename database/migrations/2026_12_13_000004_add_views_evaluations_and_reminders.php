<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('university_resource_views', function (Blueprint $t) {
            $t->id();
            $t->foreignId('offer_id')->constrained('university_resource_offers')->cascadeOnDelete();
            $t->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $t->unsignedInteger('views')->default(1);
            $t->timestamp('first_viewed_at')->useCurrent();
            $t->timestamp('last_viewed_at')->useCurrent();
            $t->unique(['offer_id', 'company_id']);
        });
        Schema::create('university_evaluations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('convention_id')->constrained('university_conventions')->cascadeOnDelete();
            $t->string('rater', 20); // company, university
            $t->unsignedTinyInteger('score');
            $t->string('comment', 1000)->nullable();
            $t->timestamps();
            $t->unique(['convention_id', 'rater']);
        });
        Schema::table('university_interest_students', function (Blueprint $t) {
            $t->timestamp('reminded_at')->nullable();
            $t->unsignedTinyInteger('reminder_count')->default(0);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_resource_views');
        Schema::dropIfExists('university_evaluations');
        Schema::table('university_interest_students', fn (Blueprint $t) => $t->dropColumn(['reminded_at', 'reminder_count']));
    }
};
