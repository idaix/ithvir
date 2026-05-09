import DashboardContentLayout from "@/components/dashboard/layout";
import { ModeToggle } from "@/components/mode-toggle";
import { authClient } from "@/lib/auth-client";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Monitor,
  Bell,
  User,
  Shield,
  ChevronRight,
  Palette,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useDashboardHeader } from "../route";

export const Route = createFileRoute("/(protected)/dashboard/settings/")({
  component: RouteComponent,
});

function SettingItem({
  icon: Icon,
  label,
  description,
  children,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  description?: string;
  children?: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`
        group flex items-center justify-between py-4 
        ${onClick ? "cursor-pointer" : ""}
      `}
    >
      <div className="flex items-start gap-4">
        <div className="mt-0.5 rounded-lg bg-muted p-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="space-y-0.5">
          <p className="text-sm font-medium leading-none">{label}</p>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {children}
        {onClick && (
          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
        )}
      </div>
    </div>
  );
}

function RouteComponent() {
  const navigate = useNavigate();
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [marketingEmails, setMarketingEmails] = useState(false);
  const { setTitle } = useDashboardHeader();

  useEffect(() => {
    setTitle("Settings");
  }, [setTitle]);

  return (
    <DashboardContentLayout>
      <div className="mx-auto max-w-2xl space-y-8">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage your preferences and account settings.
          </p>
        </div>

        {/* Appearance */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Appearance
            </h2>
          </div>
          <div className="rounded-xl border bg-card">
            <div className="px-4">
              <SettingItem
                icon={Monitor}
                label="Theme"
                description="Select your preferred interface style"
              >
                <ModeToggle />
              </SettingItem>
            </div>
          </div>
        </section>

        {/* Notifications */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Notifications
            </h2>
          </div>
          <div className="rounded-xl border bg-card">
            <div className="divide-y divide-border px-4">
              <SettingItem
                icon={Bell}
                label="Email Notifications"
                description="Receive updates about your account activity"
              >
                <button
                  onClick={() => setEmailNotifications(!emailNotifications)}
                  aria-label="Toggle email notifications"
                  className={`
                    relative inline-flex h-5 w-9 items-center rounded-full transition-colors
                    ${emailNotifications ? "bg-primary" : "bg-muted"}
                  `}
                >
                  <span
                    className={`
                      inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform
                      ${emailNotifications ? "translate-x-5" : "translate-x-1"}
                    `}
                  />
                </button>
              </SettingItem>
              <SettingItem
                icon={Bell}
                label="Marketing Emails"
                description="Receive tips, offers, and product updates"
              >
                <button
                  onClick={() => setMarketingEmails(!marketingEmails)}
                  aria-label="Toggle marketing emails"
                  className={`
                    relative inline-flex h-5 w-9 items-center rounded-full transition-colors
                    ${marketingEmails ? "bg-primary" : "bg-muted"}
                  `}
                >
                  <span
                    className={`
                      inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform
                      ${marketingEmails ? "translate-x-5" : "translate-x-1"}
                    `}
                  />
                </button>
              </SettingItem>
            </div>
          </div>
        </section>

        {/* Account */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Account
            </h2>
          </div>
          <div className="rounded-xl border bg-card">
            <div className="divide-y divide-border px-4">
              <SettingItem
                icon={User}
                label="Profile Information"
                description="Update your name, email, and avatar"
                onClick={() => {}}
              />
              <SettingItem
                icon={Shield}
                label="Security"
                description="Password, 2FA, and login history"
                onClick={() => {}}
              />
            </div>
          </div>
        </section>

        {/* Footer */}
        <div className="pt-4 text-center">
          <p className="text-xs text-muted-foreground">
            Ithvir V1.0.0 ·{" "}
            <button
              onClick={() => {
                authClient.signOut({
                  fetchOptions: {
                    onSuccess: () => {
                      navigate({
                        to: "/",
                      });
                    },
                  },
                });
              }}
              className="underline hover:text-foreground transition-colors"
            >
              Sign out
            </button>
          </p>
        </div>
      </div>
    </DashboardContentLayout>
  );
}
