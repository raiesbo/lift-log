import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from './layout/AppLayout'
import Exercises from './pages/Exercises'
import History from './pages/History'
import Home from './pages/Home'
import Plan from './pages/Plan'
import RoutineEditor from './pages/RoutineEditor'
import WorkoutDetail from './pages/WorkoutDetail'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'plan', element: <Plan /> },
      { path: 'plan/routines/:routineId', element: <RoutineEditor /> },
      { path: 'exercises', element: <Exercises /> },
      { path: 'history', element: <History /> },
      { path: 'history/:workoutId', element: <WorkoutDetail /> },
      // Settings is a drawer now; keep old links/bookmarks working.
      { path: 'settings', element: <Navigate to="/?settings" replace /> },
    ],
  },
])
