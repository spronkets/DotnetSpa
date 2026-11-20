import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  it('renders the site navigation and main landmark', async () => {
    await render(AppComponent, {
      providers: [provideRouter([])],
    });

    expect(screen.getByRole('link', { name: 'DotnetSpa' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
