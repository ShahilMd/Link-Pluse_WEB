import { Icon } from "./components/Icons";
import { ProductPreview } from "./components/ProductPreview";
import { FrameRow } from "./components/FrameRow";
import { HeroDither } from "./components/HeroDither";
import { Highlighter } from "./components/ui/highlighter";
import {
  Header,
  StartButton,
  PlatformStrip,
  ProblemSection,
  FeatureSections,
  GettingStarted,
  Pricing,
  FAQ,
  FinalCTA,
  Footer,
} from "./components/LandingSections";
import "./App.css";
import "./frame.css";
export default function App() {
  return (
    <div className="landing" id="top">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <FrameRow className="hero-frame">
            <HeroDither />
            <div className="hero-copy">
              <span className="hero-kicker">
                <span>
                  <Icon name="spark" size={14} />
                </span>
                The creator-first link platform
              </span>
              <h1 id="hero-title">
                Create more.
                <br />
                Make every{" "}
                <span className="hero-accent">
                  <Highlighter action="underline" color="blue">
                    click count.
                  </Highlighter>
                </span>
              </h1>
              <p>
                One beautiful bio page, smarter links that open in apps, and
                insights to understand your audience. All in one place.
              </p>
              <div className="hero-actions">
                <StartButton />
                <a href="#app-routing" className="button outline">
                  <span className="play-icon">
                    <Icon name="play" size={13} />
                  </span>
                  See how it works
                </a>
              </div>
              <div className="hero-note">
                <Icon name="check" size={15} /> Free to start <i /> No code
                needed
              </div>
            </div>
          </FrameRow>
          <ProductPreview />
        </section>
        <PlatformStrip />
        <ProblemSection />
        <FeatureSections />
        <GettingStarted />
        <Pricing />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
