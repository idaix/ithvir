import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Mail, Phone } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { formatPhoneNumberIntl } from "react-phone-number-input";
import { format } from "date-fns";
import type { Client } from "./types";

interface ClientDetailsDialogProps {
  client: Client | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ClientDetailsDialog({
  client,
  open,
  onOpenChange,
}: ClientDetailsDialogProps) {
  if (!client) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Client Details</DialogTitle>
          <DialogDescription>
            Contact information and booking history.
          </DialogDescription>
        </DialogHeader>

        <DialogPanel className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            {/* Client Name */}
            <div className="col-span-2">
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Full Name
              </span>
              <span className="font-medium text-base">{client.fullName}</span>
            </div>

            {/* Contact Information */}
            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Email
              </span>
              <div className="flex items-center gap-2">
                <span className="font-medium text-xs break-all">
                  {client.email || "—"}
                </span>
                {client.email && (
                  <a href={`mailto:${client.email}`} title="Send email">
                    <Button variant="outline" size="icon-xs">
                      <Mail className="size-3" />
                    </Button>
                  </a>
                )}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Phone
              </span>
              <div className="flex items-center gap-2">
                <span className="font-medium text-xs">
                  {formatPhoneNumberIntl(client.phone) || client.phone || "—"}
                </span>
                {client.phone && (
                  <a href={`tel:${client.phone}`} title="Call client">
                    <Button variant="outline" size="icon-xs">
                      <Phone className="size-3" />
                    </Button>
                  </a>
                )}
              </div>
            </div>

            {/* Booking Stats */}
            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Total Bookings
              </span>
              <span className="font-medium">{client.bookingsCount}</span>
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Total Spent
              </span>
              <span className="font-medium">
                {formatCurrency({
                  amount: Number(client.totalSpent),
                  locale: "ar-DZ",
                  currency: "DZD",
                })}
              </span>
            </div>

            <div className="col-span-2">
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Last Booking
              </span>
              <span className="font-medium">
                {format(new Date(client.lastBookingAt), "MMMM d, yyyy")}
              </span>
            </div>
          </div>
        </DialogPanel>

        <DialogFooter>
          <DialogClose render={<Button variant="outline">Close</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
