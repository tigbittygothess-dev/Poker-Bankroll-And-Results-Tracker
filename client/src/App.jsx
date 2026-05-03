import { useState, useEffect } from 'react'
import { api } from './api'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import TournamentList from './components/TournamentList'
import Bankroll from './components/Bankroll'
import Database from './components/Database'
import Support from './components/Support'

function App() {
  const [tab, setTab] = useState('dashboard')
  const [refreshKey, setRefreshKey] = useState(0)

  const refresh = () => setRefreshKey(k => k + 1)

  return (
    <div className="app">
      <Sidebar activeTab={tab} onTabChange={setTab} />
      <main className="main">
        {tab === 'dashboard' && <Dashboard key={refreshKey} />}
        {tab === 'tournaments' && <TournamentList key={refreshKey} onRefresh={refresh} />}
        {tab === 'bankroll' && <Bankroll key={refreshKey} onRefresh={refresh} />}
        {tab === 'database' && <Database />}
        {tab === 'support' && <Support />}
      </main>
    </div>
  )
}

export default App