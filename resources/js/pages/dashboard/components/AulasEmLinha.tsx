import Switch from '@mui/material/Switch';
import { Label } from '@/components/ui/label';
import Box from '@mui/material/Box';
import { LineChart, ChartsTooltipContainer, useAxesTooltip } from '@mui/x-charts';
import { useEffect, useState } from 'react';
import CarregadorParaDados from './CarregadorParaDados';
import axios from 'axios';

function TooltipPersonalizado({ diasData = [] }: any) {
    const tooltipData = useAxesTooltip();

    const item = tooltipData?.[0];

    if (!item) return null;

    const dia = diasData[item.dataIndex];

    if (!dia) return null;

    const valor = Number(dia.valor_total_das_aulas) || 0;
    const taxa = Number(dia.taxas_de_deslocamentos) || 0;
    const custo = Number(dia.custos_de_deslocamentos) || 0;

    const total = valor + taxa - custo;

    const moeda = (numero: number) =>
        numero.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

    return (
        <ChartsTooltipContainer trigger="axis">
            <Box
                sx={{
                    backgroundColor: 'background.paper',
                    color: 'text.primary',
                    padding: 1.5,
                    borderRadius: 1,
                    boxShadow: 3,
                    minWidth: 250,
                }}
            >
                <div className="font-medium mb-2">
                    {item.axisFormattedValue}
                </div>

                <div className="flex justify-between items-center gap-6 text-sm">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-0.5 bg-green-700" />
                        <span className="text-gray-500">Valor R$</span>
                    </div>
                    <span>{moeda(valor)}</span>
                </div>

                <div className="flex justify-between items-center gap-6 text-sm">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-0.5 bg-blue-700" />
                        <span className="text-gray-500">Taxa de des. R$</span>
                    </div>
                    <span>+{moeda(taxa)}</span>
                </div>

                <div className="flex justify-between items-center gap-6 text-sm">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-0.5 bg-red-600" />
                        <span className="text-gray-500">Custo R$</span>
                    </div>
                    <span>-{moeda(custo)}</span>
                </div>

                <div className="border-t border-gray-300 dark:border-gray-600 mt-2 pt-2 flex justify-between items-center font-semibold">
                    <span>Total R$</span>
                    <span>{moeda(total)}</span>
                </div>
            </Box>
        </ChartsTooltipContainer>
    );
}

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
                    slots={{
                        tooltip: TooltipPersonalizado,
                    }}
                    slotProps={{
                        tooltip: {
                            trigger: 'axis',
                            diasData,
                        } as any,
                    }}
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
