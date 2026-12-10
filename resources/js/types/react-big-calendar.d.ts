import type { ComponentType } from "react";
import type { CalendarProps, Event } from "react-big-calendar";

declare module "react-big-calendar/lib/addons/dragAndDrop" {
    interface EventInteractionArgs<TEvent extends object = Event> {
        event: TEvent;
        start: Date;
        end: Date;
    }

    interface DragAndDropCalendarProps<
        TEvent extends object = Event,
        TResource extends object = object
    > extends CalendarProps<TEvent, TResource> {
        onEventDrop?: (args: EventInteractionArgs<TEvent>) => void;
        onEventResize?: (args: EventInteractionArgs<TEvent>) => void;
        resizable?: boolean;
        draggableAccessor?: keyof TEvent | ((event: TEvent) => boolean);
    }

    function withDragAndDrop<
        TEvent extends object = Event,
        TResource extends object = object
    >(
        calendar: ComponentType<CalendarProps<TEvent, TResource>>
    ): ComponentType<DragAndDropCalendarProps<TEvent, TResource>>;

    export default withDragAndDrop;
}