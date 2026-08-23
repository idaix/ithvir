import {
  CONTACT_TYPES,
  CONTACT_TYPES_CONFIG,
  type ContactType,
} from "@ithvir/api/constants/contacts";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  Globe,
  LinkIcon,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc, type RouterOutputs } from "@/utils/trpc";

import { ContactForm } from "./contact-form";
import { DeleteContactDialog } from "./delete-contact-dialog";
import { useContactMutations } from "./use-contact-mutations";
import { CONTACT_INPUT_PREFIXES } from "@/lib/contact.utils";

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

type EditState =
  | { mode: "idle" }
  | { mode: "adding"; type: ContactType }
  | { mode: "editing"; contact: Contact };

export function ContactSettings() {
  const [editState, setEditState] = useState<EditState>({ mode: "idle" });
  const [draftValue, setDraftValue] = useState("");
  const [deleteContact, setDeleteContact] = useState<Contact | null>(null);

  const contactsQuery = useQuery(trpc.organization.listContacts.queryOptions());
  const { create, update, remove } = useContactMutations();

  const contactsByType = useMemo(() => {
    const grouped = new Map<ContactType, Contact[]>();
    for (const type of CONTACT_TYPES) grouped.set(type, []);
    for (const contact of contactsQuery.data ?? []) {
      grouped.get(contact.type)?.push(contact);
    }
    return grouped;
  }, [contactsQuery.data]);

  const reset = () => {
    setEditState({ mode: "idle" });
    setDraftValue("");
  };

  const startEdit = (contact: Contact) => {
    setEditState({ mode: "editing", contact });
    const value =
      contact.type === "WEBSITE"
        ? contact.value.replace(/^https?:\/\//i, "")
        : contact.value;
    setDraftValue(value);
  };

  const submit = (type: ContactType, contactId?: string) => {
    const value = draftValue.trim();
    if (!value) return;

    if (contactId) {
      update.mutate({ id: contactId, value }, { onSuccess: reset });
    } else {
      create.mutate({ type, value }, { onSuccess: reset });
    }
  };

  return (
    <section className="space-y-3 w-full md:min-w-xl">
      <h2 className="text-sm font-semibold">Contact</h2>

      <Card>
        {contactsQuery.isLoading ? (
          <div className="space-y-4 p-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          CONTACT_TYPES.map((type) => (
            <ContactTypeRow
              key={type}
              type={type}
              icon={CONTACT_ICONS[type]}
              contacts={contactsByType.get(type) ?? []}
              editState={editState}
              draftValue={draftValue}
              onDraftChange={setDraftValue}
              onStartAdd={() => setEditState({ mode: "adding", type })}
              onStartEdit={startEdit}
              onSubmit={submit}
              onCancel={reset}
              onDelete={setDeleteContact}
              isSaving={create.isPending || update.isPending}
            />
          ))
        )}
      </Card>

      <DeleteContactDialog
        contact={deleteContact}
        open={deleteContact !== null}
        isPending={remove.isPending}
        onOpenChange={(open) => !open && setDeleteContact(null)}
        onConfirm={() => {
          if (deleteContact) remove.mutate({ id: deleteContact.id });
        }}
      />
    </section>
  );
}

function ContactTypeRow({
  type,
  icon: Icon,
  contacts,
  editState,
  draftValue,
  onDraftChange,
  onStartAdd,
  onStartEdit,
  onSubmit,
  onCancel,
  onDelete,
  isSaving,
}: {
  type: ContactType;
  icon: React.ElementType;
  contacts: Contact[];
  editState: EditState;
  draftValue: string;
  onDraftChange: (v: string) => void;
  onStartAdd: () => void;
  onStartEdit: (contact: Contact) => void;
  onSubmit: (type: ContactType, contactId?: string) => void;
  onCancel: () => void;
  onDelete: (contact: Contact) => void;
  isSaving: boolean;
}) {
  const config = CONTACT_TYPES_CONFIG[type];
  const isAdding = editState.mode === "adding" && editState.type === type;
  const canAdd = config.allowsMultiple || contacts.length === 0;

  return (
    <div className="flex items-start gap-4 p-4 sm:grid sm:grid-cols-[10rem_1fr]">
      <div className="flex items-center gap-3 pt-0.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium leading-none">{config.label}</p>
      </div>

      <div className="min-w-0 space-y-2">
        {contacts.map((contact) =>
          editState.mode === "editing" &&
          editState.contact.id === contact.id ? (
            <ContactForm
              key={contact.id}
              type={type}
              prefix={CONTACT_INPUT_PREFIXES[type]}
              value={draftValue}
              onChange={onDraftChange}
              onSubmit={() => onSubmit(type, contact.id)}
              onCancel={onCancel}
              isPending={isSaving}
            />
          ) : (
            <ContactListItem
              key={contact.id}
              contact={contact}
              onEdit={() => onStartEdit(contact)}
              onDelete={() => onDelete(contact)}
            />
          ),
        )}

        {isAdding && (
          <ContactForm
            type={type}
            prefix={CONTACT_INPUT_PREFIXES[type]}
            value={draftValue}
            onChange={onDraftChange}
            onSubmit={() => onSubmit(type)}
            onCancel={onCancel}
            isPending={isSaving}
          />
        )}

        {contacts.length === 0 && !isAdding && (
          <div className="flex min-h-10 items-center justify-between gap-3 rounded-lg border border-dashed px-3 py-2">
            <span className="text-sm text-muted-foreground">
              No {config.label.toLowerCase()}
            </span>
            {canAdd && (
              <Button size="icon" variant="outline" onClick={onStartAdd}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )}

        {contacts.length > 0 && canAdd && !isAdding && (
          <Button
            size="sm"
            variant="outline"
            className="mt-1"
            onClick={onStartAdd}
          >
            <Plus className="h-3.5 w-3.5" />
            Add {config.label}
          </Button>
        )}
      </div>
    </div>
  );
}

function ContactListItem({
  contact,
  onEdit,
  onDelete,
}: {
  contact: Contact;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-0.5">
      <p className="min-w-0 truncate text-sm text-muted-foreground">
        {contact.value}
      </p>
      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8"
          onClick={onEdit}
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 text-destructive hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
