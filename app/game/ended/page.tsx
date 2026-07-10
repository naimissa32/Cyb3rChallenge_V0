import { Metadata } from "next"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Link2Off, Trophy } from "lucide-react"

export const metadata: Metadata = {
  title: "Enlace no válido - Cyb3rChallenge",
  description: "Este desafío ha finalizado",
}

interface GameEndedPageProps {
  searchParams: Promise<{ sessionId?: string; endReason?: string }>
}

export default async function GameEndedPage({ searchParams }: GameEndedPageProps) {
  const { sessionId, endReason } = await searchParams
  const hostLeft = endReason === 'host_left'

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <Link2Off className="h-7 w-7 text-muted-foreground" />
          </div>
          <CardTitle className="text-xl">
            {hostLeft ? 'El host abandonó la partida' : 'Este enlace ya no es válido'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <p className="text-muted-foreground text-sm">
            {hostLeft
              ? 'El anfitrión cerró la sesión o perdió la conexión. Todas las sesiones de este desafío han finalizado.'
              : 'El desafío ha finalizado. Si el host compartió este enlace, ya no podés unirte ni volver a jugar desde aquí.'}
          </p>
          {sessionId ? (
            <Button asChild variant="secondary" className="w-full">
              <Link href={`/results/${sessionId}`}>
                <Trophy className="mr-2 h-4 w-4" />
                Ver resultados del juego
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="ghost" className="w-full">
            <Link href="/challenges">Volver a Challenges</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
