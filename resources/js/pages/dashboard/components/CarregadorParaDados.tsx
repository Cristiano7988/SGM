import { LoaderCircle } from "lucide-react";

export default function CarregadorParaDados() {
    return <div className="flex h-full flex-col items-center justify-center gap-3">
        <LoaderCircle className="h-10 w-10 animate-spin text-primary" />
        <span className="text-sm text-muted-foreground">
            Carregando dados...
        </span>
    </div>
}
