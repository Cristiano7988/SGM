import { EventoCalendario } from "@/types";
import { Endereco } from "@/types/models";

export const EventoDoCalendario = ({ event }: { event: EventoCalendario }) => {
    const horario = event.start
        ? new Date(event.start).toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
        })
        : "";

    const {
        logradouro,
        numero,
        complemento,
    } = event.endereco as Endereco;

    return (
        <div
            title={`${event.title || "Aula"} - ${horario}\n${logradouro ?? ""}, ${numero ?? ""} - ${complemento ?? ""}`}
            className="w-full h-full overflow-hidden"
        >
            {event.title}
        </div>
    );
};