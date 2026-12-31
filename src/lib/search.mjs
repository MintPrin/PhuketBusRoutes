// Place and stop search that forgives spelling. Pure, no DOM: inlined by Base.astro, tested by `npm test`.

/** Lower case, no accents, no Thai tone marks, no spaces or punctuation. */
export function plain(s) {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u0e47-\u0e4e]/g, "").replace(/[^\p{L}\p{N}\p{M}]/gu, "");
}

/** Thai names have many Latin spellings: Kathu/Katu, Kamala/Kammala, Surin/Sureen. */
export function fold(s) {
  return plain(s).replace(/ph/g, "p").replace(/th/g, "t").replace(/kh/g, "k").replace(/oo/g, "u").replace(/ee/g, "i").replace(/([a-z])\1+/g, "$1");
}

/** Edits between two words; swapping two neighbouring letters counts as one. */
export function distance(a, b) {
  var d = [];
  for (var i = 0; i <= a.length; i++) {
    d[i] = [i];
    for (var j = 1; j <= b.length; j++) {
      if (!i) { d[0][j] = j; continue; }
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** How well a query fits one name: 0 is exact, 10 and up is a spelling guess, Infinity is no match. */
export function score(query, name) {
  var q = plain(query), n = plain(name), fq = fold(query), fn = fold(name);
  if (!q || !n) return Infinity;
  if (q === n) return 0;
  if (n.startsWith(q)) return 1;
  if (fq === fn) return 2;
  var words = name.split(/[\s.,'’()-]+/).filter(Boolean);
  if (words.some(function (w) { return plain(w).startsWith(q); })) return 3;
  if (fq.length > 2 && fn.startsWith(fq)) return 4;
  if (q.length > 2 && n.includes(q)) return 5;
  if (n.length > 3 && q.startsWith(n)) return 6; // "patong beach hotel"
  if (n.length > 3 && q.includes(n)) return 7;
  if (fq === "pataya") return Infinity; // the city, one letter away from the stop "Kajonkiat Pattana School"
  // Short words sit too close together to guess at (Kata, Kathu), so they get no or little slack.
  var slack = fq.length < 4 ? 0 : fq.length < 7 ? 1 : 2;
  if (!slack) return Infinity;
  var best = Math.min.apply(null, [fn].concat(words.map(fold)).filter(function (w) { return w.length > 3; }).map(function (w) {
    return distance(fq, w);
  }).concat(Infinity));
  return best <= slack ? 10 + best : Infinity;
}

/** Indexes of the best matches. Spelling guesses only appear when nothing matches as typed. */
export function search(query, items, max) {
  var hits = items.map(function (names, i) {
    return { i: i, s: Math.min.apply(null, names.map(function (n) { return score(query, n); })) };
  }).filter(function (h) { return h.s < Infinity; });
  if (hits.some(function (h) { return h.s < 10; })) hits = hits.filter(function (h) { return h.s < 10; });
  return hits.sort(function (a, b) { return a.s - b.s || a.i - b.i; }).slice(0, max).map(function (h) { return h.i; });
}
