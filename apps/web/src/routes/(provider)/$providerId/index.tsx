import { useQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { trpc, queryClient } from "@/utils/trpc";
import { TRPCClientError } from "@trpc/client";
import {
	Phone,
	MessageCircle,
	Mail,
	Globe,
	LinkIcon,
	MapPin,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CONTACT_TYPES_CONFIG } from "@ithvir/api/constants/contacts";
import type { ContactType } from "@ithvir/api/constants/contacts";
import type { RouterOutputs } from "@/utils/trpc";

export const Route = createFileRoute("/(provider)/$providerId/")({
	loader: async ({ params: { providerId } }) => {
		try {
			if (!providerId) {
				throw notFound();
			}

			const data = await queryClient.ensureQueryData(
				trpc.organization.getPublicProfile.queryOptions({
					slug: providerId,
				}),
			);

			if (!data) {
				throw notFound();
			}

			return { data };
		} catch (error) {
			if (
				error instanceof TRPCClientError &&
				error.data?.code === "NOT_FOUND"
			) {
				throw notFound();
			}

			throw error;
		}
	},

	component: RouteComponent,

	notFoundComponent: () => {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background">
				<div className="space-y-3 text-center">
					<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
						<MapPin className="h-8 w-8 text-muted-foreground/50" />
					</div>

					<h1 className="text-2xl font-bold text-foreground">
						Agency not found
					</h1>

					<p className="mx-auto max-w-sm text-muted-foreground">
						The agency you are looking for does not exist or has been
						removed.
					</p>
				</div>
			</div>
		);
	},
});

type PublicProfile = RouterOutputs["organization"]["getPublicProfile"];
type Contact = PublicProfile["contacts"][number];

function RouteComponent() {
	const { data } = Route.useLoaderData();
	const { data: freshData } = useQuery(
		trpc.organization.getPublicProfile.queryOptions({
			slug: data.slug,
		}),
	);

	const profile = freshData ?? data;

	return (
		<div className="min-h-screen bg-background text-foreground">
			{/* Header */}
			<header className="border-b border-border/60 bg-background/95 backdrop-blur-md">
				<div className="mx-auto flex h-14 max-w-2xl items-center px-4">
					<a href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
						← Home
					</a>
				</div>
			</header>

			<main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
				{/* Agency Hero */}
				<section className="flex flex-col items-center text-center">
					<Avatar className="h-24 w-24 rounded-2xl sm:h-32 sm:w-32">
						<AvatarImage
							src={profile.logo ?? ""}
							alt={profile.name}
							className="object-cover"
						/>
						<AvatarFallback className="rounded-2xl bg-muted text-2xl font-bold text-muted-foreground">
							{profile.name.charAt(0).toUpperCase()}
						</AvatarFallback>
					</Avatar>

					<h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
						{profile.name}
					</h1>

					{profile.description && (
						<p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
							{profile.description}
						</p>
					)}
				</section>

				{/* Contacts */}
				{profile.contacts.length > 0 && (
					<section className="mt-10 sm:mt-12">
						<h2 className="mb-4 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
							Get in touch
						</h2>

						<div className="space-y-2">
							{profile.contacts.map((contact) => (
								<ContactRow key={contact.id} contact={contact} />
							))}
						</div>
					</section>
				)}
			</main>
		</div>
	);
}

function ContactRow({ contact }: { contact: Contact }) {
	const config = CONTACT_TYPES_CONFIG[contact.type];
	const href = getContactHref(contact.type, contact.value);
	const Icon = getContactIcon(contact.type);

	return (
		<a
			href={href}
			target={config.valueKind === "url" ? "_blank" : undefined}
			rel={config.valueKind === "url" ? "noopener noreferrer" : undefined}
			className="group flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50 sm:p-5"
		>
			<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
				<Icon className="h-5 w-5 text-muted-foreground" />
			</div>

			<div className="min-w-0 flex-1">
				<p className="text-xs font-medium text-muted-foreground">
					{contact.displayLabel}
				</p>
				<p className="truncate text-sm font-medium text-foreground">
					{contact.value}
				</p>
			</div>

			<div className="shrink-0">
				<span className="inline-flex h-8 items-center rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
					{config.valueKind === "phone" ? "Call" : config.valueKind === "email" ? "Email" : "Open"}
				</span>
			</div>
		</a>
	);
}

function getContactHref(type: ContactType, value: string): string {
	switch (type) {
		case "MOBILE":
			return `tel:${value}`;
		case "WHATSAPP":
			return `https://wa.me/${value.replace(/\D/g, "")}`;
		case "EMAIL":
			return `mailto:${value}`;
		case "WEBSITE":
		case "INSTAGRAM":
		case "FACEBOOK":
		case "TIKTOK":
		case "LINKEDIN":
			return value;
		default:
			return value;
	}
}

function getContactIcon(type: ContactType): React.ElementType {
	switch (type) {
		case "MOBILE":
			return Phone;
		case "WHATSAPP":
			return MessageCircle;
		case "EMAIL":
			return Mail;
		case "WEBSITE":
			return Globe;
		default:
			return LinkIcon;
	}
}
