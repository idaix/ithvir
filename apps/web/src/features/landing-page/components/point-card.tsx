import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { CircleDotIcon } from "lucide-react";
import type { MeetingPoint } from "@/features/trips/type";

interface IParams {
	point: MeetingPoint;
}

const PointCard = ({ point }: IParams) => {
	return (
		<div className="flex items-start gap-3 py-3 md:max-w-125">
			{/* Icon + Order */}
			<div className="flex h-full shrink-0 flex-col items-center">
				<CircleDotIcon className="h-4 w-4 text-blue-500" />
			</div>

			{/* Content */}
			<div className="min-w-0 flex-1">
				<p className="truncate font-medium text-sm leading-tight">
					{point.location.city}
				</p>
				{point.time && point.type !== "DESTINATION" && (
					<p className="mt-0.5 text-muted-foreground text-xs">
						{point.location.country && point.location.country + " "}
						{format(point.time, "'at' HH:mm", { locale: fr })}
					</p>
				)}

				{point.description && (
					<p className="mt-0.5 text-muted-foreground text-xs">
						Note: {" " + point.description}
					</p>
				)}
			</div>
		</div>
	);
};

export default PointCard;
