import type { Metadata } from "next";
import { Suspense } from "react";

import {
  DeskPanel,
  PanelLoading,
} from "@/features/desks/components/desk-panel";
import { ReceptionHub } from "@/features/reception/components/reception-hub";

export const metadata: Metadata = { title: "Reception" };

export default function ReceptionPage() {
  return (
    <Suspense fallback={<PanelLoading />}>
      <DeskPanel>
        <ReceptionHub />
      </DeskPanel>
    </Suspense>
  );
}
