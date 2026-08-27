import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from './layout/AppLayout'
import History from './pages/History'
import Home from './pages/Home'
import WorkoutDetail from './pages/WorkoutDetail'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'history', element: <History /> },
      { path: 'history/:workoutId', element: <WorkoutDetail /> },
      // Settings is a drawer now; keep old links/bookmarks working.
      { path: 'settings', element: <Navigate to="/?settings" replace /> },
    ],
  },
])
