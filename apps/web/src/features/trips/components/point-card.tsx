import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { CircleDotIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { MeetingPoint } from "../type";

interface IParams {
	point: MeetingPoint;
	onDelete?: (id: string) => void;
	isDeleting?: boolean;
}

const PointCard = ({ point, onDelete, isDeleting }: IParams) => {
	return (
		<div className="group flex w-full min-w-0 max-w-125 items-start gap-3">
			{/* Icon */}
			<div className="flex h-full shrink-0 flex-col items-center">
				<CircleDotIcon className="h-4 w-4 shrink-0 text-blue-500" />
			</div>

			{/* Content */}
			<div className="min-w-0 flex-1 overflow-hidden">
				<p className="truncate font-medium text-sm leading-tight">
					{point.location.city}
				</p>

				{point.time && point.type !== "DESTINATION" && (
					<p className="mt-0.5 truncate text-muted-foreground text-xs">
						{point.location.country && `${point.location.country} `}
						{format(point.time, "'at' HH:mm", { locale: fr })}
					</p>
				)}

				{point.description && (
					<p className="wrap-break-word mt-0.5 text-muted-foreground text-xs">
						Note: {point.description}
					</p>
				)}
			</div>

			{/* Delete */}
			{onDelete && (
				<Button
					variant="destructive-outline"
					size="icon-xs"
					onClick={() => onDelete(point.id)}
					disabled={isDeleting}
				>
					{isDeleting ? (
						<Spinner className="h-4 w-4" />
					) : (
						<XIcon className="h-4 w-4" />
					)}
				</Button>
			)}
		</div>
	);
};

export default PointCard;
