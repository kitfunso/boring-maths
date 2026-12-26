/** Form behaviour of the travel and life calculators that the pure functions cannot show. */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, render, fireEvent } from '@testing-library/preact';
import CoffeeSpendCalculator from '../../src/components/calculators/CoffeeSpendCalculator/CoffeeSpendCalculator';
import CostPerWearCalculator from '../../src/components/calculators/CostPerWearCalculator/CostPerWearCalculator';
import BabyCost from '../../src/components/calculators/BabyCost/BabyCost';
import MovingCost from '../../src/components/calculators/MovingCost/MovingCost';
import PetCost from '../../src/components/calculators/PetCost/PetCost';
import StreamingValueCalculator from '../../src/components/calculators/StreamingValueCalculator/StreamingValueCalculator';
import VacationBudget from '../../src/components/calculators/VacationBudget/VacationBudget';

beforeEach(() => localStorage.clear());

function clickButton(container: Element, name: string): void {
  const button = Array.from(container.querySelectorAll('button')).find(
    (b) => b.textContent?.trim() === name
  );
  if (!button) throw new Error(`no button "${name}"`);
  fireEvent.click(button);
}

describe('MovingCost form', () => {
  it('keeps the distance inside the range of the chosen move type', () => {
    const { container } = render(<MovingCost />);
    const slider = () => container.querySelector<HTMLInputElement>('input[type="range"]')!;
    expect(slider().max).toBe('50');

    clickButton(container, 'Cross Country');
    expect(container.textContent).toContain('Distance: 1000 miles');
    fireEvent.input(slider(), { target: { value: '1000' } });
    fireEvent.change(slider(), { target: { value: '1000' } });
    expect(container.textContent).toContain('$4,321');

    clickButton(container, 'Local (<50mi)');
    expect(container.textContent).toContain('Distance: 50 miles');
  });

  it.each([
    ['Long Distance', 50],
    ['Cross Country', 1000],
    ['International', 1000],
  ])('%s starts at %i miles and not at the 20 miles of a local move', (type, miles) => {
    const { container } = render(<MovingCost />);
    clickButton(container, type);
    expect(container.textContent).toContain(`Distance: ${miles} miles`);
  });

  it('shows a box for local transport when the car is off, because the sum counts it', () => {
    const { container } = render(<VacationBudget />);
    const box = () => container.querySelector<HTMLInputElement>('#localTransportPerDay');
    expect(box()).toBeNull();

    const car = Array.from(container.querySelectorAll('[role="switch"]')).find((s) =>
      /Car Rental/.test(s.getAttribute('aria-label') ?? s.parentElement?.textContent ?? '')
    );
    fireEvent.click(car!);
    expect(box()!.value).toBe('20');
    fireEvent.input(box()!, { target: { value: '0' } });
    fireEvent.change(box()!, { target: { value: '0' } });
    expect(container.textContent).toContain('$4,151'); // 3,560 + 6% insurance, + 10%
  });

  it('says which income the savings plan assumes', () => {
    const { container } = render(<VacationBudget />);
    expect(container.textContent).toContain('10% of an assumed $4,500 monthly income');
  });
});

describe('VacationBudget form', () => {
  it('puts the price level of the travel style in the boxes, where the user can change it', () => {
    const { container } = render(<VacationBudget />);
    const value = (id: string) => container.querySelector<HTMLInputElement>(`#${id}`)!.value;

    clickButton(container, 'Luxury');
    expect(value('accommodationPerNight')).toBe('300'); // 150 x 2
    expect(value('carRentalPerDay')).toBe('100');

    clickButton(container, 'International (Expensive)');
    expect(value('mealsPerDay')).toBe('240');
  });

  it('says that the room price is for all rooms, because the sum does not count them', () => {
    const { container } = render(<VacationBudget />);
    expect(container.querySelector('label[for="accommodationPerNight"]')?.textContent).toBe(
      'Accommodation per Night (all rooms)'
    );
  });
});

