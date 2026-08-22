import './Home.css'

function Home() {
  return (
    <main className="home">
      <h1>Lift Log</h1>
      <p className="tagline">Track your lifts. Works offline. Yours on-device.</p>

      <ul className="features">
        <li>Offline-first — no connection required</li>
        <li>Installable on your phone's home screen</li>
        <li>All your data stays on your device</li>
      </ul>
    </main>
  )
}

export default Home
