// ことばの説明。文の中から、説明のあることばを見つける。
// 文を [{ text }, { text, term }] の並びに分ける。長いことばを先にさがす。
export function splitTerms(text, glossary) {
  const pairs = glossary.flatMap((t) => t.words.map((w) => [w, t])).sort((a, b) => b[0].length - a[0].length);
  const out = []; let rest = String(text ?? ''); let plain = '';
  while (rest) {
    const hit = pairs.find(([w]) => rest.startsWith(w));
    if (hit) { if (plain) { out.push({ text: plain }); plain = ''; } out.push({ text: hit[0], term: hit[1] }); rest = rest.slice(hit[0].length); }
    else { plain += rest[0]; rest = rest.slice(1); }
  }
  if (plain) out.push({ text: plain });
  return out;
}

// そのクエストで子どもが目にする・耳にする文をぜんぶ集める
export function questTexts(quest, play) {
  const p = play?.[quest.id] ?? play ?? {};
  return [
    quest.listen.script, ...quest.listen.checks.map((c) => c.q), quest.read, quest.tell.template,
    ...quest.think.flatMap((t) => [t.q, t.note ?? '']),
    ...(p.think ?? []).flatMap((t) => t.hints ?? []),
    ...[...(p.checks ?? []), ...(p.think ?? []), ...(p.tell ?? [])].flatMap((t) => t.c ?? []),
  ];
}

export function termsIn(quest, play, glossary) {
  const seen = new Map();
  for (const text of questTexts(quest, play)) for (const seg of splitTerms(text, glossary)) if (seg.term) seen.set(seg.term.id, seg.term);
  return [...seen.values()];
}

// このクエストで初めて出てくることば
export function newTerms(quests, play, glossary, quest) {
  const before = new Set();
  for (const q of quests) { if (q.no >= quest.no) break; for (const t of termsIn(q, play, glossary)) before.add(t.id); }
  return termsIn(quest, play, glossary).filter((t) => !before.has(t.id));
}
