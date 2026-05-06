import Logo from "@/components/logo";
import RegisterOrganizationForm from "@/components/register-organization-form";
import { authClient } from "@/lib/auth-client";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { motion, type Variants } from "motion/react";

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
    <div className="mx-auto max-w-md w-full px-6 py-20 md:py-32">
      <motion.div
        custom={0}
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <Logo className="mx-auto mb-16" />
      </motion.div>

      <motion.div
        custom={1}
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="mb-12"
      >
        <h1 className="text-xl font-medium tracking-tight text-foreground mb-2">
          Welcome, {session.data?.user.name}
        </h1>
        <p className="text-muted-foreground text-sm">
          Create your agency to continue
        </p>
      </motion.div>

      <motion.div
        custom={2}
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <RegisterOrganizationForm />
      </motion.div>

      <motion.p
        custom={3}
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="text-center text-xs text-muted-foreground mt-8"
      >
        Settings can be updated later
      </motion.p>
    </div>
  );
}
