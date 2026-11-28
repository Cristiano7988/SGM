import Session from '@/components/session';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { useState } from 'react';
import { Head } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import AulasEmLinhas from './dashboard/components/AulasEmLinha';
import ModelsEmFunil from './dashboard/components/ModelsEmFunil';
import TurmasEmBarra from './dashboard/components/TurmasEmBarra';
import AlunosEmTorta from './dashboard/components/AlunosEmTorta';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

export default function Dashboard(props: any) {
    const [mes, setMes] = useState(props.mes);

    const navegarMes = (direcao: number) => {
        const [ano, numeroMes] = mes.split('-').map(Number);

        const data = new Date(ano, numeroMes - 1 + direcao, 1);

        const novoMes = [
            data.getFullYear(),
            String(data.getMonth() + 1).padStart(2, '0')
        ].join('-');

        setMes(novoMes);
    };

    const nomeMes = new Date(
        Number(mes.split('-')[0]),
        Number(mes.split('-')[1]) - 1,
        1
    ).toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric'
    });

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            
            <Session {...props} />

            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <div className="flex items-center justify-center gap-2">
                    <button
                        type="button"
                        onClick={() => navegarMes(-1)}
                        className="rounded-lg p-2 transition hover:bg-accent cursor-pointer"
                        children={<ChevronLeft size={20} />}
                    />

                    <span
                        className="text-sm font-semibold capitalize"
                        children={nomeMes}
                    />

                    <button
                        type="button"
                        onClick={() => navegarMes(1)}
                        className="rounded-lg p-2 transition hover:bg-accent cursor-pointer"
                        children={<ChevronRight size={20} />}
                    />
                </div>

                <AulasEmLinhas mes={props.mes} />

                <div className="grid auto-rows-min gap-2 md:grid-cols-3">
                    <ModelsEmFunil mes={props.mes} />
                    <TurmasEmBarra mes={props.mes} />
                    <AlunosEmTorta mes={props.mes} />
                </div>
            </div>
        </AppLayout>
    );
}
