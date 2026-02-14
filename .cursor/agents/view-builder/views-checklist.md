# View Builder - Views Checklist

## Priority 1: Challenge Creation & Management

### `/create-challenge` - Challenge Creation Page
**Status**: To be implemented

**Components Needed**:
- [ ] Chat interface (left panel)
- [ ] Challenge preview (right panel)
- [ ] Generation steps indicator
- [ ] Challenge editor (inline editing)
- [ ] Save/confirm actions

**Features**:
- [ ] AI chat for challenge creation
- [ ] Real-time preview of generated challenge
- [ ] Inline editing of challenge content
- [ ] Step-by-step generation progress
- [ ] Save challenge to library

**State Management**:
- [ ] Chat messages state
- [ ] Challenge data state
- [ ] Generation progress state
- [ ] Editing state

### `/challenges` - Challenge Library
**Status**: To be implemented

**Components Needed**:
- [ ] Challenge grid/list
- [ ] Challenge card component
- [ ] Search/filter bar
- [ ] Empty state
- [ ] Action menu (edit, play, share, delete)

**Features**:
- [ ] Display saved challenges
- [ ] Search and filter challenges
- [ ] Quick actions (edit, play, share, delete)
- [ ] Empty state when no challenges
- [ ] Responsive grid layout

**State Management**:
- [ ] Challenges list state
- [ ] Search/filter state
- [ ] Loading state

### `/challenges/[id]` - Challenge Detail/Edit
**Status**: To be implemented

**Components Needed**:
- [ ] Challenge detail view
- [ ] Question editor
- [ ] Chat for AI-assisted editing
- [ ] Preview of game flow
- [ ] Save/cancel actions

**Features**:
- [ ] View full challenge details
- [ ] Edit individual questions
- [ ] AI-assisted editing via chat
- [ ] Preview challenge as players will see it
- [ ] Save changes

**State Management**:
- [ ] Challenge data state
- [ ] Editing state
- [ ] Chat messages state

## Priority 2: Game Flow (Future)

### `/game/lobby/[sessionId]` - Game Lobby
**Status**: Future

**Components Needed**:
- [ ] Player list
- [ ] Challenge info
- [ ] Start game button
- [ ] Share link/code
- [ ] Waiting state

**Features**:
- [ ] Display joined players
- [ ] Show challenge information
- [ ] Start game when ready
- [ ] Share game link/code
- [ ] Real-time player updates

### `/game/play/[sessionId]` - Gameplay View
**Status**: Future

**Components Needed**:
- [ ] Chat sidebar (left panel)
- [ ] Decision panel (right panel)
- [ ] Question display
- [ ] Answer options
- [ ] Timer (if applicable)
- [ ] Score display
- [ ] Progress indicator

**Features**:
- [ ] War room experience (chat + decisions)
- [ ] Real-time question updates
- [ ] Answer submission
- [ ] Score tracking
- [ ] Progress through questions
- [ ] Real-time leaderboard updates

### `/results/[sessionId]` - Results/Leaderboard
**Status**: Future

**Components Needed**:
- [ ] Leaderboard table
- [ ] Player scores
- [ ] Review answers button
- [ ] Share results
- [ ] Play again option

**Features**:
- [ ] Display final rankings
- [ ] Show individual scores
- [ ] Review answers and explanations
- [ ] Share results
- [ ] Option to play again

## Implementation Checklist

For each view:
- [ ] Create page file in `app/` directory
- [ ] Add proper metadata
- [ ] Implement loading state
- [ ] Implement error state
- [ ] Ensure responsive design
- [ ] Add accessibility features
- [ ] Test routing and navigation
- [ ] Compose from reusable components
