<?php

namespace App\Http\Controllers;

use App\Helpers\Filtra;
use App\Helpers\Trata;
use App\Http\Requests\Settings\PacoteRequest;
use App\Models\Turma;
use App\Models\Pacote;
use App\Models\Aula;
use App\Models\Aluno;
use App\Models\Professor;
use App\Models\Matricula;
use App\Models\User;
use App\Models\Endereco;
use App\Models\Nucleo;
use App\Models\Deslocamento;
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
        
            $pacote->load([
                'aulas.alunos',
                'aulas.turma',
                'aulas.endereco',
                'aulas.deslocamentos',
            ]);

            return response()->json([
                'session' => ['success' => $mensagem, 'error' => null],
                'pacote' => $pacote,
            ]);
        } catch (\Throwable $th) {
            $mensagem = Trata::erro($th);

            if ($request->expectsJson()) {
                return response()->json([
                    'session' => ['error' => $mensagem, 'success' => null],
                ], 500);
            }

            return redirect()
                ->route('pacotes.index')
                ->with('error', $mensagem);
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

    public function aulasDoMes(Request $request)
    {
        $mes = $request->query('mes', now()->format('Y-m'));

        if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $mes)) return response()->json(['session' => ['error' => 'Mês inválido.'], 'success' => null], 422);

        $inicioMes = Carbon::createFromFormat('!Y-m', $mes)->startOfMonth();
        $fimMes = $inicioMes->copy()->addMonth()->startOfMonth();

        $inicioMes->subDay();

        $aulas = Aula::with([
                'endereco',
                'alunos',
                'turma',
                'deslocamentos'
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

                return array_merge($aula->getAttributes(), [
                    'endereco' => $aula->endereco
                        ? $aula->endereco->getAttributes()
                        : null,
                    'deslocamentos' => $aula->deslocamentos
                        ->map(function ($deslocamento) {
                            return $deslocamento->toArray();
                        })
                        ->values(),
                    'alunos' => $aula->alunos->map(function ($aluno) {
                        return $aluno->getAttributes();
                    })->values(),
                    'turma' => $aula->turma
                        ? array_merge($aula->turma->getAttributes(), [
                            'professor' => $aula->turma->professor
                            ? array_merge($aula->turma->professor->getAttributes(), [
                                    'user' => $aula->turma->professor->user
                                ? array_merge($aula->turma->professor->user->getAttributes(), [
                                            'endereco' => $aula->turma->professor->user->endereco
                                                ? $aula->turma->professor->user->endereco->getAttributes()
                                                : null,
                                ]) : null,
                            ]) : null,
                        ]) : null,
                    'title' => $aula->alunos->pluck('nome')->join(' - '),
                    'start' => $inicio->toIso8601String(),
                    'end' => $inicio->copy()
                        ->addHour()
                        ->toIso8601String(),
                ]);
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
    public function create(Request $request, Pacote $pacote = null)
    {
        try {
            $mes = $request->query('mes')
                ?? session('pacotes.mes')
                ?? now()->format('Y-m');

            if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $mes)) {
                $mes = now()->format('Y-m');
            }

            session()->put('pacotes.mes', $mes);

            $inicioMes = Carbon::createFromFormat('!Y-m', $mes)->startOfMonth();
            $fimMes = $inicioMes->copy()->addMonth()->startOfMonth();

            $inicioMes->subDay();

            $user = auth()->user();

            $turmas = Turma::all()->load(['professor']);
            $enderecos = $user && $user->is_admin
                ? Endereco::all()
                : $user->enderecos;

            $alunos = $user && $user->is_admin
                ? Aluno::all()
                : $user->alunos;

            $professores = $user && $user->is_admin
                ? Professor::all()
                : '$user->alunos';

            // Aulas pertencentes ao pacote que está sendo editado.
            $aulasPacote = collect();

            // Todas as aulas cadastradas, independentemente do pacote.
            $queryAulas = Aula::with([
                    'endereco',
                    'alunos',
                    'deslocamentos',
                    'turma',
                ])
                ->whereBetween('dia', [
                    $inicioMes,
                    $fimMes
                ])
                ->get();

            $todasAulas = $queryAulas->map(function ($aula) {
                $inicio = Carbon::parse($aula->getRawOriginal('dia'))
                    ->setTimeFromTimeString(\Carbon\Carbon::parse($aula->getRawOriginal('horario'))->format('H:i:s'));

                return array_merge($aula->getAttributes(), [
                    'endereco' => $aula->endereco
                        ? $aula->endereco->getAttributes()
                        : null,
                    'alunos' => $aula->alunos->map(function ($aluno) {
                        return $aluno->getAttributes();
                    })->values(),
                    'deslocamentos' => $aula->deslocamentos
                        ->map(function ($deslocamento) {
                            return $deslocamento->getAttributes();
                        })
                        ->values(),
                    'turma' => $aula->turma
                        ? array_merge($aula->turma->getAttributes(), [
                            'valor_formatado' => $aula->turma->valor_formatado,
                            'professor' => $aula->turma->professor
                                ? array_merge($aula->turma->professor->getAttributes(), [
                                    'user' => $aula->turma->professor->user
                                        ? array_merge($aula->turma->professor->user->getAttributes(), [
                                            'endereco' => $aula->turma->professor->user->endereco
                                                ? $aula->turma->professor->user->endereco->getAttributes()
                                                : null,
                                        ]) : null,
                                    ]) : null,
                                ]) : null,
                    'title' => $aula->alunos->pluck('nome')->join(' - '),
                    'start' => $inicio->toIso8601String(),
                    'end' => $inicio->copy()->addHour()->toIso8601String(),
                ]);
            });

            // Identifica todos os pacotes que possuem aulas cadastradas.
            // Identifica os pacotes que possuem aulas cadastradas.
            $idsPacotes = Aula::query()
                ->whereNotNull('pacote_id')
                ->distinct()
                ->pluck('pacote_id');

            $idsPacotes = $idsPacotes->unique()->values();

            // Carrega os pacotes e todas as suas aulas.
            $pacotesDisponiveis = Pacote::query()
                ->whereIn('id', $idsPacotes)
                ->with([
                    'aulas.endereco',
                    'aulas.alunos',
                    'aulas.turma.professor.users.endereco',
                    'aulas.deslocamentos'
                ])
                ->get()
                ->map(function ($pacoteDisponivel) {
                    return array_merge($pacoteDisponivel->getAttributes(), [
                        'aulas' => $pacoteDisponivel->aulas,
                    ]);
                })
                ->values();

            return Inertia::render('pacotes/edit', [
                'pacotesDisponiveis' => $pacotesDisponiveis,
                'aulas' => $todasAulas,
                'turmas' => $turmas->map(function ($turma) {
                    return array_merge($turma->getAttributes(), [
                        'valor_formatado' => $turma->valor_formatado,
                        'professor' => $turma->professor
                            ? $turma->professor->getAttributes()
                            : null,
                    ]);
                })->values(),
                'enderecos' => $enderecos->map(function ($endereco) {
                    return $endereco->getAttributes();
                })->values(),
                'alunos' => $alunos->map(function ($aluno) {
                    return $aluno->getAttributes();
                })->values(),
                'professores' => $professores->map(function ($professor) {
                    return $professor->getAttributes();
                })->values(),
                'meios' => Deslocamento::meios(),
                'mes' => $mes,
            ]);
        } catch (\Throwable $th) {
            $mensagem = Trata::erro($th);

            return redirect()->route('pacotes.index');
        }
    }

    private function sincronizarDeslocamentos(Aula $aula, array $deslocamentos)
    {
        $idsRecebidos = collect($deslocamentos)
            ->pluck('id')
            ->filter()
            ->values()
            ->all();

        // Remove somente os deslocamentos que foram retirados da modal.
        $aula->deslocamentos()
            ->whereNotIn('id', $idsRecebidos)
            ->delete();

        foreach ($deslocamentos as $dados) {
            $id = $dados['id'] ?? null;

            $deslocamentoData = [
                'custo' => $dados['custo'] ?? null,
                'meio' => $dados['meio'] ?? 'carro',
                'partida' => $dados['partida'] ?? null,
                'chegada' => $dados['chegada'] ?? null,
                'origem_id' => $dados['origem_id'] ?? null,
                'destino_id' => $dados['destino_id'] ?? null,
            ];

            if ($id) {
                $deslocamento = $aula->deslocamentos()->findOrFail($id);

                $deslocamento->update($deslocamentoData);
            } else {
                $aula->deslocamentos()->create(array_merge($deslocamentoData, [
                    'user_id' => auth()->id(),
                ]));
            }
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

                $idsRecebidos = collect($aulasRecebidas)
                    ->pluck('id')
                    ->filter()
                    ->values()
                    ->all();

                // Exclui somente as aulas que foram desmarcadas.
                $pacote->aulas()
                    ->whereNotIn('id', $idsRecebidos)
                    ->get()
                    ->each(function ($aula) {
                        $aula->alunos()->detach();
                        $aula->delete();
                    });

                foreach ($aulasRecebidas as $aulaData) {
                    $alunoIds = $aulaData['aluno_ids'] ?? [];

                    // Se não vier a propriedade, preserva os deslocamentos existentes.
                    $deslocamentosRecebidos = $aulaData['deslocamentos'] ?? null;

                    unset(
                        $aulaData['aluno_ids'],
                        $aulaData['deslocamentos']
                    );

                    if (!empty($aulaData['id'])) {
                        $aula = $pacote->aulas()
                            ->findOrFail($aulaData['id']);

                        $aula->update($aulaData);
                    } else {
                        unset($aulaData['id']);

                        $aula = $pacote->aulas()->create($aulaData);
                    }

                    // Atualiza os alunos vinculados à aula.
                    $aula->alunos()->sync($alunoIds);

                    // Sincroniza os deslocamentos, quando enviados.
                    if (is_array($deslocamentosRecebidos)) {
                        $this->sincronizarDeslocamentos(
                            $aula,
                            $deslocamentosRecebidos
                        );
                    }
                }
            });

            $pacote->refresh();

            $pacote->load([
                'aulas.alunos',
                'aulas.turma',
                'aulas.endereco',
                'aulas.deslocamentos',
            ]);

            $mensagem = "Pacote {$pacote->vigencia} editado.";

            if ($request->expectsJson()) {
                return response()->json([
                    'session' => ['success' => $mensagem, 'error' => null],
                    'pacote' => $pacote,
                ]);
            }

            return redirect()
                ->route('pacotes.create', $pacote->id)
                ->with('success', $mensagem);

        } catch (\Throwable $th) {
            $mensagem = Trata::erro($th);

            if ($request->expectsJson()) {
                return response()->json([
                    'session' => ['error' => $mensagem, 'success' => null],
                ], 500);
            }

            return redirect()
                ->route('pacotes.index')
                ->with('error', $mensagem);
        }
    }



    /**
     * Remove the specified resource from storage.
     *
     * @param  \App\Models\Pacote  $pacote
     */
    public function destroy(Request $request, Pacote $pacote)
    {
        try {
            $vigencia = $pacote->vigencia;

            DB::transaction(function () use ($pacote) {
                $pacote->aulas()->each(function ($aula) {
                    $aula->alunos()->detach();
                    $aula->deslocamentos()->delete();
                    $aula->delete();
                });

                $pacote->delete();
            });

            $mensagem = "Pacote {$vigencia} deletado.";

            if ($request->expectsJson()) {
                return response()->json([
                    'session' => ['success' => $mensagem, 'error' => null],
                    'id' => $pacote->id,
                ]);
            }

            return redirect()
                ->route('pacotes.index')
                ->with('success', $mensagem);

        } catch (\Throwable $th) {
            $mensagem = Trata::erro($th);

            if ($request->expectsJson()) {
                return response()->json([
                    'session' => ['error' => $mensagem, 'success' => null],
                ], 500);
            }

            return redirect()
                ->route('pacotes.index')
                ->with('error', $mensagem);
        }
    }

}
