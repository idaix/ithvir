import { useRef, useLayoutEffect, type ReactNode } from "react";
import { motion, type Variants } from "motion/react";

export const slideVariants: Variants = {
  enter: (dir: number) => ({ x: dir >= 0 ? "100%" : "-100%", opacity: 0 }),
  center: { x: "0%", opacity: 1 },
  exit: (dir: number) => ({ x: dir >= 0 ? "-40%" : "40%", opacity: 0 }),
};

type SlideStepProps = {
  children: ReactNode;
  direction: number;
  onHeightReady: (h: number) => void;
};

export function SlideStep({
  children,
  direction,
  onHeightReady,
}: SlideStepProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (ref.current) onHeightReady(ref.current.offsetHeight);
  }, [children, onHeightReady]);

  return (
    <motion.div
      ref={ref}
      custom={direction}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
      style={{ position: "absolute", left: 0, right: 0, top: 0 }}
    >
      {children}
    </motion.div>
  );
}
