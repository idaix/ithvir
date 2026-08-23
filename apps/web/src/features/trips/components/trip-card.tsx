import {
  FileText,
  ImageOff,
  Globe,
  Activity,
  Check,
  Flag,
  Calendar,
} from "lucide-react";
import type { TripSummary } from "../type";
import type { VariantProps } from "class-variance-authority";
import { Badge, type badgeVariants } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";

interface IParams {
  data: TripSummary;
}

const statusConfig: Record<
  TripSummary["status"],
  {
    label: string;
    variant: VariantProps<typeof badgeVariants>["variant"];
    icon: React.ReactNode;
  }
> = {
  DRAFT: {
    label: "Draft",
    variant: "secondary",
    icon: <FileText className="h-3 w-3" />,
  },
  PUBLISHED: {
    label: "Published",
    variant: "success",
    icon: <Globe className="h-3 w-3" />,
  },
  IN_PROGRESS: {
    label: "In Progress",
    variant: "warning",
    icon: <Activity className="h-3 w-3" />,
  },
  COMPLETED: {
    label: "Completed",
    variant: "default",
    icon: <Check className="h-3 w-3" />,
  },
  ARCHIVED: {
    label: "Archived",
    variant: "secondary",
    icon: <Flag className="h-3 w-3" />,
  },
};

const TripCard = ({ data }: IParams) => {
  if (!data) return null;

  const now = new Date();

  const activeCalendars = (data.calendars ?? []).filter(
    (c) => c.status === "ACTIVE" || c.status === "FULL",
  );

  const startedCalendar = activeCalendars.find(
    (c) => new Date(c.startingDate) <= now && new Date(c.endingDate) >= now,
  );

  const hasStarted = !!startedCalendar;

  const allCompleted =
    activeCalendars.length > 0 &&
    activeCalendars.every((c) => new Date(c.endingDate) < now);

  const lastEndDate = allCompleted
    ? activeCalendars
        .slice()
        .sort(
          (a, b) =>
            new Date(b.endingDate).getTime() - new Date(a.endingDate).getTime(),
        )[0]?.endingDate
    : null;

  const nextCalendar = activeCalendars.find(
    (c) => new Date(c.startingDate) > now,
  );

  const coverImage =
    data.medias
      .slice()
      .sort((a, b) => a.order - b.order)
      .find((m) => m.url)?.url ?? null;

  const getDestinationSummary = (): string => {
    const cities = data.locations.DESTINATION.map(
      (d) => d.location.city,
    ).filter((city): city is string => Boolean(city));

    const unique = [...new Set(cities)];

    if (unique.length === 0) return "No destinations yet";
    if (unique.length === 1) return unique[0];
    if (unique.length === 2) return unique.join(" → ");
    return `${unique[0]} → ${unique[unique.length - 1]} +${unique.length - 2}`;
  };

  const getLowestPrice = (): number | null => {
    if (!data.prices.length) return null;

    const nums = data.prices
      .map((p) => parseFloat(p.price))
      .filter((n) => !isNaN(n));

    return nums.length ? Math.min(...nums) : null;
  };

  const lowestPrice = getLowestPrice();

  return (
    <Card className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:border-primary/60 hover:shadow-xl hover:shadow-black/10 cursor-pointer">
      {/* Cover image */}
      <div className="relative h-44 sm:h-48 overflow-hidden bg-muted">
        {coverImage ? (
          <img
            src={coverImage}
            alt={data.medias[0]?.alt ?? data.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground">
            <ImageOff className="h-10 w-10 opacity-60" />
            <span className="text-xs font-medium">No cover image</span>
          </div>
        )}

        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-transparent" />

        <Badge
          variant={statusConfig[data.status].variant}
          className="absolute top-3 right-3 bg-accent "
        >
          {statusConfig[data.status].icon} {statusConfig[data.status].label}
        </Badge>

        {lowestPrice !== null && (
          <div className="absolute bottom-3 left-3 text-white">
            <span className="text-xs font-medium opacity-70">from</span>
            <span className="ml-1 text-base font-bold">
              {/* SHOW PRICE IN DZD CURRENCY */}
              {lowestPrice.toLocaleString("en-US", {
                style: "currency",
                currency: "DZD",
              })}
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-primary">
            {data.title}
          </h3>

          {data.numberOfDays > 0 && (
            <span className="shrink-0 whitespace-nowrap text-xs font-medium text-muted-foreground">
              {data.numberOfDays}d
            </span>
          )}
        </div>
        <p className="truncate text-xs font-medium text-muted-foreground">
          📍 {getDestinationSummary()}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {allCompleted && lastEndDate && (
            <span className="flex items-center gap-1">
              <Check className="h-3 w-3" />
              Completed {format(new Date(lastEndDate), "MMM d, yyyy")}
            </span>
          )}
          {hasStarted && !allCompleted && (
            <span className="flex items-center gap-1">
              <Activity className="h-3 w-3" />
              Started{" "}
              {format(new Date(startedCalendar.startingDate), "MMM d, yyyy")}
            </span>
          )}
          {nextCalendar && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Next {format(new Date(nextCalendar.startingDate), "MMM d, yyyy")}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
};

export default TripCard;
