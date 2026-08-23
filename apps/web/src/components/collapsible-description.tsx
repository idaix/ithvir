import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function CollapsibleDescription({
  description,
}: {
  description: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  if (!description) return null;

  const isLong = description.length > 180;

  return (
    <>
      <p
        className={`whitespace-pre-line text-sm text-muted-foreground leading-relaxed ${
          isOpen ? "" : "line-clamp-4"
        }`}
      >
        {description}
      </p>
      {isLong && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 px-0"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? (
            <>
              Show less <ChevronUp className="ml-1 h-4 w-4" />
            </>
          ) : (
            <>
              Show more <ChevronDown className="ml-1 h-4 w-4" />
            </>
          )}
        </Button>
      )}
    </>
  );
}
