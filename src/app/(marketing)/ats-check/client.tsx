"use client";

import { AtsCheck } from "@/components/ats-check/AtsCheck";
import { AtsCheckInfo } from "@/components/ats-check/AtsCheckInfo";
import { PublicFoot } from "@/components/public/Public";

export default function ATSCheckClient() {
  return (
    <AtsCheck>
      <AtsCheckInfo />
      <div style={{ padding: "48px 20px 140px" }}>
        <PublicFoot />
      </div>
    </AtsCheck>
  );
}
