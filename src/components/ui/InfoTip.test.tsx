import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InfoTip from './InfoTip';

describe('InfoTip', () => {
  it('renders a Burmese-labelled ⓘ button, explanation hidden until tapped', () => {
    const html = renderToStaticMarkup(<InfoTip text="ရှင်းပြချက် စာသား" />);
    expect(html).toContain('aria-label="ရှင်းလင်းချက် ကြည့်ရန်"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('ရှင်းပြချက် စာသား');
  });

  it('renders nothing without text', () => {
    expect(renderToStaticMarkup(<InfoTip text="" />)).toBe('');
  });
});
