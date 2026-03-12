"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { useForm, useWatch } from "react-hook-form";

import { createMeetingAction } from "@/app/actions/meetings";
import ModalShell from "@/components/modal/modal-shell";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_IMAGE_BY_TYPE,
  MEETING_TYPE_OPTIONS,
} from "@/lib/meeting/constants";
import {
  clearMeetingDraftImage,
  getMeetingDraftImage,
  saveMeetingDraftImage,
} from "@/lib/meeting/image-draft-storage";
import type { MeetingCreateFormValues } from "@/lib/meeting/schemas";
import { toCreateMeetingPayload } from "@/lib/meeting/utils";
import { useModal } from "@/stores/use-modal-store";

const STORAGE_KEY = "meeting-create-form";

const defaultValues: MeetingCreateFormValues = {
  type: "HOBBY",
  name: "",
  region: "",
  address: "",
  addressDetail: "",
  latitude: null,
  longitude: null,
  meetingDate: "",
  meetingTime: "",
  registrationEndDate: "",
  registrationEndTime: "",
  capacity: "",
  description: "",
  imageMode: "default",
  defaultImageUrl: DEFAULT_IMAGE_BY_TYPE.HOBBY,
  imageFileName: "",
};

const initialActionState = {
  ok: false,
  message: "",
  fieldErrors: {},
};

