import "./_landing/landing.css";

import { LandingHero, LandingNav } from "./_landing/hero";
import { LandingMotion } from "./_landing/landing-motion";
import {
  LandingClosing,
  LandingFeatures,
  LandingNight,
  LandingRoles,
} from "./_landing/showcase";
import { LandingStatement } from "./_landing/statement";
import { LandingTour } from "./_landing/tour";

export default function Home() {
  return (
    <div className="lp" id="atas">
      <LandingNav />
      <LandingHero />
      <LandingStatement />
      <LandingTour />
      <LandingNight />
      <LandingRoles />
      <LandingFeatures />
      <LandingClosing />
      <LandingMotion />
    </div>
  );
}
