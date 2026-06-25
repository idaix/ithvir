import { CircleDotIcon } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { MeetingPoint } from "@/features/trips/type";

interface IParams {
  point: MeetingPoint;
}

const PointCard = ({ point }: IParams) => {
  return (
    <div className="flex items-start gap-3 py-3 md:max-w-125">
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
    </div>
  );
};

export default PointCard;
