import { Suspense } from "react"
import { AssignmentForm } from "@/components/team/assignment-form"

export default function TeamAssignPage() {
  return (
    <div className="min-h-screen bg-[#060608]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Suspense>
          <AssignmentForm />
        </Suspense>
      </div>
    </div>
  )
}
