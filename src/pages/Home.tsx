import { SceneSound } from '@/components/Director';
import { About } from '@/sections/About';
import { Approach } from '@/sections/Approach';
import { Contact } from '@/sections/Contact';
import { Earlier } from '@/sections/Earlier';
import { Experience } from '@/sections/Experience';
import { Hero } from '@/sections/Hero';
import { Rest } from '@/sections/Rest';
import { Skills } from '@/sections/Skills';
import { Works } from '@/sections/Works';

export const Home = () => (
  <main id="main"><Hero /><About /><SceneSound /><Skills /><Works /><Rest><Earlier /><Experience /><Approach /></Rest><Contact /></main>
);
