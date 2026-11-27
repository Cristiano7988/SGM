
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem, CreatePropsPacote } from '@/types';
import Session from '@/components/session';
import { FormPacoteContent } from '@/components/form-elements/form-pacote-content';
import { useEffect, useState } from 'react';
import { Aula, Pacote } from '@/types/models';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pacote de aulas', href: '/pacotes' },
    { title: 'Editar Pacote', href: '#' },
];

export default function Create(props: CreatePropsPacote) {
    const { session, pacote_inicial, turmas, enderecos, alunos, aulas } = props;

    type AulaPacote = NonNullable<Pacote['aulas']>[number];

    const ultimaAula = pacote_inicial?.aulas?.[pacote_inicial.aulas.length - 1];

    const [pacote, setPacote] = useState<Pacote>({
        ...pacote_inicial,
        aulas: [],
    });

    // Aula real selecionada no calendário.
    const [aula, setAula] = useState<AulaPacote | null>(null);
    const [processing, setProcessing] = useState(false);
    const aulaExistenteSelecionada = aula?.id != null && aula?.id_temporario == null;
    
    // Modelo utilizado pelos selects superiores.
    const [aulaPadrao, setAulaPadrao] = useState<AulaPacote>(() => ({
        ...ultimaAula,
        alunos: [...(ultimaAula?.alunos ?? [])],
        turma_id: ultimaAula?.turma_id ?? ultimaAula?.turma?.id ?? null,
        endereco_id: ultimaAula?.endereco_id ?? ultimaAula?.endereco?.id ?? null,
    } as AulaPacote));

    const aulasPacote = pacote?.aulas ?? [];

    // Total de aulas cadastradas no pacote.
    const totalDeAulas = aulasPacote.length;

    // Calcula o valor de cada aula e soma os valores.
    const valorPacote = aulasPacote.reduce((total: number, aula: Aula) => {
        const quantidadeAlunos = (aula.alunos ?? []).filter(
            aluno => aluno?.id != null
        ).length;

        const valorTurma = Number(aula.turma?.valor ?? 0);
        const taxaDeslocamento = Number(aula.taxa_de_deslocamento ?? 0);

        const valorAula =
            valorTurma * quantidadeAlunos + taxaDeslocamento;

        return total + valorAula;
    }, 0);

    // Calcula a vigência usando a primeira e a última data.
    const datasAulas = aulasPacote
        .map((aula: Aula) => aula.dia)
        .filter(Boolean)
        .sort();

    const formatarData = (data: string) => {
        const [ano, mes, dia] = data.split('-');

        return `${dia}/${mes}/${ano}`;
    };

    const vigencia = datasAulas.length === 1
        ? formatarData(datasAulas[0])
        : datasAulas.length > 1
            ? `De ${formatarData(datasAulas[0])} até ${formatarData(datasAulas[datasAulas.length - 1])}`
            : 'Sem aulas cadastradas';

    const valorFormatado = valorPacote.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

    useEffect(() => {
        // Uma aula real foi selecionada ou modificada.
        // Atualizamos os selects superiores com os dados dela.
        if (!aula || aula.removivel) return;

        setAulaPadrao({
            ...aula,
            alunos: [...(aula.alunos ?? [])],
        });
    }, [aula]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Criar Pacote" />
            <Session session={session} />

            <div className="w-full mx-auto p-6 rounded-lg shadow">
                <h1 className="text-xl font-bold mb-4">Criar Pacote</h1>

                <FormPacoteContent
                    initialData={pacote}
                    endpoint={route("pacotes.store")}
                    related={{ turmas, enderecos, alunos, aulas }}
                    setPacote={setPacote}
                    aula={aula}
                    setAula={setAula}
                    aulaPadrao={aulaPadrao}
                    setProcessing={setProcessing}
                />

                <div className="flex justify-between items-end">
                    <div className="flex flex-col gap-2 justify-center border rounded-md p-4 bg-gray-100 dark:bg-gray-900">
                        <p><b>Total de aulas:</b> {totalDeAulas}</p>
                        <p><b>Vigência:</b> {vigencia}</p>
                        <p><b>Valor do pacote:</b> {valorFormatado}</p>
                        <button
                            type="submit"
                            form="form-pacote"
                            disabled={processing}
                            className="mt-3 px-4 py-2 self-end rounded-md bg-blue-600 text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                            children={processing ? 'Salvando pacote...' : 'Salvar pacote'}
                        />
                    </div>             
                </div>
            </div>
        </AppLayout>
    );
}
