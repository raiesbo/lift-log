import { createBrowserRouter } from 'react-router'
import AppLayout from './layout/AppLayout'
import History from './pages/History'
import Home from './pages/Home'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'history', element: <History /> },
    ],
  },
])
