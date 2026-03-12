"use client";

import { useOpenModal } from "@/stores/use-modal-store";

export default function OpenMeetingCreateButton() {
  const openMeetingCreate = useOpenModal("meetingCreate");

  return (
    <button
      type="button"
      onClick={() => openMeetingCreate()}
      className="rounded-md bg-muted px-4 py-3 text-muted-foreground"
    >
      모임 만들기
    </button>
  );
}
