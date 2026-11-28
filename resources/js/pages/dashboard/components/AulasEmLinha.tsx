import Switch from '@mui/material/Switch';
import { Label } from '@/components/ui/label';
import Box from '@mui/material/Box';
import { LineChart } from '@mui/x-charts';
import { useEffect, useState } from 'react';
import CarregadorParaDados from './CarregadorParaDados';
import axios from 'axios';

export default function AulasEmLinha({ mes }: any) {
    const [dias, setAulas] = useState([]);
    const [carregando, setCarregando] = useState(false);
    const [dia_da_semana, setDiaDaSemana] = useState(false); 
    const [mostrarSoma, setMostarSoma] = useState(false);

    const diasData = dias ?? [];

    const valores = diasData.map((dia: any) => Number(dia.valor_total_das_aulas));
    const taxasDeDeslocamentos = diasData.map((dia: any) => Number(dia.taxas_de_deslocamentos));
    const custosDeDeslocamentos = diasData.map((dia: any) => Number(dia.custos_de_deslocamentos));

    const diasFormatados = diasData.map((dia: any) => dia.dia_formatado);
    const dias_da_semana = diasData.map((dia: any) => dia.dia_da_semana);

    useEffect(() => {
        setCarregando(true);

        axios.get(route('dashboard.linha.aulas'), {
            params: {
                mes,
            },
        })
        .then((response) => {
            setAulas(response.data);
        })
        .catch((error) => {
            console.error('Erro ao carregar funil:', error);
        })
        .finally(() => {
            setCarregando(false);
        });
    }, [mes]);

	return <div className="border-sidebar-border/70 h-[320px] dark:border-sidebar-border relative w-full overflow-hidden rounded-xl border">
        {carregando
            ? <CarregadorParaDados />
            : <>
                <LineChart
                    height={200}
                    sx={{
                        '& .MuiLineChart-line[data-series="taxas"]': {
                            display: 'none',
                        },
                    }}
                    className="[&_.MuiChartsLegend-root]:!text-gray-900 dark:[&_.MuiChartsLegend-root]:!text-white [&_.MuiChartsAxis-tickLabel]:!fill-gray-900 dark:[&_.MuiChartsAxis-tickLabel]:!fill-white"
                    series={[
                        { ...(mostrarSoma  && { stack: "total" }), area: true, curve: "linear", label: 'Valor R$', yAxisId: 'leftAxisId', color: "darkgreen", id: "valores", data: valores },
                        { ...(mostrarSoma  && { stack: "total" }), area: true, curve: "linear", label: 'Taxa de des. R$', yAxisId: 'leftAxisId', color: "darkblue", id: "taxas", data: taxasDeDeslocamentos, },
                        { curve: "linear", label: 'Custo R$', yAxisId: 'leftAxisId', color: "red", id: "custos", data: custosDeDeslocamentos },
                    ]}
                    xAxis={[
                        {
                            scaleType: 'point',
                            data: diasFormatados.map((_: any, index: number) => index),
                            valueFormatter: (value) => {
                                const index = Number(value);
                                return dia_da_semana
                                    ? dias_da_semana[index]
                                    : diasFormatados[index];
                            },
                        },
                    ]}
                    yAxis={[
                        { id: 'leftAxisId', width: 50 },
                        { id: 'rightAxisId', position: 'right' },
                    ]}
                />
                <div className="flex">
                    <Box className="flex flex-col p-4">
                        <Switch
                            color='success'
                            value={mostrarSoma} 
                            onClick={() => setMostarSoma(!mostrarSoma)}
                        />
                        <Label className="text-sm">{mostrarSoma ? "Somado" : "Somar"}</Label>
                    </Box>
                    <Box className="flex flex-col p-4">
                        <Switch
                            color='success'
                            value={mostrarSoma} 
                            onClick={() => setDiaDaSemana(!dia_da_semana)}
                        />
                        <Label className="text-sm">Dia {dia_da_semana ? "da semana" : "do mês"}</Label>
                    </Box>
                </div>
            </>
        }
    </div>
}
