import { ReactQRCode, type ReactQRCodeRef } from "@lglab/react-qr-code";
import { useRef } from "react";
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
		<div className="flex shrink-0 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-6">
			<h4 className="font-medium text-muted-foreground text-sm uppercase tracking-wide">
				QR Code
			</h4>

			<div className="rounded-lg border border-border bg-popover p-5 shadow-sm">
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
				className="w-full font-medium text-xs uppercase tracking-wider"
				onClick={handleDownload}
			>
				Download QR Code
			</Button>
		</div>
	);
}
