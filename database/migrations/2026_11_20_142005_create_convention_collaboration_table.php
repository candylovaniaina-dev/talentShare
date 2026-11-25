<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Emplacement : database/migrations/2026_11_20_000001_convention_collaboration.php */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('university_conventions', function (Blueprint $t) {
            $t->timestamp('started_at')->nullable();
        });

        Schema::create('university_convention_documents', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('convention_id')->index();
            $t->unsignedBigInteger('uploaded_by')->nullable();
            $t->string('party', 20);                       // university | company
            $t->string('type', 30)->default('attachment'); // contract | agreement | attachment | other
            $t->string('original_name');
            $t->string('path');
            $t->unsignedBigInteger('size')->default(0);
            $t->string('notes', 500)->nullable();
            $t->timestamps();

            $t->foreign('convention_id')->references('id')->on('university_conventions')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('university_convention_documents');
        Schema::table('university_conventions', fn (Blueprint $t) => $t->dropColumn('started_at'));
    }
};