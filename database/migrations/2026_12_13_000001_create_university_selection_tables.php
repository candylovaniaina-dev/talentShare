<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('university_resource_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('offer_id')->constrained('university_resource_offers')->cascadeOnDelete();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('action', 30);
            $t->string('from_status', 20)->nullable();
            $t->string('to_status', 20);
            $t->string('note', 500)->nullable();
            $t->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_resource_events');
    }
};
