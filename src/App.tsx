import './App.css'

export default function App() {
 return (
    <>
      <div className="announcement">
        <span className="live-dot" />
        Everything you need to manage your online presence
      </div>

      <main className="site-frame">
        <header className="navbar">
          <div className="logo">lynk.</div>

          <nav>
            <a href="#features">Features</a>
            <a href="#shortener">URL Shortener</a>
            <a href="#analytics">Analytics</a>
            <a href="#pricing">Pricing</a>
          </nav>

          <div className="nav-actions">
            <button className="login">Sign in</button>
            <button className="primary-btn">Get Started</button>
          </div>
        </header>

        <section className="hero">
          <h1>
            All your links.
            <br />
            One beautiful <span>destination.</span>
          </h1>

          <p>
            Shorten URLs, create your own link-in-bio page,
            <br />
            and understand your audience with powerful analytics.
          </p>

          <div className="hero-actions">
            <button className="primary-btn">Start for free →</button>
            <button className="secondary-btn">Explore features</button>
          </div>
        </section>

        <section className="feature-tabs" id="features">
          {[
            "Link Management",
            "URL Shortener",
            "Analytics",
            "Creator Pages",
          ].map((item) => (
            <div key={item} className="feature-tab">
              {item}
            </div>
          ))}
        </section>

        <section className="dashboard-preview">
          {/* Add your dashboard screenshot or UI here */}
        </section>
      </main>
    </>
  );
}
