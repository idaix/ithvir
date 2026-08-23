import { useCallback, useState } from "react";
import type { Reservation, ReservationStatus } from "../types";

export type ActionDialogState = {
  open: boolean;
  action: "CONFIRM" | "CANCEL" | null;
  reservation: Reservation | null;
};

const initialState: ActionDialogState = {
  open: false,
  action: null,
  reservation: null,
};

export function useReservationActionDialog() {
  const [state, setState] = useState<ActionDialogState>(initialState);

  const openDialog = useCallback(
    (action: "CONFIRM" | "CANCEL", reservation: Reservation) => {
      setState({
        open: true,
        action,
        reservation,
      });
    },
    [],
  );

  const closeDialog = useCallback(() => {
    setState(initialState);
  }, []);

  const setOpen = useCallback((open: boolean) => {
    setState((prev) => ({
      ...prev,
      open,
    }));
  }, []);

  return {
    ...state,
    openDialog,
    closeDialog,
    setOpen,
  };
}
