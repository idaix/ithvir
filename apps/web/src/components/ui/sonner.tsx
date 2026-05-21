"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "rounded-xl border px-3.5 py-3 text-sm text-card-foreground shadow-none",
          default:
            "bg-transparent dark:bg-input/32 border-border [&>svg]:text-muted-foreground",
          error:
            "border-destructive/32 bg-destructive/4 [&>svg]:text-destructive",
          info: "border-info/32 bg-info/4 [&>svg]:text-info",
          success: "border-success/32 bg-success/4 [&>svg]:text-success",
          warning: "border-warning/32 bg-warning/4 [&>svg]:text-warning",
          title: "font-medium",
          description: "text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground",
          cancelButton: "bg-muted text-muted-foreground",
          closeButton:
            "border-border text-muted-foreground hover:text-foreground",
        },
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
      position={props.position ?? "top-center"}
    />
  );
};

export { Toaster };
