<?php

use App\Http\Controllers\AlunoController;
use App\Http\Controllers\EnderecoController;
use App\Http\Controllers\Auth\UserController;
use App\Http\Controllers\NucleoController;
use App\Http\Controllers\PacoteController;
use App\Http\Controllers\TurmaController;
use App\Http\Controllers\MatriculaController;
use App\Http\Controllers\ProfessorController;
use App\Http\Controllers\DashboardController;
use App\Http\Middleware\calculaIdadeDoAluno;
use App\Http\Middleware\ChecaSeEAdmin;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;


Route::middleware(['auth', 'verified'])->group(function () {
    /**
     * ROTAS ADMINISTRATIVAS
    */
    Route::middleware(ChecaSeEAdmin::class)->group(function () {
        Route::resource('nucleos', NucleoController::class)->except(['index', 'show']);
        Route::resource('turmas', TurmaController::class)->except(['index', 'show']);
        Route::resource('matriculas', MatriculaController::class)->except(['index', 'create', 'store', 'show']);
    });

    /**
     * ROTAS DE USUÁRIO COMUM
    */
    Route::prefix('dashboard')->group(function () {
        Route::get('/', [DashboardController::class, 'dashboard'])->name('dashboard');
        Route::get('/linha/aulas', [DashboardController::class, 'aulas_em_linha'])->name('dashboard.linha.aulas');
        Route::get('/funil/aulas', [DashboardController::class, 'models_em_funil'])->name('dashboard.funil.models');
        Route::get('/barra/turmas', [DashboardController::class, 'turmas_em_barra'])->name('dashboard.barras.turmas');
        Route::get('/torta/alunos', [DashboardController::class, 'alunos_em_torta'])->name('dashboard.torta.alunos');
    });

    Route::middleware(calculaIdadeDoAluno::class)
        ->resource('nucleos', NucleoController::class)->only(['index', 'show']);
        
    Route::resource('turmas', TurmaController::class)->only(['index', 'show']);
    Route::get('pacotes/aulas-mes', [PacoteController::class, 'aulasDoMes'])->name('pacotes.aulas-mes');
    Route::resource('pacotes', PacoteController::class)->except(['edit']);
    Route::resource('matriculas', MatriculaController::class)->only(['index', 'create', 'store', 'show']);
    Route::resource('alunos', AlunoController::class);
    Route::resource('enderecos', EnderecoController::class);
    Route::resource('users', UserController::class);
    Route::resource('professores', ProfessorController::class)->parameters(['professores' => 'professor']);
});

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
