import { StrictMode } from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/apiError';
import type { GoogleCredentialResponse } from '@/lib/googleIdentity';
import type { GoogleAuthPayload } from '@/services/account/account.auth.types';
import { GoogleSignInButton } from './GoogleSignInButton';

vi.mock('@/lib/googleIdentity', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/googleIdentity')>()),
  googleClientId: 'test.apps.googleusercontent.com',
}));

function stubGoogle() {
  const initialize =
    vi.fn<(options: { nonce: string; callback: (response: GoogleCredentialResponse) => void }) => void>();
  const renderButton = vi.fn<(parent: HTMLElement, options: { state: string }) => void>();
  vi.stubGlobal('google', { accounts: { id: { initialize, renderButton } } });
  return { initialize, renderButton };
}

describe('GoogleSignInButton', () => {
  const digest = vi.fn<(algorithm: string, data: Uint8Array) => Promise<ArrayBuffer>>();

  beforeEach(() => {
    let digestIndex = 0;
    digest.mockReset();
    digest.mockImplementation(async () => new Uint8Array(32).fill(255 - digestIndex++).buffer);
    vi.stubGlobal('crypto', {
      getRandomValues: (buffer: Uint8Array) => buffer.fill(255),
      subtle: { digest },
    });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('initializes once in strict mode and submits a credential with the verifier for its nonce', async () => {
    const { initialize, renderButton } = stubGoogle();
    const submit = vi.fn<(payload: GoogleAuthPayload, signal: AbortSignal) => Promise<void>>();
    submit.mockResolvedValue(undefined);

    render(
      <StrictMode>
        <GoogleSignInButton intent="login" onCredential={submit} />
      </StrictMode>,
    );
    await waitFor(() => expect(initialize).toHaveBeenCalledTimes(1));
    const [{ nonce, callback }] = initialize.mock.calls[0];
    const [, { state }] = renderButton.mock.calls[0];
    expect(state).toBe(nonce);

    await act(async () => {
      callback({ credential: 'previous-credential', state: 'previous-state' });
      callback({ credential: 'test-credential', state });
      callback({ credential: 'duplicate-credential', state });
    });

    expect(submit).toHaveBeenCalledTimes(1);
    const [{ credential, nonceVerifier }] = submit.mock.calls[0];
    expect(credential).toBe('test-credential');
    expect(nonceVerifier).toBe(`${'_'.repeat(42)}8`);
    expect(digest).toHaveBeenCalledWith('SHA-256', new TextEncoder().encode(nonceVerifier));
    // Strict mode prepares two attempts, but only the second live attempt configures GIS.
    expect(nonce).toBe(`${'_v7-'.repeat(10)}_v4`);
  });

  it('shows link guidance after rejection and ignores callbacks after unmount', async () => {
    const { initialize } = stubGoogle();
    const submit = vi.fn<(payload: GoogleAuthPayload, signal: AbortSignal) => Promise<void>>();
    submit.mockRejectedValueOnce(new ApiError('Link required', 'GOOGLE_ACCOUNT_LINK_REQUIRED', 409));

    const { unmount } = render(<GoogleSignInButton intent="login" onCredential={submit} />);
    await waitFor(() => expect(initialize).toHaveBeenCalledTimes(1));
    const [firstAttempt] = initialize.mock.calls[0];
    await act(async () =>
      firstAttempt.callback({ credential: 'test-credential', state: firstAttempt.nonce }),
    );

    expect(screen.getByRole('alert').textContent).toContain('liên kết Google trong Hồ sơ');
    await waitFor(() => expect(initialize).toHaveBeenCalledTimes(2));
    const [nextAttempt] = initialize.mock.calls[1];
    expect(nextAttempt.nonce).not.toBe(firstAttempt.nonce);
    unmount();
    nextAttempt.callback({ credential: 'test-credential', state: nextAttempt.nonce });
    expect(submit).toHaveBeenCalledTimes(1);
  });
});
