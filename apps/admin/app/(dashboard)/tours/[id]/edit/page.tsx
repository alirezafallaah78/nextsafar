"use client"

import { useParams } from "next/navigation"
import { TourWizard } from "@/components/tours/tour-wizard"

export default function EditTourPage() {
  const params = useParams()
  const id = params.id as string
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">ویرایش تور</h1>
        <p className="mt-1 text-sm text-muted-foreground">تغییرات پس از ذخیره روی بک‌اند اعمال می‌شود</p>
      </div>
      <TourWizard mode="edit" tourId={id} />
    </div>
  )
}