import { DefaultizedPieValueType, PieChart, pieClasses } from "@mui/x-charts";
import CarregadorParaDados from "./CarregadorParaDados";
import { useEffect, useState, type ChangeEvent } from "react";
import axios from "axios";

interface AlunoData {
    valor_da_aula: AlunoPieValue;
    taxa_de_deslocamento: AlunoPieValue;
    custo_de_deslocamento: AlunoPieValue;
    total_bruto: AlunoPieValue;
    total_liquido: AlunoPieValue;
}

interface AlunoPieValue {
    id: number;
    label: string;
    value: number;
    color: string;
}

type TipoDeDado = keyof AlunoData;

export default function AlunosEmTorta({ mes }: any) {
    const [alunos, setAlunos] = useState<AlunoData[]>([]);
    const [tipoDeDado, setTipoDeDado] = useState<TipoDeDado>("total_liquido");
    const [alunoDestacado, setAlunoDestacado] = useState<number | null>(null);
    const [carregando, setCarregando] = useState(false);

    const pieData = alunos.length > 0
        ? alunos.map((aluno) => aluno[tipoDeDado])
        : [{ id: 0, label: "Sem alunos", value: 0, color: "#9e9e9e" }];

    const TOTAL = pieData.reduce((total: number, item: { value: number }) => total + Number(item.value), 0);

    const getArcLabel = (params: DefaultizedPieValueType) => {
        const percent = TOTAL > 0 ? params.value / TOTAL : 0;
        return `${(percent * 100).toFixed(1)}%`;
    };

    const formatarMoeda = (item: any) => {
        if (item?.value == null) return "";

        return item.value.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
        });
    };

    useEffect(() => {
        setCarregando(true);

        axios.get(route("dashboard.torta.alunos"), {
            params: { mes },
        })
        .then((response) => {
            setAlunos(response.data ?? []);
        })
        .catch((error) => {
            console.error("Erro ao carregar alunos:", error);
        })
        .finally(() => {
            setCarregando(false);
        });
    }, [mes]);

    const switchPie = (e: ChangeEvent<HTMLInputElement>) => {
        const value = e.currentTarget.value as TipoDeDado;

        const tiposValidos: TipoDeDado[] = [
            "valor_da_aula",
            "taxa_de_deslocamento",
            "custo_de_deslocamento",
            "total_bruto",
            "total_liquido",
        ];

        if (tiposValidos.includes(value)) setTipoDeDado(value);
    };

    return (
        <div className="relative flex min-h-[440px] w-full flex-col rounded-xl border border-sidebar-border/70 bg-white p-3 dark:bg-gray-950">
            {carregando
                ? <CarregadorParaDados />
                : <>
                    {/* GRÁFICO */}
                    <div className="flex h-[245px] w-full items-center justify-center">
                        <PieChart
                            className="h-full w-full"
                            highlightedItem={
                                alunoDestacado !== null
                                    ? { seriesId: "alunos", dataIndex: pieData.findIndex(
                                        (item) => item.id === alunoDestacado
                                    )}
                                    : null
                            }
                            onHighlightChange={(item) => {
                                if (item) setAlunoDestacado(pieData[item.dataIndex]?.id ?? null);
                                else setAlunoDestacado(null);
                            }}
                            hideLegend
                            margin={{
                                top: 10,
                                bottom: 10,
                                left: 10,
                                right: 10,
                            }}
                            sx={{
                                [`& .${pieClasses.arcLabel}`]: {
                                    fill: "currentColor",
                                    fontSize: 10,
                                    fontWeight: 600,
                                },
                            }}
                            series={[
                                {
                                    id: "alunos",
                                    type: "pie",
                                    innerRadius: 0,
                                    outerRadius: 85,
                                    arcLabelRadius: 100,
                                    data: pieData,
                                    arcLabel: getArcLabel,
                                    valueFormatter: formatarMoeda,

                                    // Configuração do destaque
                                    highlightScope: {
                                        highlight: "item",
                                        fade: "global",
                                    },

                                    highlighted: {
                                        additionalRadius: 12,
                                    },

                                    faded: {
                                        additionalRadius: 0,
                                        color: "#999999",
                                    },
                                },
                            ]}
                        />
                    </div>

                    {/* LEGENDA */}
                    <div className="mx-auto grid grid-flow-col grid-rows-[repeat(3,auto)] h-[80px] w-full max-w-[500px] overflow-y-auto">
                        {pieData.map((aluno) => {
                            const destacado = alunoDestacado === aluno.id;

                            return (
                                <button
                                    key={aluno.id}
                                    type="button"
                                    onClick={() => setAlunoDestacado(destacado ? null : aluno.id)}
                                    className={`
                                        flex min-w-0 items-center gap-1 rounded-md p-1
                                        text-left transition-all duration-200
                                        cursor-pointer
                                        hover:bg-gray-100 dark:hover:bg-gray-800
                                        ${alunoDestacado === null
                                            ? ""
                                            : destacado
                                                ? "bg-gray-100 dark:bg-gray-800 font-bold"
                                                : "opacity-40"
                                        }
                                    `}
                                    title={aluno.label}
                                >
                                    <span
                                        className="h-3 w-3 shrink-0 rounded-full"
                                        style={{
                                            backgroundColor: aluno.color,
                                            opacity: destacado || alunoDestacado === null ? 1 : 0.3,
                                        }}
                                    />

                                    <span className="truncate text-xs text-gray-700 dark:text-gray-200">
                                        {aluno.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* DIVISOR */}
                    <div className="my-2 border-t border-gray-200 dark:border-gray-800" />

                    {/* CONTROLES E TOTAL */}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3">

                        {/* SELEÇÃO DO TIPO DE DADO */}
                        <div className="flex flex-wrap justify-between items-center gap-.5 w-full">

                            {[
                                { id: "valor_da_aula", nome: "Valor" },
                                { id: "taxa_de_deslocamento", nome: "Taxas" },
                                { id: "custo_de_deslocamento", nome: "Custos" },
                                { id: "total_bruto", nome: "Total Bruto" },
                                { id: "total_liquido", nome: "Total Líquido" },
                            ].map((opcao) => (
                                <div key={opcao.id}>
                                    <input
                                        id={opcao.id}
                                        checked={tipoDeDado === opcao.id}
                                        onChange={switchPie}
                                        type="radio"
                                        name="dados"
                                        value={opcao.id}
                                        className="peer sr-only"
                                    />

                                    <label
                                        htmlFor={opcao.id}
                                        className="
                                            inline-flex cursor-pointer items-center
                                            rounded-md px-1.5 py-1
                                            text-xs font-medium
                                            text-gray-500 transition-colors
                                            hover:bg-gray-100 hover:text-gray-900
                                            peer-checked:bg-blue-600
                                            peer-checked:text-white
                                            dark:text-gray-400
                                            dark:hover:bg-gray-800
                                            dark:hover:text-white
                                            peer-checked:dark:bg-blue-600
                                        "
                                    >
                                        {opcao.nome}
                                    </label>
                                </div>
                            ))}
                        </div>

                        {/* TOTAL */}
                        <div className="flex flex-col w-full">
                            <div className="flex gap-2 ml-auto text-right">
                                <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                                    Total:
                                </span>

                                <span className={`text-xs font-bold tabular-nums ${
                                    tipoDeDado === "custo_de_deslocamento"
                                        ? "text-red-600"
                                        : "text-gray-900 dark:text-white"
                                }`}>
                                    {tipoDeDado === "custo_de_deslocamento" && "−"}

                                    {Math.abs(TOTAL).toLocaleString("pt-BR", {
                                        style: "currency",
                                        currency: "BRL",
                                    })}
                                </span>
                            </div>
                        </div>
                    </div>
                </>
            }
        </div>
    );
}
