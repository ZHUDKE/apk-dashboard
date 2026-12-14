import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Sample } from '@/shared/types/domain';
import { SamplesTable, type SamplesTableProps } from './SamplesTable';

const samples: Sample[] = [
  {
    sha256: 'a'.repeat(64),
    packageName: 'com.example.flashlight',
    firstSeen: '2026-03-14T10:00:00.000Z',
    sizeKb: 2048,
    verdict: 'malware',
    family: 'Joker',
    confidence: 0.91,
    source: 'AndroZoo',
    hasGraph: true,
  },
  {
    sha256: 'b'.repeat(64),
    packageName: 'org.tinytools.notes',
    firstSeen: '2025-07-01T10:00:00.000Z',
    sizeKb: 640,
    verdict: 'benign',
    family: null,
    confidence: 0.77,
    source: 'Droidware2026',
    hasGraph: false,
  },
];

function renderTable(overrides: Partial<SamplesTableProps> = {}) {
  const props: SamplesTableProps = {
    samples,
    total: 12,
    page: 1,
    pageSize: 10,
    filters: { q: '', verdict: '', family: '' },
    families: ['Joker'],
    onFiltersChange: vi.fn(),
    onPageChange: vi.fn(),
    onSelect: vi.fn(),
    ...overrides,
  };
  render(<SamplesTable {...props} />);
  return props;
}

describe('SamplesTable presenter', () => {
  it('renders one row per sample from props', () => {
    renderTable();
    const rows = within(screen.getAllByRole('rowgroup')[1]!).getAllByRole('row');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText('com.example.flashlight')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('Joker')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('91.0%')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('benign')).toBeInTheDocument();
    expect(screen.getByText(/12 samples · page 1 of 2/)).toBeInTheDocument();
  });

  it('reports clicks, filter changes and paging through callbacks', () => {
    const props = renderTable();
    fireEvent.click(screen.getByText('org.tinytools.notes'));
    expect(props.onSelect).toHaveBeenCalledWith('b'.repeat(64));

    fireEvent.change(screen.getByLabelText('Filter by verdict'), { target: { value: 'malware' } });
    expect(props.onFiltersChange).toHaveBeenCalledWith({ q: '', verdict: 'malware', family: '' });

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(props.onPageChange).toHaveBeenCalledWith(2);
  });

  it('shows the error state with retry instead of rows', () => {
    const onRetry = vi.fn();
    renderTable({ error: 'Request failed with status 500', onRetry });
    expect(screen.getByRole('alert')).toHaveTextContent('Request failed with status 500');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalled();
  });
});
