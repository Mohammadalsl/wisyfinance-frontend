"use client";

import Link from "next/link";
import Card from "@/app/_components/ui/Card";
import StaffIdentityBanner from "@/app/backoffice/communications/_components/StaffIdentityBanner";
import EntityCommunicationPanel from "./EntityCommunicationPanel";
import type { RecipientType } from "@/app/backoffice/communications/_lib/communicationsApi";

type Props = {
  entityType: RecipientType;
  entityId: string;
  heading: string;
  apiHint: string;
};

export default function EntityStaffDetailFrame({ entityType, entityId, heading, apiHint }: Props) {
  return (
    <div className="space-y-4" dir="rtl">
      <StaffIdentityBanner />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/backoffice/dashboard" className="text-sm text-[#1677ff] hover:underline">
            ← لوحة التحكم
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-slate-900">{heading}</h1>
          <p className="font-mono text-sm text-slate-600" dir="ltr">
            {entityId}
          </p>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="p-5">
          <h2 className="text-lg font-semibold">الملف</h2>
          <p className="mt-2 text-sm text-slate-600">{apiHint}</p>
        </Card>
        <EntityCommunicationPanel entityType={entityType} entityId={entityId} title={`${entityType} ${entityId}`} />
      </div>
    </div>
  );
}
