import type { Config } from 'ziggy-js';

export interface User {
    id: number;
    nome: string;
    email: string;
    email_nf: string;
    cpf: string;
    cnpj: string;
    whatsapp: string;
    instagram: string;
    pivot: AlunoUser & UserProfessor;
    matriculas?: Matricula[];
    alunos: Aluno[];
    endereco_id: number;
    endereco: Endereco
}

export interface Professor {
    id: number;
    nome: string;
    imagem: string;
    pivot: UserProfessor;
    users?: User[];
    
    user: User;
}

export interface Endereco {
    id: number;
    cep: string;
    pais: string;
    estado: string;
    cidade: string;
    bairro: string;
    logradouro: string;
    numero: string;
    complemento: string;
    latitude: string;
    longitude: string;
    users?: User[];
}

export interface AlunoUser {
    id: number,
    aluno_id: number,
    user_id: number,
    vinculo: string
}

export interface UserProfessor {
    id: number,
    user_id: number,
    professor_id: number,
    mesma_pessoa: boolean,
}

export interface RelacionadasAoUser {
    alunos: Aluno[],
    matriculas: Matricula[]
    // transacoes: Transacao[],
    // emails: Email[],
    // erros: Erro[]
}

export interface Nucleo {
    id: number;
    nome: string;
    imagem: string;
    descricao: string;
    paragrafos_da_descricao: string[];
    idade_minima: number;
    unidade_de_tempo_minima: string;
    unidade_de_tempo_maxima: string;
    idade_maxima: number;
    inicio_matricula: string;
    inicio_matricula_formatada: string;
    fim_matricula: string;
    fim_matricula_formatada: string;
    unidade_de_tempo_minima: string;
    unidade_de_tempo_maxima: string;
}

export interface RelacionadasAoNucleo {
    turmas: Turma[];
}

// Turma

export interface Turma {
    id: number;
    nome: string;
    imagem: string;
    descricao: string;
    valor: number;
    valor_formatado: string;
    paragrafos_da_descricao: string[];
    vagas_preenchidas: number
    vagas_ofertadas: number,
    disponivel: boolean,
    zoom: string,
    zoom_id: string,
    zoom_senha: string,
    whatsapp: string,
    spotify: string,
    nucleo_id: number,
    nucleo: Nucleo;
    professor_id: number;
    professor: Professor;
}

export interface Aula {
    id: number;
    horario: string;
    dia: string;
    dia_formatado: string;
    dia_da_semana: string;

    pacote_id?: number;
    pacote?: Pacote;

    turma?: Turma;
    turma_id: number;

    endereco_id: number;
    endereco?: Endereco;

    alunos: Aluno[];
    deslocamentos: Deslocamento[];

    valor: number;
    tempo_de_deslocamento: number;
    distancia: number;
    taxa_de_deslocamento: number;

    valor_formatado: string;
    tempo_de_deslocamento_formatado: string;
    distancia_formatada: string;
    taxa_de_deslocamento_formatada: string;

    // Usados somente no frontend
    removivel?: boolean;
    id_temporario?: number;
    pacote_temporario_id?: string;
}

export interface Meio {
    id: number;
    nome: string;
}

export interface Deslocamento {
    id: number;
    aula_id: number;
    user_id: number;
    origem_id: number;
    partida: string;
    destino_id: number;
    chegada: string;
    meio: Meio;
    custo: number;
}
export interface RelacionadasATurma {
    nucleo: Nucleo;
    pacotes: Pacote[];
    // Para o filtro de Turma
    nucleos: Nucleo[];
}

// Pacote

export interface Pacote {
    id?: number;
    ativo: boolean;
    turma?: Turma;
    valor: number;
    valor_formatado: string;
    vigencia: string;

    aulas: (Aula[] | EventoCalendario)[];
    turmas: Turma[];
    alunos?: Aluno[];

    id_temporario?: string;
}

export interface RelacionadasAoPacote {
    aulas: Aula[];
    // Para o filtro de Pacote
    turmas: Turma[];
}

// Aluno
export interface Aluno {
    id: number;
    nome: string;
    data_de_nascimento: string;
    data_de_nascimento_formatada: string;
    idade: string
    pivot: AlunoUser
    matriculas: Matricula[];
    aulas: Aula[]
}

export interface RelacionadasAoAluno {
    users: User[];
    matriculas: Matricula[];
}

export interface Matricula {
    id: number | null;
    aluno_id: number | null;
    turma_id: number | null;
    pacote_id: number | null;
    situacao_id: number | null;
    vencida: boolean;
}

export interface RelacionadasAMatricula {
    aluno?: Aluno | null;
    turma?: Turma 
    pacote?: Pacote & RelacionadasAoPacote;
    situacao?: Situacao;
    marcacao?: Marcacao;
    // Para o filtro de Matrícula
    alunos?: Aluno[];
    turmas?: Turma[];
    pacotes?: Pacote[];
    situacoes?: Situacao[];
    marcacoes?: Marcacao[];
    users?: User[]
}

export interface Situacao {
    id: number,
    esta: string
}

export interface Marcacao {
    id: number,
    observacao: string,
    cor: string,
    key_code: string
}

export interface FormContentProps<T> {
    initialData: T,
    endpoint: string,
    related: any
};
