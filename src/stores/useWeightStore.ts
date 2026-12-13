import { create } from 'zustand';

type Store = {
	weight: number;
	setWeight: (newWeight: number) => void;
	resetWeight: () => void;
};

export const useWeightStore = create<Store>((set) => ({
	weight: 0,
	// Returning the same state skips notifying subscribers, so screens only
	// re-render when the weight actually changes, not on every poll.
	setWeight: (newWeight) =>
		set((state) =>
			state.weight === newWeight ? state : { weight: newWeight },
		),
	resetWeight: () => set({ weight: 0 }),
}));
