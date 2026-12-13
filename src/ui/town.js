// 町の画面。夕暮れのシャッター商店街を、横に歩いて見ていく。
// 今は枠だけで、クエストはまだ遊べない。
export const POWERS = {
  国語: { key: 'jp', mark: '国' }, 社会: { key: 'soc', mark: '社' }, 算数: { key: 'math', mark: '算' },
  理科: { key: 'sci', mark: '理' }, 金融: { key: 'money', mark: '金' }, 英語: { key: 'en', mark: '英' },
};

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function shop(q, lit) {
  const li = el('li', 'shop');
  if (q.field === 'ボス戦') li.classList.add('shop-boss');
  if (lit) li.classList.add('shop-lit');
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
  const shutter = el('div', 'shutter');
  shutter.append(el('span', 'shutter-no', String(q.no)), el('span', 'shutter-mark', lit ? '!' : '?'), el('span', 'paper', q.enemy.trouble));
  front.append(el('div', 'awning'), lanterns, shutter);

  li.append(sign, front);
  li.setAttribute('aria-label', `クエスト${q.no} ${q.enemy.name}。${q.enemy.trouble}。弱点は${q.weakness.join('、')}。${lit ? 'クリアずみ' : 'じゅんび中'}`);
  return li;
}

export function renderTown(root, { quests, cleared = [] }) {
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
  for (const q of quests) street.append(shop(q, cleared.includes(q.id)));
  scroller.append(street);

  const note = el('p', 'town-note', 'シャッターの向こうは、いま工事中。クエストはまだ遊べません。');
  page.append(gate, head, scroller, note);
  root.append(page);
}
