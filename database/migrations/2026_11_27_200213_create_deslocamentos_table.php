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
        Schema::create('deslocamentos', function (Blueprint $table) {
            $table->id();
            $table->decimal('custo', 10, 2)->nullable();
            $table->enum('meio', [
                'andando',
                'bicicleta',
                'patinete',
                'moto',
                'carro',
                'ônibus',
                'van',
                'outro',
            ])->default('carro');
            $table->time('partida')->nullable();
            $table->time('chegada')->nullable();
            $table->foreignId('aula_id')->constrained('aulas')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('origem_id')->constrained('enderecos')->cascadeOnDelete();
            $table->foreignId('destino_id')->constrained('enderecos')->cascadeOnDelete();
            
            $table->timestamps();
            $table->unique([ 'aula_id', 'user_id', 'origem_id', 'destino_id', 'meio' ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('deslocamentos');
    }
};
