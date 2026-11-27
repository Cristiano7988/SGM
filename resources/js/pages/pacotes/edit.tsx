import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem, EditPropsPacote } from '@/types';
import Session from '@/components/session';
import { ButtonSubmitContent } from '@/components/form-elements/button-submit-content';
import { FormPacoteContent } from '@/components/form-elements/form-pacote-content';
import { useEffect, useState } from 'react';
import { Aula, Pacote } from '@/types/models';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pacote de aulas', href: '/pacotes' },
    { title: 'Editar Pacote', href: '#' },
];

export default function Edit(props: EditPropsPacote) {
    const { pacote: pacoteInicial, session, turmas, enderecos, alunos, aulas } = props;

    type AulaPacote = NonNullable<Pacote['aulas']>[number];

    const ultimaAula = pacoteInicial?.aulas?.[pacoteInicial.aulas.length - 1];

    const [pacote, setPacote] = useState({
        ...pacoteInicial,
        aulas: pacoteInicial.aulas ?? [],
    });

    const [aula, setAula] = useState<AulaPacote | null>(null);
    const [processing, setProcessing] = useState(false);

    const [aulaPadrao, setAulaPadrao] = useState<AulaPacote>(() => ({
        ...(ultimaAula ?? {}),
        alunos: [...(ultimaAula?.alunos ?? [])],
        turma_id: ultimaAula?.turma_id ?? ultimaAula?.turma?.id ?? null,
        endereco_id: ultimaAula?.endereco_id ?? ultimaAula?.endereco?.id ?? null,
    }));

    const {
        processing: processingExclusao,
        delete: deletePacote,
    } = useForm();

    const aulasPacote = pacote?.aulas ?? [];

    const totalDeAulas = aulasPacote.length;

    const valorPacote = aulasPacote.reduce((total: number, aula: Aula) => {
        const quantidadeAlunos = (aula.alunos ?? []).filter(
            aluno => aluno?.id != null
        ).length;

        const valorTurma = Number(aula.turma?.valor ?? 0);
        const taxaDeslocamento = Number(aula.taxa_de_deslocamento ?? 0);

        return total + (valorTurma * quantidadeAlunos + taxaDeslocamento);
    }, 0);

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
        currency: 'BRL',
    });

    useEffect(() => {
        if (!aula || aula.removivel) return;

        setAulaPadrao({
            ...aula,
            alunos: [...(aula.alunos ?? [])],
            turma_id: aula.turma_id ?? aula.turma?.id ?? null,
            endereco_id: aula.endereco_id ?? aula.endereco?.id ?? null,
        });
    }, [aula]);

    const submitDeletion = (e: React.FormEvent) => {
        e.preventDefault();

        if (confirm('Tem certeza que deseja excluir este pacote?')) {
            deletePacote(route('pacotes.destroy', pacote.id));
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Editar Pacote" />
            <Session session={session} />

            <div className="w-full mx-auto p-6 rounded-lg shadow">
                <h1 className="text-xl font-bold mb-4">Editar Pacote</h1>

                <FormPacoteContent
                    initialData={pacote}
                    endpoint={route('pacotes.update', pacote.id)}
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

                    <form onSubmit={submitDeletion} className="mt-4">
                        <ButtonSubmitContent
                            processing={processingExclusao}
                            processingText="Excluindo..."
                            buttonText="Excluir"
                            classes="bg-red-500 hover:bg-red-600 focus:ring-red-500 focus:ring-offset-red-200"
                        />
                    </form>              
                </div>
            </div>
        </AppLayout>
    );
}
