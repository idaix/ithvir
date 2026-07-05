import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { trpc, queryClient } from "@/utils/trpc";
import { TRPCClientError } from "@trpc/client";
import { MapPin } from "lucide-react";
import { CONTACT_TYPES_CONFIG } from "@ithvir/api/constants/contacts";
import type { ContactType } from "@ithvir/api/constants/contacts";
import type { RouterOutputs } from "@/utils/trpc";
import { OrganizationLogo } from "@/components/auth/organization/organization-logo";
import {
  useActiveOrganization,
  type OrganizationAuthClient,
} from "@better-auth-ui/react";
import { authClient } from "@/lib/auth-client";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { formatCurrency } from "@/lib/utils";
import IthvirSVGLogo from "@/components/ithvir-logo";
import { formatPhoneNumber } from "react-phone-number-input";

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

      const trips = await queryClient.ensureQueryData(
        trpc.trip.getPublishedByOrganization.queryOptions({
          organizationSlug: providerId,
        }),
      );

      return { data, trips, providerId };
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
            The agency you are looking for does not exist or has been removed.
          </p>
        </div>
      </div>
    );
  },
});

type PublicProfile = RouterOutputs["organization"]["getPublicProfile"];
type Contact = PublicProfile["contacts"][number];
type Trip = RouterOutputs["trip"]["getPublishedByOrganization"][number];

