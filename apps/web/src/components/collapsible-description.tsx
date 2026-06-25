import * as React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";

export function CollapsibleDescription({
  description,
}: {
  description: string;
}) {
  const [isOpen, setIsOpen] = React.useState(false);

  if (!description) return null;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleContent>
        <p
          className={`whitespace-pre-line text-sm text-muted-foreground leading-relaxed ${
            isOpen ? "" : "line-clamp-4"
          }`}
        >
          {description}
        </p>
      </CollapsibleContent>

      <CollapsibleTrigger
        render={
          <Button variant="ghost" size="sm" className="mt-2 px-0">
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
        }
      ></CollapsibleTrigger>
    </Collapsible>
  );
}
