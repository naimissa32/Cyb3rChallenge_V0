import { AssignmentDetail } from "@/components/team/assignment-detail"

interface Props {
  params: Promise<{ assignmentId: string }>
}

export default async function AssignmentDetailPage({ params }: Props) {
  const { assignmentId } = await params
  return <AssignmentDetail assignmentId={assignmentId} />
}
