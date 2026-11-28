import ReactECharts from 'echarts-for-react';
import CarregadorParaDados from "./CarregadorParaDados";
import { useEffect, useState } from 'react';
import axios from 'axios';

export default function ModelsEmFunil({ mes }: any ) {
    const [carregando, setCarregando] = useState(false);
    const [funil, setFunil] = useState([]);

    const option = {
        tooltip: {
            trigger: 'item',
            formatter: '{b}: {c}',
        },
        legend: {
            orient: 'vertical',
            bottom: 60,
            left: 0,
            itemGap: 10,
                textStyle: {
                    color: 'inherit',
                },
        },
        series: [
            {
                name: 'Funil',
                type: 'funnel',
                left: '10%',
                top: 20,
                bottom: 80,
                width: '80%',
                sort: 'descending',
                gap: 5,
                label: {
                    show: true,
                    position: 'outside',
                    formatter: '{c}',
                    color: '#fff',
                },
                data: funil,
            },
        ],
    };

    useEffect(() => {
        setCarregando(true);

        axios.get(route('dashboard.funil.models'), {
            params: {
                mes,
            },
        })
        .then((response) => {
            setFunil(response.data.funil);
        })
        .catch((error) => {
            console.error('Erro ao carregar funil:', error);
        })
        .finally(() => {
            setCarregando(false);
        });
    }, [mes]);

    return  <div className="border-sidebar-border/70 dark:border-sidebar-border relative h-[350px] w-full overflow-hidden rounded-xl border">
        {carregando
            ? <CarregadorParaDados /> 
            : <>
                <h2 className="p-2 text-center">Gráfico de Expansão Operacional</h2>
                <ReactECharts
                    option={option}
                    style={{ height: 350, width: '100%' }}
                />
            </>
        }
    </div>
}
