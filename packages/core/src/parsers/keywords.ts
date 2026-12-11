import { words } from '../util/text.js';

const EN = 'a an the and or but if then else of to in on at by for with about as into like through after over between out against during without before under around among is are was were be been being am do does did have has had having i you he she it we they me him her us them my your his its our their this that these those there here not no nor so than too very can will just should would could may might must from up down off again further once all any both each few more most other some such only own same what which who whom when where why how also get got one'.split(' ');
const TR = 'acaba ama ancak artık aslında bana bazı belki ben beni benim beri bile bir biri birkaç birçok biz bizi bizim bu buna bunu bunun burada çok çünkü da daha de defa diye dolayı en fakat gibi hem henüz hep hepsi her herhangi hiç için ile ise kadar karşın kendi kendine kez ki kim kime kimi kimse mı mi mu mü madem nasıl ne neden nedenle nerede nereye niçin niye o olan olarak olduğu oldu olmak olsa olup on ona onu onun onlar orada öyle pek sadece sanki sonra şey şu şuna şunu tüm üzere var ve veya veyahut ya yani yok yoksa yine zaten bunlar şunlar bütün her hangi hakkında göre kendisi tarafından üzerinde ayrıca olan olarak olması değil mümkün'.split(' ');
export const STOPWORDS = new Set([...EN, ...TR]);

export interface KeywordStats {
  totalWords: number;
  terms: { term: string; count: number; density: number }[];
  bigrams: { term: string; count: number }[];
}

export function keywordStats(text: string, top = 10): KeywordStats {
  const all = words(text);
  const meaningful = (w: string) => w.length > 2 && !STOPWORDS.has(w) && !/^\d+$/.test(w);
  const uni = new Map<string, number>();
  for (const w of all) if (meaningful(w)) uni.set(w, (uni.get(w) ?? 0) + 1);
  const bi = new Map<string, number>();
  for (let i = 0; i < all.length - 1; i++) {
    const a = all[i]!, b = all[i + 1]!;
    if (meaningful(a) && meaningful(b)) bi.set(`${a} ${b}`, (bi.get(`${a} ${b}`) ?? 0) + 1);
  }
  const sort = (m: Map<string, number>) => [...m.entries()].sort((x, y) => y[1] - x[1]);
  return {
    totalWords: all.length,
    terms: sort(uni).slice(0, top).map(([term, count]) => ({ term, count, density: all.length ? +((count / all.length) * 100).toFixed(2) : 0 })),
    bigrams: sort(bi).filter(([, c]) => c > 1).slice(0, 5).map(([term, count]) => ({ term, count })),
  };
}
