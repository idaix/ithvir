import type { ContactType } from "@ithvir/api/constants/contacts";
import { CONTACT_TYPES_CONFIG } from "@ithvir/api/constants/contacts";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { PhoneInput } from "@/components/ui/phone-input";

export function ContactForm({
  type,
  prefix,
  value,
  onChange,
  onSubmit,
  onCancel,
  isPending,
}: {
  type: ContactType;
  prefix?: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const { valueKind } = CONTACT_TYPES_CONFIG[type];

  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        {valueKind === "phone" ? (
          <PhoneInput
            defaultCountry="DZ"
            placeholder="+213 555 12 34 56"
            value={value}
            onChange={onChange}
            variant="lg"
          />
        ) : (
          <InputGroup>
            {prefix && (
              <InputGroupAddon>
                <InputGroupText>{prefix}</InputGroupText>
              </InputGroupAddon>
            )}
            <InputGroupInput
              type={valueKind === "email" ? "email" : "url"}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={
                valueKind === "email"
                  ? "hello@example.com"
                  : prefix
                    ? "your-page"
                    : "https://example.com"
              }
              autoComplete="off"
              onKeyDown={(e) => {
                if (e.key === "Enter") onSubmit();
                if (e.key === "Escape") onCancel();
              }}
            />
          </InputGroup>
        )}
      </div>
      <Button
        className="shrink-0"
        disabled={!value.trim() || isPending}
        onClick={onSubmit}
      >
        Save
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="shrink-0"
        onClick={onCancel}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
