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
                Link tools for creators
              </span>
              <h1 id="hero-title">
                One bio page.
                <br />
                <span className="hero-accent">
                  <Highlighter action="underline" color="blue">
                    Smarter links.
                  </Highlighter>
                </span>
              </h1>
              <p>
                Share links that can open in apps and see what people click.
              </p>
              <div className="hero-actions">
                <StartButton />
                <a href="#app-routing" className="button outline">
                  <span className="play-icon">
                    <Icon name="play" size={13} />
                  </span>
                  See how smart links work
                </a>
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
