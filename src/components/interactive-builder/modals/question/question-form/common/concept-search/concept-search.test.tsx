import React from 'react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { useConceptId } from '@hooks/useConceptId';
import { useConceptLookup } from '@hooks/useConceptLookup';
import ConceptSearch from './concept-search.component';
import type { FormField } from '@openmrs/esm-form-engine-lib';
import type { Concept } from '@types';

const formField: FormField = {
  id: '1',
  type: 'obs',
  questionOptions: {
    rendering: 'text',
  },
};
const concepts: Array<Concept> = [
  {
    uuid: '123',
    display: 'Concept 1',
    datatype: { uuid: '456', name: 'Coded' },
    mappings: [{ display: 'CIEL:1606', conceptMapType: { display: 'SAME-AS' } }],
    answers: [
      { uuid: '1', display: 'Answer 1' },
      { uuid: '2', display: 'Answer 2' },
    ],
  },
  {
    uuid: '456',
    display: 'Concept 2',
    datatype: { uuid: '456', name: 'Date' },
    mappings: [{ display: 'CIEL:1656', conceptMapType: { display: 'SAME-AS' } }],
  },
  {
    uuid: '789',
    display: 'Retired concept',
    datatype: { uuid: '456', name: 'Text' },
    mappings: [{ display: 'CIEL:1706', conceptMapType: { display: 'SAME-AS' } }],
    retired: true,
  },
];
const mockUseConceptLookup = vi.mocked(useConceptLookup);
vi.mock('@hooks/useConceptLookup', async () => ({
  ...((await vi.importActual('@hooks/useConceptLookup')) as object),
  useConceptLookup: vi.fn(),
}));
const mockUseConceptId = vi.mocked(useConceptId);
vi.mock('@hooks/useConceptId', async () => ({
  ...((await vi.importActual('@hooks/useConceptId')) as object),
  useConceptId: vi.fn(),
}));
const onSelectConcept = vi.fn();
const mockSetFormField = vi.fn();
const setConcept = vi.fn();
const setIsConceptValid = vi.fn();
vi.mock('../../../form-field-context', async () => ({
  ...((await vi.importActual('../../../form-field-context')) as object),
  useFormField: () => ({ formField, setFormField: mockSetFormField, setConcept, setIsConceptValid }),
}));

