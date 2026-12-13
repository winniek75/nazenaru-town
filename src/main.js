import './style.css';
import quests from '../content/theme1/quests.json';
import { renderTown } from './ui/town.js';

renderTown(document.getElementById('root'), { quests });
