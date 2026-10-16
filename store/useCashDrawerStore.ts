import { create } from 'zustand';
import { CurrentDrawerStatus, CashDrawerShiftWithDetails } from '@/types/database.types';
import { getCurrentDrawerShiftAction } from '@/app/actions/cash-drawer';

interface CashDrawerState {
  currentShiftStatus: CurrentDrawerStatus | null;
  isLoading: boolean;
  isOpenModalOpen: boolean;
  isCloseModalOpen: boolean;
  isDetailsDrawerOpen: boolean;
  completedShiftForReceipt: CashDrawerShiftWithDetails | null;

  fetchCurrentShift: () => Promise<CurrentDrawerStatus | null>;
  setShiftStatus: (status: CurrentDrawerStatus | null) => void;
  openOpenModal: () => void;
  closeOpenModal: () => void;
  openCloseModal: () => void;
  closeCloseModal: () => void;
  openDetailsDrawer: () => void;
  closeDetailsDrawer: () => void;
  setCompletedShiftForReceipt: (shift: CashDrawerShiftWithDetails | null) => void;
}

export const useCashDrawerStore = create<CashDrawerState>((set) => ({
  currentShiftStatus: null,
  isLoading: false,
  isOpenModalOpen: false,
  isCloseModalOpen: false,
  isDetailsDrawerOpen: false,
  completedShiftForReceipt: null,

  fetchCurrentShift: async () => {
    set({ isLoading: true });
    try {
      const res = await getCurrentDrawerShiftAction();
      if (res.success) {
        set({ currentShiftStatus: res.data, isLoading: false });
        return res.data;
      } else {
        set({ isLoading: false });
        return null;
      }
    } catch (e) {
      console.error('[useCashDrawerStore] fetchCurrentShift error:', e);
      set({ isLoading: false });
      return null;
    }
  },

  setShiftStatus: (status) => set({ currentShiftStatus: status }),
  openOpenModal: () => set({ isOpenModalOpen: true }),
  closeOpenModal: () => set({ isOpenModalOpen: false }),
  openCloseModal: () => set({ isCloseModalOpen: true, isDetailsDrawerOpen: false }),
  closeCloseModal: () => set({ isCloseModalOpen: false }),
  openDetailsDrawer: () => set({ isDetailsDrawerOpen: true }),
  closeDetailsDrawer: () => set({ isDetailsDrawerOpen: false }),
  setCompletedShiftForReceipt: (shift) => set({ completedShiftForReceipt: shift }),
}));
