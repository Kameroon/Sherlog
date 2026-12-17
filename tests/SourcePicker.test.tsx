import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SourcePicker } from '../src/ui/SourcePicker';

const showPicker = (overrides: Partial<Parameters<typeof SourcePicker>[0]> = {}) => {
  const onFile = vi.fn();
  const onText = vi.fn();
  const view = render(<SourcePicker onFile={onFile} onText={onText} {...overrides} />);
  return { onFile, onText, ...view };
};

describe('SourcePicker', () => {
  it('should offer the four ways to give a log, each under its own title', () => {
    // Act
    showPicker();

    // Assert
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['Un fichier', 'Un dossier', 'Une adresse', 'Du texte collé']);
  });

  it('should keep what each source needs inside its own tile', () => {
    // Act
    const { container } = showPicker();
    const tiles = [...container.querySelectorAll<HTMLElement>('.source-tile')];

    // Assert
    expect(tiles).toHaveLength(4);
    expect(within(tiles[0] as HTMLElement).getByText('Choisir un fichier')).toBeInTheDocument();
    expect(within(tiles[2] as HTMLElement).getByLabelText(/Adresse du fichier/)).toBeInTheDocument();
    expect(within(tiles[3] as HTMLElement).getByLabelText('Collez ici des logs que vous avez copiés')).toBeInTheDocument();
  });

  it('should draw the accent colour round the file tile only', () => {
    // Act
    const { container } = showPicker();

    // Assert
    const highlighted = [...container.querySelectorAll('.source-tile.is-highlighted')];
    expect(highlighted).toHaveLength(1);
    expect(within(highlighted[0] as HTMLElement).getByText('Choisir un fichier')).toBeInTheDocument();
  });

  it('should hide the decorative icons from assistive technologies', () => {
    // Act
    const { container } = showPicker();

    // Assert
    const icons = [...container.querySelectorAll('.source-icon')];
    expect(icons).toHaveLength(4);
    expect(icons.every((icon) => icon.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('should hand the pasted text over only when the user asks to read it', () => {
    // Arrange
    const { onText } = showPicker();
    const field = screen.getByLabelText('Collez ici des logs que vous avez copiés');
    const read = screen.getByRole('button', { name: 'Lire le texte collé' });
    expect(read).toBeDisabled();

    // Act
    fireEvent.change(field, { target: { value: '2026-11-04 08:00:00.000 +01:00 [ERR] boom' } });

    // Assert
    expect(onText).not.toHaveBeenCalled();
    expect(read).toBeEnabled();
    fireEvent.click(read);
    expect(onText).toHaveBeenCalledWith('2026-11-04 08:00:00.000 +01:00 [ERR] boom');
  });
});
