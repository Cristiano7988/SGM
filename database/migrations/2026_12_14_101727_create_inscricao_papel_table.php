<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('inscricao_papel', function (Blueprint $table) {
            $table->id();

            $table->foreignId('inscricao_id')
                ->constrained('inscricoes')
                ->cascadeOnDelete();

            $table->foreignId('papel_id')
                ->constrained('papeis')
                ->cascadeOnDelete();

            $table->unique(['inscricao_id', 'papel_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('inscricao_papel');
    }
};
