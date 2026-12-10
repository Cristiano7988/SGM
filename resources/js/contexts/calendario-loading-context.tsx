import { DirecaoCarregamento } from "@/types";
import { createContext, useContext } from "react";

export const CalendarioLoadingContext =
    createContext<DirecaoCarregamento>(null);

export const useCalendarioLoading = () => {
    return useContext(CalendarioLoadingContext);
};