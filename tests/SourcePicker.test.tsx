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
    const { container } = showPicker({ folderDependencies: { picker: () => Promise.reject(new DOMException('The user aborted a request.', 'AbortError')) } });
    const tiles = [...container.querySelectorAll<HTMLElement>('.source-tile')];

    // Assert
    expect(tiles).toHaveLength(4);
    expect(within(tiles[0] as HTMLElement).getByText('Choisir un fichier')).toBeInTheDocument();
    expect(within(tiles[1] as HTMLElement).getByRole('button', { name: 'Choisir un dossier' })).toBeInTheDocument();
    expect(within(tiles[2] as HTMLElement).getByRole('button', { name: 'Saisir l’adresse' })).toBeInTheDocument();
    expect(within(tiles[3] as HTMLElement).getByRole('button', { name: 'Coller du texte' })).toBeInTheDocument();
  });

  it('should give each tile one button and one sentence, and nothing that needs room', () => {
    // Act
    const { container } = showPicker();

    // Assert
    for (const tile of container.querySelectorAll<HTMLElement>('.source-tile')) {
      expect(tile.querySelectorAll('input:not([type=file]), textarea')).toHaveLength(0);
      expect(tile.querySelectorAll('p.hint').length).toBeGreaterThan(0);
    }
  });

  it('should not show the address form until the user asks for it', () => {
    // Act
    showPicker();

    // Assert
    expect(screen.getByLabelText(/Adresse du fichier/)).not.toBeVisible();
    expect(screen.getByRole('button', { name: 'Saisir l’adresse' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('should show the address form under the tiles, with the focus in it, when the user clicks « Saisir l’adresse »', () => {
    // Arrange
    const { container } = showPicker();

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Saisir l’adresse' }));

    // Assert
    const field = screen.getByLabelText(/Adresse du fichier/);
    expect(field).toBeVisible();
    expect(field).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Saisir l’adresse' })).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelector('.source-tile')?.contains(field)).toBe(false);
  });

  it('should keep one block open at a time: the address form closes when the user asks to paste', () => {
    // Arrange
    showPicker();
    fireEvent.click(screen.getByRole('button', { name: 'Saisir l’adresse' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Coller du texte' }));

    // Assert
    expect(screen.getByLabelText(/Adresse du fichier/)).not.toBeVisible();
    expect(screen.getByRole('button', { name: 'Saisir l’adresse' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByLabelText('Collez ici des logs que vous avez copiés')).toBeVisible();
  });

  it('should keep the address typed when the form is closed and opened again', () => {
    // Arrange
    showPicker();
    fireEvent.click(screen.getByRole('button', { name: 'Saisir l’adresse' }));
    fireEvent.change(screen.getByLabelText(/Adresse du fichier/), { target: { value: 'https://x.example/a.log' } });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Saisir l’adresse' }));
    fireEvent.click(screen.getByRole('button', { name: 'Saisir l’adresse' }));

    // Assert
    expect(screen.getByLabelText(/Adresse du fichier/)).toHaveValue('https://x.example/a.log');
  });

  it('should show only the four tiles until the user asks to paste text', () => {
    // Act
    showPicker();

    // Assert
    expect(screen.queryByLabelText('Collez ici des logs que vous avez copiés')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lire le texte collé' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Coller du texte' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('should show the paste field under the tiles, with the focus in it, when the user clicks « Coller du texte »', () => {
    // Arrange
    const { container } = showPicker();

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Coller du texte' }));

    // Assert
    const field = screen.getByLabelText('Collez ici des logs que vous avez copiés');
    expect(field).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Coller du texte' })).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelector('.source-tile')?.contains(field)).toBe(false);
  });

  it('should keep what was pasted when the field is hidden and shown again', () => {
    // Arrange
    showPicker();
    fireEvent.click(screen.getByRole('button', { name: 'Coller du texte' }));
    fireEvent.change(screen.getByLabelText('Collez ici des logs que vous avez copiés'), { target: { value: 'boom' } });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Coller du texte' }));
    fireEvent.click(screen.getByRole('button', { name: 'Coller du texte' }));

    // Assert
    expect(screen.getByLabelText('Collez ici des logs que vous avez copiés')).toHaveValue('boom');
  });

  it('should hand the file over and empty the field, so that choosing the same file again is noticed', () => {
    // Arrange
    const { onFile, container } = showPicker();
    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    const setValue = vi.fn();
    Object.defineProperty(input, 'value', { configurable: true, get: () => '', set: setValue });
    const file = new File(['x'], 'app.log');

    // Act
    fireEvent.change(input, { target: { files: [file] } });

    // Assert
    expect(onFile).toHaveBeenCalledWith(file);
    expect(setValue).toHaveBeenCalledWith('');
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
    fireEvent.click(screen.getByRole('button', { name: 'Coller du texte' }));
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
