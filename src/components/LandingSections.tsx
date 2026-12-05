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
import { Highlighter } from "./ui/highlighter";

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
function FeatureList({
  items,
}: {
  items: { icon: string; title: string; body: string }[];
}) {
  return (
    <div className="feature-list">
      {items.map((i) => (
        <div className="feature-list-item" key={i.title}>
          <span className="feature-list-icon">
            <Icon name={i.icon} size={19} />
          </span>
          <span>
            <strong>{i.title}</strong>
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
const features = [
  {
    id: "smart-links",
    className: "smart-section",
    icon: "link",
    label: "Smart links",
    heading: (
      <>
        Shorter links. <br />
        Smoother journeys.
      </>
    ),
    body: "Give every piece of content a shareable short link that helps people reach the right destination, in the app or on the web.",
    list: [
      {
        icon: "bolt",
        title: "App opening, built in",
        body: "Route supported destinations to their native apps when available.",
      },
      {
        icon: "link",
        title: "Make links your own",
        body: "Create memorable aliases instead of sharing long, messy URLs.",
      },
      {
        icon: "shield",
        title: "A reliable fallback",
        body: "Keep your content reachable even when an app can’t open.",
      },
    ],
    button: "Start creating links",
    visual: <ShortLinkDemo />,
    caption: "Paste a URL. Preview your smart link.",
  },
  {
    id: "bio-pages",
    className: "bio-section",
    icon: "phone",
    label: "Link-in-bio",
    heading: (
      <>
        Your content. <br />
        Your little corner
        <br className="desktop-break" /> of the internet.
      </>
    ),
    body: "Bring everything you make, sell and share into one creator page. Make it feel like you, then put one link in every bio.",
    list: [
      {
        icon: "palette",
        title: "Designed for your identity",
        body: "Choose a theme, arrange your content, and add your own colors.",
      },
      {
        icon: "grid",
        title: "Room for everything",
        body: "Showcase videos, socials, products and the links that matter.",
      },
      {
        icon: "phone",
        title: "Looks good on any screen",
        body: "A lightweight, mobile-friendly page for your audience.",
      },
    ],
    button: "Create your bio page",
    visual: <BioShowcase />,
  },
  {
    id: "analytics",
    className: "analytics-section",
    icon: "chart",
    label: "Creator analytics",
    heading: (
      <>
        Know what clicks <br />
        with your audience.
      </>
    ),
    body: "See where attention comes from and which links people actually use. Spend less time guessing and more time creating what works.",
    list: [
      {
        icon: "cursor",
        title: "Follow every recorded tap",
        body: "See clicks and page activity over time, broken down by link.",
      },
      {
        icon: "globe",
        title: "Understand your traffic",
        body: "Explore referring apps, devices and traffic sources.",
      },
      {
        icon: "trend",
        title: "Learn from link routing",
        body: "See recorded app-open attempts and web fallbacks.",
      },
    ],
    button: "Start tracking your links",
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
              {f.caption && (
                <span className="visual-caption">
                  <Icon name="spark" size={14} />
                  {f.caption}
                </span>
              )}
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
          <SectionLabel icon="spark">Simple by design</SectionLabel>
          <h2>
            From your first link to
            <br className="desktop-break" /> your next milestone.
          </h2>
          <p>
            No code. No complicated setup. Just a place to bring your online
            world together.
          </p>
        </div>
        <div className="steps-grid">
          {[
            {
              num: "01",
              icon: "user",
              title: "Create your account",
              body: "Start with a creator workspace that belongs to you.",
            },
            {
              num: "02",
              icon: "palette",
              title: "Make it yours",
              body: "Add your favorite links, choose a theme, and create smart links.",
            },
            {
              num: "03",
              icon: "diagonal",
              title: "Share and grow",
              body: "Put your page in your bio and learn what your audience taps.",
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
          <StartButton>Get started for free</StartButton>
        </div>
      </div>
    </section>
  );
}
const planFeatures = [
  [
    "Your own creator bio page",
    "Smart short links",
    "Starter themes and customization",
    "Essential link and page analytics",
  ],
  [
    "Everything in Free",
    "More smart links and design options",
    "Expanded analytics and reporting",
    "CSV analytics exports",
  ],
];
export function Pricing() {
  return (
    <section className="section pricing-section frame-section" id="pricing">
      <div className="container">
        <div className="section-intro centered">
          <SectionLabel icon="spark">Made for every stage</SectionLabel>
          <h2>Start free. Grow at your pace.</h2>
          <p>
            Get the creator essentials first. Upgrade when you’re ready for
            more.
          </p>
        </div>
        <div className="pricing-grid">
          {[false, true].map((paid, i) => (
            <article
              className={"price-card " + (paid ? "featured" : "")}
              key={i}
            >
              {paid && <span className="price-badge">Room to grow</span>}
              <div className="price-heading">
                <span className="price-icon">
                  <Icon name={paid ? "spark" : "link"} size={23} />
                </span>
                <div>
                  <h3>{paid ? "Creator" : "Free"}</h3>
                  <p>
                    {paid
                      ? "More tools for your next chapter."
                      : "Build your online presence."}
                  </p>
                </div>
              </div>
              <div className={"price-value " + (paid ? "planned" : "")}>
                <strong>{paid ? "Premium" : "$0"}</strong>
                <span>{paid ? "Planned upgrade" : "to get started"}</span>
              </div>
              <a
                href={signupUrl}
                className={
                  "button price-button " + (paid ? "primary" : "outline")
                }
              >
                {paid ? "Start with Free" : "Get started for free"}
                <Icon name="arrow" size={17} />
              </a>
              <div className="price-divider" />
              <h4>{paid ? "More creator control" : "Creator essentials"}</h4>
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
        <p className="pricing-note">
          Paid plan pricing and exact limits will be announced at launch.
        </p>
      </div>
    </section>
  );
}
const faqs = [
  {
    q: "What is LinkPulse?",
    a: "LinkPulse is a creator-first platform for smart short links, customizable link-in-bio pages and analytics. It brings your online content and link performance together in one place.",
  },
  {
    q: "How do smart links work?",
    a: "A smart link detects supported destinations and attempts to open the native app based on the visitor’s device and browser context. If the app isn’t available or opening is blocked, the destination remains accessible on the web.",
  },
  {
    q: "Will every link always open in an app?",
    a: "No. App opening depends on the destination, app availability, device settings and browser restrictions. LinkPulse provides a web fallback rather than guaranteeing an app open.",
  },
  {
    q: "Can I customize my bio page?",
    a: "Yes. Add your profile, links and content blocks, choose from themes, and arrange what you share to reflect your own style.",
  },
  {
    q: "What analytics can I see?",
    a: "LinkPulse is designed to report recorded link taps, bio page activity, traffic sources, devices and smart-link routing outcomes. App-open attempts are estimates of routing activity, not verified followers or sales.",
  },
  {
    q: "Can I use LinkPulse for free?",
    a: "Yes. LinkPulse is a freemium product. Start with the free creator essentials. An optional paid plan with expanded features is planned.",
  },
  {
    q: "Do I need coding skills?",
    a: "No. Create and customize links and bio pages in your workspace, then share your page anywhere you normally share a link.",
  },
];
export function FAQ() {
  return (
    <section className="section faq-section frame-section" id="faq">
      <div className="container faq-grid">
        <div>
          <SectionLabel icon="spark">The details</SectionLabel>
          <h2>
            Good questions. <br />
            Clear answers.
          </h2>
          <p className="section-description">
            Everything you need to know before making LinkPulse your home on the
            internet.
          </p>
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
            <span className="final-label">
              <i /> Your creator journey starts here
            </span>
            <h2>
              Your next big thing <br />
              starts with one link.
            </h2>
            <p>
              Bring your content together, share a little smarter,{" "}
              <br className="desktop-break" /> and make every 
              <Highlighter action="underline" color="#8cabf5">
                click count.
              </Highlighter>
            </p>
            <a href={signupUrl} className="button white">
              Create your page for free <Icon name="arrow" size={18} />
            </a>
            <small>Free to start · Made for creators</small>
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
            <p>
              One page. Smarter links. <br />
              More meaningful connections.
            </p>
            <span className="live-label">
              <i /> Built for creators everywhere.
            </span>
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
          <span>Built for the internet you create.</span>
          <a href="#top">
            Back to top <Icon name="diagonal" size={14} />
          </a>
        </div>
      </div>
    </footer>
  );
}
