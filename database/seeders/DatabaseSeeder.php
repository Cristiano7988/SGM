<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * @return void
     */
    public function run()
    {
        $this->call([
            FormaDePagamentoSeeder::class,
            MarcacaoSeeder::class,
            MedidaSeeder::class,
            SituacaoSeeder::class,
            UserSeeder::class,
            PapelSeeder::class
        ]);
    }
}
