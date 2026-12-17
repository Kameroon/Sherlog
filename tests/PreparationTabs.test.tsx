import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PreparationTabs } from '../src/ui/PreparationTabs';

const show = () =>
  render(
    <PreparationTabs
      label="Réglages"
      tabs={[
        { id: 'a', label: 'Premier', panel: <p>contenu A</p> },
        { id: 'b', label: 'Deuxième', count: 2, panel: <input aria-label="champ B" /> },
        { id: 'c', label: 'Troisième', count: 0, panel: <p>contenu C</p> },
      ]}
    />,
  );

const tab = (name: RegExp) => screen.getByRole('tab', { name });

describe('PreparationTabs', () => {
  it('should show the first tab and hide the others at first', () => {
    // Act
    show();

    // Assert
    expect(tab(/^Premier/)).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('contenu A')).toBeVisible();
    expect(screen.getByLabelText('champ B')).not.toBeVisible();
  });

  it('should show the tab that is clicked', () => {
    // Arrange
    show();

    // Act
    fireEvent.click(tab(/^Deuxième/));

    // Assert
    expect(tab(/^Deuxième/)).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('champ B')).toBeVisible();
    expect(screen.getByText('contenu A')).not.toBeVisible();
  });

  it('should keep what was typed in a tab when the user goes to another one and comes back', () => {
    // Arrange
    show();
    fireEvent.click(tab(/^Deuxième/));
    fireEvent.change(screen.getByLabelText('champ B'), { target: { value: 'gardé' } });

    // Act
    fireEvent.click(tab(/^Premier/));
    fireEvent.click(tab(/^Deuxième/));

    // Assert
    expect(screen.getByLabelText('champ B')).toHaveValue('gardé');
  });

  it('should link each tab to its panel', () => {
    // Act
    show();

    // Assert
    expect(screen.getByRole('tablist', { name: 'Réglages' })).toBeInTheDocument();
    expect(tab(/^Premier/).getAttribute('aria-controls')).toBe(screen.getByRole('tabpanel').id);
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Premier');
  });

  it('should make only the selected tab a stop of the Tab key', () => {
    // Act
    show();

    // Assert
    expect(tab(/^Premier/)).toHaveAttribute('tabindex', '0');
    expect(tab(/^Deuxième/)).toHaveAttribute('tabindex', '-1');
  });

  it.each([
    ['ArrowRight', /^Premier/, /^Deuxième/],
    ['ArrowRight', /^Troisième/, /^Premier/],
    ['ArrowLeft', /^Premier/, /^Troisième/],
    ['End', /^Premier/, /^Troisième/],
    ['Home', /^Troisième/, /^Premier/],
  ])('should go from a tab to another with %s', (key, from, to) => {
    // Arrange
    show();
    fireEvent.click(tab(from));

    // Act
    fireEvent.keyDown(tab(from), { key });

    // Assert
    expect(tab(to)).toHaveAttribute('aria-selected', 'true');
    expect(tab(to)).toHaveFocus();
  });

  it('should show how many settings a tab holds, and nothing when there are none', () => {
    // Act
    show();

    // Assert
    expect(tab(/^Deuxième/)).toHaveTextContent('Deuxième2');
    expect(tab(/^Troisième/)).toHaveTextContent(/^Troisième$/);
  });
});
