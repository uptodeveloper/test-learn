"use client";

import { create } from "zustand";

export type ModalPayloadMap = {
  meetingCreate: undefined;
};

export type ModalKey = keyof ModalPayloadMap;

type ModalState<K extends ModalKey = ModalKey> = {
  isOpen: boolean;
  payload: ModalPayloadMap[K] | null;
};

type ModalStore = {
  modals: Partial<{ [K in ModalKey]: ModalState<K> }>;
  open: <K extends ModalKey>(key: K, payload?: ModalPayloadMap[K]) => void;
  close: (key: ModalKey) => void;
  closeAll: () => void;
};

export const useModalStore = create<ModalStore>((set) => ({
  modals: {},
  open: (key, payload) =>
    set((state) => ({
      modals: {
        ...state.modals,
        [key]: {
          isOpen: true,
          payload: payload ?? null,
        },
      },
    })),
  close: (key) =>
    set((state) => ({
      modals: {
        ...state.modals,
        [key]: {
          isOpen: false,
          payload: null,
        },
      },
    })),
  closeAll: () => set({ modals: {} }),
}));

export function useModal<K extends ModalKey>(key: K) {
  const modal = useModalStore(
    (state) => state.modals[key] as ModalState<K> | undefined,
  );
  const open = useModalStore((state) => state.open);
  const close = useModalStore((state) => state.close);

  return {
    isOpen: modal?.isOpen ?? false,
    payload: (modal?.payload ?? null) as ModalPayloadMap[K] | null,
    open: (payload?: ModalPayloadMap[K]) => open(key, payload),
    close: () => close(key),
  };
}

export function useOpenModal<K extends ModalKey>(key: K) {
  const open = useModalStore((state) => state.open);
  return (payload?: ModalPayloadMap[K]) => open(key, payload);
}