describe('BabyCost form', () => {
  it('asks for the salary of the parent on each leave, not of the higher earner', () => {
    const { container } = render(<BabyCost />);
    const label = (id: string) => container.querySelector(`label[for="${id}"]`)?.textContent;

    expect(label('primaryEarnerSalary')).toMatch(/Maternity Leave/);
    expect(label('secondaryEarnerSalary')).toMatch(/Paternity Leave/);
  });

  it('says what staying at home after the leave costs, because the total leaves it out', () => {
    const { container } = render(<BabyCost />);
    expect(container.textContent).not.toContain('not in the total');
    clickButton(container, 'Stay-at-home');
    // 60,000 / 52 x the 40 weeks after 12 weeks of leave
    expect(container.textContent).toContain('$46,154');
    expect(container.textContent).toContain('not in the total');
  });

  describe('in GBP', () => {
    const setup = () => {
      const { container } = render(<BabyCost />);
      const select = container.querySelector('select')!;
      act(() => {
        select.value = 'GBP';
        fireEvent(select, new Event('change', { bubbles: true }));
      });
      const type = (el: Element, value: number) => {
        fireEvent.input(el, { target: { value: String(value) } });
        fireEvent.change(el, { target: { value: String(value) } });
      };
      const slider = (label: RegExp) =>
        Array.from(container.querySelectorAll<HTMLInputElement>('input[type="range"]')).find((s) =>
          label.test(s.parentElement!.textContent ?? '')
        )!;
      return {
        container,
        salary: (v: number) => type(container.querySelector('#primaryEarnerSalary')!, v),
        leave: (v: number) => type(slider(/^Maternity Leave/), v),
        paidShare: (v: number) => type(slider(/^Paid Leave Percentage/), v),
      };
    };

    // statutory pay is 6 weeks at 90% of pay, then 33 weeks at £194.32 or 90%
    it.each([
      [35000, 39, 38],
      [60000, 39, 28],
      [20000, 39, 57],
      [35000, 52, 29],
      [35000, 6, 90],
      [0, 39, 0],
    ])(
      'salary £%i with %i weeks of leave starts at %i percent paid leave',
      (salary, weeks, share) => {
        const form = setup();
        form.salary(salary);
        form.leave(weeks);
        expect(form.container.textContent).toContain(`Paid Leave Percentage: ${share}%`);
      }
    );

    it('says that the nursery bill is before government help', () => {
      const { container } = setup();
      expect(container.textContent).toContain('before government help');
      clickButton(container, 'Family help');
      expect(container.textContent).not.toContain('before government help');
    });

    it('keeps the share of an employer that pays more', () => {
      const form = setup();
      form.paidShare(80);
      form.salary(60000);
      expect(form.container.textContent).toContain('Paid Leave Percentage: 80%');
    });
  });
});

describe('PetCost form', () => {
  it('keeps the age inside the range of a new pet type', () => {
    const { container } = render(<PetCost />);
    const age = container.querySelector<HTMLInputElement>('input[type="range"]')!;
    fireEvent.input(age, { target: { value: '16' } });
    fireEvent.change(age, { target: { value: '16' } });
    expect(container.textContent).toContain('Pet Age: 16 years');

    clickButton(container, '🐟 Fish');
    expect(container.textContent).toContain('Pet Age: 10 years');
    expect(container.textContent).toContain('about 1 more year');
  });

  it('shows the cost per day with its cents', () => {
    const { container } = render(<PetCost />);
    clickButton(container, '🐟 Fish');
    expect(container.textContent).toMatch(/Cost per Day\$\d+\.\d\d(?!\d)/);
  });

  it('shows only the choices that change the cost of the pet', () => {
    const { container } = render(<PetCost />);
    expect(container.textContent).toContain('Professional Grooming');
    expect(container.textContent).toContain('Pet Insurance');
    clickButton(container, '🐦 Bird');
    expect(container.textContent).not.toContain('Professional Grooming');
    clickButton(container, '🐟 Fish');
    expect(container.textContent).not.toContain('Pet Insurance');
  });
});

describe('cost per wear form', () => {
  it('shows no result while a lifespan or the alternative wears are empty', () => {
    const { container, getByText, queryByText } = render(<CostPerWearCalculator />);
    expect(getByText(/you would buy/).textContent).toContain('buy 3 of the cheaper alternative');
    for (const id of ['expectedLifespanMonths', 'alternativeWearsPerMonth']) {
      const input = container.querySelector<HTMLInputElement>(`#${id}`)!;
      const before = input.value;
      fireEvent.input(input, { target: { value: '' } });
      expect(queryByText('Cost Per Wear Comparison')).toBeNull();
      fireEvent.input(input, { target: { value: before } });
      expect(getByText('Cost Per Wear Comparison')).toBeInTheDocument();
    }
  });
});

describe('streaming value form', () => {
  it('lets the user enter the price they pay', () => {
    const { container, getByLabelText } = render(<StreamingValueCalculator />);
    fireEvent.click(getByLabelText('Netflix'));
    expect(container.textContent).toContain('$239.88 per year'); // 19.99 x 12

    fireEvent.input(getByLabelText('Netflix price per month'), { target: { value: '8.99' } });
    expect(container.textContent).toContain('$107.88 per year');
  });
});

describe('coffee spend form', () => {
  it('shares no saving when the home cup costs more than the shop cup', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    const { container } = render(<CoffeeSpendCalculator />);
    clickButton(container, 'Share Result');
    const shared = () => {
      const copy = Array.from(container.querySelectorAll('button')).find((b) =>
        /Copy Result|Copied!$/.test(b.textContent ?? '')
      );
      fireEvent.click(copy!);
      return writeText.mock.lastCall?.join('');
    };
    expect(shared()).toContain('could save');

    fireEvent.input(container.querySelector('#homeBrewCost')!, { target: { value: '9' } });
    expect(shared()).toContain('on coffee');
    expect(shared()).not.toContain('could save');
    vi.unstubAllGlobals();
  });

  // The shared number box drops a typed minus, so the box and the result both say 2.
  it('drops the minus of a home cup cost, so the line shows the same 2 as the box', () => {
    const { container } = render(<CoffeeSpendCalculator />);
    const box = container.querySelector<HTMLInputElement>('#homeBrewCost')!;
    fireEvent.input(box, { target: { value: '-2' } });
    expect(box.value).toBe('2');
    expect(container.textContent).toContain('$2.00/cup');
    expect(container.textContent).not.toMatch(/-\s?\$|\$\s?-/);
  });
});
