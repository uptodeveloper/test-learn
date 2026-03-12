"use client";

import { modalRegistry } from "@/components/modal/modal-registry";

export default function ModalProvider() {
  return Object.entries(modalRegistry).map(([key, ModalComponent]) => (
    <ModalComponent key={key} />
  ));
}
