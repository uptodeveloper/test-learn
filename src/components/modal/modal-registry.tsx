"use client";

import { ComponentType } from "react";

import MeetingCreateModal from "@/components/modal/meeting-create-modal";
import { ModalKey } from "@/stores/use-modal-store";

export const modalRegistry: Record<ModalKey, ComponentType> = {
  meetingCreate: MeetingCreateModal,
};
