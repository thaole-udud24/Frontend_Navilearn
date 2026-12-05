import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { AiAnswer } from './AiAnswer';

it('renders headings, steps, and math in an AI explanation', () => {
  const { container } = render(
    <AiAnswer text={'### Tính giới hạn\n1. Thay $x=2$.\n2. Kết quả: $$\\lim_{x\\to2}(3x+1)=7$$'} />,
  );

  expect(screen.getByRole('heading', { name: 'Tính giới hạn' })).toBeTruthy();
  expect(container.querySelectorAll('ol li')).toHaveLength(2);
  expect(container.querySelector('.katex')).toBeTruthy();
});

it('shows model HTML as text instead of executing it', () => {
  const { container } = render(<AiAnswer text={'<script>alert(1)</script>'} />);
  expect(container.querySelector('script')).toBeNull();
  expect(container.textContent).toContain('<script>alert(1)</script>');
});
