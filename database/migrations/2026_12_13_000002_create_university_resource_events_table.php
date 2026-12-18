<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('university_interest_students', function (Blueprint $t) {
            $t->id();
            $t->foreignId('interest_id')->constrained('university_resource_interests')->cascadeOnDelete();
            $t->foreignId('student_id')->constrained('university_students')->cascadeOnDelete();
            $t->string('status', 30);
            $t->text('company_comment')->nullable();
            $t->text('university_comment')->nullable();
            $t->timestamps();
            $t->unique(['interest_id', 'student_id']);
        });
        Schema::create('university_interest_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('interest_id')->constrained('university_resource_interests')->cascadeOnDelete();
            $t->foreignId('student_id')->constrained('university_students')->cascadeOnDelete();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('from_status', 30);
            $t->string('to_status', 30);
            $t->text('comment')->nullable();
            $t->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_interest_events');
        Schema::dropIfExists('university_interest_students');
    }
};
