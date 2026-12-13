// 町の画面。夕暮れのシャッター商店街を、横に歩いて見ていく。
import { el, button } from './dom.js';

export const POWERS = {
  国語: { key: 'jp', mark: '国' }, 社会: { key: 'soc', mark: '社' }, 算数: { key: 'math', mark: '算' },
  理科: { key: 'sci', mark: '理' }, 金融: { key: 'money', mark: '金' }, 英語: { key: 'en', mark: '英' },
};

// 順番に開く。1つ前をクリアすると、次のシャッターにいどめる。
export function shopStatus(quests, cleared, q) {
  if (cleared.includes(q.id)) return 'lit';
  return q.no === 1 || cleared.includes(quests[q.no - 2].id) ? 'open' : 'closed';
}

function shop(q, status, onPlay) {
  const li = el('li', `shop shop-${status}`);
  if (q.field === 'ボス戦') li.classList.add('shop-boss');
  li.style.setProperty('--c', `var(--${POWERS[q.weakness[0]].key})`);

  const sign = el('div', 'sign');
  sign.append(el('span', 'sign-name', q.enemy.name));

  const front = el('div', 'front');
  const lanterns = el('div', 'lanterns');
  for (const w of q.weakness) {
    const l = el('span', `lantern lantern-${POWERS[w].key}`, POWERS[w].mark);
    l.title = `${w}パワーが弱点`;
    lanterns.append(l);
  }
  const label = `クエスト${q.no} ${q.enemy.name}。${q.enemy.trouble}。弱点は${q.weakness.join('、')}。`;
  const shutter = status === 'closed' ? el('div', 'shutter') : button('shutter', null, () => onPlay(q));
  shutter.setAttribute('aria-label', label + { lit: 'クリアずみ。もう一度いどむ', open: 'いどむ', closed: '前のクエストをクリアすると開く' }[status]);
  shutter.append(el('span', 'shutter-no', String(q.no)), el('span', 'shutter-mark', status === 'lit' ? '!' : '?'));
  if (status === 'lit') shutter.append(el('span', 'paper paper-done', q.reward));
  else shutter.append(el('span', 'paper', q.enemy.trouble));
  if (status === 'open') shutter.append(el('span', 'knock', 'いどむ'));
  front.append(el('div', 'awning'), lanterns, shutter);

  li.append(sign, front);
  return li;
}

export function renderTown(root, { quests, cleared = [], persistent = true, soundOn = true, onPlay, onSound }) {
  root.replaceChildren();
  const page = el('main', 'town');

  const gate = el('header', 'gate');
  const arch = el('div', 'arch');
  const logo = el('h1', 'logo');
  logo.append(el('span', 'logo-naze', 'ナゼ'), el('span', 'logo-naru', 'ナル'), el('span', 'logo-town', 'タウン'));
  arch.append(logo);
  const board = el('p', 'gate-board');
  board.append(el('span', 'gate-q', 'なぜ?'), document.createTextNode('を、'), el('span', 'gate-a', 'なるほど!'), document.createTextNode('に。'));
  gate.append(arch, board, el('p', 'gate-by', 'by WISE'));

  const head = el('div', 'street-head');
  head.append(el('h2', 'street-name', 'お店をひらこう商店街'), el('p', 'street-count', `あかり ${cleared.length}／${quests.length}`));

  const scroller = el('div', 'street-scroll');
  scroller.tabIndex = 0;
  scroller.setAttribute('role', 'region');
  scroller.setAttribute('aria-label', '商店街。横に動かして12のお店を見る');
  const street = el('ol', 'street');
  for (const q of quests) street.append(shop(q, shopStatus(quests, cleared, q), onPlay));
  scroller.append(street);

  const foot = el('div', 'town-foot');
  const sound = button('sound', soundOn ? '音声：あり' : '音声：なし（字幕だけ）', () => onSound(!soundOn));
  sound.setAttribute('aria-pressed', String(soundOn));
  foot.append(sound);
  if (!persistent) foot.append(el('p', 'town-note', 'この端末では記録を保存できません。閉じると、進みぐあいは消えます。'));
  page.append(gate, head, scroller, foot);
  root.append(page);
  street.querySelector('.shop-open')?.scrollIntoView({ inline: 'start', block: 'nearest' });
}
