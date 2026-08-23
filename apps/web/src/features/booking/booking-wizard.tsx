import { useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";

import type { BookingWizardProps } from "./types";
import { TOTAL_STEPS } from "./constants";

import { useWizardNavigation } from "./hooks/use-wizard-navigation";
import { useParticipants } from "./hooks/use-participants";
import { useBookingContactForm } from "./hooks/use-booking-form";
import { useBookingMutation } from "./hooks/use-booking-mutation";

import { StepHeader } from "./ui/step-header";
import { SlideStep } from "./ui/slide-step";
import { StepDateSelection } from "./steps/step-date-selection";
import { StepParticipants } from "./steps/step-participants";
import { StepContact } from "./steps/step-contact";
import { StepSuccess } from "./steps/step-success";

export default function BookingWizard({
  trip,
  initialCalendarId = "",
  onSuccess,
  onClose,
}: BookingWizardProps) {
  const { currentStep, direction, goToStep, goBack, goNext } =
    useWizardNavigation(1);
  const [selectedCalendarId, setSelectedCalendarId] =
    useState(initialCalendarId);
  const [panelHeight, setPanelHeight] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);

  const selectedCalendar = trip.calendars.find(
    (c) => c.id === selectedCalendarId,
  );

  const {
    participants,
    addonQtys,
    totalParticipants,
    totalCost,
    changeParticipant,
    changeAddon,
  } = useParticipants(
    trip.prices,
    trip.addons,
    selectedCalendar?.availablePlaces ?? 0,
  );

  const { form } = useBookingContactForm();
  const mutation = useBookingMutation();

  function handleDateSelect(calId: string) {
    setSelectedCalendarId(calId);
    goNext();
  }

  function handleNext() {
    if (currentStep === 1 && !selectedCalendarId) {
      toast.error("Please select a date first");
      return;
    }
    if (currentStep === 2 && totalParticipants <= 0) {
      toast.error("Please select at least one participant");
      return;
    }
    goNext();
  }

  async function handleSubmit() {
    const { fullName, email, phone } = form.state.values;

    await form.handleSubmit(); // runs Zod validation, marks fields touched
    if (!form.state.isValid) return;

    try {
      await mutation.mutateAsync({
        calendarId: selectedCalendarId,
        fullName,
        phone,
        email,
        participants: Object.entries(participants)
          .filter(([, qty]) => qty > 0)
          .map(([priceId, quantity]) => ({ priceId, quantity })),
        addons: Object.entries(addonQtys)
          .filter(([, qty]) => qty > 0)
          .map(([addonId, quantity]) => ({ addonId, quantity })),
      });
      setShowSuccess(true);
      onSuccess?.();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to submit booking",
      );
    }
  }

  const canAdvance =
    currentStep === 1
      ? !!selectedCalendarId
      : currentStep === 2
        ? totalParticipants > 0
        : true;

  if (showSuccess && selectedCalendar) {
    return (
      <div className="px-6 py-6">
        <StepSuccess
          trip={trip}
          calendar={selectedCalendar}
          totalCost={totalCost}
          fullName={form.state.values.fullName}
          email={form.state.values.email}
          onClose={onClose}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <StepHeader currentStep={currentStep} onBack={goBack} />

        <motion.div
          animate={{ height: panelHeight || "auto" }}
          transition={{ type: "spring", duration: 0.4, bounce: 0 }}
          style={{ position: "relative", overflow: "hidden" }}
        >
          <AnimatePresence custom={direction} mode="sync" initial={false}>
            <SlideStep
              key={currentStep}
              direction={direction}
              onHeightReady={setPanelHeight}
            >
              {currentStep === 1 && (
                <StepDateSelection
                  calendars={trip.calendars}
                  selectedCalendarId={selectedCalendarId}
                  onSelect={handleDateSelect}
                />
              )}
              {currentStep === 2 && selectedCalendar && (
                <StepParticipants
                  calendar={selectedCalendar}
                  prices={trip.prices}
                  addons={trip.addons}
                  participants={participants}
                  addonQtys={addonQtys}
                  totalParticipants={totalParticipants}
                  onParticipantChange={changeParticipant}
                  onAddonChange={changeAddon}
                />
              )}
              {currentStep === 3 && selectedCalendar && (
                <StepContact
                  form={form}
                  trip={trip}
                  calendar={selectedCalendar}
                  participants={participants}
                  addonQtys={addonQtys}
                  totalCost={totalCost}
                />
              )}
            </SlideStep>
          </AnimatePresence>
        </motion.div>
      </div>

      <div className="shrink-0 px-6 py-4 border-t">
        {currentStep < TOTAL_STEPS ? (
          <Button
            className="w-full"
            size="lg"
            disabled={!canAdvance}
            onClick={handleNext}
          >
            {currentStep === 1 ? "Continue" : "Next"}
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        ) : (
          <Button
            className="w-full"
            size="lg"
            disabled={mutation.isPending}
            onClick={handleSubmit}
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Submitting…
              </>
            ) : (
              <>
                Confirm Booking
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
