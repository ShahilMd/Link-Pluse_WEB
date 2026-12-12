import { useState } from "react";
import type { ReactNode } from "react";
import { Brand, Icon, PlatformIcon } from "./Icons";
import { FrameRow } from "./FrameRow";
import {
  AnalyticsShowcase,
  BioShowcase,
  RoutingDemo,
  ShortLinkDemo,
} from "./Demos";
import { signupUrl, loginUrl, navLinks, platforms } from "../config";

export function StartButton({
  children = "Start free",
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
        <a href="#app-routing">
          See how smart links open apps <Icon name="arrow" size={13} />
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
              <StartButton className="small-button" />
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
              <StartButton />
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
          Share links to the <strong>platforms you use.</strong>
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
function FeatureList({
  items,
}: {
  items: { icon: string; title: string; body: string; comingSoon?: boolean }[];
}) {
  return (
    <div className="feature-list">
      {items.map((i) => (
        <div className="feature-list-item" key={i.title}>
          <span className="feature-list-icon">
            <Icon name={i.icon} size={19} />
          </span>
          <span>
            <strong>
              {i.title}
              {i.comingSoon && <span className="feature-coming-soon">Coming soon</span>}
            </strong>
            <p>{i.body}</p>
          </span>
        </div>
      ))}
    </div>
  );
}
export function ProblemSection() {
  return (
    <section className="section problem-section frame-section" id="app-routing">
      <div className="container">
        <div className="section-intro centered">
          <h2>How smart links open apps</h2>
          <p>
            Links tapped inside social apps often open in a built-in browser.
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
                  Visitors may need to sign in again to follow, like or shop.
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
                  Open a supported app when possible. Otherwise, open the website.
                </p>
              </div>
            </div>
          </div>
          <RoutingDemo />
        </div>
      </div>
    </section>
  );
}
const features = [
  {
    id: "smart-links",
    className: "smart-section",
    icon: "link",
    label: "Smart links",
    heading: "Share shorter links",
    body: "Turn long URLs into short links you can share anywhere.",
    list: [
      {
        icon: "bolt",
        title: "Open in apps",
        body: "Send visitors to supported apps when possible.",
      },
      {
        icon: "link",
        title: "Custom aliases",
        body: "Choose an ending people can remember.",
      },
      {
        icon: "shield",
        title: "Web fallback",
        body: "Send visitors to the website if the app can’t open.",
      },
      {
        icon: "globe",
        title: "QR codes and custom domains",
        body: "Share scannable codes and use your own domain.",
        comingSoon: true,
      },
    ],
    button: "Create a smart link",
    visual: <ShortLinkDemo />,
  },
  {
    id: "bio-pages",
    className: "bio-section",
    icon: "phone",
    label: "Bio pages",
    heading: "Put your content in one bio link",
    body: "Share your videos, social profiles and favorite links from a single page.",
    list: [
      {
        icon: "palette",
        title: "Starter themes",
        body: "Pick a look for your page.",
      },
      {
        icon: "grid",
        title: "Content blocks",
        body: "Arrange your links, videos and images.",
      },
      {
        icon: "phone",
        title: "Mobile-friendly pages",
        body: "Visitors can browse your page on their phones.",
      },
      {
        icon: "palette",
        title: "Advanced bio customization",
        body: "Premium themes, custom colors, fonts, backgrounds and direct media uploads.",
        comingSoon: true,
      },
    ],
    button: "Create your bio page",
    visual: <BioShowcase />,
  },
  {
    id: "analytics",
    className: "analytics-section",
    icon: "chart",
    label: "Analytics",
    heading: "See what people click",
    body: "Track smart link clicks and bio page activity over time.",
    list: [
      {
        icon: "cursor",
        title: "Clicks by link",
        body: "Compare which links get the most clicks.",
      },
      {
        icon: "globe",
        title: "Traffic sources",
        body: "See where visitors come from and what devices they use.",
      },
      {
        icon: "trend",
        title: "App and web routing",
        body: "See recorded app-open attempts and web fallbacks.",
      },
      {
        icon: "chart",
        title: "CSV exports",
        body: "Download reports for your own spreadsheets.",
        comingSoon: true,
      },
    ],
    button: "Start free",
    visual: <AnalyticsShowcase />,
  },
];
export function FeatureSections() {
  return (
    <>
      {features.map((f, i) => (
        <section
          className={"section feature-section frame-section " + f.className}
          id={f.id}
          key={f.id}
        >
          <div
            className={"container feature-grid " + (i === 1 ? "reverse" : "")}
          >
            <div className="feature-copy">
              <SectionLabel icon={f.icon}>{f.label}</SectionLabel>
              <h2>{f.heading}</h2>
              <p className="section-description">{f.body}</p>
              <FeatureList items={f.list} />
              <StartButton>{f.button}</StartButton>
            </div>
            <div className="feature-visual">
              <span className="visual-mark" aria-hidden="true">
                <Icon name={f.icon} size={160} />
              </span>
              {f.visual}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
export function GettingStarted() {
  return (
    <section className="section steps-section frame-section" id="how-it-works">
      <div className="container">
        <div className="section-intro centered">
          <h2>How to get started</h2>
        </div>
        <div className="steps-grid">
          {[
            {
              num: "01",
              icon: "user",
              title: "Create your account",
              body: "Sign up with Google or an email link.",
            },
            {
              num: "02",
              icon: "palette",
              title: "Build your bio page",
              body: "Choose a theme and add your content.",
            },
            {
              num: "03",
              icon: "diagonal",
              title: "Share your page",
              body: "Add it to your social profiles and see what people click.",
            },
          ].map((s) => (
            <article className="step-card" key={s.num}>
              <div>
                <span className="step-icon">
                  <Icon name={s.icon} size={27} />
                </span>
                <span className="step-number">{s.num}</span>
              </div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </article>
          ))}
        </div>
        <div className="center-action">
          <StartButton />
        </div>
      </div>
    </section>
  );
}
const planFeatures = [
  [
    "A public bio page",
    "Smart short links",
    "Starter themes and content blocks",
    "Link and bio page analytics",
    "Link campaigns",
  ],
  [
    "Everything in Free",
    "Higher smart link limits",
    "Premium bio themes",
    "Custom colors, backgrounds, fonts and button styles",
    "Option to hide LinkPulse branding",
    "More analytics reports",
    "CSV analytics exports",
  ],
];
export function Pricing() {
  return (
    <section className="section pricing-section frame-section" id="pricing">
      <div className="container">
        <div className="section-intro centered">
          <h2>Pricing</h2>
        </div>
        <div className="pricing-grid">
          {[false, true].map((paid, i) => (
            <article
              className={"price-card " + (paid ? "featured" : "")}
              key={i}
            >
              <div className="price-heading">
                <span className="price-icon">
                  <Icon name={paid ? "spark" : "link"} size={23} />
                </span>
                <div>
                  <h3>
                    {paid ? "Creator" : "Free"}
                    {paid && <span className="price-badge">Coming soon</span>}
                  </h3>
                </div>
              </div>
              <div className={"price-value " + (paid ? "planned" : "")}>
                <strong>{paid ? "Premium" : "$0"}</strong>
                {paid && <span>Pricing to be announced</span>}
              </div>
              <a
                href={signupUrl}
                className={
                  "button price-button " + (paid ? "primary" : "outline")
                }
              >
                {paid ? "Start with Free" : "Start free"}
                <Icon name="arrow" size={17} />
              </a>
              <div className="price-divider" />
              <h4>{paid ? "Planned Creator benefits" : "Included in Free"}</h4>
              <ul>
                {planFeatures[i].map((f) => (
                  <li key={f}>
                    <Icon name="check" size={17} />
                    {f}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
const faqs = [
  {
    q: "What is LinkPulse?",
    a: "LinkPulse lets you publish a bio page, create smart links and track clicks.",
  },
  {
    q: "How do smart links work?",
    a: "Smart links try to open supported apps. If the app is missing or the browser blocks it, visitors can open the website.",
  },
  {
    q: "Can I customize my bio page?",
    a: "Yes. Pick a starter theme and arrange your links, images and videos. Custom colors and direct uploads are coming soon.",
  },
  {
    q: "What analytics can I see?",
    a: "See link clicks, bio page visits, traffic sources and devices. Routing reports count attempts to open apps.",
  },
  {
    q: "Can I use LinkPulse for free?",
    a: "Yes. Free includes a bio page, smart links and analytics. The paid Creator plan is coming soon.",
  },
  {
    q: "Do I need coding skills?",
    a: "No. Use the editor to add content and publish your page.",
  },
];
export function FAQ() {
  return (
    <section className="section faq-section frame-section" id="faq">
      <div className="container faq-grid">
        <div>
          <h2>Frequently asked questions</h2>
          <a className="text-link" href="#smart-links">
            Explore smart links <Icon name="arrow" size={16} />
          </a>
        </div>
        <div className="faq-list">
          {faqs.map((f) => (
            <details key={f.q}>
              <summary>
                {f.q}
                <span>
                  <Icon name="plus" size={18} />
                </span>
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
export function FinalCTA() {
  return (
    <section className="final-section frame-section">
      <div className="container">
        <div className="final-cta">
          <div className="rings" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div>
            <h2>Create your bio page</h2>
            <a href={signupUrl} className="button white">
              Start free <Icon name="arrow" size={18} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
export function Footer() {
  return (
    <footer className="footer frame-section">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <a href="#top" aria-label="LinkPulse home">
              <Brand />
            </a>
            <p>Bio pages, smart links and analytics for creators.</p>
          </div>
          <div className="footer-links">
            <h3>Product</h3>
            {navLinks.map((n) => (
              <a href={n.href} key={n.href}>
                {n.label}
              </a>
            ))}
          </div>
          <div className="footer-links">
            <h3>Explore</h3>
            <a href="#app-routing">How app routing works</a>
            <a href="#how-it-works">Getting started</a>
            <a href="#product-preview">Product preview</a>
            <a href="#faq">Frequently asked questions</a>
          </div>
          <div className="footer-links">
            <h3>Get started</h3>
            <a href={signupUrl}>Create your account</a>
            <a href={loginUrl}>Sign in</a>
            <a href="#pricing">Plans</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} LinkPulse. All rights reserved.
          </span>
          <a href="#top">
            Back to top <Icon name="diagonal" size={14} />
          </a>
        </div>
      </div>
    </footer>
  );
}
