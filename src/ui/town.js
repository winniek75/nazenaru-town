// 町の画面。今は枠だけで、クエストはまだ遊べない。
export const POWER_COLOR = { 国語: 'jp', 社会: 'soc', 算数: 'math', 理科: 'sci', 金融: 'money', 英語: 'en' };

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

export function renderTown(root, { quests }) {
  root.replaceChildren();
  const page = el('main', 'town');

  const head = el('header', 'town-head');
  const title = el('h1', 'logo');
  title.append(el('span', 'logo-naze', 'ナゼ'), el('span', 'logo-naru', 'ナル'), el('span', 'logo-town', 'タウン'));
  head.append(title, el('p', 'tagline', 'ゲームで「なぜ?」を「なるほど!」に変える、小学生の学びの街'), el('p', 'by', 'by WISE'));

  const area = el('section', 'area');
  area.append(el('h2', 'area-name', 'お店をひらこう'), el('p', 'area-note', 'シャッター商店街に、灯りをとりもどそう。'));

  const street = el('ol', 'street');
  for (const q of quests) {
    const shop = el('li', 'shop');
    shop.dataset.field = q.field;
    const powers = el('div', 'powers');
    for (const w of q.weakness) {
      const dot = el('span', `power power-${POWER_COLOR[w]}`, w);
      powers.append(dot);
    }
    shop.append(el('span', 'shop-no', `クエスト${q.no}`), el('strong', 'shop-enemy', q.enemy.name), el('span', 'shop-trouble', q.enemy.trouble), powers, el('span', 'shutter', 'じゅんび中'));
    street.append(shop);
  }
  area.append(street);

  page.append(head, area, el('footer', 'foot', 'いまは町をつくっているところです。クエストはまだ遊べません。'));
  root.append(page);
}
