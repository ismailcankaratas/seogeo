import { describe, it, expect } from 'vitest';
import { visibleText, mainText } from '../src/util/text.js';

describe('visibleText', () => {
  it('separates adjacent blocks and links like a browser', () => {
    const html = '<body><nav><a href="/">lethiring</a><a href="/a">Aday Hattı</a><a href="/b">İşe alım</a></nav><div><h1>Başlık</h1><p>Bir.</p><p>İki.</p></div><ul><li>x</li><li>y</li></ul></body>';
    expect(visibleText(html)).toBe('lethiring Aday Hattı İşe alım Başlık Bir. İki. x y');
  });
  it('keeps inline formatting inside a word intact', () => {
    expect(visibleText('<body><p>Mer<b>ha</b>ba <em>dünya</em></p></body>')).toBe('Merhaba dünya');
  });
  it('applies to main text too', () => {
    expect(mainText('<body><main><h2>A</h2><p>B</p></main></body>')).toBe('A B');
  });
});
