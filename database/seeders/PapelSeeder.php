<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Papel;

class PapelSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $papeis = [
            'consumidor',
            'professor',
            'gestor',
        ];

        foreach ($papeis as $papel) {
            Papel::firstOrCreate([
                'tipo' => $papel,
            ]);
        }
    }
}