describe('Concept search component', () => {
  beforeEach(() => {
    mockUseConceptLookup.mockReturnValue({ concepts: concepts, conceptLookupError: null, isLoadingConcepts: false });
    mockUseConceptId.mockReturnValue({
      concept: null,
      conceptName: null,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });
  });
  it('renders', () => {
    renderComponent();
    expect(screen.getByRole('searchbox', { name: /search for a backing concept/i })).toBeInTheDocument();
  });

  it('allows user to search and select a concept', async () => {
    mockUseConceptLookup.mockReturnValue({ concepts: concepts, conceptLookupError: null, isLoadingConcepts: false });
    mockUseConceptId.mockReturnValue({
      concept: null,
      conceptName: null,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });
    const user = userEvent.setup();
    renderComponent();

    const searchInput = screen.getByRole('searchbox', { name: /search for a backing concept/i });
    await user.click(searchInput);
    await user.type(searchInput, 'Concept 1');

    const conceptMenuItem = await screen.findByRole('menuitem', {
      name: /concept 1/i,
    });
    expect(conceptMenuItem).toBeInTheDocument();
    expect(searchInput).toHaveDisplayValue(/concept 1/i);
  });

  it('flags retired concepts in the search results but keeps them selectable', async () => {
    const user = userEvent.setup();
    renderComponent();

    const searchInput = screen.getByRole('searchbox', { name: /search for a backing concept/i });
    await user.click(searchInput);
    await user.type(searchInput, 'Retired concept');

    const retiredConceptMenuItem = await screen.findByRole('menuitem', {
      name: /retired concept/i,
    });
    expect(retiredConceptMenuItem).toBeInTheDocument();
    const retiredTag = screen.getByText(/^retired$/i);
    expect(retiredConceptMenuItem).toContainElement(retiredTag);

    const activeConceptMenuItem = screen.getByRole('menuitem', { name: /concept 1/i });
    expect(activeConceptMenuItem).not.toContainElement(retiredTag);

    await user.click(retiredConceptMenuItem);
    expect(onSelectConcept).toHaveBeenCalledWith(concepts[2]);
    expect(searchInput).toHaveDisplayValue(/\(Retired\)$/);
  });

  it('marks a pre-loaded retired backing concept in the search box', () => {
    const { rerender } = render(<ConceptSearch onSelectConcept={onSelectConcept} defaultConcept="789" />);
    mockUseConceptId.mockReturnValue({
      concept: concepts[2],
      conceptName: concepts[2].display,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });
    rerender(<ConceptSearch onSelectConcept={onSelectConcept} defaultConcept="789" />);
    expect(screen.getByRole('searchbox', { name: /search for a backing concept/i })).toHaveDisplayValue(/\(Retired\)$/);
  });

  it('shows loading spinner when concept is loading', async () => {
    mockUseConceptLookup.mockReturnValue({ concepts: concepts, conceptLookupError: null, isLoadingConcepts: true });
    mockUseConceptId.mockReturnValue({
      concept: null,
      conceptName: null,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });
    const user = userEvent.setup();
    renderComponent();

    const searchInput = screen.getByRole('searchbox', { name: /search for a backing concept/i });
    await user.click(searchInput);
    await user.type(searchInput, 'Does not exist');
    expect(screen.getByText(/searching\.\.\./i)).toBeInTheDocument();
  });

  it('displays an error message if the searched concept cannot be found', async () => {
    mockUseConceptLookup.mockReturnValue({ concepts: [], conceptLookupError: Error(), isLoadingConcepts: false });
    mockUseConceptId.mockReturnValue({
      concept: null,
      conceptName: null,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });
    renderComponent();

    expect(screen.getByText(/error fetching concepts/i)).toBeInTheDocument();
    expect(screen.getByText(/please try again\./i)).toBeInTheDocument();
  });

  it('displays an error with a link to ocl when concept query gives empty results', async () => {
    mockUseConceptLookup.mockReturnValue({ concepts: [], conceptLookupError: null, isLoadingConcepts: false });
    mockUseConceptId.mockReturnValue({
      concept: null,
      conceptName: null,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });
    const user = userEvent.setup();
    renderComponent();

    const searchInput = screen.getByRole('searchbox', { name: /search for a backing concept/i });
    await user.click(searchInput);
    await user.type(searchInput, 'Does not exist');

    expect(screen.getByText(/no concepts were found that match/i)).toBeInTheDocument();
    expect(screen.getByText(/can't find a concept\?/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', {
        name: /search in ocl/i,
      }),
    ).toBeInTheDocument();
  });
  it('updates the displayed concept when defaultConcept changes', () => {
    mockUseConceptId.mockReturnValue({
      concept: concepts[0],
      conceptName: concepts[0].display,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });

    const { rerender } = render(<ConceptSearch onSelectConcept={onSelectConcept} defaultConcept="123" />);

    expect(screen.getByRole('searchbox')).toHaveDisplayValue('Concept 1');

    mockUseConceptId.mockReturnValue({
      concept: concepts[1],
      conceptName: concepts[1].display,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });

    rerender(<ConceptSearch onSelectConcept={onSelectConcept} defaultConcept="456" />);

    expect(screen.getByRole('searchbox')).toHaveDisplayValue('Concept 2');
  });

  it('preserves a manually selected concept when the component rerenders', async () => {
    mockUseConceptId.mockReturnValue({
      concept: concepts[0],
      conceptName: concepts[0].display,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });

    const user = userEvent.setup();
    const { rerender } = render(<ConceptSearch onSelectConcept={onSelectConcept} defaultConcept="123" />);

    const searchInput = screen.getByRole('searchbox');

    // Manually select Concept 2
    await user.type(searchInput, 'Concept 2');
    await user.click(await screen.findByRole('menuitem', { name: /concept 2/i }));

    expect(searchInput).toHaveDisplayValue('Concept 2');

    // Simulate SWR revalidation returning a new object reference
    mockUseConceptId.mockReturnValue({
      concept: { ...concepts[0] },
      conceptName: concepts[0].display,
      conceptNameLookupError: null,
      isLoadingConcept: false,
    });

    rerender(<ConceptSearch onSelectConcept={onSelectConcept} defaultConcept="123" />);

    // Manual selection should not be overwritten
    expect(searchInput).toHaveDisplayValue('Concept 2');
  });
});

function renderComponent() {
  render(<ConceptSearch onSelectConcept={onSelectConcept} />);
}
