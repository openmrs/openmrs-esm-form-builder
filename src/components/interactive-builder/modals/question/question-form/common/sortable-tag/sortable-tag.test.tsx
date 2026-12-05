import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SortableTag } from './sortable-tag.component';

// The shared mock returns the English default, which a hard-coded English label
// would match too. Return something else, so the test needs the translation.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => `${key} (translated)` }),
}));

describe('SortableTag', () => {
  it('names the warning icon of an invalid answer', () => {
    render(<SortableTag id="answer-1" text="Answer 1" isInvalid />);

    expect(screen.getByText(/answer 1/i)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'invalidAnswer (translated)' })).toBeInTheDocument();
  });

  it('does not show the warning icon for a valid answer', () => {
    render(<SortableTag id="answer-1" text="Answer 1" />);

    expect(screen.queryByRole('img', { name: 'invalidAnswer (translated)' })).not.toBeInTheDocument();
  });
});
