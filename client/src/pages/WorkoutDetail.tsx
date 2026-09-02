import { useEffect } from 'react'
import { useParams } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import SessionSets from '../components/SessionSets'
import { formatWorkoutDate } from '../lib/formatDate'
import { useHistoryStore } from '../store/historyStore'
import { RailLink } from '../components/RailLink'

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

function EmptyStateIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  )
}

function WorkoutDetail() {
  const { workoutId } = useParams<{ workoutId: string }>()
  const { detailWorkout, detailExerciseGroups, loadWorkoutDetail } = useHistoryStore(
    useShallow((state) => ({
      detailWorkout: state.detailWorkout,
      detailExerciseGroups: state.detailExerciseGroups,
      loadWorkoutDetail: state.loadWorkoutDetail,
    })),
  )

  useEffect(() => {
    if (workoutId) loadWorkoutDetail(workoutId)
  }, [workoutId, loadWorkoutDetail])

  return (
    <main className="page">
      {/* The date titles the page rather than the card, so the card holds only the record. */}
      <div className="page-head">
        <RailLink to="/history" className="back-link">
          <BackIcon />
          History
        </RailLink>
        <h1>{detailWorkout ? formatWorkoutDate(detailWorkout.date) : 'Workout'}</h1>
      </div>

      {detailWorkout ? (
        <section className="placard">
          <SessionSets exerciseGroups={detailExerciseGroups} />
        </section>
      ) : (
        <div className="placard">
          <div className="empty">
            <EmptyStateIcon />
            <p>This workout couldn&apos;t be found — it may have been removed.</p>
          </div>
        </div>
      )}
    </main>
  )
}

export default WorkoutDetail
