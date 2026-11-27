
import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Modal from '@mui/material/Modal';
import { SelectModelContent } from './form-elements/select-model-content';
import { InputDateContent } from './form-elements/input-date-content';
import { InputTimeContent } from './form-elements/input-time-content';
import { usePage } from '@inertiajs/react';
import { LoaderCircle, PlusCircle, Unlink, Loader2 } from 'lucide-react';
import { router } from '@inertiajs/react';
import { Button } from './ui/button';

const style = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: {
        xs: '95%',
        sm: 500,
    },
    maxWidth: '95vw',
    height: '80vh',
    overflowY: 'auto',
    outline: 'none',
    borderRadius: '12px',
    boxShadow: 24,
    p: 3,
};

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
    valor_formatado: null
};

export function ModalDeAula({ aula, setAula, errors, related, open, setOpen, aulaBloqueada }) {
    const { auth, url } = usePage();
    const cacheRotas = useRef(new Map());

    const [loading, setLoading] = useState(false);
    const [editandoPacote, setEditandoPacote] = useState(false);

    const handleEditarPacote = () => {
        if (!aula?.pacote_id || editandoPacote) return;

        router.visit(route('pacotes.edit', aula.pacote_id), {
            onStart: () => setEditandoPacote(true),
            onFinish: () => setEditandoPacote(false),
        });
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

                const valor = valorDaTurma + taxa_de_deslocamento;

                return {
                    ...prev,

                    distancia,
                    distancia_formatada,

                    tempo_de_deslocamento,
                    tempo_de_deslocamento_formatado,

                    taxa_de_deslocamento,
                    taxa_de_deslocamento_formatada,

                    valor,
                    valor_formatado: formatarValor(valor)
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

    }, [ open, idAula, chaveRota ]);

    useEffect(() => {
        if (!open || !aula) return;

        const valorDaTurma =
            Number(aula?.turma?.valor ?? 0) *
            (aula?.alunos?.length ?? 0);

        const taxaDeDeslocamento =
            Number(aula?.taxa_de_deslocamento ?? 0);

        const valor = valorDaTurma + taxaDeDeslocamento;

        const valor_formatado = formatarValor(valor);

        setAula(prev => {
            if (!prev) return prev;

            const idAtual = prev.id_temporario ?? prev.id ?? null;

            if (String(idAtual ?? '') !== String(idAula ?? '')) {
                return prev;
            }

            // Evita atualizações desnecessárias.
            if (
                Number(prev.valor) === valor &&
                prev.valor_formatado === valor_formatado
            ) {
                return prev;
            }

            return {
                ...prev,
                valor,
                valor_formatado
            };
        });

    }, [ open, idAula, aula?.turma?.valor, aula?.alunos?.length, aula?.taxa_de_deslocamento ]);

    const alunosExibidos = aula?.alunos?.length
        ? aula.alunos
        : [{ id: null, nome: '' }];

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
                className="flex flex-col gap-3 !bg-white !text-gray-900 !border !border-gray-200 dark:!bg-gray-900 dark:!text-gray-100 dark:!border-gray-700"
            >
                {alunosExibidos.map((aluno, index) => (
                    <div
                        key={`${aula?.id_temporario ?? aula?.id}-${index}`}
                        className="flex items-center cursor-pointer gap-2"
                    >
                        <SelectModelContent
                            column="alunos"
                            titulo="Aluno"
                            id={aluno?.id ?? ''}
                            array={related.alunos}
                            setData={(table, aluno_id) =>
                                handleAluno(aluno_id, index)
                            }
                            error={errors[`aulas.${0}.aluno_id`]}
                            disabled={aulaBloqueada}
                        />
                        {index === 0 ? (
                            <PlusCircle
                                className={`${
                                    aulaBloqueada
                                        ? 'text-gray-400 opacity-40 cursor-not-allowed'
                                        : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white cursor-pointer'
                                }`}
                                onClick={() => {
                                    if (!aulaBloqueada) {
                                        adicionarAluno();
                                    }
                                }}
                            />
                        ) : (
                            <Unlink
                                className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 cursor-pointer"
                                onClick={() => removerAluno(index)}
                            />
                        )}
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
                        error={errors[`aulas.${0}.turma_id`]}
                        disabled={aulaBloqueada}
                    />

                    <div className="flex justify-between">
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

                <SelectModelContent
                    key={`endereco-${aula?.id_temporario ?? aula?.id}-${aula?.endereco_id ?? aula?.endereco?.id}`}
                    column="endereco_id"
                    titulo="Endereço"
                    id={aula?.endereco_id ?? aula?.endereco?.id}
                    array={related.enderecos}
                    setData={handleEndereco}
                    disabled={aulaBloqueada}
                />

                {loading ? (
                    <div className="flex items-center gap-2 p-3">
                        <LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />
                        <span className="text-gray-700 dark:text-gray-200">
                            Calculando deslocamento...
                        </span>
                    </div>
                ) : (
                    <div className="flex flex-wrap items-end gap-2">

                        {!!aula?.distancia && (
                            <div className='grid gap-1'>
                                <h3 className='text-sm'><b>Taxa de deslocamento</b></h3>
                                <div className="border border-gray-200 dark:border-gray-700 rounded-md p-4 gap-2 flex flex-col justify-center bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100">

                                    <p>
                                        <b>Distância:</b>{' '}
                                        {aula.distancia_formatada}
                                    </p>

                                    <p>
                                        <b>Tempo de deslocamento:</b>{' '}
                                        {aula.tempo_de_deslocamento_formatado}
                                    </p>

                                    <p>
                                        <b>Valor:</b>{' '}
                                        {aula.taxa_de_deslocamento_formatada}
                                    </p>
                                </div>
                            </div>
                        )}

                        {aula?.valor_formatado && (
                            <div className='grid gap-1'>
                                <h3 className="text-sm"><b>Valor total da aula:</b></h3>
                                <div className="border border-gray-200 rounded-md bg-gray-50 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 p-4 gap-2 flex flex-col justify-center ">

                                    <p>
                                        <b>Valor:</b>{' '}
                                        {aula.valor_formatado}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
                {aulaBloqueada && aula?.pacote_id && (
                    <Button
                        type="button"
                        onClick={handleEditarPacote}
                        disabled={editandoPacote}
                        className="self-end text-white bg-blue-600 hover:bg-blue-500 p-4 rounded-sm border cursor-pointer"
                    >
                        {editandoPacote ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Carregando pacote...
                            </>
                        ) : (
                            'Editar pacote'
                        )}
                    </Button>
                )}
                <Button
                    type="button"
                    variant="destructive"
                    disabled={aulaBloqueada}
                    className="self-end cursor-pointer"
                    onClick={removeEvento}
                    children="Cancelar aula"
                />
            </Box>
        </Modal>
    );
}
