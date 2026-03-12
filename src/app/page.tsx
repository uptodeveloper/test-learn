import OpenMeetingCreateButton from "@/components/meetings/open-meeting-create-button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 p-10">
      <section className="space-y-3">
        <p className="text-sm font-medium text-muted-foreground">
          react-hook-form + server action + zustand
        </p>
        <h1 className="text-3xl font-semibold">Meeting Create Modal Flow</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          입력 검증과 API 제출 검증을 분리하고, 공통 modal manager에서 meeting
          생성 모달을 어디서든 열 수 있게 구성한 예제입니다.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 space-y-2">
          <h2 className="text-lg font-medium">테스트</h2>
          <p className="text-sm text-muted-foreground">
            버튼을 눌러 3단계 모달을 열고, step 이동, form validation, server
            action 응답 흐름을 확인할 수 있습니다.
          </p>
        </div>
        <OpenMeetingCreateButton />
      </section>
    </main>
  );
}
