import { DefaultizedPieValueType, PieChart, pieClasses } from "@mui/x-charts";
import CarregadorParaDados from "./CarregadorParaDados";
import { useEffect, useState } from "react";
import axios from 'axios';

export default function AlunosEmTorta({ mes }: any) {
    const [alunos, setAlunos] = useState([]);
    const [carregando, setCarregando] = useState(false);
    const alunosData = alunos ?? [];
    const temAlunos = alunosData.length > 0;

    const pieData = temAlunos
        ? alunosData
        : [{ id: 0, label: 'Sem alunos', value: 0, color: '#9e9e9e' }];

    const TOTAL = pieData.reduce((total: number, item: any) => total + Number(item.value), 0);

    const getArcLabel = (params: DefaultizedPieValueType) => {
        const percent = TOTAL > 0 ? params.value / TOTAL : 0;
        return `${(percent * 100).toFixed(1)}%`;
    };

    const formatarMoeda = (item: any) => {
        if (item?.value == null) return '';
        
        return item.value.toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        });
    };

    useEffect(() => {
        setCarregando(true);

        axios.get(route('dashboard.torta.alunos'), {
            params: {
                mes,
            },
        })
        .then((response) => {
            setAlunos(response.data);
        })
        .catch((error) => {
            console.error('Erro ao carregar funil:', error);
        })
        .finally(() => {
            setCarregando(false);
        });
    }, [mes]);

    return <div className="border-sidebar-border/70 dark:border-sidebar-border relative h-[350px] w-full overflow-hidden rounded-xl border">
        {carregando
            ? <CarregadorParaDados />
            : <>
                <PieChart
                    className="
                        [&_.MuiChartsLegend-root]:!text-gray-900
                        dark:[&_.MuiChartsLegend-root]:!text-white
                        [&_.MuiChartsLegend-series]:!mb-0
                    "
                    sx={{
                        [`& .${pieClasses.arcLabel}`]: {
                            fill: 'currentColor',
                            fontSize: 10,
                        },
                        '& .MuiChartsLegend-series': {
                            margin: '10px !important',
                            padding: '0 !important',
                        },
                        '& .MuiChartsLegend-root': {
                            gap: '0px !important',
                        },
                    }}
                    series={[
                        {
                            id: 'alunos',
                            type: 'pie',
                            outerRadius: 90,
                            arcLabelRadius: 100,
                            data: pieData,
                            arcLabel: getArcLabel,
                            valueFormatter: formatarMoeda,
                        },
                    ]}
                />
            </>
        }
    </div>
}
