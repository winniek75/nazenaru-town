import '@fontsource/dela-gothic-one/japanese-400.css';
import '@fontsource/zen-kaku-gothic-new/japanese-500.css';
import '@fontsource/zen-kaku-gothic-new/japanese-700.css';
import './style.css';
import quests from '../content/theme1/quests.json';
import { renderTown } from './ui/town.js';

renderTown(document.getElementById('root'), { quests, cleared: [] });
