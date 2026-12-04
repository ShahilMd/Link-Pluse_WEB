import { useState } from "react";
import type { ReactNode } from "react";
import { Brand, Icon, PlatformIcon } from "./Icons";
import { FrameRow } from "./FrameRow";
import { RoutingDemo } from "./Demos";
import { signupUrl, loginUrl, navLinks, platforms } from "../config";

export function StartButton({
  children = "Create your page",
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <a href={signupUrl} className={"button primary " + className}>
      {children}
      <Icon name="arrow" size={18} />
    </a>
  );
}
export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="announcement">
        <i />
        <span>Meet the link that goes further.</span>
        <a href="#app-routing">
          Discover smart links <Icon name="arrow" size={13} />
        </a>
      </div>
      <header className="header">
        <FrameRow className="header-frame">
          <div className="header-inner">
            <a href="#top" aria-label="LinkPulse home">
              <Brand />
            </a>
            <nav className="desktop-nav" aria-label="Main navigation">
              {navLinks.map((n) => (
                <a href={n.href} key={n.href}>
                  {n.label}
                </a>
              ))}
            </nav>
            <div className="header-actions">
              <a className="login-link" href={loginUrl}>
                Sign in
              </a>
              <StartButton className="small-button">Get started</StartButton>
            </div>
            <button
              type="button"
              className="mobile-menu icon-button"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close navigation" : "Open navigation"}
              onClick={() => setOpen((v) => !v)}
            >
              <Icon name={open ? "close" : "menu"} size={24} />
            </button>
          </div>
          {open && (
            <nav
              className="mobile-nav"
              id="mobile-nav"
              aria-label="Mobile navigation"
            >
              {navLinks.map((n) => (
                <a key={n.href} href={n.href} onClick={() => setOpen(false)}>
                  {n.label}
                  <Icon name="chevron" size={16} />
                </a>
              ))}
              <a href={loginUrl}>Sign in</a>
              <StartButton>Get started</StartButton>
            </nav>
          )}
        </FrameRow>
      </header>
    </>
  );
}
export function PlatformStrip() {
  return (
    <section
      className="platform-strip frame-section"
      aria-label="Example supported creator platforms"
    >
      <div className="container platform-inner">
        <p>
          Connect the places you <br />
          <strong>already create.</strong>
        </p>
        <div className="platform-list">
          {platforms.slice(0, 7).map((p) => (
            <span className="platform-brand" key={p}>
              <PlatformIcon name={p} size={31} />
              <span translate="no">{p}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
function SectionLabel({
  icon,
  children,
}: {
  icon: string;
  children: ReactNode;
}) {
  return (
    <span className="section-label">
      <span>
        <Icon name={icon} size={15} />
      </span>
      {children}
    </span>
  );
}
export function ProblemSection() {
  return (
    <section className="section problem-section frame-section" id="app-routing">
      <div className="container">
        <div className="section-intro centered">
          <SectionLabel icon="bolt">A better way to share</SectionLabel>
          <h2>
            Don’t let a browser stand
            <br className="desktop-break" /> between you and your audience.
          </h2>
          <p>
            When a follower taps your link inside a social app, they can get
            stuck in its built-in browser, signed out of the place they wanted
            to go.
          </p>
        </div>
        <div className="problem-grid">
          <div className="problem-explanation">
            <div className="problem-card">
              <span className="problem-icon">
                <Icon name="globe" size={23} />
              </span>
              <div>
                <h3>Ordinary links</h3>
                <p>
                  Open a separate web session. Your audience may need to sign in
                  again before they can like, follow, subscribe or shop.
                </p>
              </div>
            </div>
            <div className="problem-card smart-card">
              <span className="problem-icon">
                <Icon name="bolt" size={23} />
              </span>
              <div>
                <h3>LinkPulse smart links</h3>
                <p>
                  Help visitors reach the supported native app when possible,
                  with a web fallback when it isn’t.
                </p>
              </div>
            </div>
            <p className="problem-bottom">
              <Icon name="check" size={17} /> Less friction. More room for real
              engagement.
            </p>
          </div>
          <RoutingDemo />
        </div>
      </div>
    </section>
  );
}
