import { Out } from '@/components/ui';
import { earlier } from '@/content/projects';
export const Earlier = () => (
  <section id="earlier" className="earlier" data-tone="dark">
    <h2 className="display small">Earlier work</h2>
    <ul>{earlier.map((e) => <li key={e.name}><h3>{e.name}</h3><p>{e.what}<span>{e.stack}</span></p><p className="go">{e.links.map((l) => <Out key={l.url} href={l.url}>{l.label}</Out>)}</p></li>)}</ul>
  </section>
);
