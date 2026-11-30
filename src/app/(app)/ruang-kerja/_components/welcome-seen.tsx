"use client";

import { useEffect } from "react";

import { markNotificationSeenAction } from "@/app/(app)/notification-actions";

/** Menandai notifikasi perubahan peran sudah dilihat begitu sambutan Trainer tampil. */
export function WelcomeSeen({ id }: { id: string }) {
  useEffect(() => {
    void markNotificationSeenAction(id);
  }, [id]);
  return null;
}
