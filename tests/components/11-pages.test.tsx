// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/preact';
import TileCalculator from '../../src/components/calculators/TileCalculator/TileCalculator';
import { analyzeSubscriptions } from '../../src/components/calculators/SubscriptionAudit/calculations';
import { getDefaultInputs } from '../../src/components/calculators/SubscriptionAudit/types';

describe('tile and subscription pages', () => {
  it('asks for a tile size instead of pricing a job without tiles', () => {
    render(<TileCalculator />);
    fireEvent.click(screen.getByText('Custom'));
    fireEvent.input(screen.getByLabelText('Tile Width (inches)'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Tile Width (inches)'), { target: { value: '' } });
    expect(screen.getByText('Enter the tile size')).toBeTruthy();
    expect(screen.getByText('Total Estimated Cost').closest('[hidden]')).not.toBeNull();
  });

  it('does not judge a subscription row that has no cost yet', () => {
    const inputs = getDefaultInputs('USD');
    const before = analyzeSubscriptions(inputs);
    const after = analyzeSubscriptions({
      ...inputs,
      subscriptions: [...inputs.subscriptions, { ...inputs.subscriptions[0], id: 'new', cost: 0 }],
    });
    expect(after).toEqual(before);
  });

  it('calls a guess that is cents off a match, not -$0', () => {
    const inputs = getDefaultInputs('USD');
    const { totalMonthly } = analyzeSubscriptions(inputs);
    const { difference } = analyzeSubscriptions({
      ...inputs,
      estimatedMonthlySpend: totalMonthly + 0.4,
    }).estimateComparison;
    expect(Object.is(difference, 0)).toBe(true);
  });
});
