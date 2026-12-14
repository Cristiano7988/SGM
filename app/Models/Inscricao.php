<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Inscricao extends Model
{
    protected $table = 'inscricoes';

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'nucleo_id',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function nucleo(): BelongsTo
    {
        return $this->belongsTo(Nucleo::class);
    }

    public function papeis(): BelongsToMany
    {
        return $this->belongsToMany(
            Papel::class,
            'inscricao_papel',
            'inscricao_id',
            'papel_id'
        );
    }
}
