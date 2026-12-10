
import { Calendar, dateFnsLocalizer, Views } from "react-big-calendar";
import "react-big-calendar/lib/addons/dragAndDrop/styles.css";
import "react-big-calendar/lib/css/react-big-calendar.css";
import "@/../css/calendar.css";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import ToolbarCalendario from "./toolbar-calendario";
import withDragAndDrop from "react-big-calendar/lib/addons/dragAndDrop";
import { EventoDoCalendario } from "./evento-do-calendario";
import { CalendarioLoadingContext } from "@/contexts/calendario-loading-context";
import { CalendarioProps, EventoCalendario } from "@/types";

const locales = { "pt-BR": ptBR };

const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 0 }),
    getDay,
    locales,
});

const CalendarTipado = Calendar<EventoCalendario>;
const DragAndDropCalendar = withDragAndDrop(CalendarTipado);

export default function Calendario({
    data,
    eventos,
    view,
    direcaoCarregando,
    pacoteSelecionadoId,
    pacoteSelecionadoTemporarioId,
    onNavigate,
    onView,
    onSelectSlot,
    onSelectEvent,
    onEventDrop,
    eventoBloqueado,
}: CalendarioProps) {
    /*
     * Apresentação dos eventos no calendário.
     */

    /*
     * Estilo visual dos eventos.
     */
    const obterEstiloEvento = (evento: EventoCalendario) => { 
        const eventoDoPacoteSelecionado = Number(evento.pacote_id) === Number(pacoteSelecionadoId)
        const eventoDoPacoteTemporario = evento.pacote_temporario_id === pacoteSelecionadoTemporarioId
        
        const pacoteEmManipulacao =
            (pacoteSelecionadoId != null && eventoDoPacoteSelecionado) ||
            (pacoteSelecionadoTemporarioId != null && eventoDoPacoteTemporario);

        return {
            style: pacoteEmManipulacao
                ? {
                    backgroundColor: "darkorange",
                    borderColor: "darkorange",
                    color: "#fff",
                }
                : {},
        };
    };

    return (
        <div className="h-full w-full">

            <CalendarioLoadingContext.Provider value={direcaoCarregando}>

                <DragAndDropCalendar
                    date={data}
                    onNavigate={onNavigate}

                    onEventDrop={(args) => onEventDrop(args.event)}
                    resizable={false}

                    view={view}
                    onView={(novaView: string) =>
                        onView(novaView as "month" | "week" | "day")
                    }

                    className={`calendario-${view}`}

                    localizer={localizer}
                    events={eventos}

                    formats={{ agendaDateFormat: "dd/MM" }}

                    min={new Date(1970, 0, 1, 7, 0, 0)}
                    max={new Date(1970, 0, 1, 23, 0, 0)}

                    components={{
                        toolbar: ToolbarCalendario,
                        event: EventoDoCalendario,

                        week: {
                            event: ({ title }: { title: string }) => (
                                <div title={title} className="truncate">
                                    {title}
                                </div>
                            ),
                        },

                        day: {
                            event: (event) => (
                                <div title={event.title} className="truncate">
                                    {event.title}
                                </div>
                            ),
                        },
                    }}

                    draggableAccessor={(evento: EventoCalendario) => !eventoBloqueado(evento)}

                    eventPropGetter={obterEstiloEvento}

                    defaultView={Views.MONTH}

                    views={[
                        Views.MONTH,
                        Views.WEEK,
                        Views.DAY,
                        Views.AGENDA,
                    ]}

                    culture="pt-BR"
                    selectable

                    onSelectSlot={onSelectSlot}
                    onSelectEvent={onSelectEvent}

                    popup

                    messages={{
                        today: "Hoje",
                        previous: "Anterior",
                        next: "Próximo",
                        month: "Mês",
                        week: "Semana",
                        day: "Dia",
                        agenda: "Agenda",
                        date: "Data",
                        time: "Horário",
                        event: "Aula",
                        noEventsInRange: "Não há aulas neste período.",
                        showMore: (total: number) => `+ ${total} aulas`,
                    }}
                />

            </CalendarioLoadingContext.Provider>

        </div>
    );
}
