<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Deslocamento extends Model
{
    protected $table = 'deslocamentos';

    protected $fillable = [
        'custo',
        'meio',
        'partida',
        'chegada',
        'aula_id',
        'user_id',
        'origem_id',
        'destino_id',
    ];

    protected function casts(): array
    {
        return [
            'custo' => 'decimal:2',
            'partida' => 'datetime:H:i',
            'chegada' => 'datetime:H:i',
        ];
    }

    public const MEIOS = [
        'andando' => 'A pé',
        'bicicleta' => 'Bicicleta',
        'patinete' => 'Patinete',
        'moto' => 'Moto',
        'carro' => 'Carro',
        'ônibus' => 'Ônibus',
        'van' => 'Van',
        'outro' => 'Outro',
    ];

    public static function meios(): array
    {
        return collect(self::MEIOS)
            ->map(function ($nome, $id) {
                return [
                    'id' => $id,
                    'nome' => $nome,
                ];
            })
            ->values()
            ->all();
    }

    public function aula(): BelongsTo
    {
        return $this->belongsTo(Aula::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function origem(): BelongsTo
    {
        return $this->belongsTo(Endereco::class, 'origem_id');
    }

    public function destino(): BelongsTo
    {
        return $this->belongsTo(Endereco::class, 'destino_id');
    }
}
