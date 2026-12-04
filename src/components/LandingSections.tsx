import { useState } from "react";
import type { ReactNode } from "react";
import { Brand, Icon } from "./Icons";
import { FrameRow } from "./FrameRow";
import { signupUrl, loginUrl, navLinks } from "../config";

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
