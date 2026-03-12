"use server";

import type { CreateMeetingRequest } from "@/lib/meeting/schemas";

export type CreateMeetingActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

const meetingTypes = new Set<CreateMeetingRequest["type"]>([
  "HOBBY",
  "STUDY",
  "BUSINESS",
  "SPORTS",
  "FAMILY",
  "ETC",
]);

export async function createMeetingAction(
  _prevState: CreateMeetingActionState,
  formData: FormData,
): Promise<CreateMeetingActionState> {
  try {
    const raw: CreateMeetingRequest = {
      name: String(formData.get("name") ?? ""),
      type: String(formData.get("type") ?? "") as CreateMeetingRequest["type"],
      region: String(formData.get("region") ?? ""),
      address: String(formData.get("address") ?? ""),
      latitude: Number(formData.get("latitude")),
      longitude: Number(formData.get("longitude")),
      dateTime: String(formData.get("dateTime") ?? ""),
      registrationEnd: String(formData.get("registrationEnd") ?? ""),
      capacity: Number(formData.get("capacity")),
      image: String(formData.get("image") ?? ""),
      description: String(formData.get("description") ?? ""),
    };

    const fieldErrors: Record<string, string[] | undefined> = {};

    if (!raw.name.trim()) {
      fieldErrors.name = ["모임 이름을 입력해주세요."];
    }

    if (!meetingTypes.has(raw.type)) {
      fieldErrors.type = ["모임 종류를 선택해주세요."];
    }

    if (!raw.region.trim()) {
      fieldErrors.region = ["지역을 입력해주세요."];
    }

    if (!raw.address.trim()) {
      fieldErrors.address = ["주소를 입력해주세요."];
    }

    if (!Number.isFinite(raw.latitude) || !Number.isFinite(raw.longitude)) {
      fieldErrors.address = ["주소 검색을 통해 위치를 선택해주세요."];
    }

    if (!raw.dateTime || Number.isNaN(new Date(raw.dateTime).getTime())) {
      fieldErrors.meetingDate = ["모임 일시를 다시 확인해주세요."];
    }

    if (
      !raw.registrationEnd ||
      Number.isNaN(new Date(raw.registrationEnd).getTime())
    ) {
      fieldErrors.registrationEndDate = ["모집 마감 일시를 다시 확인해주세요."];
    }

    if (!Number.isInteger(raw.capacity) || raw.capacity <= 0) {
      fieldErrors.capacity = ["모집 정원은 1명 이상이어야 합니다."];
    }

    if (!raw.image.trim()) {
      fieldErrors.imageFileName = ["이미지를 선택해주세요."];
    }

    if (!raw.description.trim()) {
      fieldErrors.description = ["모임 설명을 입력해주세요."];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        message: "입력값을 다시 확인해주세요.",
        fieldErrors,
      };
    }

    return {
      ok: true,
      message: "모임이 생성되었습니다.",
    };
  } catch {
    return {
      ok: false,
      message: "서버 처리 중 오류가 발생했습니다.",
    };
  }
}
