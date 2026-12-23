import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormEngine, type FormSchema } from '@openmrs/esm-form-engine-lib';
import FormRenderer from './form-renderer.component';

vi.mock('@openmrs/esm-form-engine-lib', () => ({
  FormEngine: vi.fn(() => <div data-testid="mock-form-engine" />),
}));

const mockFormEngine = vi.mocked(FormEngine);

const mockSchema: FormSchema = {
  encounterType: '',
  name: 'Covid 19',
  pages: [],
  processor: 'EncounterFormProcessor',
  referencedForms: [],
  uuid: 'covid-19-uuid',
};

describe('FormRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes hideControls to FormEngine so Save and Cancel are not shown in preview', async () => {
    render(<FormRenderer isLoading={false} schema={mockSchema} />);

    expect(await screen.findByTestId('mock-form-engine')).toBeInTheDocument();
    expect(mockFormEngine).toHaveBeenCalledWith(
      expect.objectContaining({
        formJson: mockSchema,
        mode: 'enter',
        patientUUID: '',
        hideControls: true,
      }),
      expect.anything(),
    );
  });

  it('shows the empty state when no schema is loaded', () => {
    render(<FormRenderer isLoading={false} schema={null} />);

    expect(screen.getByText(/no schema loaded/i)).toBeInTheDocument();
    expect(mockFormEngine).not.toHaveBeenCalled();
  });
});
