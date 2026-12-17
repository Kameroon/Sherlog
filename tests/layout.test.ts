import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const APP_CSS = readFileSync('src/index.css', 'utf-8');

/** The declarations of the first rule whose selector is `selector`, alone or in a list that continues after it; the stylesheet has no nesting. */
function declarationsOf(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const declarations = APP_CSS.match(new RegExp(`(?:^|\\n)${escaped}(?:,[^{}]*)?\\s*\\{([^}]*)\\}`))?.[1];
  if (declarations === undefined) {
    throw new Error(`src/index.css has no rule for ${selector}: update this test.`);
  }
  return declarations;
}

describe('layout of the results', () => {
  it('should stick the sending bar to the bottom of the window', () => {
    // Act
    const declarations = declarationsOf('.send-bar');

    // Assert
    expect(declarations).toMatch(/position:\s*sticky/);
    expect(declarations).toMatch(/bottom:\s*0/);
  });

  it('should stick the analysis bar of the preparation to the bottom of the window too', () => {
    // Act
    const declarations = declarationsOf('.analyse-bar');

    // Assert
    expect(declarations).toMatch(/position:\s*sticky/);
    expect(declarations).toMatch(/bottom:\s*0/);
  });

  it('should keep room under what is scrolled into view, so that the bar never hides the element that has the focus', () => {
    // Act
    const declarations = declarationsOf('html');

    // Assert
    expect(declarations).toMatch(/scroll-padding-bottom:\s*[1-9]/);
  });

  it('should keep the detail below the list on a window narrower than a tablet in landscape', () => {
    // Act
    const sideBySide = APP_CSS.match(/@media \(min-width: ([\d.]+)rem\)\s*\{\s*\.results-layout\s*\{\s*grid-template-columns:\s*([^;]+);/);

    // Assert: two columns only from 68.75rem (1100 px); below it the grid keeps its single column.
    expect(sideBySide?.[1]).toBe('68.75');
    expect(sideBySide?.[2]).toMatch(/minmax\(0, 1\.25fr\) minmax\(0, 1fr\)/);
    expect(declarationsOf('.results-layout')).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\)\s*;/);
  });
});

describe('layout of the first screen', () => {
  it('should put the four tiles side by side on a wide window', () => {
    // Act
    const declarations = declarationsOf('.source-picker');

    // Assert
    expect(declarations).toMatch(/grid-template-columns:\s*minmax\(0, 1\.25fr\) repeat\(3, minmax\(0, 1fr\)\)/);
  });

  it('should really hide the block under the tiles that is closed, whatever the display its layout gives it', () => {
    // Act
    const declarations = declarationsOf('.source-panel[hidden]');

    // Assert
    expect(declarations).toMatch(/display:\s*none/);
  });

  it('should open what needs room across the width of the four tiles', () => {
    // Assert
    expect(declarationsOf('.source-panel')).toMatch(/grid-column:\s*1 \/ -1/);
    expect(declarationsOf('.source-folder')).toMatch(/grid-column:\s*1 \/ -1/);
  });

  it('should centre the steps between the logo and the identity in the top bar', () => {
    // Act
    const declarations = declarationsOf('.topbar');

    // Assert
    expect(declarations).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\) auto minmax\(0, 1fr\)/);
  });
});

describe('tooltips at the right edge of the window', () => {
  it('should open to the left for the controls that sit at the right edge, or the page scrolls sideways', () => {
    // Act
    const declarations = declarationsOf('.detected > .has-tip:last-child .tooltip');

    // Assert
    expect(declarations).toMatch(/right:\s*0/);
    expect(declarations).toMatch(/left:\s*auto/);
    expect(APP_CSS).toMatch(/\.detected > \.has-tip:last-child \.tooltip,\s*\.analyse-bar \.tooltip,\s*\.send-bar \.tooltip\s*\{/);
  });
});
