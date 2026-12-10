import { Aula } from '@/types/models';
import ErrorLabel from '../error-label';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

interface SelectContentProps {
    titulo: string;
    column: string;
    id: number | string;
    array: any[];
    error?: string;
    setData: Function;
    disabled?: boolean;
}

export function SelectModelContent({ titulo, column, id, array, error = "", setData, disabled = false }: SelectContentProps) {
    const campoTexto = column === 'meio';

    return (
        <div className="flex flex-col w-full gap-2">
            {titulo && <Label htmlFor={column} className="block capitalize font-medium text-gray-800 dark:text-gray-100">{titulo}</Label>}

            {!!array?.length
                ? <Select
                    disabled={disabled}
                    onValueChange={(value) => setData(column, campoTexto ? value : Number(value))}
                    value={id != null ? String(id) : ""}
                >
                    <SelectTrigger id={column} className="h-12 min-w-56 gap-2 cursor-pointer border-gray-300 bg-white text-gray-900 hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50">
                        <SelectValue placeholder="Selecionar" />
                    </SelectTrigger>
                    <SelectContent className="border-gray-200 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
                        {array.map(item => {
                            let label;
                            switch (column) {
                                case 'endereco_id':
                                case 'origem_id':
                                case 'destino_id':
                                case 'enderecos':
                                    label = `${item.logradouro}, ${item.numero}, ${item.complemento} - ${item.bairro}`;
                                    break;
                                case 'pacote_id':
                                    const aulas_na_semana = item.aulas_na_semana?.map(
                                        (aula: Aula) => `${aula.dia_da_semana} às ${aula.horario}`
                                    );
                                    const plural = item.total_de_aulas !== 1 ? 'aulas' : 'aula';
                                    label = `${aulas_na_semana} - ${item.total_de_aulas} ${plural} por ${item.valor_formatado}`;
                                    break;
                                case 'turma_id':
                                    label = `${item.nome} - Valor da aula: ${item.valor_formatado}`;
                                    break;
                                case 'marcacao_id':
                                    label = item.observacao;
                                    break;
                                case 'situacao_id':
                                    label = item.esta;
                                    break;
                                case 'meio':
                                    label = item.nome;
                                    break;
                                default:
                                    label = item.nome;
                            }

                            const inativo =
                                typeof item === 'object' &&
                                item !== null &&
                                'ativo' in item &&
                                !item.ativo;

                            const indisponivel =
                                typeof item === 'object' &&
                                item !== null &&
                                'disponivel' in item &&
                                !item.disponivel;

                            return (
                                <SelectItem
                                    key={item.id}
                                    value={String(item.id)}
                                    className={`cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 focus:text-gray-900 dark:focus:bg-gray-700 dark:focus:text-gray-100 ${inativo || indisponivel ? 'opacity-50' : ''}`}
                                    children={label}
                                />
                            );
                        })}
                    </SelectContent>
                </Select>
                : <p className="text-sm text-red-600 dark:text-red-400">Não há {titulo?.toLowerCase()} disponível no momento.</p>
            }
            <ErrorLabel error={error} />
        </div>
    );
}
