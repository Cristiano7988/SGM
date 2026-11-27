import ErrorLabel from '../error-label';
import { Label } from '../ui/label';

interface InputTimeContentProps {
    titulo?: string;
    column: string;
    value: string;
    min?: string;
    error?: string;
    clearErrors: Function;
    setData: Function;
    disabled?: boolean;
}

export function InputDateContent({ titulo, column, value, min = "", error, clearErrors, setData, disabled = false }: InputTimeContentProps) {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setData(column, e.target.value);
        clearErrors(column);
    };

    return (
        <div className="relative flex flex-col gap-4">
            {titulo && (
                <Label
                    htmlFor={column}
                    className="block font-medium text-gray-800 dark:text-gray-100"
                >
                    {titulo}
                </Label>
            )}
            <input
                id={column}
                type="date"
                name={column}
                min={min}
                disabled={disabled}
                className="w-full p-3 rounded-lg border border-gray-300 bg-white text-gray-900 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-gray-500 dark:[color-scheme:dark]"
                value={value}
                onChange={handleChange}
            />
            <ErrorLabel error={error} />
        </div>
    );
}
