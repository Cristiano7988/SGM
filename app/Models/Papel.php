<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Papel extends Model
{
    protected $table = 'papeis';

    public $timestamps = false;

    protected $fillable = [
        'tipo',
    ];

    public function inscricoes(): BelongsToMany
    {
        return $this->belongsToMany(
            Inscricao::class,
            'inscricao_papel',
            'papel_id',
            'inscricao_id'
        );
    }
}
