export const MEETING_TYPE_OPTIONS = [
  { label: "취미/여가", value: "HOBBY" },
  { label: "스터디", value: "STUDY" },
  { label: "비즈니스", value: "BUSINESS" },
  { label: "운동/건강", value: "SPORTS" },
  { label: "가족/육아", value: "FAMILY" },
  { label: "기타", value: "ETC" },
] as const;

export const DEFAULT_IMAGE_BY_TYPE = {
  HOBBY: "/defaults/hobby.svg",
  STUDY: "/defaults/study.svg",
  BUSINESS: "/defaults/business.svg",
  SPORTS: "/defaults/sports.svg",
  FAMILY: "/defaults/family.svg",
  ETC: "/defaults/etc.svg",
} as const;
