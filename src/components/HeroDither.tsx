import { FlickeringGrid } from "./magicui/flickering-grid";
import "./HeroDither.css";

export function HeroDither() {
  return (
    <div className="hero-dither" aria-hidden="true">
      <FlickeringGrid
        className="hero-dither-fine"
        squareSize={3}
        gridGap={2}
        color="#789cdb"
        maxOpacity={0.21}
        flickerChance={0.16}
      />
      <FlickeringGrid
        className="hero-dither-coarse"
        squareSize={5}
        gridGap={3}
        color="#7199df"
        maxOpacity={0.16}
        flickerChance={0.1}
      />
    </div>
  );
}