export default function MeetingCreateModal() {
  const { isOpen, close } = useModal("meetingCreate");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(
    DEFAULT_IMAGE_BY_TYPE.HOBBY,
  );
  const objectUrlRef = useRef<string | null>(null);
  const hasSubmittedRef = useRef(false);
  const didHandleReloadRef = useRef(false);

  const [serverState, formAction, isPending] = useActionState(
    createMeetingAction,
    initialActionState,
  );

  const form = useForm<MeetingCreateFormValues>({
    defaultValues,
    mode: "onChange",
  });

  const {
    register,
    setValue,
    getValues,
    reset,
    trigger,
    setError,
    clearErrors,
    formState: { errors },
    control,
  } = form;

  const values = useWatch({ control });
  const stepTitle = `모임 만들기 ${step}/3`;

  // 업로드 이미지 미리보기는 object URL을 쓰므로 직접 정리해줘야 합니다.
  const clearPreviewObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  // "취소" 또는 제출 성공 시에는 화면 상태와 임시 저장본을 함께 비웁니다.
  const clearDraftState = async () => {
    localStorage.removeItem(STORAGE_KEY);
    await clearMeetingDraftImage();
    clearPreviewObjectUrl();
    setImageFile(null);
    setPreviewUrl(DEFAULT_IMAGE_BY_TYPE.HOBBY);
    setStep(1);
    reset(defaultValues);
  };

  useEffect(() => {
    register("type");
    register("imageMode");
    register("defaultImageUrl");
    register("imageFileName");
    register("latitude", { valueAsNumber: true });
    register("longitude", { valueAsNumber: true });
  }, [register]);

  useEffect(() => {
    if (didHandleReloadRef.current) {
      return;
    }

    didHandleReloadRef.current = true;

    const navigationEntry = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;

    if (navigationEntry?.type !== "reload") {
      return;
    }

    void (async () => {
      localStorage.removeItem(STORAGE_KEY);
      await clearMeetingDraftImage();
    })();
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;

    // 같은 탭에서 모달을 다시 열었을 때 작성 중이던 draft를 복원합니다.
    // 텍스트 값은 localStorage, 업로드한 파일은 IndexedDB에서 가져옵니다.
    const restoreDraft = async () => {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }

      try {
        const parsed = JSON.parse(raw) as Partial<MeetingCreateFormValues> & {
          step?: 1 | 2 | 3;
        };
        const nextType = parsed.type ?? defaultValues.type;

        reset({
          ...defaultValues,
          ...parsed,
        });

        if (parsed.imageMode === "upload" && parsed.imageFileName) {
          const draftImage = await getMeetingDraftImage();

          if (!cancelled && draftImage) {
            clearPreviewObjectUrl();
            const objectUrl = URL.createObjectURL(draftImage);

            objectUrlRef.current = objectUrl;
            setImageFile(draftImage);
            setPreviewUrl(objectUrl);
          }
        } else if (!cancelled) {
          setImageFile(null);
          setPreviewUrl(
            parsed.defaultImageUrl ?? DEFAULT_IMAGE_BY_TYPE[nextType],
          );
        }

        if (!cancelled) {
          setStep(parsed.step ?? 1);
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
        await clearMeetingDraftImage();
      }
    };

    void restoreDraft();

    return () => {
      cancelled = true;
    };
  }, [isOpen, reset]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    // 모달이 열려 있는 동안 현재 step과 입력값을 임시 저장합니다.
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...values,
        step,
      }),
    );
  }, [values, step, isOpen]);

  useEffect(() => {
    if (!serverState.fieldErrors) {
      return;
    }

    // 서버 검증 에러를 react-hook-form 필드 에러로 다시 연결합니다.
    for (const [field, messages] of Object.entries(serverState.fieldErrors)) {
      const message = messages?.[0];
      if (!message) {
        continue;
      }

      setError(field as keyof MeetingCreateFormValues, {
        type: "server",
        message,
      });
    }
  }, [serverState.fieldErrors, setError]);

  useEffect(() => {
    if (!serverState.ok || !hasSubmittedRef.current) {
      return;
    }

    void (async () => {
      localStorage.removeItem(STORAGE_KEY);
      await clearMeetingDraftImage();
      clearPreviewObjectUrl();
      setImageFile(null);
      setPreviewUrl(DEFAULT_IMAGE_BY_TYPE.HOBBY);
      setStep(1);
      reset(defaultValues);
      hasSubmittedRef.current = false;
      close();
    })();
  }, [serverState.ok, close, reset]);

  useEffect(() => {
    return () => {
      clearPreviewObjectUrl();
    };
  }, []);

  const handleClose = () => {
    close();
  };

  const handleCancel = async () => {
    hasSubmittedRef.current = false;
    await clearDraftState();
    close();
  };

  const handleTypeSelect = (type: MeetingCreateFormValues["type"]) => {
    const defaultImage = DEFAULT_IMAGE_BY_TYPE[type];

    // 모임 타입을 바꾸면 해당 타입의 기본 이미지 상태로 함께 초기화합니다.
    setValue("type", type, { shouldValidate: true, shouldDirty: true });
    setValue("imageMode", "default", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("defaultImageUrl", defaultImage, {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("imageFileName", "", { shouldValidate: true, shouldDirty: true });
    clearErrors(["type", "defaultImageUrl", "imageFileName"]);
    clearPreviewObjectUrl();
    void clearMeetingDraftImage();

    setImageFile(null);
    setPreviewUrl(defaultImage);
  };

  const handleFileChange = async (file: File | null) => {
    setImageFile(file);
    clearPreviewObjectUrl();

    if (!file) {
      await clearMeetingDraftImage();
      setValue("imageFileName", "", {
        shouldValidate: true,
        shouldDirty: true,
      });
      setPreviewUrl(DEFAULT_IMAGE_BY_TYPE[getValues("type")]);
      return;
    }

    // 파일은 localStorage에 넣을 수 없어서 업로드 이미지는 IndexedDB에 저장합니다.
    await saveMeetingDraftImage(file);

    setValue("imageMode", "upload", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("imageFileName", file.name, {
      shouldValidate: true,
      shouldDirty: true,
    });
    clearErrors(["defaultImageUrl", "imageFileName"]);

    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setPreviewUrl(objectUrl);
  };

  const handleUseDefaultImage = () => {
    const type = getValues("type");
    const defaultImage = DEFAULT_IMAGE_BY_TYPE[type];

    clearPreviewObjectUrl();

    setValue("imageMode", "default", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("defaultImageUrl", defaultImage, {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("imageFileName", "", { shouldValidate: true, shouldDirty: true });
    clearErrors(["defaultImageUrl", "imageFileName"]);
    void clearMeetingDraftImage();

    setImageFile(null);
    setPreviewUrl(defaultImage);
  };

  const handleMockLocationSelect = () => {
    setValue("latitude", 37.4979, { shouldValidate: true, shouldDirty: true });
    setValue("longitude", 127.0276, {
      shouldValidate: true,
      shouldDirty: true,
    });
    clearErrors("address");
  };

  const validateStepOne = () => {
    const type = getValues("type");

    if (!type) {
      setError("type", {
        type: "manual",
        message: "모임 종류를 선택해주세요.",
      });
      return false;
    }

    clearErrors("type");
    return true;
  };

  const validateStepTwo = async () => {
    // 2단계는 기본 입력 검증과 좌표/이미지 같은 커스텀 상태 검증이 같이 들어갑니다.
    const ok = await trigger(["name", "region", "address"]);
    const currentValues = getValues();
    let valid = ok;

    if (currentValues.latitude == null || currentValues.longitude == null) {
      setError("address", {
        type: "manual",
        message: "주소 검색을 통해 위치를 선택해주세요.",
      });
      valid = false;
    }

    if (
      currentValues.imageMode === "default" &&
      !currentValues.defaultImageUrl
    ) {
      setError("defaultImageUrl", {
        type: "manual",
        message: "기본 이미지를 사용할 수 없습니다.",
      });
      valid = false;
    }

    if (currentValues.imageMode === "upload" && !currentValues.imageFileName) {
      setError("imageFileName", {
        type: "manual",
        message: "이미지를 업로드해주세요.",
      });
      valid = false;
    }

    return valid;
  };

  const validateStepThree = async () => {
    // 3단계는 최종 제출 전에 날짜/시간의 선후 관계를 한 번 더 확인합니다.
    const ok = await trigger([
      "meetingDate",
      "meetingTime",
      "registrationEndDate",
      "registrationEndTime",
      "capacity",
      "description",
    ]);
    const currentValues = getValues();
    let valid = ok;

    const meetingAt = new Date(
      `${currentValues.meetingDate}T${currentValues.meetingTime}:00`,
    );
    const registrationEndAt = new Date(
      `${currentValues.registrationEndDate}T${currentValues.registrationEndTime}:00`,
    );

    if (!Number.isNaN(meetingAt.getTime()) && meetingAt <= new Date()) {
      setError("meetingDate", {
        type: "manual",
        message: "모임 일시는 현재보다 미래여야 합니다.",
      });
      valid = false;
    }

    if (
      !Number.isNaN(meetingAt.getTime()) &&
      !Number.isNaN(registrationEndAt.getTime()) &&
      registrationEndAt >= meetingAt
    ) {
      setError("registrationEndDate", {
        type: "manual",
        message: "모집 마감은 모임 시작 이전이어야 합니다.",
      });
      valid = false;
    }

    return valid;
  };

  const handleNext = async () => {
    if (step === 1) {
      if (validateStepOne()) {
        setStep(2);
      }
      return;
    }

    if (step === 2) {
      if (await validateStepTwo()) {
        setStep(3);
      }
    }
  };

  const handlePrev = () => {
    setStep((prev) => Math.max(1, prev - 1) as 1 | 2 | 3);
  };

  const handleFinalSubmit = async () => {
    const ok = await validateStepThree();

    if (!ok) {
      return;
    }

    const currentValues = getValues();
    const finalImageUrl =
      currentValues.imageMode === "default"
        ? currentValues.defaultImageUrl || ""
        : imageFile
          ? `/uploads/${imageFile.name}`
          : "";

    const payload = toCreateMeetingPayload(currentValues, finalImageUrl);
    const formData = new FormData();

    // 화면용 입력값을 서버에 보낼 최종 payload 형태로 가공해서 전송합니다.
    formData.set("name", payload.name);
    formData.set("type", payload.type);
    formData.set("region", payload.region);
    formData.set("address", payload.address);
    formData.set("latitude", String(payload.latitude));
    formData.set("longitude", String(payload.longitude));
    formData.set("dateTime", payload.dateTime);
    formData.set("registrationEnd", payload.registrationEnd);
    formData.set("capacity", String(payload.capacity));
    formData.set("image", payload.image);
    formData.set("description", payload.description);

    hasSubmittedRef.current = true;
    startTransition(() => {
      formAction(formData);
    });
  };

  return (
    <ModalShell
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          handleClose();
        }
      }}
      title={stepTitle}
      description="폼 입력은 react-hook-form과 수동 검증으로 확인하고, 제출 payload는 server action에서 다시 검증합니다."
      contentClassName="sm:max-w-[560px]"
    >
      <form className="space-y-5">
        {/* 한 번에 하나의 step만 렌더링합니다.
            이 블록들은 나중에 개별 컴포넌트로 분리해서 ModalShell 안에 조립할 수 있습니다. */}
        {step === 1 ? (
          <section className="space-y-4">
            <p className="text-sm font-medium">모임 종류를 선택해주세요.</p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {MEETING_TYPE_OPTIONS.map((option) => {
                const selected = values.type === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleTypeSelect(option.value)}
                    className={`rounded-xl border p-4 text-sm transition-colors ${
                      selected
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {errors.type ? (
              <p className="text-sm text-destructive">{errors.type.message}</p>
            ) : null}
          </section>
        ) : null}

        {step === 2 ? (
          <section className="space-y-4">
            <Field label="모임 이름" required error={errors.name?.message}>
              <input
                {...register("name", {
                  validate: (value) =>
                    value.trim() ? true : "모임 이름을 입력해주세요.",
                })}
                placeholder="모임 이름을 입력해주세요"
                className="w-full rounded-md border border-border bg-background px-3 py-2"
              />
            </Field>

            <Field label="지역" required error={errors.region?.message}>
              <input
                {...register("region", {
                  validate: (value) =>
                    value.trim() ? true : "지역을 입력해주세요.",
                })}
                placeholder="예: 서울 강남구"
                className="w-full rounded-md border border-border bg-background px-3 py-2"
              />
            </Field>

            <Field label="주소" required error={errors.address?.message}>
              <div className="space-y-2">
                <input
                  {...register("address", {
                    validate: (value) =>
                      value.trim() ? true : "주소를 입력해주세요.",
                  })}
                  placeholder="건물명, 지번 또는 도로명 검색"
                  className="w-full rounded-md border border-border bg-background px-3 py-2"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleMockLocationSelect}
                >
                  임시 좌표 입력
                </Button>
                <p className="text-xs text-muted-foreground">
                  주소 검색 API 대신 임시 좌표를 넣어 폼 검증 흐름만 확인합니다.
                </p>
              </div>
            </Field>

            <Field label="상세 주소">
              <input
                {...register("addressDetail")}
                placeholder="상세 주소"
                className="w-full rounded-md border border-border bg-background px-3 py-2"
              />
            </Field>

            <div className="hidden">
              <input
                type="number"
                {...register("latitude", { valueAsNumber: true })}
              />
              <input
                type="number"
                {...register("longitude", { valueAsNumber: true })}
              />
            </div>

            <Field
              label="이미지"
              required
              error={
                errors.imageFileName?.message || errors.defaultImageUrl?.message
              }
            >
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={
                      values.imageMode === "default" ? "default" : "outline"
                    }
                    onClick={handleUseDefaultImage}
                  >
                    기본 이미지 사용
                  </Button>

                  <label className="inline-flex cursor-pointer items-center rounded-md border border-border px-4 py-2 text-sm">
                    직접 업로드
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => {
                        void handleFileChange(event.target.files?.[0] ?? null);
                      }}
                    />
                  </label>
                </div>

                {previewUrl ? (
                  <Image
                    src={previewUrl}
                    alt="모임 이미지 미리보기"
                    width={112}
                    height={112}
                    className="h-28 w-28 rounded-md border border-border object-cover"
                  />
                ) : (
                  <div className="flex h-28 w-28 items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground">
                    업로드 이미지
                  </div>
                )}
              </div>
            </Field>
          </section>
        ) : null}

        {step === 3 ? (
          <section className="space-y-4">
            <Field
              label="모임 일정"
              required
              error={errors.meetingDate?.message || errors.meetingTime?.message}
            >
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  {...register("meetingDate", {
                    required: "모임 날짜를 선택해주세요.",
                  })}
                  className="w-full rounded-md border border-border bg-background px-3 py-2"
                />
                <input
                  type="time"
                  {...register("meetingTime", {
                    required: "모임 시간을 선택해주세요.",
                  })}
                  className="w-full rounded-md border border-border bg-background px-3 py-2"
                />
              </div>
            </Field>

            <Field
              label="모집 마감 일시"
              required
              error={
                errors.registrationEndDate?.message ||
                errors.registrationEndTime?.message
              }
            >
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  {...register("registrationEndDate", {
                    required: "모집 마감 날짜를 선택해주세요.",
                  })}
                  className="w-full rounded-md border border-border bg-background px-3 py-2"
                />
                <input
                  type="time"
                  {...register("registrationEndTime", {
                    required: "모집 마감 시간을 선택해주세요.",
                  })}
                  className="w-full rounded-md border border-border bg-background px-3 py-2"
                />
              </div>
            </Field>

            <Field label="모집 정원" required error={errors.capacity?.message}>
              <input
                {...register("capacity", {
                  validate: (value) => {
                    const trimmed = value.trim();

                    if (!trimmed) {
                      return "모집 정원을 입력해주세요.";
                    }

                    if (!/^\d+$/.test(trimmed)) {
                      return "숫자만 입력해주세요.";
                    }

                    return Number(trimmed) > 0
                      ? true
                      : "1명 이상 입력해주세요.";
                  },
                })}
                placeholder="숫자만 입력해주세요"
                className="w-full rounded-md border border-border bg-background px-3 py-2"
              />
            </Field>

            <Field label="모임 설명" required error={errors.description?.message}>
              <textarea
                {...register("description", {
                  validate: (value) =>
                    value.trim() ? true : "모임 설명을 입력해주세요.",
                })}
                placeholder="모임을 소개해주세요"
                className="min-h-[120px] w-full rounded-md border border-border bg-background px-3 py-2"
              />
            </Field>
          </section>
        ) : null}

        {serverState.message ? (
          <p
            className={`text-sm ${
              serverState.ok ? "text-green-600" : "text-destructive"
            }`}
          >
            {serverState.message}
          </p>
        ) : null}

        <div className="flex gap-3 pt-2">
          {step === 1 ? (
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => {
                void handleCancel();
              }}
            >
              취소
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handlePrev}
            >
              이전
            </Button>
          )}

          {step < 3 ? (
            <Button type="button" className="flex-1" onClick={handleNext}>
              다음
            </Button>
          ) : (
            <Button
              type="button"
              className="flex-1"
              onClick={() => {
                void handleFinalSubmit();
              }}
              disabled={isPending}
            >
              {isPending ? "생성 중..." : "모임 만들기"}
            </Button>
          )}
        </div>
      </form>
    </ModalShell>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium">
        {label}
        {required ? <span className="ml-1 text-primary">*</span> : null}
      </label>
      {children}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
