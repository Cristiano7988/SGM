<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Turma extends Model
{
    use HasFactory;

    protected $fillable = [
        'nome',
        'descricao',
        'valor',
        'imagem',
        'vagas_preenchidas',
        'vagas_ofertadas',
        'disponivel',
        'zoom',
        'zoom_id',
        'zoom_senha',
        'whatsapp',
        'spotify',
        'nucleo_id',
        'professor_id'
    ];

    protected $with = [
        'nucleo'
    ];

    protected $casts = [
        'disponivel' => 'boolean',
        'vagas_ofertadas' => 'integer',
        'vagas_preenchidas' => 'integer',
        'descricao' => 'string'
    ];

    protected $appends = ['alunos', 'vagas_preenchidas', 'paragrafos_da_descricao', 'valor_formatado'];

    public function getValorFormatadoAttribute()
    {
        return "R$ " . number_format($this->valor, 2, ',', '.');
    }

    function getParagrafosDaDescricaoAttribute(): array
    {
        $descricao = $this->attributes['descricao'] ?? "";
        return explode("\n\n", $descricao);
    }

    function getVagasPreenchidasAttribute(): int
    {
        return 0;//$this->matriculas->filter(function ($m) { return !$m->vencida; })->count();
    }

    public static function allDisponiveis()
    {
        return self::withCount('matriculas')
            ->whereRaw('matriculas_count < vagas_ofertadas')
            ->where('disponivel', true)
            ->get();
    }

    public function getAlunosAttribute()
    {
        return $this->aulas
            ->flatMap(fn ($aula) => $aula->alunos)
            ->unique('id')
            ->values();
    }

    public function nucleo()
    {
        return $this->belongsTo(Nucleo::class);
    }

    public function professor()
    {
        return $this->belongsTo(Professor::class);
    }

    public function matriculas()
    {
        return $this->hasManyThrough(Matricula::class, Pacote::class);
    }

    public function aulas()
    {
        return $this->hasMany(Aula::class);
    }
}
