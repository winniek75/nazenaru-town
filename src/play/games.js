// クエストごとのゲーム。遊ぶクエストのぶんだけ読み込む。
const old = (id, f) => async () => { const [{ createLearn }, boss] = await Promise.all([import('./learn.js'), f()]); return { stage: boss, lesson: (o) => { const L = createLearn(o); return { ...L, get on() { return L.on; }, start: () => L.start(id, o.v.num) }; } }; };
export const GAMES = {
  't1-q01': { learn: [['パンカット', 'パンを切って「%」がわかる'], ['コインの仕分け', 'コインを分けて「利益」がわかる']], load: old('t1-q01', () => import('./stage-throw.js').then((m) => m.createThrow)) },
  't1-q02': { learn: [['はじき分け', '文をはじいて「事実」と「意見」がわかる'], ['パンならし', 'パンをならして「平均」がわかる']], load: old('t1-q02', () => import('./stage-shoot.js').then((m) => m.createShoot)) },
  't1-q03': { learn: [['地球儀ぐるぐる', '小麦のふるさとと、芽が出るひみつがわかる']], load: () => import('./q03.js') },
  't1-q04': { learn: [['とかす実験室', '「とける量の限り」がわかる']], load: () => import('./q04.js') },
  't1-q05': { learn: [['利益つみ上げ', '何個売れば家賃にとどくかがわかる']], load: () => import('./q05.js') },
  't1-q06': { learn: [['声あつめ', '値段と、ほかの良さを聞き分ける']], load: () => import('./q06.js') },
  't1-q07': { learn: [['階段づくり', '同じ幅でふえる「比例」がわかる']], load: () => import('./q07.js') },
  't1-q08': { learn: [['言葉の着せかえ', '相手と自分で、敬語を着せかえる']], load: () => import('./q08.js') },
  't1-q09': { learn: [['記録たんてい', '売上の記録から、手がかりをさがす']], load: () => import('./q09.js') },
  't1-q10': { learn: [['ろうそくびん', '火が消えるわけがわかる']], load: () => import('./q10.js') },
  't1-q11': { learn: [['お店めぐり', 'お金の4つの使い道がわかる']], load: () => import('./q11.js') },
  't1-q12': { learn: [['ちからえらび', 'どの教科の力を使うかがわかる']], load: () => import('./q12.js') },
};
