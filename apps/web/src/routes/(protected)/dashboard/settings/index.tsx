import {
	CONTACT_TYPES,
	CONTACT_TYPES_CONFIG,
	type ContactType,
} from "@ithvir/api/constants/contacts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
	Globe,
	LinkIcon,
	Mail,
	MessageCircle,
	Monitor,
	Palette,
	Pencil,
	Phone,
	Plus,
	Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import DashboardContentLayout from "@/components/dashboard/layout";
import { ModeToggle } from "@/components/mode-toggle";
import {
	AlertDialog,
	AlertDialogClose,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogPanel,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input-radix";
import { PhoneInput } from "@/components/ui/phone-input";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { queryClient, type RouterOutputs, trpc } from "@/utils/trpc";
import { useDashboardHeader } from "../route";

export const Route = createFileRoute("/(protected)/dashboard/settings/")({
	component: RouteComponent,
});

type Contact = RouterOutputs["organization"]["listContacts"][number];
type ContactDialogMode = "create" | "edit";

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

function RouteComponent() {
	const navigate = useNavigate();
	const { setTitle } = useDashboardHeader();

	useEffect(() => {
		setTitle("Settings");
	}, [setTitle]);

	return (
		<DashboardContentLayout>
			<div className="mx-auto max-w-3xl space-y-8">
				<OrganizationContactsSection />
				<AppearanceSection />
				<SettingsFooter
					onSignOut={() => {
						authClient.signOut({
							fetchOptions: {
								onSuccess: () => {
									navigate({ to: "/" });
								},
							},
						});
					}}
				/>
			</div>
		</DashboardContentLayout>
	);
}

function OrganizationContactsSection() {
	const [dialogState, setDialogState] = useState<{
		mode: ContactDialogMode;
		type: ContactType;
		contact?: Contact;
	} | null>(null);
	const [deleteContact, setDeleteContact] = useState<Contact | null>(null);

	const contactsQuery = useQuery(trpc.organization.listContacts.queryOptions());

	const createMutation = useMutation(
		trpc.organization.createContact.mutationOptions({
			onSuccess: async () => {
				toast.success("Contact added");
				setDialogState(null);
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
				setDialogState(null);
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
		for (const type of CONTACT_TYPES) {
			grouped.set(type, []);
		}
		for (const contact of contactsQuery.data ?? []) {
			grouped.get(contact.type)?.push(contact);
		}
		return grouped;
	}, [contactsQuery.data]);

	return (
		<section className="space-y-3">
			<div className="flex items-center gap-2">
				<Phone className="h-4 w-4 text-muted-foreground" />
				<h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-wider">
					Organization Contacts
				</h2>
			</div>

			<div className="rounded-xl border bg-card">
				{contactsQuery.isLoading ? (
					<div className="space-y-4 p-4">
						<Skeleton className="h-12 w-full" />
						<Skeleton className="h-12 w-full" />
						<Skeleton className="h-12 w-full" />
					</div>
				) : (
					<div className="divide-y divide-border">
						{CONTACT_TYPES.map((type) => {
							const contacts = contactsByType.get(type) ?? [];
							return (
								<ContactTypeGroup
									key={type}
									type={type}
									contacts={contacts}
									onAdd={() => setDialogState({ mode: "create", type })}
									onEdit={(contact) =>
										setDialogState({ mode: "edit", type, contact })
									}
									onDelete={setDeleteContact}
								/>
							);
						})}
					</div>
				)}
			</div>

			<ContactValueDialog
				state={dialogState}
				open={dialogState !== null}
				isPending={createMutation.isPending || updateMutation.isPending}
				onOpenChange={(open) => {
					if (!open) setDialogState(null);
				}}
				onSubmit={(value) => {
					if (!dialogState) return;

					if (dialogState.mode === "create") {
						createMutation.mutate({ type: dialogState.type, value });
						return;
					}

					if (dialogState.contact) {
						updateMutation.mutate({ id: dialogState.contact.id, value });
					}
				}}
			/>

			<DeleteContactDialog
				contact={deleteContact}
				open={deleteContact !== null}
				isPending={deleteMutation.isPending}
				onOpenChange={(open) => {
					if (!open) setDeleteContact(null);
				}}
				onConfirm={() => {
					if (deleteContact) {
						deleteMutation.mutate({ id: deleteContact.id });
					}
				}}
			/>
		</section>
	);
}

function ContactTypeGroup({
	type,
	contacts,
	onAdd,
	onEdit,
	onDelete,
}: {
	type: ContactType;
	contacts: Contact[];
	onAdd: () => void;
	onEdit: (contact: Contact) => void;
	onDelete: (contact: Contact) => void;
}) {
	const config = CONTACT_TYPES_CONFIG[type];
	const Icon = CONTACT_ICONS[type];
	const canAdd = config.allowsMultiple || contacts.length === 0;
	const addLabel = type === "MOBILE" ? "Add Mobile" : `Add ${config.label}`;

	return (
		<div className="grid gap-3 p-4 sm:grid-cols-[11rem_1fr]">
			<div className="flex items-center gap-3">
				<div className="rounded-lg bg-muted p-2">
					<Icon className="h-4 w-4 text-muted-foreground" />
				</div>
				<div>
					<p className="font-medium text-sm leading-none">{config.label}</p>
					{config.allowsMultiple && (
						<p className="mt-1 text-muted-foreground text-xs">
							Multiple numbers
						</p>
					)}
				</div>
			</div>

			<div className="space-y-2">
				{contacts.length === 0 ? (
					<div className="flex min-h-10 items-center justify-between gap-3 rounded-lg border border-dashed px-3 py-2">
						<span className="text-muted-foreground text-sm">No contact</span>
						{canAdd && (
							<Button size="sm" variant="outline" onClick={onAdd}>
								<Plus />
								{addLabel}
							</Button>
						)}
					</div>
				) : (
					contacts.map((contact) => (
						<div
							key={contact.id}
							className="flex min-h-10 items-center justify-between gap-3 rounded-lg border px-3 py-2"
						>
							<div className="min-w-0">
								<p className="font-medium text-sm">{contact.displayLabel}</p>
								<p className="break-all text-muted-foreground text-xs">
									{contact.value}
								</p>
							</div>
							<div className="flex shrink-0 items-center gap-1">
								<Button
									size="icon-xs"
									variant="ghost"
									onClick={() => onEdit(contact)}
									aria-label={`Edit ${contact.displayLabel}`}
								>
									<Pencil />
								</Button>
								<Button
									size="icon-xs"
									variant="ghost"
									onClick={() => onDelete(contact)}
									aria-label={`Delete ${contact.displayLabel}`}
								>
									<Trash2 />
								</Button>
							</div>
						</div>
					))
				)}

				{contacts.length > 0 && canAdd && (
					<Button size="sm" variant="outline" onClick={onAdd}>
						<Plus />
						{addLabel}
					</Button>
				)}
			</div>
		</div>
	);
}

function ContactValueDialog({
	state,
	open,
	isPending,
	onOpenChange,
	onSubmit,
}: {
	state: {
		mode: ContactDialogMode;
		type: ContactType;
		contact?: Contact;
	} | null;
	open: boolean;
	isPending: boolean;
	onOpenChange: (open: boolean) => void;
	onSubmit: (value: string) => void;
}) {
	const [value, setValue] = useState("");

	useEffect(() => {
		setValue(state?.contact?.value ?? "");
	}, [state]);

	if (!state) return null;

	const config = CONTACT_TYPES_CONFIG[state.type];
	const isPhone = config.valueKind === "phone";
	const title =
		state.mode === "create"
			? `Add ${config.label}`
			: `Edit ${state.contact?.displayLabel ?? config.label}`;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{config.label} contact value</DialogDescription>
				</DialogHeader>
				<DialogPanel>
					<form
						id="contact-value-form"
						onSubmit={(event) => {
							event.preventDefault();
							onSubmit(value);
						}}
					>
						{isPhone ? (
							<PhoneInput
								defaultCountry="DZ"
								placeholder="+213 555 12 34 56"
								value={value}
								onChange={(nextValue) => setValue(nextValue)}
								variant="lg"
							/>
						) : (
							<Input
								type={config.valueKind === "email" ? "email" : "url"}
								value={value}
								onChange={(event) => setValue(event.target.value)}
								placeholder={
									config.valueKind === "email"
										? "hello@example.com"
										: "https://example.com"
								}
								autoComplete="off"
							/>
						)}
					</form>
				</DialogPanel>
				<DialogFooter>
					<Button variant="ghost" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button
						form="contact-value-form"
						type="submit"
						loading={isPending}
						disabled={!value.trim()}
					>
						Save
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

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
					<AlertDialogClose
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

function AppearanceSection() {
	return (
		<section className="space-y-3">
			<div className="flex items-center gap-2">
				<Palette className="h-4 w-4 text-muted-foreground" />
				<h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-wider">
					Appearance
				</h2>
			</div>
			<div className="rounded-xl border bg-card">
				<div className="flex items-center justify-between gap-4 p-4">
					<div className="flex items-start gap-4">
						<div className="mt-0.5 rounded-lg bg-muted p-2">
							<Monitor className="h-4 w-4 text-muted-foreground" />
						</div>
						<div className="space-y-0.5">
							<p className="font-medium text-sm leading-none">Theme</p>
							<p className="text-muted-foreground text-xs">
								Select your preferred interface style
							</p>
						</div>
					</div>
					<ModeToggle />
				</div>
			</div>
		</section>
	);
}

function SettingsFooter({ onSignOut }: { onSignOut: () => void }) {
	return (
		<div className="pt-4 text-center">
			<p className="text-muted-foreground text-xs">
				Ithvir V1.0.0 ·{" "}
				<button
					onClick={onSignOut}
					className="underline transition-colors hover:text-foreground"
				>
					Sign out
				</button>
			</p>
		</div>
	);
}
