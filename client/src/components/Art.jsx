// Line drawings that take their colours from the theme. They go into the page as
// SVG, because an <img> can't see the page's colours. Drawn by design/make-art.mjs.
import globe from '../assets/art/globe.svg?raw';
import house from '../assets/art/house.svg?raw';
import login from '../assets/art/login.svg?raw';
import skyline from '../assets/art/skyline.svg?raw';

const DRAWINGS = { globe, house, login, skyline };

export default function Art({ name }) {
  return <span className="art-box" dangerouslySetInnerHTML={{ __html: DRAWINGS[name] }} />;
}
