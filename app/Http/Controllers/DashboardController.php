<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Aluno;
use App\Models\Aula;
use App\Models\Professor;
use App\Models\Nucleo;
use App\Models\Turma;
use App\Models\User;
use App\Models\Pacote;
use App\Models\Endereco;
use App\Models\Matricula;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use \App\Helpers\Formata;

class DashboardController extends Controller
{
    public function dashboard(Request $request)
    {
        $mes = $request->input('mes', now()->format('Y-m'));

        try {
            $inicio = Carbon::createFromFormat('!Y-m', $mes)->startOfMonth();
        } catch (\Exception $e) {
            $inicio = now()->startOfMonth();
            $mes = $inicio->format('Y-m');
        }

        $fim = $inicio->copy()->endOfMonth();

        $inicio = $inicio->copy()->startOfDay();
        $fim = $fim->copy()->endOfDay();

        return Inertia::render('dashboard', [
            'mes' => $mes
        ]);
    }

    public function aulas_em_linha(Request $request)
    {
        $mes = $request->input('mes', now()->format('Y-m'));

        $inicio = Carbon::createFromFormat('!Y-m', $mes)->startOfMonth();
        $fim = $inicio->copy()->endOfMonth();

        $aulasAgrupadasPorDia = Aula::query()
            ->selectRaw("
                aulas.dia,
                COUNT(*) as atendimentos,
                COALESCE(SUM(aulas.taxa_de_deslocamento), 0) as taxas_de_deslocamentos,
                SUM(COALESCE(aulas.valor, 0)) as valor_total_das_aulas,
                COALESCE(SUM(deslocamentos.custos), 0) as custos_de_deslocamentos
            ")
            ->leftJoinSub(
                \DB::table('deslocamentos')
                    ->selectRaw('aula_id, SUM(custo) as custos')
                    ->groupBy('aula_id'),
                'deslocamentos',
                'deslocamentos.aula_id',
                '=',
                'aulas.id'
            )
            ->whereBetween('aulas.dia', [
                $inicio->format('Y-m-d'),
                $fim->format('Y-m-d')
            ])
            ->groupBy('aulas.dia')
            ->orderBy('aulas.dia')
            ->get()
            ->keyBy(fn ($aula) => Carbon::parse($aula->dia)->format('Y-m-d'));

        $dias = collect(CarbonPeriod::create($inicio, $fim))
            ->map(function ($dia) use ($aulasAgrupadasPorDia) {
                $data = $dia->format('Y-m-d');
                $aula = $aulasAgrupadasPorDia->get($data);

                return [
                    'dia' => $data,
                    'dia_formatado' => Formata::data($data),
                    'dia_da_semana' => Carbon::parse($data)
                        ->locale('pt_BR')
                        ->translatedFormat('l'),

                    'atendimentos' => (int) ($aula->atendimentos ?? 0),
                    'total' => (float) ($aula->total ?? 0),
                    'valor_total_das_aulas' => (float) ($aula->valor_total_das_aulas ?? 0),
                    'taxas_de_deslocamentos' => (float) ($aula->taxas_de_deslocamentos ?? 0),
                    'custos_de_deslocamentos' => (float) ($aula->custos_de_deslocamentos ?? 0),
                ];
            })->values();

        return response()->json($dias);
    }

    public function alunos_em_torta(Request $request)
    {
        $mes = $request->input('mes', now()->format('Y-m'));

        $inicio = Carbon::createFromFormat('!Y-m', $mes)->startOfMonth();
        $fim = $inicio->copy()->addMonth()->startOfMonth();

        $alunos = Aluno::whereHas('aulas', function ($query) use ($inicio, $fim) {
                $query->whereBetween('dia', [
                    $inicio->format('Y-m-d'),
                    $fim->format('Y-m-d')
                ]);
            })
            ->with([
                'aulas' => function ($query) use ($inicio, $fim) {
                    $query->whereBetween('dia', [
                        $inicio->format('Y-m-d'),
                        $fim->format('Y-m-d')
                    ])->with([
                        'deslocamentos',
                        'alunos:id',
                    ]);
                }
            ])
            ->orderBy('nome', 'asc')
            ->get()
            ->map(fn ($aluno) => [

                // VALOR DAS AULAS
                'valor_da_aula' => [
                    'id' => $aluno->id,
                    'label' => $aluno->nome,
                    'value' => round(
                        $aluno->aulas->sum(function ($aula) {
                            return $aula->valor / max($aula->alunos->count(), 1);
                        }),
                        2
                    ),
                    'color' => $aluno->corGrafico(),
                ],

                // CUSTO DE DESLOCAMENTO DIVIDIDO ENTRE OS ALUNOS
                'custo_de_deslocamento' => [
                    'id' => $aluno->id,
                    'label' => $aluno->nome,
                    'value' => round(
                        $aluno->aulas->sum(function ($aula) {
                            $quantidadeAlunos = max($aula->alunos->count(), 1);

                            return $aula->deslocamentos->sum('custo')
                                / $quantidadeAlunos;
                        }),
                        2
                    ),
                    'color' => $aluno->corGrafico(),
                ],

                // TAXA DE DESLOCAMENTO DIVIDIDA ENTRE OS ALUNOS
                'taxa_de_deslocamento' => [
                    'id' => $aluno->id,
                    'label' => $aluno->nome,
                    'value' => round(
                        $aluno->aulas->sum(function ($aula) {
                            $quantidadeAlunos = max($aula->alunos->count(), 1);

                            return $aula->taxa_de_deslocamento
                                / $quantidadeAlunos;
                        }),
                        2
                    ),
                    'color' => $aluno->corGrafico(),
                ],

                // TOTAL BRUTO
                'total_bruto' => [
                    'id' => $aluno->id,
                    'label' => $aluno->nome,
                    'value' => round(
                        $aluno->aulas->sum(function ($aula) {
                            $quantidadeAlunos = max($aula->alunos->count(), 1);
                            $taxa = $aula->taxa_de_deslocamento;

                            return ($aula->valor + $taxa) / $quantidadeAlunos;
                        }),
                        2
                    ),
                    'color' => $aluno->corGrafico(),
                ],

                // TOTAL LIQUIDO
                'total_liquido' => [
                    'id' => $aluno->id,
                    'label' => $aluno->nome,
                    'value' => round(
                        $aluno->aulas->sum(function ($aula) {
                            $quantidadeAlunos = max($aula->alunos->count(), 1);
                            $taxa = $aula->taxa_de_deslocamento;
                            $custo = $aula->deslocamentos->sum('custo');

                            return ($aula->valor + $taxa - $custo) / $quantidadeAlunos;
                        }),
                        2
                    ),
                    'color' => $aluno->corGrafico(),
                ],
            ]);

        return response()->json($alunos);
    }

    public function turmas_em_barra(Request $request)
    {
        $mes = $request->input('mes', now()->format('Y-m'));

        $inicio = Carbon::createFromFormat('!Y-m', $mes)->startOfMonth();
        $fim = $inicio->copy()->endOfMonth();

        $turmas = Turma::query()
            ->whereHas('aulas', function ($query) use ($inicio, $fim) {
                $query->whereBetween('aulas.dia', [
                    $inicio->toDateString(),
                    $fim->toDateString()
                ]);
            })
            ->withCount([
                'aulas' => function ($query) use ($inicio, $fim) {
                    $query->whereBetween('aulas.dia', [
                        $inicio->toDateString(),
                        $fim->toDateString()
                    ]);
                }
            ])
            ->with(['aulas' => function ($query) use ($inicio, $fim) {
                $query->whereBetween('aulas.dia', [
                    $inicio->toDateString(),
                    $fim->toDateString()
                ])->with('alunos:id');
            }])
            ->get()
            ->map(fn ($turma) => [
                'id' => $turma->id,
                'nome' => $turma->nome,
                'total_aulas' => $turma->aulas_count,
                'total_alunos' => $turma->aulas
                    ->flatMap(fn ($aula) => $aula->alunos)
                    ->unique('id')
                    ->count(),
            ]);

        return response()->json([
            'turmas' => $turmas
        ]);
    }

    public function models_em_funil(Request $request)
    {
        $mes = $request->input('mes', now()->format('Y-m'));

        $inicio = Carbon::createFromFormat('!Y-m', $mes)->startOfMonth();
        $fim = $inicio->copy()->endOfMonth();

        // 1. Aulas realizadas no mês
        $aulasDoMes = Aula::query()
            ->whereBetween('dia', [
                $inicio->toDateString(),
                $fim->toDateString()
            ]);

        // 2. Usuários vinculados aos alunos que tiveram aulas no mês
        $usuarios = User::query()
            ->whereHas('alunos.aulas', function ($query) use ($inicio, $fim) {
                $query->whereBetween('aulas.dia', [
                    $inicio->toDateString(),
                    $fim->toDateString()
                ]);
            })
            ->count();

        // 3. Alunos que tiveram aulas no mês
        $alunosCount = Aluno::query()
            ->whereHas('aulas', function ($query) use ($inicio, $fim) {
                $query->whereBetween('aulas.dia', [
                    $inicio->toDateString(),
                    $fim->toDateString()
                ]);
            })
            ->count();

        // 4. Pacotes criados no mês
        $pacotes = Pacote::query()
            ->whereBetween('created_at', [$inicio, $fim])
            ->count();

        // 5. Endereços onde ocorreram aulas no mês
        $enderecos = (clone $aulasDoMes)
            ->whereNotNull('endereco_id')
            ->distinct()
            ->count('endereco_id');

        // 6. Turmas relacionadas às aulas do mês
        $turmas = (clone $aulasDoMes)
            ->whereNotNull('turma_id')
            ->distinct()
            ->count('turma_id');

        // 7. Professores das turmas que tiveram aulas no mês
        $professores = Professor::query()
            ->whereHas('turmas.aulas', function ($query) use ($inicio, $fim) {
                $query->whereBetween('aulas.dia', [
                    $inicio->toDateString(),
                    $fim->toDateString()
                ]);
            })
            ->count();

        // 8. Núcleos que possuem turmas com aulas no mês
        $nucleos = Nucleo::query()
            ->whereHas('turmas.aulas', function ($query) use ($inicio, $fim) {
                $query->whereBetween('aulas.dia', [
                    $inicio->toDateString(),
                    $fim->toDateString()
                ]);
            })
            ->count();

        // 9. Matrículas realizadas no mês
        $matriculas = Matricula::query()
            ->whereBetween('created_at', [$inicio, $fim])
            ->count();

        $categorias = [
            'Aulas',
            'Usuários',
            'Alunos',
            'Pacotes',
            'Endereços',
            'Turmas',
            'Professores',
            'Núcleos',
            'Matrículas',
        ];

        // Dados do funil
        $funil = collect([
            $aulasDoMes->count(),
            $usuarios,
            $alunosCount,
            $pacotes,
            $enderecos,
            $turmas,
            $professores,
            $nucleos,
            $matriculas,
        ])->map(fn ($valor, $index) => [
            'value' => $valor,
            'name' => $categorias[$index],
        ])->all();

        return response()->json([
            'funil' => $funil
        ]);
    }
}
