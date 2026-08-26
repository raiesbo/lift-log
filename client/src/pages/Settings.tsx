import BodyweightSetting from '../components/BodyweightSetting'
import DataSettings from '../components/DataSettings'
import ThemeSetting from '../components/ThemeSetting'
import './Settings.css'

function Settings() {
  return (
    <main className="settings">
      <h1>Settings</h1>

      <section className="card">
        <h2>Bodyweight</h2>
        <BodyweightSetting />
      </section>

      <section className="card">
        <h2>Appearance</h2>
        <ThemeSetting />
      </section>

      <section className="card">
        <h2>Data</h2>
        <DataSettings />
      </section>
    </main>
  )
}

export default Settings
