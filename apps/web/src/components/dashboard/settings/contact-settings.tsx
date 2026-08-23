import {
  CONTACT_TYPES,
  CONTACT_TYPES_CONFIG,
  type ContactType,
} from "@ithvir/api/constants/contacts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useMemo, useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { PhoneInput } from "@/components/ui/phone-input";
import { Skeleton } from "@/components/ui/skeleton";

import { queryClient, type RouterOutputs, trpc } from "@/utils/trpc";

import {
  Globe,
  LinkIcon,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ensureHttps } from "@/lib/utils";

type Contact = RouterOutputs["organization"]["listContacts"][number];

const CONTACT_ICONS: Record<ContactType, React.ElementType> = {
  MOBILE: Phone,
  WHATSAPP: MessageCircle,
  EMAIL: Mail,
  WEBSITE: Globe,
  INSTAGRAM: LinkIcon,
  FACEBOOK: LinkIcon,
  TIKTOK: LinkIcon,
  LINKEDIN: LinkIcon,
};

const CONTACT_PREFIXES: Partial<Record<ContactType, string>> = {
  WEBSITE: "https://",
  INSTAGRAM: "instagram.com/",
  FACEBOOK: "facebook.com/",
  TIKTOK: "tiktok.com/@",
  LINKEDIN: "linkedin.com/in/",
};

/* ─────────── Contact ─────────── */

export function ContactsSection() {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addingType, setAddingType] = useState<ContactType | null>(null);
  const [draftValue, setDraftValue] = useState("");
  const [deleteContact, setDeleteContact] = useState<Contact | null>(null);

  const contactsQuery = useQuery(trpc.organization.listContacts.queryOptions());

  const createMutation = useMutation(
    trpc.organization.createContact.mutationOptions({
      onSuccess: async () => {
        toast.success("Contact added");
        setAddingType(null);
        setDraftValue("");
        await queryClient.invalidateQueries(
          trpc.organization.listContacts.queryFilter(),
        );
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  const updateMutation = useMutation(
    trpc.organization.updateContact.mutationOptions({
      onSuccess: async () => {
        toast.success("Contact updated");
        setEditingId(null);
        setDraftValue("");
        await queryClient.invalidateQueries(
          trpc.organization.listContacts.queryFilter(),
        );
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  const deleteMutation = useMutation(
    trpc.organization.deleteContact.mutationOptions({
      onSuccess: async () => {
        toast.success("Contact deleted");
        setDeleteContact(null);
        await queryClient.invalidateQueries(
          trpc.organization.listContacts.queryFilter(),
        );
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  const contactsByType = useMemo(() => {
    const grouped = new Map<ContactType, Contact[]>();
    for (const type of CONTACT_TYPES) grouped.set(type, []);
    for (const contact of contactsQuery.data ?? []) {
      grouped.get(contact.type)?.push(contact);
    }
    return grouped;
  }, [contactsQuery.data]);

  const startAdd = (type: ContactType) => {
    setAddingType(type);
    setEditingId(null);
    setDraftValue("");
  };

  const startEdit = (contact: Contact) => {
    setEditingId(contact.id);
    setAddingType(null);
    const prefix = CONTACT_PREFIXES[contact.type];

    setDraftValue(
      prefix && contact.value.startsWith(prefix)
        ? contact.value.slice(prefix.length)
        : contact.value,
    );
  };

  const cancel = () => {
    setEditingId(null);
    setAddingType(null);
    setDraftValue("");
  };

  const submit = (type: ContactType, contactId?: string) => {
    const value = draftValue.trim();
    if (!value) return;

    if (contactId) {
      updateMutation.mutate({ id: contactId, value });
    } else {
      createMutation.mutate({ type, value });
    }
  };

  return (
    <section className="space-y-3 w-full md:min-w-xl">
      <h2 className="text-sm font-semibold">Contact</h2>

      <div className="divide-y divide-border rounded-xl bg-card border">
        {contactsQuery.isLoading ? (
          <div className="space-y-4 p-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          CONTACT_TYPES.map((type) => {
            const contacts = contactsByType.get(type) ?? [];
            const config = CONTACT_TYPES_CONFIG[type];
            const Icon = CONTACT_ICONS[type];
            const canAdd = config.allowsMultiple || contacts.length === 0;
            const prefix = CONTACT_PREFIXES[type];

            return (
              <div
                key={type}
                className="flex items-start gap-4 p-4 sm:grid sm:grid-cols-[10rem_1fr]"
              >
                {/* Left: icon + label */}
                <div className="flex items-center gap-3 pt-0.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-none">
                      {config.label}
                    </p>
                    {config.allowsMultiple && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Multiple
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: contacts + inputs */}
                <div className="min-w-0 space-y-2">
                  {/* Existing contacts */}
                  {contacts.map((contact) =>
                    editingId === contact.id ? (
                      <InlineEdit
                        key={contact.id}
                        type={type}
                        prefix={prefix}
                        value={draftValue}
                        onChange={setDraftValue}
                        onSubmit={() => submit(type, contact.id)}
                        onCancel={cancel}
                        isPending={updateMutation.isPending}
                      />
                    ) : (
                      <div
                        key={contact.id}
                        className="flex min-h-10 items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium">
                            {contact.displayLabel}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {contact.value}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            onClick={() => startEdit(contact)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleteContact(contact)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ),
                  )}

                  {/* Inline add form */}
                  {addingType === type && (
                    <InlineEdit
                      type={type}
                      prefix={prefix}
                      value={draftValue}
                      onChange={setDraftValue}
                      onSubmit={() => submit(type)}
                      onCancel={cancel}
                      isPending={createMutation.isPending}
                    />
                  )}

                  {/* Empty state */}
                  {contacts.length === 0 && addingType !== type && (
                    <div className="flex min-h-10 items-center justify-between gap-3 rounded-lg border border-dashed px-3 py-2">
                      <span className="text-sm text-muted-foreground">
                        No {config.label.toLowerCase()}
                      </span>
                      {canAdd && (
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => startAdd(type)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Add another */}
                  {contacts.length > 0 && canAdd && addingType !== type && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1"
                      onClick={() => startAdd(type)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add {config.label}
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <DeleteContactDialog
        contact={deleteContact}
        open={deleteContact !== null}
        isPending={deleteMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeleteContact(null);
        }}
        onConfirm={() => {
          if (deleteContact) deleteMutation.mutate({ id: deleteContact.id });
        }}
      />
    </section>
  );
}

/* ─────────── Inline Edit Row ─────────── */

function InlineEdit({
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
  const config = CONTACT_TYPES_CONFIG[type];
  const isPhone = config.valueKind === "phone";
  const isEmail = config.valueKind === "email";

  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        {isPhone ? (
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
            {value}
            <InputGroupInput
              value={value}
              onChange={(e) => onChange(ensureHttps(e.target.value))}
              placeholder={
                isEmail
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
        size="sm"
        className="shrink-0"
        disabled={!value.trim() || isPending}
        onClick={onSubmit}
      >
        Save
      </Button>
      <Button size="sm" variant="ghost" className="shrink-0" onClick={onCancel}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}

/* ─────────── Delete Dialog ─────────── */

function DeleteContactDialog({
  contact,
  open,
  isPending,
  onOpenChange,
  onConfirm,
}: {
  contact: Contact | null;
  open: boolean;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete contact?</AlertDialogTitle>
          <AlertDialogDescription>
            {contact?.displayLabel ?? "This contact"} will be permanently
            deleted.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            render={<Button variant="outline">Cancel</Button>}
          />
          <Button variant="destructive" loading={isPending} onClick={onConfirm}>
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
