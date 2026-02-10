import { CircleDotIcon, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { ExcursionLocation } from "../type";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

interface IParams {
  point: ExcursionLocation;
  onDelete?: (id: string) => void;
  isDeleting?: boolean;
}

const PointListItem = ({ point, onDelete, isDeleting }: IParams) => {
  return (
    <div
      className={cn(
        "flex items-center justify-between py-2 px-3",
        "hover:bg-accent/50 transition-colors",
        "border-b border-border last:border-b-0",
      )}
    >
      <div className="flex items-center flex-1 min-w-0 gap-3">
        <CircleDotIcon className="h-4 w-4 text-blue-500 shrink-0" />

        <span className="text-xs text-muted-foreground font-medium w-6">
          #{point.order}
        </span>

        <div className="flex flex-col min-w-0">
          <span className="text-sm font-medium truncate">
            {point.location.city}
          </span>
          <span className="text-xs text-muted-foreground">
            {format(point.time, "PPP 'à' HH:mm", { locale: fr })}
          </span>
        </div>
      </div>

      {onDelete && (
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity",
            "focus:opacity-100",
            isDeleting && "opacity-100",
          )}
          onClick={() => onDelete(point.id)}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <Spinner className="w-4 h-4 text-destructive" />
          ) : (
            <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
          )}
        </Button>
      )}
    </div>
  );
};

export default PointListItem;
