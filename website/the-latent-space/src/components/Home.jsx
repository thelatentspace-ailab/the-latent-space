import Hero from "./Hero";
import FeaturedExperiment from "./FeaturedExperiment";
import ExploreDomains from "./ExploreDomains";
import Playground from "./Playground";
import LatestDiscoveries from "./LatestDiscoveries";
import Projects from "./Projects";
import AboutSection from "./About";
import Navbar from "./Navbar";
import Footer from "./Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <FeaturedExperiment />
        <ExploreDomains />
        <Playground />
        <LatestDiscoveries />
        <Projects />
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}
