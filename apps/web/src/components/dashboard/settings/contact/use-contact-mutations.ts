import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryClient, trpc } from "@/utils/trpc";

export function useContactMutations() {
  const invalidate = () =>
    queryClient.invalidateQueries(trpc.organization.listContacts.queryFilter());

  const create = useMutation(
    trpc.organization.createContact.mutationOptions({
      onSuccess: async () => {
        toast.success("Contact added");
        await invalidate();
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  const update = useMutation(
    trpc.organization.updateContact.mutationOptions({
      onSuccess: async () => {
        toast.success("Contact updated");
        await invalidate();
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  const remove = useMutation(
    trpc.organization.deleteContact.mutationOptions({
      onSuccess: async () => {
        toast.success("Contact deleted");
        await invalidate();
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  return { create, update, remove };
}
