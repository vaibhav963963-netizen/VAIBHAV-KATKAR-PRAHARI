import { useRef, useState } from 'react';
import { Lines, Out } from '@/components/ui';
import { profile } from '@/content/profile';
import { gsap, rise, useMotion } from '@/lib/motion';

export function Contact() {
  const ref = useRef<HTMLElement>(null), [said, setSaid] = useState('');
  useMotion(ref, (q) => { rise(q('.line'), q('h2')[0], 'top 70%'); gsap.from(q('.reach > *'), { opacity: 0, y: 20, duration: 0.9, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: q('.reach')[0], start: 'top 88%' } }); });
  const copy = async () => {
    try { await navigator.clipboard.writeText(profile.email); setSaid('Copied'); } catch { setSaid('Select the address to copy it'); }
    setTimeout(() => setSaid(''), 2600);
  };
  return (
    <section id="contact" ref={ref} className="contact" data-stage="home" data-tone="dark">
      <div className="contact-shade" />
      <div className="contact-in">
        <p className="kicker" aria-hidden="true">Contact <i>//</i> Say hello</p>
        <Lines>{['Let’s build', 'something', 'meaningful.']}</Lines>
        <div className="reach">
          <p className="mail"><a href={`mailto:${profile.email}`}>{profile.email}</a><button type="button" onClick={copy}>Copy address</button><span role="status">{said}</span></p>
          <p className="ways"><Out href={profile.linkedin}>LinkedIn</Out>{profile.github.map((g) => <Out key={g.user} href={g.url}>{`GitHub, ${g.label.toLowerCase()}`}</Out>)}<a className="link" href={profile.resume.file} download>Download resume (PDF)</a></p>
        </div>
      </div>
      <footer><p>{profile.name}, {profile.place}</p><p>The guardian is called Prahari, Marathi for sentry. It was modelled for this site.</p></footer>
    </section>
  );
}
