import type {
  CreateMeetingRequest,
  MeetingCreateFormValues,
} from "@/lib/meeting/schemas";

export function combineAddress(address: string, addressDetail?: string) {
  return addressDetail?.trim()
    ? `${address.trim()} ${addressDetail.trim()}`
    : address.trim();
}

export function toIsoString(date: string, time: string) {
  return new Date(`${date}T${time}:00`).toISOString();
}

export function toCreateMeetingPayload(
  values: MeetingCreateFormValues,
  imageUrl: string,
): CreateMeetingRequest {
  return {
    name: values.name.trim(),
    type: values.type,
    region: values.region.trim(),
    address: combineAddress(values.address, values.addressDetail),
    latitude: values.latitude ?? 0,
    longitude: values.longitude ?? 0,
    dateTime: toIsoString(values.meetingDate, values.meetingTime),
    registrationEnd: toIsoString(
      values.registrationEndDate,
      values.registrationEndTime,
    ),
    capacity: Number(values.capacity),
    image: imageUrl,
    description: values.description.trim(),
  };
}
