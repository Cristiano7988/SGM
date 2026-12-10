import { Head } from "@inertiajs/react";
import AppLayout from "@/layouts/app-layout";
import { BreadcrumbItem, EditPropsPacote, EventoCalendario } from "@/types";
import Session from "@/components/session";
import GerenciadorDePacotes from "@/components/gerenciador-de-pacotes";
import { FormPacoteContent } from "@/components/form-elements/form-pacote-content";
import { useEffect, useState } from "react";

const breadcrumbs: BreadcrumbItem[] = [
    { title: "Pacote de aulas", href: "/pacotes" },
    { title: "Criar/Editar Pacote", href: "#" },
];

export default function Edit(props: EditPropsPacote) {
    const { pacotesDisponiveis, session, turmas, enderecos, alunos, aulas, professores, meios } = props;

    const [aula, setAula] = useState<EventoCalendario | null>(null);
    const [data, setData] = useState(new Date());

    const ultimaAula = aulas[aulas.length - 1];
    const [aulaPadrao, setAulaPadrao] = useState<EventoCalendario>(() =>
        ({
            ...ultimaAula,
            alunos: [...(ultimaAula?.alunos ?? alunos.filter((a, i) => i < 1))],
            turma_id: ultimaAula?.turma_id ?? turmas.at(0)?.id,
            endereco_id: ultimaAula?.endereco_id ?? 2,
        })
    );

    useEffect(() => {
        if (!aula || aula.removivel) return;

        setAulaPadrao({
            ...aula,
            alunos: [...(aula?.alunos ?? alunos.filter((a, i) => i < 1))],
            turma_id: aula?.turma_id ?? turmas.at(0)?.id,
            endereco_id: aula?.endereco_id ?? 2,
        });
    }, [aula]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Editar Pacote" />
            <Session session={session} />

            <GerenciadorDePacotes
                pacotesDisponiveis={pacotesDisponiveis}
                turmas={turmas}
                enderecos={enderecos}
                alunos={alunos}
                aulas={aulas}
                data={data}
            >
                {({
                    pacoteSelecionado,
                    atualizarPacote,
                    eventos,
                    setEventos,
                    selecionarPacoteDoEvento,
                }) => (
                    <FormPacoteContent
                        pacoteSelecionado={pacoteSelecionado}
                        eventos={eventos}
                        setEventos={setEventos}
                        aoAtualizarPacote={atualizarPacote}
                        aoAtualizarData={setData}
                        aoSelecionarPacoteDoEvento={selecionarPacoteDoEvento}
                        aula={aula}
                        setAula={setAula}
                        related={{ turmas, enderecos, alunos, aulas, professores, meios }}
                        aulaPadrao={aulaPadrao}
                    />
                )}
            </GerenciadorDePacotes>
        </AppLayout>
    );
}
