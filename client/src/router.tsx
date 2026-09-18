import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from './layout/AppLayout'
import Home from './pages/Home'

/*
 * Home is the only eagerly imported route. It is `start_url`, it is what every launcher shortcut
 * and every resume lands on, and it is the ten-seconds-between-sets surface — so it must not wait
 * on a second chunk. Every other route is split out, which is what keeps the trend charts'
 * charting library off the cold-launch parse.
 *
 * `lazy` rather than `React.lazy`: the data router holds the current page on screen until the
 * chunk resolves, so a navigation never paints a spinner where a page was. The chunks are
 * precached by workbox like any other `.js`, so this stays correct offline — and `warmRoutes`
 * in `AppLayout` pulls them in on idle so the first tap on a tab isn't the first fetch.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'plan', lazy: async () => ({ Component: (await import('./pages/Plan')).default }) },
      {
        path: 'plan/routines/:routineId',
        lazy: async () => ({ Component: (await import('./pages/RoutineEditor')).default }),
      },
      { path: 'exercises', lazy: async () => ({ Component: (await import('./pages/Exercises')).default }) },
      { path: 'history', lazy: async () => ({ Component: (await import('./pages/History')).default }) },
      // Keyed by date, not by workout id: a day you never logged against has no `Workout` row
      // yet, and that is exactly the day you open in order to record one.
      {
        path: 'history/:date',
        lazy: async () => ({ Component: (await import('./pages/WorkoutDetail')).default }),
      },
      // Settings is a drawer now; keep old links/bookmarks working.
      { path: 'settings', element: <Navigate to="/?settings" replace /> },
    ],
  },
])
