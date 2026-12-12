import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats } from '../api/api.js';

const STEPS = [
  { icon: '📸', title: 'Report', text: 'Snap a photo, pin the location and describe the problem in under a minute.' },
  { icon: '🤖', title: 'AI Analyzes', text: 'Our AI checks severity, suggests a category and flags duplicate reports.' },
  { icon: '✅', title: 'Track & Resolve', text: 'Follow every report from Reported to Resolved and see your community take action.' },
];

const CATEGORIES = [
  { icon: '🛣️', name: 'Damaged Roads' },
  { icon: '🗑️', name: 'Garbage' },
  { icon: '💡', name: 'Streetlights' },
  { icon: '🌊', name: 'Waterlogging' },
  { icon: '⚠️', name: 'Unsafe Places' },
];

export default function Landing() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    getStats().then(setStats).catch(() => setStats(null));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container">
          <span className="tag">AI-Powered Civic Intelligence · Sylhet</span>
          <h1>See your city's problems. <em>Solve them together.</em></h1>
          <p>
            Report potholes, garbage, broken lights and flooding. Track progress, spot urgent issues
            and coordinate community action, all in one place.
          </p>
          <div className="hero-cta">
            <Link to="/report/new" className="btn btn-primary btn-lg">Report a Problem</Link>
            <Link to="/map" className="btn btn-ghost btn-lg">Explore the Map</Link>
          </div>
        </div>
      </section>

      <section className="stats" aria-label="Platform statistics">
        <div className="container stats-grid">
          <Stat value={stats?.total} label="Issues reported" />
          <Stat value={stats?.resolved} label="Resolved" />
          <Stat value={stats?.inProgress} label="In progress" />
          <Stat value={stats?.citizens} label="Active citizens" />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">How NagarDrishty works</h2>
          <p className="section-sub">From a quick photo to a resolved issue, in three simple steps.</p>
          <div className="grid-3">
            {STEPS.map((s, i) => (
              <div className="card" key={s.title}>
                <div className="step-num">{i + 1}</div>
                <div className="icon">{s.icon}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-paper">
        <div className="container">
          <h2 className="section-title">What can you report?</h2>
          <p className="section-sub">Everyday issues that affect safety and quality of life across Sylhet.</p>
          <div className="cat-grid">
            {CATEGORIES.map((c) => (
              <div className="cat" key={c.name}>
                <span>{c.icon}</span>
                {c.name}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container">
          <h2>Your city. Your voice.</h2>
          <p>Join your neighbours in making Sylhet safer and cleaner.</p>
          <Link to="/register" className="btn btn-primary btn-lg">Create free account</Link>
        </div>
      </section>
    </>
  );
}

function Stat({ value, label }) {
  return (
    <div>
      <div className="stat-num">{value ?? '–'}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}