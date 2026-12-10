
import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Modal from '@mui/material/Modal';
import { SelectModelContent } from './form-elements/select-model-content';
import { InputDateContent } from './form-elements/input-date-content';
import { InputTimeContent } from './form-elements/input-time-content';
import { usePage } from '@inertiajs/react';
import { LoaderCircle, PlusCircle, Unlink } from 'lucide-react';
import { Button } from './ui/button';
import { InputNumberContent } from './form-elements/input-number-content';

const formatarValor = (valor) =>
    Number(valor).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    });

const formatarDistancia = (distancia) =>`${Number(distancia).toFixed(2).replace('.', ',')} km`;

const calculoDeslocamentoVazio = {
    distancia: null,
    distancia_formatada: null,
    tempo_de_deslocamento: null,
    tempo_de_deslocamento_formatado: null,
    taxa_de_deslocamento: null,
    taxa_de_deslocamento_formatada: null,
    valor: null,
    valor_formatado: null,
    valor_bruto_formatado: null
};

export function ModalDeAula({ aula, setAula, related, open, setOpen, aulaBloqueada, onEditarPacote }) {
    const { auth, url } = usePage();
    const cacheRotas = useRef(new Map());

    const [loading, setLoading] = useState(false);
    const [mostrarDeslocamentos, setMostrarDeslocamentos] = useState(false);
    const [versaoCalculo, setVersaoCalculo] = useState(0);

    const recalcularDeslocamento = () => {
        if (!aula || loading) return;

        // Remove apenas a rota atual do cache.
        cacheRotas.current.delete(chaveRota);

        // Limpa os dados de deslocamento armazenados na aula.
        setAula(prev => ({
            ...prev,
            ...calculoDeslocamentoVazio,
        }));

        // Força a execução novamente do efeito de cálculo.
        setVersaoCalculo(prev => prev + 1);
    };

    const deslocamentos = aula?.deslocamentos ?? [];

    const style = {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: {
            xs: '95%',
            sm: mostrarDeslocamentos ? 850 : 500,
        },
        maxWidth: '95vw',
        height: '80vh',
        overflowY: 'auto',
        outline: 'none',
        borderRadius: '12px',
        boxShadow: 24,
    };

    const adicionarDeslocamento = () => {
        setAula(prev => ({
            ...prev,
            deslocamentos: [
                ...(prev?.deslocamentos ?? []),
                {
                    id: null,
                    custo: '',
                    tempo: '',
                    meio: 'carro',
                    partida: '',
                    chegada: '',
                    origem_id: '',
                    destino_id: '',
                    user_id: '',
                },
            ],
        }));

        setMostrarDeslocamentos(true);
    };

    const atualizarDeslocamento = (index, campo, valor) => {
        setAula(prev => {
            if (!prev) return prev;

            return {
                ...prev,
                deslocamentos: (prev.deslocamentos ?? []).map((deslocamento, i) =>
                    i === index
                        ? { ...deslocamento, [campo]: valor }
                        : deslocamento
                ),
            };
        });
    };

    const removerDeslocamento = (index) => {
        const novosDeslocamentos = (aula?.deslocamentos ?? []).filter((_, i) => i !== index);

        setAula(prev => ({
            ...prev,
            deslocamentos: novosDeslocamentos,
        }));

        if (novosDeslocamentos.length === 0) setMostrarDeslocamentos(false);
    };

    const idAula = aula?.id_temporario ?? aula?.id ?? null;

    const enderecoId = aula?.endereco_id ?? aula?.endereco?.id ?? null;

    const origem = aula?.turma?.professor?.user?.endereco;
    const destino = aula?.endereco;

    const lon1 = origem?.longitude;
    const lat1 = origem?.latitude;
    const lon2 = destino?.longitude;
    const lat2 = destino?.latitude;

    const chaveRota = JSON.stringify({
        origemId: origem?.id ?? null,
        destinoId: enderecoId,
        origem: [Number(lon1), Number(lat1)],
        destino: [Number(lon2), Number(lat2)]
    });

    const taxa_km = Number(import.meta.env.VITE_TAXA_KM ?? 0);
    const taxa_minima = Number(import.meta.env.VITE_TAXA_MINIMA ?? 0);

    const handleClose = () => setOpen(false);

    const atualizarTitle = (alunos) =>
        alunos
            .filter(aluno => aluno?.nome)
            .map(aluno => aluno.nome)
            .join(' - ');

    const handleAluno = (aluno_id, index) => {
        const aluno = related.alunos.find(a => Number(a.id) === Number(aluno_id));

        if (!aluno) return;

        setAula(prev => {
            const alunosAtualizados = [...(prev?.alunos ?? [])];

            alunosAtualizados[index] = aluno;

            return {
                ...prev,
                title: atualizarTitle(alunosAtualizados),
                alunos: alunosAtualizados
            };
        });
    };

    const handleTurma = (_, value) => {
        const turma = related.turmas.find(
            t => Number(t.id) === Number(value)
        );

        if (!turma) return;

        setAula(prev => {
            const turmaAnterior = prev.turma_id ?? prev.turma?.id;

            const mudou = Number(turmaAnterior) !== Number(turma.id);

            return {
                ...prev,
                turma_id: turma.id,
                turma,
                ...(mudou ? calculoDeslocamentoVazio : {})
            };
        });
    };

    const handleEndereco = (_, value) => {
        const endereco = related.enderecos.find(
            e => Number(e.id) === Number(value)
        );

        if (!endereco) return;

        setAula(prev => {
            const enderecoAnterior =
                prev.endereco_id ?? prev.endereco?.id;

            const mudou =
                Number(enderecoAnterior) !== Number(endereco.id);

            return {
                ...prev,
                endereco_id: endereco.id,
                endereco,
                ...(mudou ? calculoDeslocamentoVazio : {})
            };
        });
    };

    const updateDia = (_, value) => {
        setAula(prev => {
            const inicio = new Date(
                `${value}T${prev.horario}`
            );

            const fim = new Date(inicio);
            fim.setHours(fim.getHours() + 1);

            return {
                ...prev,
                dia: value,
                dia_da_semana: new Date(
                    `${value}T12:00:00`
                ).toLocaleDateString('pt-BR', {
                    weekday: 'long'
                }),
                start: inicio,
                end: fim
            };
        });
    };

    const updateHorario = (_, value) => {
        setAula(prev => {
            const inicio = new Date(
                `${prev.dia}T${value}`
            );

            const fim = new Date(inicio);
            fim.setHours(fim.getHours() + 1);

            return {
                ...prev,
                horario: value,
                start: inicio,
                end: fim
            };
        });
    };

    const removeEvento = () => {
        setAula(prev => ({
            ...prev,
            removivel: true
        }));

        setOpen(false);
    };

    const adicionarAluno = () => {
        setAula(prev => ({
            ...prev,
            alunos: [
                ...(prev?.alunos ?? []),
                {
                    id: null,
                    nome: ''
                }
            ]
        }));
    };

    const removerAluno = (index) => {
        setAula(prev => {
            const alunosAtualizados = prev.alunos.filter(
                (_, i) => i !== index
            );

            return {
                ...prev,
                title: atualizarTitle(alunosAtualizados),
                alunos: alunosAtualizados
            };
        });
    };

    useEffect(() => {
        cacheRotas.current.clear();
    }, [url]);

    useEffect(() => {
        if (!open || !aula) {
            setLoading(false);
            return;
        }

        const controller = new AbortController();

        const aplicarResultado = (resultado) => {
            const distancia = Number(resultado.distancia);
            const tempo_de_deslocamento = Number(resultado.tempo_de_deslocamento);

            const taxa_de_deslocamento = distancia > 0
                ? taxa_minima + taxa_km * distancia
                : 0;

            const taxa_de_deslocamento_formatada =
                formatarValor(taxa_de_deslocamento);

            const distancia_formatada =
                formatarDistancia(distancia);

            const tempo_de_deslocamento_formatado =
                `${tempo_de_deslocamento} min.`;

            setAula(prev => {
                if (!prev) return prev;

                const idAtual =
                    prev.id_temporario ?? prev.id ?? null;

                const origemAtual =
                    prev.turma?.professor?.user?.endereco;

                const destinoAtual = prev.endereco;

                const chaveAtual = JSON.stringify({
                    origemId: origemAtual?.id ?? null,
                    destinoId: prev.endereco_id ?? destinoAtual?.id ?? null,
                    origem: [
                        Number(origemAtual?.longitude),
                        Number(origemAtual?.latitude)
                    ],
                    destino: [
                        Number(destinoAtual?.longitude),
                        Number(destinoAtual?.latitude)
                    ]
                });

                // Evita aplicar resultados de outra aula ou outro trajeto.
                if (
                    String(idAtual ?? '') !== String(idAula ?? '') ||
                    chaveAtual !== chaveRota
                ) {
                    return prev;
                }

                const valorDaTurma =
                    Number(prev.turma?.valor ?? 0) *
                    (prev.alunos?.length ?? 0);

                const valor = valorDaTurma;

                return {
                    ...prev,

                    distancia,
                    distancia_formatada,

                    tempo_de_deslocamento,
                    tempo_de_deslocamento_formatado,

                    taxa_de_deslocamento,
                    taxa_de_deslocamento_formatada,

                    valor,
                    valor_formatado: formatarValor(valor),
                    valor_bruto_formatado: formatarValor(valor + taxa_de_deslocamento),
                };
            });
        };

        const calcularRota = async () => {
            const coordenadas = [lon1, lat1, lon2, lat2];

            const coordenadasValidas = coordenadas.every(
                coordenada =>
                    coordenada !== null &&
                    coordenada !== undefined &&
                    coordenada !== '' &&
                    Number.isFinite(Number(coordenada))
            );

            if (!coordenadasValidas) {
                setLoading(false);
                return;
            }

            // 1. Verifica se já existe um cálculo para esse trajeto.
            if (cacheRotas.current.has(chaveRota)) {
                aplicarResultado(cacheRotas.current.get(chaveRota));
                setLoading(false);
                return;
            }

            // 2. Se a própria aula já possui um cálculo válido,
            // aproveita os dados e registra no cache.
            const calculoExistente =
                aula.distancia !== null &&
                aula.distancia !== undefined &&
                aula.tempo_de_deslocamento !== null &&
                aula.tempo_de_deslocamento !== undefined &&
                aula.taxa_de_deslocamento !== null &&
                aula.taxa_de_deslocamento !== undefined;

            if (calculoExistente) {
                const resultado = {
                    distancia: Number(aula.distancia),
                    tempo_de_deslocamento: Number(
                        aula.tempo_de_deslocamento
                    )
                };

                cacheRotas.current.set(chaveRota, resultado);

                aplicarResultado(resultado);
                setLoading(false);
                return;
            }

            // 3. Coordenadas iguais: não precisa consultar a API.
            const coordenadasSemelhantes =
                Number(lon1) === Number(lon2) &&
                Number(lat1) === Number(lat2);

            if (coordenadasSemelhantes) {
                const resultado = {
                    distancia: 0,
                    tempo_de_deslocamento: 0
                };

                cacheRotas.current.set(chaveRota, resultado);

                aplicarResultado(resultado);
                setLoading(false);
                return;
            }

            // 4. Só chega aqui quando realmente precisa consultar a API.
            setLoading(true);

            try {
                const response = await fetch('/api/calcular-rota', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                    },
                    signal: controller.signal,
                    body: JSON.stringify({
                        origem: {
                            longitude: Number(lon1),
                            latitude: Number(lat1),
                        },
                        destino: {
                            longitude: Number(lon2),
                            latitude: Number(lat2),
                        },
                    }),
                });

                if (!response.ok) {
                    throw new Error('Erro ao calcular rota.');
                }

                const resultadoApi = await response.json();

                const resultado = {
                    distancia: Number(resultadoApi.distancia ?? 0),
                    tempo_de_deslocamento: Number(
                        resultadoApi.tempo_de_deslocamento ?? 0
                    )
                };

                if (
                    !Number.isFinite(resultado.distancia) ||
                    !Number.isFinite(resultado.tempo_de_deslocamento)
                ) {
                    throw new Error('A API retornou dados de rota inválidos.');
                }

                if (controller.signal.aborted) return;

                // Guarda o resultado para futuras utilizações.
                cacheRotas.current.set(chaveRota, resultado);

                aplicarResultado(resultado);

            } catch (error) {
                if (error.name !== 'AbortError') {
                    console.error(
                        'Erro ao calcular deslocamento:',
                        error
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        calcularRota();

        return () => controller.abort();

    }, [ open, idAula, chaveRota, versaoCalculo ]);

    useEffect(() => {
        if (!open || !aula) return;

        const valorDaTurma =
            Number(aula?.turma?.valor ?? 0) *
            (aula?.alunos?.length ?? 0);

        const taxaDeDeslocamento =
            Number(aula?.taxa_de_deslocamento ?? 0);

        const valor = valorDaTurma;

        const valor_formatado = formatarValor(valor);
        const valor_bruto_formatado = formatarValor(valor + taxaDeDeslocamento);

        setAula(prev => {
            if (!prev) return prev;

            const idAtual = prev.id_temporario ?? prev.id ?? null;

            if (String(idAtual ?? '') !== String(idAula ?? '')) {
                return prev;
            }

            // Evita atualizações desnecessárias.
            if (
                Number(prev.valor) === valor &&
                prev.valor_formatado === valor_formatado &&
                prev.valor_bruto_formatado === valor_bruto_formatado
            ) {
                return prev;
            }

            return {
                ...prev,
                valor,
                valor_formatado,
                valor_bruto_formatado,
            };
        });

    }, [ open, idAula, aula?.turma?.valor, aula?.alunos?.length, aula?.taxa_de_deslocamento ]);

    const alunosExibidos = aula?.alunos?.length
        ? aula.alunos
        : [{ id: null, nome: '' }];

    useEffect(() => {
        if (!open || !aula) return;

        setMostrarDeslocamentos(
            (aula.deslocamentos?.length ?? 0) > 0
        );
    }, [open, aula?.id_temporario, aula?.id]);

    return (
        <Modal
            open={open}
            onClose={handleClose}
            aria-labelledby="modal-modal-title"
            aria-describedby="modal-modal-description"
            slotProps={{
                backdrop: {
                    sx: {
                        backgroundColor: 'rgba(0, 0, 0, 0.6)',
                        backdropFilter: 'blur(2px)',
                    },
                },
            }}
        >

            <Box
                sx={style}
                className="flex h-full gap-3"
            >
                {/* DADOS DA AULA */}
                <div className="flex min-w-0 flex-1 flex-col gap-2 overflow-y-auto p-4 !bg-white !text-gray-900 !border !border-gray-200 dark:!bg-gray-900 dark:!text-gray-100 dark:!border-gray-700">

                    {alunosExibidos.map((aluno, index) => (
                        <div
                            key={`${aula?.id_temporario ?? aula?.id}-${index}`}
                            className="flex items-center gap-2"
                        >
                            <SelectModelContent
                                column="alunos"
                                titulo="Aluno"
                                id={aluno?.id ?? ''}
                                array={related.alunos}
                                setData={(table, aluno_id) =>
                                    handleAluno(aluno_id, index)
                                }
                                disabled={aulaBloqueada}
                            />
                            {!aulaBloqueada && <>
                                {index === 0 ? (
                                    <PlusCircle
                                    className="cursor-pointer text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
                                    onClick={() => !aulaBloqueada && adicionarAluno()}
                                    />
                                ) : (
                                    <Unlink
                                    className="cursor-pointer text-red-500 hover:text-red-700"
                                    onClick={() => removerAluno(index)}
                                    />
                                )}
                            </>}
                        </div>
                    ))}

                    <hr className="my-4 border-gray-200 dark:border-gray-700" />

                    <div className="flex flex-col gap-2">
                        <SelectModelContent
                            key={`turma-${aula?.id_temporario ?? aula?.id}-${aula?.turma_id ?? aula?.turma?.id}`}
                            column="turma_id"
                            titulo="Turma"
                            id={aula?.turma_id ?? aula?.turma?.id}
                            array={related.turmas}
                            setData={handleTurma}
                            disabled={aulaBloqueada}
                        />

                        <div className="flex justify-between gap-2">
                            <InputDateContent
                                column="dia"
                                value={aula?.dia}
                                {...(!auth?.user?.is_admin && {
                                    min: new Date().getDay()
                                })}
                                setData={updateDia}
                                clearErrors={() => {}}
                                disabled={aulaBloqueada}
                            />

                            <InputTimeContent
                                column="horario"
                                value={aula?.horario}
                                setData={updateHorario}
                                disabled={aulaBloqueada}
                            />
                        </div>
                    </div>

                    <hr className="my-4 border-gray-200 dark:border-gray-700" />

                    <div className="flex gap-2 items-end">

                        <SelectModelContent
                            key={`endereco-${aula?.id_temporario ?? aula?.id}-${aula?.endereco_id ?? aula?.endereco?.id}`}
                            column="endereco_id"
                            titulo="Endereço"
                            id={aula?.endereco_id ?? aula?.endereco?.id}
                            array={related.enderecos}
                            setData={handleEndereco}
                            disabled={aulaBloqueada}
                        />

                        {!aulaBloqueada && (
                            <Button
                                type="button"
                                onClick={recalcularDeslocamento}
                                disabled={loading}
                                className="cursor-pointer border bg-blue-600 text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Recalcular
                            </Button>
                        )}
                    </div>

                    {loading ? (
                        <div className="flex items-center gap-2 p-3">
                            <LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />
                            <span>Calculando deslocamento...</span>
                        </div>
                    ) : (
                        <div className="flex flex-wrap items-end gap-2">
                            {!!aula?.distancia && (
                                <div className="grid gap-1">
                                    <h3 className="text-sm">
                                        <b>Taxa de deslocamento</b>
                                    </h3>
                                    <div className="rounded-md border border-gray-200 bg-gray-100 p-4 dark:border-gray-700 dark:bg-gray-800">
                                        <p>
                                            <b>Distância:</b> {aula.distancia_formatada}
                                        </p>
                                        <p>
                                            <b>Tempo:</b> {aula.tempo_de_deslocamento_formatado}
                                        </p>
                                        <p>
                                            <b>Valor:</b> {aula.taxa_de_deslocamento_formatada}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {aula?.valor_bruto_formatado && (
                                <div className="grid gap-1">
                                    <h3 className="text-sm">
                                        <b>Valor total da aula:</b>
                                    </h3>
                                    <div className="rounded-md border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                                        <p>
                                            <b>Valor:</b> {aula.valor_bruto_formatado}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="mt-auto flex flex-wrap justify-between gap-2 pt-4">

                        <div className="w-full justify-between flex items-end gap-2">
                            <div className="flex flex-col items-start gap-2">
                                {aulaBloqueada && <Button
                                    type="button"
                                    onClick={onEditarPacote}
                                    className="cursor-pointer border bg-blue-600 p-4 text-white hover:bg-blue-500"
                                >
                                    Editar pacote
                                </Button>}
                                {!aulaBloqueada && <Button
                                    type="button"
                                    className="cursor-pointer border bg-blue-600 p-4 text-white hover:bg-blue-500"
                                    disabled={aulaBloqueada}
                                    onClick={adicionarDeslocamento}
                                >
                                    <PlusCircle />
                                    Adicionar deslocamento
                                </Button>}
                            </div>

                            {!aulaBloqueada && <Button
                                type="button"
                                className="disabled:cursor-not-allowed disabled:opacity-50"
                                variant="destructive"
                                disabled={aulaBloqueada}
                                onClick={removeEvento}
                            >
                                Cancelar aula
                            </Button>}
                        </div>
                    </div>
                </div>

                {/* PAINEL DE DESLOCAMENTOS */}
                {mostrarDeslocamentos && (
                    <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-md border border-gray-200 bg-white p-4 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">

                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-lg font-semibold">
                                Deslocamentos
                            </h2>
                        </div>

                        {deslocamentos.map((deslocamento, index) => (
                            <div
                                key={index}
                                className="grid gap-3 rounded-md border border-gray-200 p-3 dark:border-gray-700"
                            >
                                <div className="flex items-center justify-between">
                                    <h3 className="font-medium">
                                        Deslocamento {index + 1}
                                    </h3>

                                    <button
                                        type="button"
                                        disabled={aulaBloqueada}
                                        onClick={() => removerDeslocamento(index)}
                                        className="text-red-500 hover:text-red-700 disabled:opacity-40"
                                    >
                                        <Unlink className="cursor-pointer" size={18} />
                                    </button>
                                </div>

                                <SelectModelContent
                                    column="user_id"
                                    titulo="Professor"
                                    id={deslocamento.user_id}
                                    array={related.professores}
                                    setData={(_, valor) =>
                                        atualizarDeslocamento(index, 'user_id', valor)
                                    }
                                    disabled={aulaBloqueada}
                                />
                                <div className="flex items-end gap-2">
                                    <SelectModelContent
                                        column="meio"
                                        titulo="Meio de transporte"
                                        id={deslocamento.meio}
                                        array={related.meios}
                                        setData={(_, valor) => atualizarDeslocamento(index, 'meio', valor)}
                                        disabled={aulaBloqueada}
                                    />
                                    <InputNumberContent
                                        titulo="Custo"
                                        column={`custo-${index}`}
                                        value={Number(deslocamento.custo) || 0}
                                        clearErrors={() => {}}
                                        setData={(_, valor) => atualizarDeslocamento(index, 'custo', valor)}
                                    />
                                </div>
                                
                                <div className="flex items-end gap-2">
                                    <SelectModelContent
                                        column="origem_id"
                                        titulo="Origem"
                                        id={deslocamento.origem_id}
                                        array={related.enderecos}
                                        setData={(_, valor) =>
                                            atualizarDeslocamento(index, 'origem_id', valor)
                                        }
                                        disabled={aulaBloqueada}
                                    />
                                    <InputTimeContent
                                        titulo="Partida"
                                        column={`partida-${index}`}
                                        type="time"
                                        value={deslocamento.partida ?? ''}
                                        setData={(_, valor) => (
                                            atualizarDeslocamento(index, 'partida', valor),
                                            atualizarDeslocamento(index, 'partida', valor)
                                        )}
                                        disabled={aulaBloqueada}
                                    />
                                </div>

                                <div className="flex items-end gap-2">
                                    <SelectModelContent
                                        column="destino_id"
                                        titulo="Destino"
                                        id={deslocamento.destino_id}
                                        array={related.enderecos}
                                        setData={(_, valor) => atualizarDeslocamento(index, 'destino_id', valor)}
                                        disabled={aulaBloqueada}
                                    />
                                    <InputTimeContent
                                        titulo="Chegada"
                                        column={`chegada-${index}`}
                                        type="time"
                                        value={deslocamento.chegada ?? ''}
                                        setData={(_, valor) => (
                                            atualizarDeslocamento(index, 'chegada', valor),
                                            atualizarDeslocamento(index, 'chegada', valor)
                                        )}
                                        disabled={aulaBloqueada}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Box>

        </Modal>
    );
}
