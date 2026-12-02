import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SortableTag } from './sortable-tag.component';

describe('SortableTag', () => {
  it('names the warning icon of an invalid answer', () => {
    render(<SortableTag id="answer-1" text="Answer 1" isInvalid />);

    expect(screen.getByText(/answer 1/i)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /invalid answer/i })).toBeInTheDocument();
  });

  it('does not show the warning icon for a valid answer', () => {
    render(<SortableTag id="answer-1" text="Answer 1" />);

    expect(screen.queryByRole('img', { name: /invalid answer/i })).not.toBeInTheDocument();
  });
});
