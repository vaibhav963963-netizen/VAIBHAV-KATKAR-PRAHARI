import { cases } from '@/content/cases';
import { projects } from '@/content/projects';
export const routes = ['/', ...projects.map((p) => `/work/${p.slug}`)];
export function metaFor(path: string) {
  const p = projects.find((x) => path.replace(/\/$/, '') === `/work/${x.slug}`);
  if (p) return { title: `${p.name}, by Vaibhav Katkar`, description: `${p.line} ${cases[p.slug].overview}` };
  if (path === '/') return { title: 'Vaibhav Katkar, full-stack developer', description: 'Vaibhav Katkar is a full-stack developer in Pune who builds web platforms, mobile apps and AI tools. See the work, how it was made and what is unfinished.' };
  return { title: 'Page not found, Vaibhav Katkar', description: 'This page does not exist.' };
}
