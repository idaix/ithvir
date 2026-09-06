import { createFileRoute, redirect } from "@tanstack/react-router";
import { motion, type Variants } from "motion/react";
import RegisterOrganizationForm from "@/components/auth/organization/register-organization-form";
import IthvirSVGLogo from "@/components/ithvir-logo";
import { authClient } from "@/lib/auth-client";

const fadeUp: Variants = {
	hidden: { opacity: 0, y: 12 },
	visible: (i: number) => ({
		opacity: 1,
		y: 0,
		transition: {
			delay: i * 0.08,
			duration: 0.5,
			ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
		},
	}),
};

export const Route = createFileRoute("/welcome")({
	component: RouteComponent,
	beforeLoad: async () => {
		const session = await authClient.getSession();

		if (!session.data) {
			redirect({
				to: "/auth",
				throw: true,
			});
		}

		if (session.data?.session.isMember) {
			redirect({
				to: "/dashboard",
				throw: true,
			});
		}

		return { session };
	},
});

function RouteComponent() {
	const { session } = Route.useRouteContext();

	return (
		<div className="flex min-h-screen items-center justify-center">
			<div className="relative w-full max-w-md px-6">
				{/* Logo */}

				<motion.div
					custom={0}
					variants={fadeUp}
					initial="hidden"
					animate="visible"
					className="fixed bottom-0 left-0 h-20 w-full"
				>
					<IthvirSVGLogo className="mx-auto opacity-50" />
				</motion.div>

				{/* Welcome + Form */}
				<motion.div
					custom={1}
					variants={fadeUp}
					initial="hidden"
					animate="visible"
					className="mb-12"
				>
					<h1 className="font-medium text-foreground text-lg tracking-tight">
						Welcome,{" "}
						<span className="font-serif italic">
							" {session.data?.user.name} "
						</span>
					</h1>
				</motion.div>

				<motion.div
					custom={2}
					variants={fadeUp}
					initial="hidden"
					animate="visible"
				>
					<RegisterOrganizationForm />
				</motion.div>
			</div>
		</div>
	);
}
