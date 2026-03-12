export type MeetingType =
  | "HOBBY"
  | "STUDY"
  | "BUSINESS"
  | "SPORTS"
  | "FAMILY"
  | "ETC";

export type ImageMode = "default" | "upload";

export type MeetingCreateFormValues = {
  type: MeetingType;
  name: string;
  region: string;
  address: string;
  addressDetail: string;
  latitude: number | null;
  longitude: number | null;
  meetingDate: string;
  meetingTime: string;
  registrationEndDate: string;
  registrationEndTime: string;
  capacity: string;
  description: string;
  imageMode: ImageMode;
  defaultImageUrl: string;
  imageFileName: string;
};

export type CreateMeetingRequest = {
  name: string;
  type: MeetingType;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  dateTime: string;
  registrationEnd: string;
  capacity: number;
  image: string;
  description: string;
};
