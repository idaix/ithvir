import { CircleDotIcon, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { ExcursionLocation, MeetingPoint } from "../type";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

interface IParams {
  point: MeetingPoint;
  onDelete?: (id: string) => void;
  isDeleting?: boolean;
}

const PointCard = ({ point, onDelete, isDeleting }: IParams) => {
  return (
    <div className="flex items-start gap-3 py-3 group md:max-w-[500px]">
      {/* Icon + Order */}
      <div className="flex flex-col items-center shrink-0 h-full">
        <CircleDotIcon className="h-4 w-4 text-blue-500" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate leading-tight">
          {point.location.city}
        </p>
        {point.time && point.type !== "DESTINATION" && (
          <p className="text-xs text-muted-foreground mt-0.5">
            {point.location.country && point.location.country + " "}
            {format(point.time, "'at' HH:mm", { locale: fr })}
          </p>
        )}

        {point.description && (
          <p className="text-xs text-muted-foreground mt-0.5">
            Note: {" " + point.description}
          </p>
        )}
      </div>

      {/* Delete */}
      {onDelete && (
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity shrink-0",
            isDeleting && "opacity-100",
          )}
          onClick={() => onDelete(point.id)}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <Spinner className="w-4 h-4 text-destructive" />
          ) : (
            <Trash2 className="w-4 h-4 text-destructive" />
          )}
        </Button>
      )}
    </div>
  );
};

export default PointCard;
