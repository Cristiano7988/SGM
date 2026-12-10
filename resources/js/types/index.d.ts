import { LucideIcon } from 'lucide-react';
import type { Config } from 'ziggy-js';
import {
    Nucleo,
    RelacionadasAoNucleo,
    Pacote,
    RelacionadasAoPacote,
    Turma,
    RelacionadasATurma,
    Data,
    RelacionadasAData,
    Aluno,
    RelacionadasAoAluno,
    Aula,
 } from './models';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    ziggy: Config & { location: string };
    [key: string]: unknown;
}

export interface LinksPagination {
    url: string,
    label: string,
    active: boolean
}

export interface Pagination<T> {
    current_page: number;
    data: T[];
    first_page_url: string;
    from: string|null;
    last_page: number;
    last_page_url: string;
    links: LinksPagination[];
    next_page_url: string|null
    path: string;
    per_page: number;
    prev_page_url: string|null;
    to: string|null;
    total: number
}

export interface SessionType {
    error: string | null,
    success: string | null
}

// Nucleo

export interface IndexPropsNucleo extends IndexProps<Nucleo>, RelacionadasAoNucleo {};
export interface ShowPropsNucleo { nucleo: Nucleo & RelacionadasAoNucleo; };
export interface EditPropsNucleo extends Props, FormProps, RelacionadasAoNucleo { nucleo: Nucleo; };
export interface CreatePropsNucleo extends EditPropsNucleo {};

// Pacote

export interface IndexPropsPacote extends IndexProps<Pacote>, RelacionadasAoPacote {};
export interface ShowPropsPacote { pacote: Pacote & RelacionadasAoPacote; };
export interface EditPropsPacote extends Props, FormProps, RelacionadasAoPacote {
    pacote: Pacote;
    pacotesDisponiveis: Pacote[];
    pacote_inicial: Pacote; 
    enderecos: Endereco[];
    alunos: Aluno[];
    aulas: EventoCalendario[];
    meios: Meio[];
    professores: Professor[];
    turmas: Turma[];
};
export interface CreatePropsPacote extends EditPropsPacote {
    session: any;
    pacotesDisponiveis: Pacote[];
    turmas: Turma[];
    enderecos: Endereco[];
    alunos: Aluno[];
    aulas: Aula[];
    meios: Meio[];
};

// Turma

export interface IndexPropsTurma extends IndexProps<Turma>, RelacionadasATurma {};
export interface ShowPropsTurma { turma: Turma & RelacionadasATurma };
export interface EditPropsTurma extends Props, FormProps, RelacionadasATurma { turma: Turma; professores: Professor[] };
export interface CreatePropsTurma extends EditPropsTurma {};

// Alunos

export interface CreatePropsAluno extends EditPropsAluno {};

// Filtros

export interface FiltrosType {
    tipo: 'boolean' | 'select';
    label: string;
    nome: string;
    valor?: string | number | boolean;
    opcoes?: any[];
    ativo: boolean;
}

// Form Elements
export type FormProps<T> = T & Record<string, any>;

interface GerenciadorDePacotesProps {
    pacotesDisponiveis: PacoteGerenciado[];
    turmas: Turma[];
    enderecos: Endereco[];
    alunos: Aluno[];
    aulas: EventoCalendario[];
    data: Date;
    children?: (props: {
        pacotes: PacoteGerenciado[];
        pacoteSelecionado: PacoteGerenciado | null;
        eventos: EventoCalendario[];
        setEventos: React.Dispatch<React.SetStateAction<EventoCalendario[]>>;
        selecionarPacoteDoEvento: (evento: EventoCalendario) => void;
        atualizarPacote: (pacote: PacoteGerenciado) => void;
        atualizarAula: (aula: EventoCalendario) => void;
        adicionarAula: (aula: EventoCalendario) => void;
        removerAula: (aula: EventoCalendario) => void;
    }) => React.ReactNode;
}

export interface FormPacoteProps {
    aula: EventoCalendario | null;
    setAula: (aula: EventoCalendario | null) => void;

    related: {
        turmas: Turma[];
        enderecos: Endereco[];
        alunos: Aluno[];
        aulas: EventoCalendario[];
        meios: Meio[];
        professores: Professor[];
    };

    aulaPadrao: EventoCalendario | null;

    pacoteSelecionado: PacoteGerenciado | null;
    eventos: EventoCalendario[];

    setEventos: React.Dispatch<React.SetStateAction<EventoCalendario[]>>;
    aoSelecionarPacoteDoEvento: (evento: EventoCalendario) => void;
    aoAtualizarPacote: (pacote: PacoteGerenciado) => void;
    aoAtualizarData: (data: Date) => void;
}

export type DirecaoCarregamento = "PREV" | "NEXT" | null;

export interface CalendarioProps {
    pacoteSelecionadoId?: number | null;
    pacoteSelecionadoTemporarioId?: string | null;
    
    data: Date;
    eventos: EventoCalendario[];
    view: "month" | "week" | "day";

    direcaoCarregando: DirecaoCarregamento;
    
    onNavigate: (data: Date) => void;
    onView: (view: "month" | "week" | "day") => void;
    onDoubleClickEvento: (evento: EventoCalendario) => void;

    onSelectSlot: (slot : SlotInfo) => void;
    onSelectEvent: (evento: EventoCalendario) => void;
    onEventDrop: (evento: EventoCalendario) => void;

    eventoBloqueado: (evento: EventoCalendario) => boolean;
}

// Props

export interface Props {
    errors: any;
    session: Session;
}

export interface IndexProps<T> extends Props {
    pagination: Pagination<T>,
    [key: string]: any;
}

export interface EventoCalendario extends Aula {
    start: Date;
    end: Date;
    title: string;
}

export type PacoteGerenciado = Pacote & {
    id_temporario?: string;
    ativo?: boolean;
    valor?: number;
    aulas: EventoCalendario[];
    title?: string;
};
