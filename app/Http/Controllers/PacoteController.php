<?php

namespace App\Http\Controllers;

use App\Helpers\Filtra;
use App\Helpers\Trata;
use App\Http\Requests\Settings\PacoteRequest;
use App\Models\Turma;
use App\Models\Pacote;
use App\Models\Aula;
use App\Models\Aluno;
use App\Models\Matricula;
use App\Models\User;
use App\Models\Endereco;
use App\Models\Nucleo;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Illuminate\Support\Carbon;
use Illuminate\Http\Request;

class PacoteController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     */
    public function index()
    {
        try {
            extract(request()->all());
            $pacotes = Pacote::query();

            $pacotes
                ->leftJoin('aulas', 'pacotes.id', 'aulas.pacote_id')
                ->leftJoin('matriculas', 'pacotes.id', 'matriculas.pacote_id')
                ->select(['pacotes.*'])->groupBy('pacotes.id');
            
            $pacotes->with([
                'aulas.turma',
            ]);

            if (isset($matriculas)) $pacotes = Filtra::resultado($pacotes, $matriculas, 'matriculas.id')->with('matriculas');
            if (isset($aulas)) $pacotes = Filtra::resultado($pacotes, $aulas, 'aulas.id')->with('aulas');
            if (isset($turmaId)) $pacotes = Filtra::resultado($pacotes, $turmaId, 'turmas.id')->with('turma');
            if (isset($ativo)) $pacotes = $pacotes->where('ativo', $ativo);

            $pagination = Trata::resultado($pacotes, 'pacotes.id'); // Ordenação por pacote.

            return isWeb()
                ? Inertia::render('pacotes/index', [
                    'pagination' => $pagination,
                    'turmas' => Turma::all(),
                    'aulas' => Aula::all()->unique('dia')->values(),
                    'matriculas' => Matricula::all()
                ])
                : response($pacotes);
        } catch (\Throwable $th) {
            $mensagem = Trata::erro($th);

            return isWeb()
                ? redirect()->route('dashboard')
                : response($mensagem);
        }
    }

    /**
     * Show the form for creating a new resource.
     *
     */
    public function create()
    {
        $user = auth()->user();
        if ($user && $user->is_admin) {
            $enderecos = Endereco::all();
            $turmas = Turma::all();
            $alunos = Aluno::all();
        } else {
            // endereços relacionados aos alunos do usuário
            $enderecosDosAlunos = $user->getEnderecosDosAlunos();
    
            $turmas = Nucleo::getTurmas($user->alunos->pluck("meses"));
            $alunos = $user->alunos;

            // endereços relacionados aos usuários dos professores responsáveis pelas turmas pertencentes aos núcleos disponíveis para os alunos do usuário logado
            $enderecosDosProfessores = $turmas->pluck("professor.user.endereco");

            // Merge das turmas pertencentes aos núcleos voltados para os alunos do usuário logado 
            $enderecos = $enderecosDosAlunos
                ->concat($enderecosDosProfessores)
                ->filter()
                ->unique('id')
                ->values();
        }

        $aulas = Aula::with(['alunos', 'endereco'])->get()->map(fn ($aula) => [
            ...$aula->toArray(),

            'title' => $aula->alunos->pluck('nome')->join(' - '),

            'start' => Carbon::parse($aula->dia)
                ->setTimeFromTimeString(Carbon::parse($aula->horario)->format('H:i:s'))
                ->toIso8601String(),

            'end' => Carbon::parse($aula->dia)
                ->setTimeFromTimeString(Carbon::parse($aula->horario)->format('H:i:s'))
                ->addHour()
                ->toIso8601String(),

        ])->values();

        $pacote = new Pacote([
            "valor" => 0,
            "ativo" => 0
        ]);
        $aula = new Aula([
            'dia' => "",
            'horario' => "00:00",
            'valor' => 0,
            'tempo_de_deslocamento' => 0,
            'distancia' => 0,
            'taxa_de_deslocamento' => 0,
        ]);

        $aula->setRelation('turma', $turmas[0]);
        $aula->setRelation('alunos', collect([$alunos[1]]));
        $aula->setRelation('endereco', $enderecos[0]);
        $pacote->setRelation('aulas', collect([$aula]));

        return Inertia::render('pacotes/create', [
            'pacote_inicial' => $pacote,
            'turmas' => $turmas,
            'enderecos' => $enderecos,
            'turmas' => $turmas->load("professor"),
            'alunos' => $alunos,
            'aulas' => $aulas,
        ]);
    }

    /**
     * @param  \App\Http\Requests\Settings\PacoteRequest  $request
     */
    public function store(PacoteRequest $request)
    {
        try {
            $pacote = DB::transaction(function () use ($request) {
                $dadosValidados = $request->validated();

                $aulas = $dadosValidados['aulas'] ?? [];

                unset($dadosValidados['aulas']);
                $valorPacote = 0;

                $pacote = Pacote::create([
                    'ativo' => $dadosValidados['ativo'],
                    'valor' => 0,
                ]);

                foreach ($aulas as $aulaData) {
                    $alunoIds = $aulaData['aluno_ids'] ?? [];

                    $turma = Turma::findOrFail($aulaData['turma_id']);

                    $quantidadeAlunos = count($alunoIds);

                    $taxaDeslocamento = $aulaData['taxa_de_deslocamento'] ?? 0;

                    $valorAula = ($turma->valor * $quantidadeAlunos) + $taxaDeslocamento;

                    $aula = $pacote->aulas()->create([
                        'turma_id' => $turma->id,
                        'endereco_id' => $aulaData['endereco_id'],
                        'dia' => $aulaData['dia'],
                        'horario' => $aulaData['horario'],
                        'valor' => $valorAula,
                        'taxa_de_deslocamento' => $taxaDeslocamento,
                        'tempo_de_deslocamento' => $aulaData['tempo_de_deslocamento'] ?? 0,
                        'distancia' => $aulaData['distancia'] ?? 0,
                    ]);

                    $aula->alunos()->sync($alunoIds);
                    $valorPacote += $valorAula;
                }

                $pacote->update(['valor' => $valorPacote]);

                return $pacote;
            });

            $mensagem = "Pacote {$pacote->vigencia} criado.";
        
            return isWeb()
                ? redirect()->route('pacotes.index')->with('success', $mensagem)
                : response($mensagem);
        } catch (\Throwable $th) {
            $mensagem = Trata::erro($th);

            return isWeb()
                ? redirect()->route('pacotes.index')->with('error', $mensagem)
                : response($mensagem);
        }
    }

    /**
     * Display the specified resource.
     *
     * @param  \App\Models\Pacote  $pacote
     */
    public function show(Pacote $pacote)
    {
        try {
            return isWeb()
                ? Inertia::render('pacotes/show', [
                    'pacote' => $pacote,
                    'turma' => $pacote->turma,
                    'aulas' => $pacote->aulas->load('endereco'),
                    'matriculas' => $pacote->matriculas,
                ])
                : response($pacote);
        } catch (\Throwable $th) {
            $mensagem = Trata::erro($th);

            return isWeb()
                ? redirect()->route('pacotes.index')
                : response($mensagem);
        }
    }

    public function aulasDoMes(Request $request, Pacote $pacote)
    {
        $mes = $request->query('mes', now()->format('Y-m'));

        if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $mes)) return response()->json(['message' => 'Mês inválido.'], 422);

        $inicioMes = Carbon::createFromFormat('!Y-m', $mes)->startOfMonth();
        $fimMes = $inicioMes->copy()->endOfMonth();

        $aulas = Aula::with([
                'endereco',
                'alunos',
                'turma',
            ])
            ->whereBetween('dia', [
                $inicioMes->toDateString(),
                $fimMes->toDateString(),
            ])
            ->get()
            ->map(function ($aula) {
                $inicio = Carbon::parse(
                    $aula->getRawOriginal('dia')
                )->setTimeFromTimeString(
                    Carbon::parse($aula->getRawOriginal('horario'))->format('H:i:s')
                );

                return [
                    ...$aula->getAttributes(),
                    'endereco' => $aula->endereco
                        ? $aula->endereco->getAttributes()
                        : null,
                    'alunos' => $aula->alunos->map(function ($aluno) {
                        return $aluno->getAttributes();
                    })->values(),
                    'turma' => $aula->turma
                        ? [
                            ...$aula->turma->getAttributes(),
                            'professor' => $aula->turma->professor
                                ? [
                                    ...$aula->turma->professor->getAttributes(),
                                    'user' => $aula->turma->professor->user
                                        ? [
                                            ...$aula->turma->professor->user->getAttributes(),
                                            'endereco' => $aula->turma->professor->user->endereco
                                                ? $aula->turma->professor->user->endereco->getAttributes()
                                                : null,
                                        ] : null,
                                ] : null,
                        ] : null,
                    'title' => $aula->alunos->pluck('nome')->join(' - '),
                    'start' => $inicio->toIso8601String(),
                    'end' => $inicio->copy()
                        ->addHour()
                        ->toIso8601String(),
                ];
            })->values();

        return response()->json([
            'aulas' => $aulas,
            'mes' => $mes,
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param  \App\Models\Pacote  $pacote
     */
    public function edit(Request $request, Pacote $pacote)
    {
        try {
            $mes = $request->query('mes')
                ?? session('pacotes.mes')
                ?? now()->format('Y-m');

            if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $mes)) {
                $mes = now()->format('Y-m');
            }

            session()->put('pacotes.mes', $mes);

            $inicioMes = Carbon::createFromFormat('!Y-m', $mes)
                ->startOfMonth();

            $fimMes = $inicioMes->copy()->endOfMonth();

            $dataInicio = $inicioMes->toDateString();
            $dataFim = $fimMes->toDateString();

            $user = auth()->user();

            $temRegistros = Aula::whereBetween('dia', [
                $dataInicio,
                $dataFim
            ])->exists();

            if (!$temRegistros) {
                Inertia::render('pacotes/edit', [
                    'pacote' => [
                        ...$pacote->getAttributes(),
                        'aulas' => $aulasPacote,
                    ],
                    'aulas' => [],
                    'turmas' => [],
                    'enderecos' => [],
                    'alunos' => [],
                    'mes' => $mes,
                ]);
            }
            
            $turmas = Turma::all()->load(['professor']);
            $enderecos = $user && $user->is_admin
                ? Endereco::all()
                : $user->enderecos;

            $alunos = $user && $user->is_admin
                ? Aluno::all()
                : $user->alunos;

            // Aulas pertencentes ao pacote que está sendo editado.
            $pacote->load([
                'aulas.endereco',
                'aulas.alunos',
                'aulas.turma.professor.users.endereco'
            ]);

            $aulasPacote = $pacote->aulas->map(function ($aula) {
                $inicio = \Carbon\Carbon::parse($aula->dia)
                    ->setTimeFromTimeString(\Carbon\Carbon::parse($aula->horario)->format('H:i:s'));

                return [
                    ...$aula->attributesToArray(),
                    'endereco' => $aula->endereco
                        ? $aula->endereco->getAttributes()
                        : null,
                    'alunos' => $aula->alunos->map(function ($aluno) {
                        return $aluno->getAttributes();
                    })->values(),
                    'turma' => $aula->turma
                        ? [
                            ...$aula->turma->getAttributes(),
                            'valor_formatado' => $aula->turma->valor_formatado,
                            'professor' => $aula->turma->professor
                                ? [
                                    ...$aula->turma->professor->getAttributes(),
                                    'user' => $aula->turma->professor->user
                                        ? [
                                            ...$aula->turma->professor->user->getAttributes(),
                                            'endereco' => $aula->turma->professor->user->endereco
                                                ? $aula->turma->professor->user->endereco->getAttributes()
                                                : null,
                                        ] : null,
                                ] : null,
                        ] : null,
                    'title' => $aula->alunos->pluck('nome')->join(' - '),
                    'start' => $inicio->toIso8601String(),
                    'end' => $inicio->copy()->addHour()->toIso8601String(),
                ];
            })->values();

            // Todas as aulas cadastradas, independentemente do pacote.
            $queryAulas = Aula::with([
                    'endereco',
                    'alunos',
                    'turma',
                ])
                ->whereBetween('dia', [
                    $dataInicio,
                    $dataFim
                ])
                ->get();

            $todasAulas = $queryAulas->map(function ($aula) {
                $inicio = Carbon::parse($aula->getRawOriginal('dia'))
                    ->setTimeFromTimeString(\Carbon\Carbon::parse($aula->getRawOriginal('horario'))->format('H:i:s'));

                return [
                    ...$aula->getAttributes(),
                    'endereco' => $aula->endereco
                        ? $aula->endereco->getAttributes()
                        : null,
                    'alunos' => $aula->alunos->map(function ($aluno) {
                        return $aluno->getAttributes();
                    })->values(),
                    'turma' => $aula->turma
                        ? [
                            ...$aula->turma->getAttributes(),
                            'valor_formatado' => $aula->turma->valor_formatado,
                            'professor' => $aula->turma->professor
                                ? [
                                    ...$aula->turma->professor->getAttributes(),
                                    'user' => $aula->turma->professor->user
                                        ? [
                                            ...$aula->turma->professor->user->getAttributes(),
                                            'endereco' => $aula->turma->professor->user->endereco
                                                ? $aula->turma->professor->user->endereco->getAttributes()
                                                : null,
                                        ] : null,
                                ] : null,
                        ] : null,
                    'title' => $aula->alunos->pluck('nome')->join(' - '),
                    'start' => $inicio->toIso8601String(),
                    'end' => $inicio->copy()->addHour()->toIso8601String(),
                ];
            });
 
            return Inertia::render('pacotes/edit', [
                'pacote' => [
                    ...$pacote->getAttributes(),
                    'aulas' => $aulasPacote,
                ],
                'aulas' => $todasAulas,
                'turmas' => $turmas->map(function ($turma) {
                    return [
                        ...$turma->getAttributes(),
                        'valor_formatado' => $turma->valor_formatado,
                        'professor' => $turma->professor
                            ? $turma->professor->getAttributes()
                            : null,
                    ];
                })->values(),
                'enderecos' => $enderecos->map(function ($endereco) {
                    return $endereco->getAttributes();
                })->values(),
                'alunos' => $alunos->map(function ($aluno) {
                    return $aluno->getAttributes();
                })->values(),
                'mes' => $mes,
            ]);
        } catch (\Throwable $th) {
            $mensagem = Trata::erro($th);

            return redirect()->route('pacotes.index');
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  App\Http\Requests\Settings\PacoteRequest;  $request
     * @param  \App\Models\Pacote  $pacote
     */
    public function update(PacoteRequest $request, Pacote $pacote)
    {
        try {
            DB::transaction(function () use ($request, $pacote) {
                $dadosValidados = $request->validated();

                $pacote->update([
                    'ativo' => $dadosValidados['ativo'],
                    'valor' => $dadosValidados['valor'],
                ]);

                $aulasRecebidas = $dadosValidados['aulas'] ?? [];

                // IDs das aulas que continuam no pacote
                $idsRecebidos = collect($aulasRecebidas)
                    ->pluck('id')
                    ->filter()
                    ->values()
                    ->all();

                // Exclui somente as aulas que foram desmarcadas
                $pacote->aulas()
                    ->whereNotIn('id', $idsRecebidos)
                    ->get()
                    ->each(function ($aula) {
                        $aula->alunos()->detach();
                        $aula->delete();
                    });

                foreach ($aulasRecebidas as $aulaData) {
                    $alunoIds = $aulaData['aluno_ids'] ?? [];

                    unset($aulaData['aluno_ids']);

                    if (!empty($aulaData['id'])) {
                        // Atualiza uma aula que já existe
                        $aula = $pacote->aulas()
                            ->findOrFail($aulaData['id']);

                        $aula->update($aulaData);
                    } else {
                        // Cria uma aula nova
                        unset($aulaData['id']);

                        $aula = $pacote->aulas()->create($aulaData);
                    }

                    // Atualiza os alunos vinculados à aula
                    $aula->alunos()->sync($alunoIds);
                }
            });

            $pacote->refresh();

            $mensagem = "Pacote {$pacote->vigencia} editado.";

            return isWeb()
                ? redirect()->route('pacotes.edit', $pacote->id)->with('success', $mensagem)
                : response($mensagem);

        } catch (\Throwable $th) {
            $mensagem = Trata::erro($th);

            return isWeb()
                ? redirect()->route('pacotes.index')->with('error', $mensagem)
                : response($mensagem);
        }
    }



    /**
     * Remove the specified resource from storage.
     *
     * @param  \App\Models\Pacote  $pacote
     */
    public function destroy(Pacote $pacote)
    {
        try {
            DB::beginTransaction();

            // 1. Guarda a vigência antes de deletar o registro
            $vigencia = $pacote->vigencia;

            // 2. Remove os vínculos na tabela pivô (alunos_aulas) e deleta cada aula
            $pacote->aulas()->each(function ($aula) {
                $aula->alunos()->detach();
                $aula->delete();
            });

            // 3. Tenta excluir o pacote e notificar
            $excluido = Trata::exclusao($pacote, 'Pacote');

            if (! $excluido) {
                DB::rollBack();

                $erro = "Não foi possível excluir o pacote {$vigencia}.";

                return isWeb()
                    ? redirect()->route('pacotes.index')->with('error', $erro)
                    : response($erro, 422);
            }

            DB::commit();

            $mensagem = "Pacote {$vigencia} deletado.";

            return isWeb()
                ? redirect()->route('pacotes.index')->with('success', $mensagem)
                : response($mensagem);
        } catch (\Throwable $th) {
            DB::rollBack();
            $mensagem = Trata::erro($th);

            return isWeb()
                ? redirect()->route('pacotes.index')->with('error', $mensagem)
                : response($mensagem, 500);
        }
    }

}
