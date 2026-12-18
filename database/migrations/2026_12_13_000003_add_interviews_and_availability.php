<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('university_interest_students', function (Blueprint $t) {
            $t->boolean('student_available')->nullable();
            $t->timestamp('student_answered_at')->nullable();
        });
        Schema::create('university_interview_slots', function (Blueprint $t) {
            $t->id();
            $t->foreignId('selection_id')->constrained('university_interest_students')->cascadeOnDelete();
            $t->dateTime('starts_at');
            $t->unsignedSmallInteger('duration_minutes')->default(30);
            $t->string('location', 500)->nullable();
            $t->string('status', 20)->default('proposed'); // proposed, booked, cancelled
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_interview_slots');
        Schema::table('university_interest_students', fn (Blueprint $t) => $t->dropColumn(['student_available', 'student_answered_at']));
    }
};
