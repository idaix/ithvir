import { create } from "zustand";

interface IProps {
	isOpen: boolean;
	onOpen: () => void;
	onClose: () => void;
}

export const useCreateReservationSheet = create<IProps>((set) => ({
	isOpen: false,
	onOpen: () => set({ isOpen: true }),
	onClose: () => set({ isOpen: false }),
}));
