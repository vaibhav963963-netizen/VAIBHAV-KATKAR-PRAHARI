import { SceneSound } from '@/components/Director';
import { About } from '@/sections/About';
import { Approach } from '@/sections/Approach';
import { Contact } from '@/sections/Contact';
import { Earlier } from '@/sections/Earlier';
import { Experience } from '@/sections/Experience';
import { Hero } from '@/sections/Hero';
import { Skills } from '@/sections/Skills';
import { Works } from '@/sections/Works';

export const Home = () => (
  <main id="main"><Hero /><About /><SceneSound /><Skills /><Works /><div className="rest" data-stage="rest"><div className="rest-glass" aria-hidden="true" /><Earlier /><Experience /><Approach /></div><Contact /></main>
);
