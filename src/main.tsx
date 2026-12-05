import '@fontsource/bebas-neue/400.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource-variable/dm-sans/wght.css';
import './styles/base.css';
import './styles/sections.css';
import './styles/projects.css';
import './styles/case.css';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';

const el = document.getElementById('root')!, app = <BrowserRouter><App /></BrowserRouter>;
if (el.firstElementChild) hydrateRoot(el, app); else createRoot(el).render(app);
