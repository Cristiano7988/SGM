import ErrorLabel from '../error-label';
import { Label } from '../ui/label';

interface InputNumberContentProps {
    value?: number;
    titulo: string;
    disabled: boolean;
    column: string;
    error?: string;
    clearErrors?: Function;
    setData: Function;
    min?: number;
    max?: number;
}

export function InputNumberContent({ titulo, disabled = false, column, value, error, clearErrors, setData, min = 0, max = 100 }: InputNumberContentProps) {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        clearErrors?.(column);
        setData(column, Number(Number(e.target.value).toFixed(2)));
    }

    return (
        <div className="relative flex items-center gap-4">
            <Label
                htmlFor={column} 
                className={`
                    block font-medium
                    ${disabled
                        ? 'text-gray-400 dark:text-gray-500'
                        : 'text-gray-900 dark:text-gray-100'
                    }
                `}
                children={titulo}
            />
            <input
                type="number"
                name={column}
                min={min}
                max={max}
                disabled={disabled}
                step="0.01"
                className="
                    w-full rounded-lg border p-3
                    border-gray-300 bg-white text-gray-900
                    placeholder:text-gray-400
                    focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                    dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100
                    dark:placeholder:text-gray-500
                    dark:focus:border-blue-400

                    disabled:cursor-not-allowed
                    disabled:bg-gray-100 disabled:text-gray-500
                    disabled:border-gray-200 disabled:opacity-100

                    dark:disabled:text-gray-500
                    dark:disabled:border-gray-700
                "
                style={{
                    colorScheme: 'light',
                }}
                value={value}
                onChange={handleChange}
            />
            <ErrorLabel error={error} />
        </div>
    );
}
