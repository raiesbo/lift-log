import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from './layout/AppLayout'
import Home from './pages/Home'
import RouteError from './pages/RouteError'

/*
 * Carried by every child route rather than by the shell, so a page that throws keeps the header
 * and the tabs are still there to leave by. React Router bubbles to the nearest ancestor that has
 * one, and an `errorElement` renders in place of the route that owns it — on the shell that means
 * the whole frame, nav included, is replaced by the error.
 *
 * The likeliest way to reach any of this is not a bug in a page: it is one of the split chunks
 * below failing to resolve because workbox had not finished precaching before the device went
 * offline, which is a normal state for this app.
 */
const onError = { errorElement: <RouteError /> }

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
    // The backstop, for the case where `AppLayout` itself is what threw — that one has no header
    // left to keep.
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Home />, ...onError },
      { path: 'plan', lazy: async () => ({ Component: (await import('./pages/Plan')).default }), ...onError },
      {
        path: 'plan/routines/:routineId',
        lazy: async () => ({ Component: (await import('./pages/RoutineEditor')).default }),
        ...onError,
      },
      {
        path: 'exercises',
        lazy: async () => ({ Component: (await import('./pages/Exercises')).default }),
        ...onError,
      },
      { path: 'history', lazy: async () => ({ Component: (await import('./pages/History')).default }), ...onError },
      // Keyed by date, not by workout id: a day you never logged against has no `Workout` row
      // yet, and that is exactly the day you open in order to record one.
      {
        path: 'history/:date',
        lazy: async () => ({ Component: (await import('./pages/WorkoutDetail')).default }),
        ...onError,
      },
      // Settings is a drawer now; keep old links/bookmarks working.
      { path: 'settings', element: <Navigate to="/?settings" replace /> },
    ],
  },
])
