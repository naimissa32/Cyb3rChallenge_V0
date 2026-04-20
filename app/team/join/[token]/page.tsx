import { JoinTeamCard } from "@/components/team/join-team-card"

interface Props {
  params: Promise<{ token: string }>
}

export default async function JoinTeamPage({ params }: Props): Promise<React.ReactElement> {
  const { token } = await params

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#060608]">
      <JoinTeamCard token={token} />
    </div>
  )
}
