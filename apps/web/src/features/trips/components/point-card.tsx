import { CircleDotIcon } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { ExcursionLocation } from "../type";

interface IParams {
  point: ExcursionLocation;
}

const PointCard = ({ point }: IParams) => {
  return (
    <div className="w-full md:max-w-[500px] flex items-center">
      <CircleDotIcon className="h-4 w-4 me-2 text-blue-500" />
      <span className="me-2 text-xs">#{point.order}</span>
      <p className="text-sm">
        {`${point.location.city}`}
        {", "}
        <span className="text-muted-foreground">
          {format(point.time, "PPPp", { locale: fr })}
        </span>
      </p>
    </div>
  );
};

export default PointCard;
