import { Director } from '@/components/Director';
import { PilotButton } from '@/components/Pilot';
import { profile } from '@/content/profile';

export const Hero = () => (
  <section id="top" className="hero" data-stage="home" data-tone="dark">
    <div className="hero-shade" />
    <div className="hero-copy">
      <h1 className="display name"><span className="slot"><span className="line">Vaibhav</span></span> <span className="slot"><span className="line">Katkar</span></span></h1>
      <p className="role">{profile.role}</p>
      <p className="intro">{profile.intro}</p>
      <div className="actions">
        <a className="btn" href="#work">Explore my work</a>
        <a className="link" href={profile.resume.file} download>Download resume</a>
        <a className="link" href="#contact">Contact</a>
      </div>
      <PilotButton />
    </div>
    <Director />
  </section>
);
