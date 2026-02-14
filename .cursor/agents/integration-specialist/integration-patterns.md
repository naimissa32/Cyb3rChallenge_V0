# Integration Specialist - Integration Patterns

## API Integration Patterns

### Basic Fetch Pattern
```tsx
async function fetchData<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    return await response.json()
  } catch (error) {
    console.error('Fetch error:', error)
    throw error
  }
}
```

### Fetch with Error Handling
```tsx
async function fetchChallenge(id: string) {
  try {
    const response = await fetch(`/api/challenges/${id}`)
    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.statusText}`)
    }
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Error fetching challenge:', error)
    toast.error('Failed to load challenge')
    throw error
  }
}
```

## State Management Patterns

### Context API Pattern
```tsx
// Context definition
interface ChallengeContextType {
  challenge: Challenge | null
  setChallenge: (challenge: Challenge | null) => void
  isLoading: boolean
}

const ChallengeContext = createContext<ChallengeContextType | undefined>(undefined)

// Provider
export function ChallengeProvider({ children }: { children: React.ReactNode }) {
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  return (
    <ChallengeContext.Provider value={{ challenge, setChallenge, isLoading }}>
      {children}
    </ChallengeContext.Provider>
  )
}

// Hook
export function useChallenge() {
  const context = useContext(ChallengeContext)
  if (!context) {
    throw new Error('useChallenge must be used within ChallengeProvider')
  }
  return context
}
```

### Form State Pattern
```tsx
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
})

export function ChallengeForm() {
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
    },
  })

  const onSubmit = async (data: z.infer<typeof schema>) => {
    try {
      await createChallenge(data)
      toast.success('Challenge created!')
    } catch (error) {
      toast.error('Failed to create challenge')
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {/* Form fields */}
    </form>
  )
}
```

## Component Communication Patterns

### Props Pattern (Parent-Child)
```tsx
// Parent
function ChallengeList() {
  const [challenges, setChallenges] = useState<Challenge[]>([])

  return (
    <div>
      {challenges.map(challenge => (
        <ChallengeCard 
          key={challenge.id}
          challenge={challenge}
          onEdit={(id) => handleEdit(id)}
          onDelete={(id) => handleDelete(id)}
        />
      ))}
    </div>
  )
}

// Child
interface ChallengeCardProps {
  challenge: Challenge
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

function ChallengeCard({ challenge, onEdit, onDelete }: ChallengeCardProps) {
  return (
    <div>
      {/* Card content */}
      <button onClick={() => onEdit(challenge.id)}>Edit</button>
      <button onClick={() => onDelete(challenge.id)}>Delete</button>
    </div>
  )
}
```

### Context Pattern (Deep Nesting)
```tsx
// Use context for deeply nested components
function ChallengePage() {
  return (
    <ChallengeProvider>
      <ChallengeHeader />
      <ChallengeContent />
      <ChallengeFooter />
    </ChallengeProvider>
  )
}

function ChallengeContent() {
  const { challenge } = useChallenge() // Access from context
  return <div>{challenge?.title}</div>
}
```

## Loading State Patterns

### Skeleton Loader
```tsx
function ChallengeSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-4 bg-muted rounded w-3/4" />
      <div className="h-4 bg-muted rounded w-1/2" />
      <div className="h-4 bg-muted rounded w-5/6" />
    </div>
  )
}

function ChallengeList() {
  const { data, isLoading } = useChallenges()

  if (isLoading) {
    return <ChallengeSkeleton />
  }

  return (
    <div>
      {data?.map(challenge => (
        <ChallengeCard key={challenge.id} challenge={challenge} />
      ))}
    </div>
  )
}
```

### Optimistic Update
```tsx
function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true) // Optimistic update
    try {
      await deleteChallenge(challenge.id)
      // Success - state will update via parent
    } catch (error) {
      setIsDeleting(false) // Revert on error
      toast.error('Failed to delete challenge')
    }
  }

  if (isDeleting) {
    return <div className="opacity-50">Deleting...</div>
  }

  return (
    <div>
      {/* Card content */}
      <button onClick={handleDelete}>Delete</button>
    </div>
  )
}
```

## Error Handling Patterns

### Error Boundary
```tsx
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 text-center">
          <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
          <button onClick={() => this.setState({ hasError: false })}>
            Try again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
```

### Try-Catch with User Feedback
```tsx
async function handleSubmit(data: FormData) {
  try {
    setIsLoading(true)
    const result = await createChallenge(data)
    toast.success('Challenge created!')
    router.push(`/challenges/${result.id}`)
  } catch (error) {
    console.error('Error creating challenge:', error)
    toast.error('Failed to create challenge. Please try again.')
  } finally {
    setIsLoading(false)
  }
}
```
