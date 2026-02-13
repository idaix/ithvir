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

const PointCard = ({ point, onDelete, isDeleting }: IParams) => {
  return (
    <div className="w-full md:max-w-[500px] flex items-center justify-between group">
      <div className="flex items-center flex-1 min-w-0">
        <CircleDotIcon className="h-4 w-4 me-2 text-blue-500 shrink-0" />
        <span className="me-2 text-xs shrink-0">#{point.order}</span>
        <p className="text-sm truncate">
          {`${point.location.city}`}
          {", "}
          <span className="text-muted-foreground">
            {format(point.time, "PPPp", { locale: fr })}
          </span>
        </p>
      </div>

      {onDelete && (
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2",
            isDeleting && "opacity-100",
          )}
          onClick={() => onDelete(point.id)}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <Spinner className="w-4 h-4 text-destructive" />
          ) : (
            <Trash2 className="w-4 h-4 text-destructive hover:text-destructive/80" />
          )}
        </Button>
      )}
    </div>
  );
};

export default PointCard;
