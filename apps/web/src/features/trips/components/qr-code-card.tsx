import { useRef } from "react";
import { ReactQRCode, type ReactQRCodeRef } from "@lglab/react-qr-code";
import { Button } from "@/components/ui/button";

interface QRCodeCardProps {
  url: string;
  slug?: string;
}

export function QRCodeCard({ url, slug }: QRCodeCardProps) {
  const qrRef = useRef<ReactQRCodeRef>(null);

  const handleDownload = () => {
    qrRef.current?.download({
      name: `${slug || "trip"}-qr`,
      format: "png",
      size: 1000,
    });
  };

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-card border border-border rounded-xl gap-4 shrink-0">
      <h4 className="text-sm font-medium text-muted-foreground tracking-wide uppercase">
        QR Code
      </h4>

      <div className="p-5 bg-popover rounded-lg border border-border shadow-sm">
        <ReactQRCode
          ref={qrRef}
          value={url}
          size={180}
          imageSettings={{
            src: "/ithvir-full-circle.svg",
            width: 32,
            height: 32,
            excavate: true,
            opacity: 1,
          }}
          marginSize={2}
          // Warm cream background matching your --popover
          background="oklch(1 0 0)"
          // Mono data modules: subtle rounded squares in primary terracotta
          dataModulesSettings={{
            style: "rounded",
            color: "oklch(0.6404 0.2461 31.4291)",
            size: 0.85,
          }}
          // Finder patterns: same primary color, pinched-square for elegance
          finderPatternInnerSettings={{
            style: "pinched-square",
            color: "oklch(0.6404 0.2461 31.4291)",
          }}
          finderPatternOuterSettings={{
            style: "pinched-square",
            color: "oklch(0.6404 0.2461 31.4291)",
          }}
        />
      </div>

      <Button
        variant="outline"
        size="sm"
        className="w-full text-xs tracking-wider uppercase font-medium"
        onClick={handleDownload}
      >
        Download QR Code
      </Button>
    </div>
  );
}
