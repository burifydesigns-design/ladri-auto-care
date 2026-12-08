"use client";

import { Component, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { ArrowDown, ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const subscribeMotionPreference = (callback: () => void) => {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const getMotionPreference = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getMotionServerSnapshot = () => false;

const VehicleScene = dynamic(() => import("./vehicle-scene"), {
  ssr: false,
  loading: () => <div className="scene-loading"><span>LADRI</span><i /></div>,
});

class SceneErrorBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed
      ? <div className="scene-canvas" aria-hidden="true"><div className="scene-fallback scene-static" /></div>
      : this.props.children;
  }
}

const chapters = [
  { number: "01", name: "Arrival", eyebrow: "LADRI AUTO CARE / AUTOMOTIVE ENGINEERING", title: <>PRECISION BEHIND<br />EVERY PERFORMANCE.</>, body: "Advanced automotive care, expert diagnostics, and precision engineering that keep you moving.", action: "EXPLORE OUR EXPERTISE" },
  { number: "02", name: "Discovery", eyebrow: "CHAPTER 02 / ENGINEERING REVEALED", title: <>EVERY COMPONENT<br />HAS A PURPOSE.</>, body: "We go beyond surface-level repairs to understand the engineering that drives your vehicle." },
  { number: "03", name: "Diagnosis", eyebrow: "CHAPTER 03 / PRECISION DIAGNOSTICS", title: <>IDENTIFY THE FAULT.<br />RESTORE THE FUNCTION.</>, body: "Advanced diagnostics isolate the problem, allowing our technicians to focus on the component that matters.", status: "COMPONENT STATUS: FAULT DETECTED" },
  { number: "04", name: "Restoration", eyebrow: "CHAPTER 04 / RESTORATION", title: <>REPLACEMENT WITH<br />ENGINEERING PRECISION.</>, body: "Every repair is completed with careful attention to component compatibility, accuracy, and performance.", status: "COMPONENT STATUS: RESTORED" },
  { number: "05", name: "Performance", eyebrow: "CHAPTER 05 / PERFORMANCE RESTORED", title: <>ENGINEERED TO<br />PERFORM AGAIN.</>, body: "From detailed diagnostics to precision repairs, we restore confidence in every journey.", status: "SYSTEM STATUS: OPERATIONAL" },
  { number: "06", name: "Return", eyebrow: "CHAPTER 06 / BACK ON THE ROAD", title: <>BUILT TO KEEP<br />YOU MOVING.</>, body: "Expert automotive care. Precision repairs. Confidence in every journey." },
];

const services = [
  ["01", "Automotive diagnostics", "Systematic fault finding and vehicle health assessment."],
  ["02", "Engine repairs", "Careful inspection and repair of engine systems."],
  ["03", "Transmission repairs", "Transmission diagnosis, servicing, and repair."],
  ["04", "Mechanical repairs", "Professional attention to essential mechanical systems."],
  ["05", "Vehicle maintenance", "Planned maintenance to support dependable motoring."],
];

function BookingForm() {
  const [state, setState] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("sending");
    setMessage("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result: { error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error || "We could not submit your request.");
      setState("success");
      setMessage("Your service request has been received. Our team will be in touch.");
      form.reset();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    }
  }
  return (
    <form className="booking-form" onSubmit={submit}>
      <div className="form-grid">
        <label>Full name<input name="name" autoComplete="name" required minLength={2} placeholder="Your name" /></label>
        <label>Phone number<input name="phone" type="tel" autoComplete="tel" required minLength={7} placeholder="+254 ..." /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
        <label>Vehicle make & model<input name="vehicle" required placeholder="e.g. Range Rover Sport" /></label>
        <label>Registration <span className="optional">(optional)</span><input name="registration" placeholder="Vehicle registration" /></label>
        <label>Service required<select name="service" required defaultValue=""><option value="" disabled>Select a service</option>{services.map((service) => <option key={service[0]} value={service[1]}>{service[1]}</option>)}</select></label>
        <label>Preferred appointment date<input name="date" type="date" min={new Date().toISOString().split("T")[0]} /></label>
        <label className="wide">Tell us what is happening<textarea name="details" rows={4} required minLength={10} placeholder="Describe the symptoms or service you need..." /></label>
      </div>
      <button className="button button-red submit-button" type="submit" disabled={state === "sending"}>
        {state === "sending" ? "SENDING REQUEST..." : "REQUEST A SERVICE"} <ArrowUpRight size={16} />
      </button>
      {message && <p className={state === "success" ? "form-message success" : "form-message error"} role="status">{message}</p>}
      <p className="form-note">Submitting this form does not confirm an appointment. We will contact you to arrange a suitable time.</p>
    </form>
  );
}

