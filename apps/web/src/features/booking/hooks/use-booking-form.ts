import { z } from "zod";
import { useAppForm } from "../form/use-booking-form-hook";

// 1. Define your schema
export const contactSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.email("Invalid email address"), // Note: z.string().email(), not z.email()
  phone: z.string().min(6, "Phone number is required"),
});

// 2. Export the type of the form values
export type ContactValues = z.infer<typeof contactSchema>;

// 3. Export the type of the hook's return value (the form itself)
export type BookingContactForm = ReturnType<
  typeof useBookingContactForm
>["form"];

// 4. Your hook
export function useBookingContactForm() {
  const form = useAppForm({
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
    } satisfies ContactValues,
    validators: { onSubmit: contactSchema },
    onSubmit: async () => {},
  });

  // Just return the form instance. No need to mix types into runtime returns.
  return { form };
}
