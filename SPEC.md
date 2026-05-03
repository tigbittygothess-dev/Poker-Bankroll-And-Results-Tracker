# Poker Tournament Results & Bankroll Tracker

## Project Overview
- **Project name**: Poker Tracker
- **Type**: Desktop Application (Electron + React)
- **Core functionality**: Track poker tournament results and manage bankroll with analytics
- **Target users**: Recreational to semi-pro poker players

## UI/UX Specification

### Layout Structure
- **Navigation**: Left sidebar with 3 tabs (Dashboard, Tournaments, Bankroll)
- **Main content**: Right panel showing tab-specific content
- **Responsive**: Desktop-first (1200px minimum window)

### Visual Design

#### Color Palette
- **Background**: `#0f0f0f` (dark)
- **Surface**: `#1a1a1a` (cards)
- **Surface hover**: `#252525`
- **Primary**: `#22c55e` (green - profit/success)
- **Danger**: `#ef4444` (red - loss/delete)
- **Warning**: `#f59e0b` (amber)
- **Text primary**: `#ffffff`
- **Text secondary**: `#a3a3a3`
- **Border**: `#333333`

#### Typography
- **Font family**: System UI (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`)
- **Headings**: 24px (h1), 20px (h2), 16px (h3), bold
- **Body**: 14px, regular
- **Small**: 12px

#### Spacing
- **Base unit**: 4px
- **Card padding**: 16px
- **Section gaps**: 24px
- **Form field gap**: 12px

#### Visual Effects
- **Card shadows**: `0 1px 3px rgba(0,0,0,0.3)`
- **Border radius**: 8px (cards), 6px (buttons/inputs)
- **Transitions**: 150ms ease for hover states

### Components

#### Sidebar Navigation
- 3 nav items: Dashboard (grid icon), Tournaments (trophy icon), Bankroll (wallet icon)
- Active state: green left border, slightly lighter background

#### Dashboard
- Stats cards in a grid:
  - Total Bankroll (large number)
  - Total Tournaments played
  - ROI % (return on investment)
  - Average finish position
- Recent sessions list (last 5 tournaments)

#### Tournament List
- Table with columns: Date, Tournament Name, Buy-in, Rebuys, Finish, Prize, Profit
- Sortable by date
- Add button in header
- Row hover effect for edit/delete actions
- Profit cell: green for positive, red for negative

#### Tournament Form (Modal)
- Fields: Date, Name, Buy-in, Rebuys (number), Rebuy Cost, Finish Position, Prize, Game Type (dropdown), Venue, Notes
- Save/Cancel buttons

#### Bankroll Section
- Current balance card
- Transaction list (table): Date, Type, Amount, Description
- Add Deposit button
- Add Withdrawal button
- Transaction form modal

#### Buttons
- Primary: Green background, white text
- Secondary: Dark background, light text
- Danger: Red background for delete actions

## Functionality Specification

### Core Features

1. **Tournament Tracking**
   - Add new tournament with all details
   - Edit existing tournament
   - Delete tournament (with confirmation)
   - Calculate profit per tournament (prize - buy_in - (rebuys * rebuy_cost))
   - View tournament history sorted by date

2. **Bankroll Management**
   - Track deposits and withdrawals
   - Auto-calculate balance from transactions
   - Link tournament results to bankroll (optional)
   - View transaction history

3. **Statistics Dashboard**
   - Total bankroll balance
   - Total tournaments count
   - ROI calculation: ((total_winnings - total_buyins) / total_buyins) * 100
   - Average finish position
   - ITM% (in-the-money percentage)
   - Best and worst results

### Data Model

#### Tournament
- id (auto)
- date (required)
- name (required)
- buy_in (required)
- rebuys (default 0)
- rebuy_cost (default 0)
- finish_position (nullable)
- prize (default 0)
- game_type (default NLH)
- venue (optional)
- notes (optional)

#### Bankroll Transaction
- id (auto)
- date (required)
- type (deposit/withdrawal/tournament)
- amount (required, negative for withdrawal)
- description (optional)
- tournament_id (optional foreign key)

### Edge Cases
- Handle empty state (no tournaments yet)
- Validate numeric fields (buy-in, prize, rebuys must be >= 0)
- Prevent negative bankroll (allow but show warning)
- Date format: YYYY-MM-DD

## Acceptance Criteria

1. App launches and shows Dashboard tab by default
2. Can navigate between all 3 tabs
3. Can add a tournament with all fields
4. Tournament list displays with profit calculation
5. Can edit and delete existing tournaments
6. Can add deposits and withdrawals
7. Bankroll balance updates correctly
8. Dashboard shows accurate stats
9. Data persists after app restart (SQLite)