export default function Experience() {
  const progress = useRef(0);
  const storyRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const motionReduced = useSyncExternalStore(subscribeMotionPreference, getMotionPreference, getMotionServerSnapshot);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = storyRef.current;
    if (!root) return;
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      scrub: motionReduced ? false : 0.7,
      onUpdate: (self) => {
        progress.current = self.progress;
        const next = Math.min(5, Math.floor(self.progress * 6));
        setActive((current) => current === next ? current : next);
      },
    });
    const onVisibility = () => { if (!document.hidden) ScrollTrigger.refresh(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      trigger.kill();
    };
  }, [motionReduced]);

  const jumpTo = (index: number) => {
    const root = storyRef.current;
    if (!root) return;
    const max = root.offsetHeight - window.innerHeight;
    window.scrollTo({ top: root.offsetTop + (max * index) / 5, behavior: motionReduced ? "auto" : "smooth" });
    setMenuOpen(false);
  };

  return (
    <main>
      <SceneErrorBoundary>
        <VehicleScene progress={progress} />
      </SceneErrorBoundary>
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Ladri Auto Care home"><span>LADRI</span><small>AUTO CARE</small></a>
        <nav className={menuOpen ? "main-nav open" : "main-nav"} aria-label="Main navigation">
          <a href="#home" onClick={() => setMenuOpen(false)}>HOME</a>
          <a href="#expertise" onClick={() => setMenuOpen(false)}>OUR EXPERTISE</a>
          <a href="#contact" onClick={() => setMenuOpen(false)}>CONTACT</a>
          <a className="nav-book" href="#booking" onClick={() => setMenuOpen(false)}>BOOK A SERVICE <ArrowUpRight size={13} /></a>
        </nav>
        <div className="header-actions">
          <button className="sound-toggle" disabled aria-label="Sound is unavailable"><span className="sound-bars"><i /><i /><i /></span><span>SOUND OFF</span></button>
          <button className="menu-toggle" onClick={() => setMenuOpen((value) => !value)} aria-label={menuOpen ? "Close navigation" : "Open navigation"}>{menuOpen ? <X /> : <Menu />}</button>
        </div>
      </header>

      <div className="story-progress" aria-hidden="true"><span style={{ transform: `scaleX(${(active + 1) / 6})` }} /></div>
      <nav className="chapter-rail" aria-label="Story chapters">
        <span className="rail-label">THE PROCESS</span>
        {chapters.map((chapter, index) => (
          <button key={chapter.number} className={active === index ? "chapter-dot active" : "chapter-dot"} onClick={() => jumpTo(index)} aria-label={`Go to chapter ${chapter.number}: ${chapter.name}`} aria-current={active === index ? "step" : undefined}>
            <span>{chapter.number}</span><i />
          </button>
        ))}
        <span className="rail-count">{String(active + 1).padStart(2, "0")} <b>/ 06</b></span>
      </nav>

      <section id="home" className="story" ref={storyRef}>
        {chapters.map((chapter, index) => (
          <article id={index === 1 ? "story-next" : undefined} key={chapter.number} className={`story-scene scene-${index + 1}`}>
            <div className={`scene-copy ${index % 2 === 1 ? "copy-right" : ""}`}>
              <p className="eyebrow"><span />{chapter.eyebrow}</p>
              {index === 0 ? <h1>{chapter.title}</h1> : <h2>{chapter.title}</h2>}
              <p className="scene-description">{chapter.body}</p>
              {chapter.status && <div className={index === 2 ? "diagnostic-status fault" : "diagnostic-status"}><span />{chapter.status}</div>}
              {index === 0 && <a className="text-link" href="#expertise">{chapter.action} <ArrowRight size={15} /></a>}
              {index === 5 && <div className="hero-actions"><a className="button button-red" href="#booking">BOOK YOUR SERVICE <ArrowUpRight size={16} /></a><a className="button button-outline" href="#expertise">EXPLORE OUR SERVICES</a></div>}
            </div>
            <div className="scene-index"><span>{chapter.number}</span><i />{chapter.name.toUpperCase()}</div>
            {index === 0 && <a href="#story-next" className="scroll-cue"><span>SCROLL TO EXPLORE</span><ArrowDown size={15} /></a>}
          </article>
        ))}
      </section>

      <section id="expertise" className="expertise-section content-section">
        <div className="section-kicker">01 / OUR EXPERTISE</div>
        <div className="expertise-heading"><p>THE CRAFT OF<br /><em>KEEPING YOU MOVING.</em></p><span>Thoughtful diagnostics. Skilled workmanship. A considered approach to every vehicle.</span></div>
        <div className="service-list">{services.map((service) => <article className="service-row" key={service[0]}><span>{service[0]}</span><h3>{service[1]}</h3><p>{service[2]}</p><ArrowUpRight size={18} /></article>)}</div>
        <p className="service-disclaimer">Service availability is confirmed following an assessment of your vehicle and its requirements.</p>
      </section>

      <section id="about" className="about-section content-section">
        <div className="section-kicker">02 / ABOUT LADRI</div>
        <div className="about-layout">
          <h2>BUILT AROUND CARE.<br /><em>DEFINED BY PRECISION.</em></h2>
          <div><p>Ladri Auto Care approaches every vehicle with a focus on understanding the issue before recommending the work. From initial assessment to the final checks, the aim is clear communication and considered mechanical care.</p><a className="text-link" href="#booking">TALK TO OUR TEAM <ArrowRight size={15} /></a></div>
        </div>
      </section>

      <section id="booking" className="booking-section content-section">
        <div className="section-kicker">03 / BOOK A SERVICE</div>
        <div className="booking-layout">
          <div className="booking-intro"><p className="large-copy">LET’S GET<br /><em>YOU MOVING.</em></p><p>Tell us about your vehicle and what it needs. Our team will follow up to discuss the next step.</p><div className="contact-placeholder"><span>CONTACT DETAILS</span><p>Phone, email and workshop address will be published here once confirmed by Ladri Auto Care.</p></div></div>
          <div className="booking-panel"><h2>REQUEST AN APPOINTMENT</h2><p className="panel-subtitle">Share a few details and we’ll be in touch.</p><BookingForm /></div>
        </div>
      </section>

      <footer id="contact" className="site-footer">
        <a className="brand footer-brand" href="#home"><span>LADRI</span><small>AUTO CARE</small></a>
        <p>PRECISION. PERFORMANCE. RELIABILITY.</p>
        <div className="footer-links"><a href="#home">HOME</a><a href="#expertise">SERVICES</a><a href="#about">ABOUT US</a><a href="#booking">BOOK A SERVICE</a><a href="/privacy">PRIVACY POLICY</a></div>
        <span className="copyright">© {new Date().getFullYear()} LADRI AUTO CARE. ALL RIGHTS RESERVED.</span>
      </footer>
    </main>
  );
}