function RouteComponent() {
  const { data, trips, providerId } = Route.useLoaderData();
  const { data: freshData } = useQuery(
    trpc.organization.getPublicProfile.queryOptions({
      slug: data.slug,
    }),
  );

  const { data: freshTrips } = useQuery(
    trpc.trip.getPublishedByOrganization.queryOptions({
      organizationSlug: providerId,
    }),
  );

  const { data: activeOrganization } = useActiveOrganization(
    authClient as OrganizationAuthClient,
  );

  const profile = freshData ?? data;
  const activeTrips = freshTrips ?? trips;

  const heroRef = useRef<HTMLElement>(null);
  const [showMiniHeader, setShowMiniHeader] = useState(false);

  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => setShowMiniHeader(!entry.isIntersecting),
      { rootMargin: "-56px 0px 0px 0px", threshold: 0 },
    );

    observer.observe(heroEl);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mini header — appears once the hero (logo + name) scrolls out of view */}
      <header
        className={`fixed inset-x-0 top-0 z-45 border-b border-border/60 bg-background/95 backdrop-blur-md transition-transform duration-300 ${
          showMiniHeader ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-2.5 px-4">
          <OrganizationLogo
            organization={activeOrganization}
            className="shrink-0 rounded-md"
            size="md"
          />
          <span className="truncate text-sm font-medium text-foreground">
            {profile.name}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-14 sm:py-20">
        {/* Agency Hero */}
        <section
          ref={heroRef}
          className="flex flex-col items-center text-center"
        >
          <OrganizationLogo
            organization={activeOrganization}
            className="size-20 sm:size-24 "
          />

          <h1 className="mt-5 text-xl font-semibold tracking-tight sm:text-2xl">
            {profile.name}
          </h1>

          {profile.description && (
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              {profile.description}
            </p>
          )}
        </section>

        {/* Trips */}
        <section className="mt-20 sm:mt-24">
          <h2 className="text-sm font-medium text-foreground">
            Trips
            <span className="ml-2 text-muted-foreground">
              {activeTrips.length}
            </span>
          </h2>

          {activeTrips.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              No active trips available at this moment.
            </p>
          ) : (
            <div className="mt-6">
              {activeTrips.map((trip) => (
                <TripRow key={trip.id} trip={trip} />
              ))}
            </div>
          )}
        </section>

        {/* Contacts */}
        {profile.contacts.length > 0 && (
          <section className="mt-20 sm:mt-24">
            <h2 className="text-sm font-medium text-foreground">
              Get in touch
            </h2>

            <div className="mt-6">
              {profile.contacts.map((contact) => (
                <ContactRow key={contact.id} contact={contact} />
              ))}
            </div>
          </section>
        )}

        <footer className="px-4 pt-32 text-center text-sm text-muted-foreground">
          <div className="flex items-center justify-center gap-2">
            <span>Powered by</span>
            <Link to="/">
              <IthvirSVGLogo variant="foreground" className="h-4 w-auto" />
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}

/* ---------------------------------- */
/* Trips — read.cv style project rows */
/* ---------------------------------- */

function TripRow({ trip }: { trip: Trip }) {
  const [expanded, setExpanded] = useState(false);

  const images =
    trip.medias?.filter((m) => m.type === "IMAGE").map((m) => m.url) ?? [];

  const nextCalendar = trip.calendars?.find(
    (cal) => cal.availablePlaces > 0 && new Date(cal.startingDate) > new Date(),
  );

  const adultPrice = trip.prices?.find((p) => p.name === "Adult")?.price;
  const priceValue = adultPrice ? Number(adultPrice) : null;

  const destinations = trip.locations
    ?.filter((l) => l.type === "DESTINATION")
    .map((l) => l.location.city)
    .filter(Boolean);

  const isLong = (trip.description?.length ?? 0) > 180;
  const description =
    !expanded && isLong
      ? `${trip.description!.slice(0, 180).trimEnd()}…`
      : trip.description;

  return (
    <article className={`${ROW_LAYOUT} py-8 first:pt-0`}>
      {/* Date column */}
      <div className="shrink-0 text-sm text-muted-foreground sm:pt-0.5">
        {nextCalendar ? (
          <>
            <div className="font-medium text-foreground">
              {format(new Date(nextCalendar.startingDate), "d MMM yyyy", {
                locale: fr,
              })}
            </div>
            {trip.numberOfDays > 0 && (
              <div className="mt-0.5 text-muted-foreground">
                {trip.numberOfDays} days
              </div>
            )}
          </>
        ) : (
          <div className="text-muted-foreground/70">Dates on request</div>
        )}
      </div>

      {/* Content column */}
      <div className="min-w-0">
        <Link
          to="/$providerId/$productId"
          params={{
            providerId: trip.organization.slug,
            productId: trip.slug,
          }}
          className="group"
        >
          <h3 className="text-base font-medium text-foreground transition-colors group-hover:text-muted-foreground">
            {trip.title}
          </h3>
        </Link>

        {destinations && destinations.length > 0 && (
          <p className="mt-1 text-sm text-muted-foreground">
            {destinations.join(" · ")}
          </p>
        )}

        {description && (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {description}
            {isLong && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="ml-1.5 font-medium text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground"
              >
                {expanded ? "See less" : "See more"}
              </button>
            )}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-4">
          {priceValue !== null ? (
            <p className="text-sm text-muted-foreground">
              From{" "}
              <span className="font-medium text-foreground">
                {formatCurrency({
                  amount: priceValue,
                  locale: "fr-DZ",
                  currency: "DZD",
                })}
              </span>
            </p>
          ) : (
            <p className="text-sm italic text-muted-foreground/70">
              Price on request
            </p>
          )}

          <Link
            to="/$providerId/$productId"
            params={{
              providerId: trip.organization.slug,
              productId: trip.slug,
            }}
            className="shrink-0 text-sm font-medium text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground"
          >
            View trip
          </Link>
        </div>

        {images.length > 0 && (
          <div className="mt-4 flex gap-2 overflow-x-auto">
            {images.slice(0, 5).map((src, i) => (
              <img
                key={src + i}
                src={src}
                alt=""
                className="h-16 w-16 shrink-0 rounded-md object-cover sm:h-20 sm:w-20"
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

/* ------------------------------------- */
/* Contacts — CV style label/value rows  */
/* ------------------------------------- */

function ContactRow({ contact }: { contact: Contact }) {
  const config = CONTACT_TYPES_CONFIG[contact.type];
  const href = getContactHref(contact.type, contact.value);

  return (
    <a
      href={href}
      target={config.valueKind === "url" ? "_blank" : undefined}
      rel={config.valueKind === "url" ? "noopener noreferrer" : undefined}
      className="grid grid-cols-1 gap-3 py-4 first:pt-0 sm:grid-cols-[136px_1fr] sm:gap-8 group"
    >
      <span className="text-sm text-muted-foreground">
        {contact.displayLabel}
      </span>

      <span className="text-sm font-medium text-foreground group-hover:text-muted-foreground">
        {contact.type === "MOBILE" || contact.type === "WHATSAPP"
          ? formatPhoneNumber(contact.value)
          : contact.value}
      </span>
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

const ROW_LAYOUT = "grid grid-cols-1 gap-3 sm:grid-cols-[136px_1fr] sm:gap-8";
