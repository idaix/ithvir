import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Share2, Copy, Check, MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const TikTokIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.01 1.61 4.16 1.13 1.25 2.69 2.03 4.35 2.22v3.74c-1.78-.04-3.52-.56-5.01-1.55v6.52c-.03 2.18-.89 4.31-2.45 5.83-1.73 1.64-4.14 2.45-6.52 2.22-2.31-.19-4.52-1.42-5.78-3.38-1.51-2.28-1.63-5.32-.32-7.72 1.19-2.21 3.54-3.66 6.05-3.73v3.77c-1.14.07-2.28.66-2.91 1.63-.73 1.07-.76 2.52-.08 3.61.64 1.05 1.88 1.7 3.11 1.61 1.4-.04 2.62-1.12 2.82-2.51.05-.43.06-.87.06-1.31V0h.07z" />
  </svg>
);
const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.01 1.61 4.16 1.13 1.25 2.69 2.03 4.35 2.22v3.74c-1.78-.04-3.52-.56-5.01-1.55v6.52c-.03 2.18-.89 4.31-2.45 5.83-1.73 1.64-4.14 2.45-6.52 2.22-2.31-.19-4.52-1.42-5.78-3.38-1.51-2.28-1.63-5.32-.32-7.72 1.19-2.21 3.54-3.66 6.05-3.73v3.77c-1.14.07-2.28.66-2.91 1.63-.73 1.07-.76 2.52-.08 3.61.64 1.05 1.88 1.7 3.11 1.61 1.4-.04 2.62-1.12 2.82-2.51.05-.43.06-.87.06-1.31V0h.07z" />
  </svg>
);
const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.01 1.61 4.16 1.13 1.25 2.69 2.03 4.35 2.22v3.74c-1.78-.04-3.52-.56-5.01-1.55v6.52c-.03 2.18-.89 4.31-2.45 5.83-1.73 1.64-4.14 2.45-6.52 2.22-2.31-.19-4.52-1.42-5.78-3.38-1.51-2.28-1.63-5.32-.32-7.72 1.19-2.21 3.54-3.66 6.05-3.73v3.77c-1.14.07-2.28.66-2.91 1.63-.73 1.07-.76 2.52-.08 3.61.64 1.05 1.88 1.7 3.11 1.61 1.4-.04 2.62-1.12 2.82-2.51.05-.43.06-.87.06-1.31V0h.07z" />
  </svg>
);

interface ShareDialogProps {
  shareUrl: string;
  title?: string;
}

export default function ShareDialog({
  shareUrl,
  title = "Share this content",
}: ShareDialogProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  const providers = [
    {
      name: "Facebook",
      icon: <FacebookIcon className="w-5 h-5" />,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    },
    {
      name: "Messenger",
      icon: <MessageCircle className="w-5 h-5" />,
      href: `fb-messenger://share/?link=${encodeURIComponent(shareUrl)}`,
    },
    {
      name: "Instagram",
      icon: <InstagramIcon className="w-5 h-5" />,
      href: `https://instagram.com`,
    },
    {
      name: "TikTok",
      icon: <TikTokIcon className="w-5 h-5" />,
      href: `https://www.tiktok.com`,
    },
  ];

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full gap-2 text-foreground hover:bg-muted transition-all active:scale-95"
          />
        }
      >
        <Share2 className="w-4 h-4" />
        <span>Share</span>
      </DialogTrigger>

      <DialogPopup className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share</DialogTitle>
          <DialogDescription>Share via social or copy link</DialogDescription>
        </DialogHeader>

        <DialogPanel className="space-y-4">
          <div className="flex gap-4 justify-between">
            {providers.map((provider) => (
              <motion.a
                key={provider.name}
                href={provider.href}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5"
              >
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors">
                  {provider.icon}
                </div>
                <span className="text-xs text-muted-foreground">
                  {provider.name}
                </span>
              </motion.a>
            ))}
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-background text-muted-foreground">
                or
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <Input
              readOnly
              value={shareUrl}
              className="flex-1 text-sm"
              onClick={(e) => (e.target as HTMLInputElement).select()}
            />

            <Button size="icon" onClick={handleCopy} className="shrink-0">
              <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                  <motion.span
                    key="checked"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                  >
                    <Check className="size-4" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                  >
                    <Copy className="size-4" />
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
          </div>
        </DialogPanel>

        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Close</DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
