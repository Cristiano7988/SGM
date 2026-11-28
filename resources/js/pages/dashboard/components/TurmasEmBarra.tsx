import { BarChart } from "@mui/x-charts";
import CarregadorParaDados from "./CarregadorParaDados";
import { useEffect, useState } from "react";
import axios from 'axios';

export default function TurmasEmBarra({ mes }: any) {
    const [carregando, setCarregando] = useState(false);
    const [turmas, setTurmas] = useState([]);

    const turmasData = turmas ?? [];
    const temTurmas = turmasData.length > 0;

    const nomes = temTurmas
        ? turmasData.map((turma: any) => turma.nome)
        : ['Sem turmas'];

    const aulas = temTurmas
        ? turmasData.map((turma: any) => Number(turma.total_aulas))
        : [0];

    const alunos = temTurmas
        ? turmasData.map((turma: any) => Number(turma.total_alunos))
        : [0];

    useEffect(() => {
        setCarregando(true);

        axios.get(route('dashboard.barras.turmas'), {
            params: {
                mes,
            },
        })
        .then((response) => {
            setTurmas(response.data.turmas);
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
            : <BarChart
                className="[&_.MuiChartsLegend-root]:!text-gray-900 dark:[&_.MuiChartsLegend-root]:!text-white [&_.MuiChartsAxis-tickLabel]:!fill-gray-900 dark:[&_.MuiChartsAxis-tickLabel]:!fill-white"
                series={[
                    { data: aulas, label: 'Aulas', id: 'pvId' },
                    { data: alunos, label: 'Alunos', id: 'uvId' },
                ]}
                xAxis={[{ data: nomes, height: 28 }]}
                yAxis={[{ width: 50 }]}
            />
        }
    </div>
}
