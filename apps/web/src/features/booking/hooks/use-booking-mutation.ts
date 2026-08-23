import { useMutation } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";

export function useBookingMutation() {
  return useMutation(trpc.booking.create.mutationOptions());
}
