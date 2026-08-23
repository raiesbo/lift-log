import { useEffect } from 'react'
import SessionSets from '../components/SessionSets'
import { useHistoryStore } from '../store/historyStore'
import './History.css'

function EmptyStateIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  )
}

function formatWorkoutDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function History() {
  const { entries, loadHistory } = useHistoryStore()

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  return (
    <main className="history">
      <h1>History</h1>

      {entries.length === 0 ? (
        <div className="card">
          <div className="empty">
            <EmptyStateIcon />
            <p>No workouts logged yet — sets you add will show up here.</p>
          </div>
        </div>
      ) : (
        <div className="history-list">
          {entries.map(({ workout, exerciseGroups }) => (
            <section key={workout.id} className="card history-entry">
              <h2>{formatWorkoutDate(workout.date)}</h2>
              <SessionSets exerciseGroups={exerciseGroups} />
            </section>
          ))}
        </div>
      )}
    </main>
  )
}

export default History
