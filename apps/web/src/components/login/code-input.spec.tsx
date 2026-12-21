import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CodeInput } from './code-input';

describe('CodeInput', () => {
  it('takes typed digits', async () => {
    const user = userEvent.setup();
    render(<CodeInput errorId={undefined} />);
    const input = screen.getByLabelText('Code');

    await user.click(input);
    await user.keyboard('123456');
    expect(input).toHaveValue('123456');
  });

  it('takes a pasted code and drops the space in it', async () => {
    const user = userEvent.setup();
    render(<CodeInput errorId={undefined} />);
    const input = screen.getByLabelText('Code');

    await user.click(input);
    await user.paste('123 456');
    expect(input).toHaveValue('123456');
  });
});
