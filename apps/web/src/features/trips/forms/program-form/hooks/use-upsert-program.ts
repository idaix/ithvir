import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryClient, trpc } from "@/utils/trpc";

export function useUpsertProgram(tripId: string) {
	const mutation = useMutation(
		trpc.tripProgram.upsert.mutationOptions({
			onSuccess: async () => {
				toast.success("Program day saved");
				await queryClient.invalidateQueries(
					trpc.tripProgram.getByTripId.queryFilter({ tripId }),
				);
			},
			onError: (error) => {
				toast.error(error.message);
			},
		}),
	);

	return {
		upsertProgram: mutation.mutateAsync,
		isPending: mutation.isPending,
	};
}
