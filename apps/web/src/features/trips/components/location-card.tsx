type LocationCardProps = {
  icon: React.ReactNode;
  city?: string | null;
  country?: string | null;
  address?: string | null;
};

export function LocationCard({
  icon,
  city,
  country,
  address,
}: LocationCardProps) {
  return (
    <div className="flex items-start gap-2 p-2">
      <div className="mt-0.5 shrink-0 text-muted-foreground">{icon}</div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-foreground truncate">
          {[city, country].filter(Boolean).join(", ")}
        </p>

        {address && (
          <p className="text-[11px] text-muted-foreground truncate">
            {address}
          </p>
        )}
      </div>
    </div>
  );
}
