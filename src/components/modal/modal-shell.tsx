"use client";

import { ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ModalShellProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  contentClassName?: string;
  children: ReactNode;
};

export default function ModalShell({
  open,
  onOpenChange,
  title,
  description,
  contentClassName,
  children,
}: ModalShellProps) {
  return (
    // ModalShell은 모달의 껍데기만 담당합니다.
    // 열림/닫힘, 제목, 설명, 기본 레이아웃만 처리하고
    // 실제 내용물은 children으로 받아서 각 모달이 자유롭게 구성합니다.
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={contentClassName}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
