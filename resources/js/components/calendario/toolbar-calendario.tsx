
import { useContext } from "react";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { ToolbarProps } from "react-big-calendar";
import { CalendarioLoadingContext } from "@/contexts/calendario-loading-context";
import { EventoCalendario } from "@/types";

const rotulosVisualizacao: Record<string, string> = {
    month: "Mês",
    week: "Semana",
    day: "Dia",
    agenda: "Agenda",
};

export default function ToolbarCalendario(props: ToolbarProps<EventoCalendario, object>) {
    const direcaoCarregando = useContext(CalendarioLoadingContext);

    const { label, onNavigate, onView, view, views } = props;

    const carregando = direcaoCarregando !== null;
    const visualizacoes: (typeof view)[] = Array.isArray(views)
        ? views
        : Object.entries(views)
            .filter(([, habilitada]) => Boolean(habilitada))
            .map(([nomeView]) => nomeView as typeof view);

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 p-2 ">
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => onNavigate("PREV")}
                    disabled={carregando}
                    className="cursor-pointer rounded-md border p-2 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                    title="Período anterior"
                >
                    {direcaoCarregando === "PREV"
                        ? <LoaderCircle className="h-4 w-4 animate-spin" />
                        : <ChevronLeft className="h-4 w-4" />}
                </button>

                <button
                    type="button"
                    onClick={() => onNavigate("TODAY")}
                    disabled={carregando}
                    className="cursor-pointer rounded-md border px-3 py-2 text-sm hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Hoje
                </button>

                <button
                    type="button"
                    onClick={() => onNavigate("NEXT")}
                    disabled={carregando}
                    className="cursor-pointer rounded-md border p-2 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                    title="Próximo período"
                >
                    {direcaoCarregando === "NEXT"
                        ? <LoaderCircle className="h-4 w-4 animate-spin" />
                        : <ChevronRight className="h-4 w-4" />}
                </button>

            </div>

            {/* Título */}
            <div className="flex items-center gap-2 font-semibold">
                {label}
            </div>

            {/* Visualizações */}
            <div className="flex items-center gap-1">

                {visualizacoes.map((nomeView) => (
                    <button
                        key={nomeView}
                        type="button"
                        onClick={() => onView(nomeView)}
                        className={`rounded-md px-3 py-2 text-sm transition-colors ${
                            view === nomeView
                                ? "bg-primary text-primary-foreground"
                                : "hover:bg-accent"
                        }`}
                    >
                        {rotulosVisualizacao[nomeView] ?? nomeView}
                    </button>
                ))}

            </div>

        </div>
    );
}
