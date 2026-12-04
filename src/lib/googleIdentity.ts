// `hl=vi` is what actually sets the button/prompt language — the per-button `locale` option in
// renderButton() is not honored by Google's widget.
const GOOGLE_SCRIPT_URL = 'https://accounts.google.com/gsi/client?hl=vi';

export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

export interface GoogleCredentialResponse {
  credential?: string;
  state?: string;
}

interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    ux_mode: 'popup';
    nonce: string;
    callback: (response: GoogleCredentialResponse) => void;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      type: 'standard';
      theme: 'outline';
      size: 'large';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      logo_alignment?: 'left' | 'center';
      text: 'signin_with' | 'continue_with';
      locale: 'vi';
      state: string;
      width?: number;
    },
  ): void;
}

type GoogleIdentityWindow = Window & { google?: { accounts?: { id?: GoogleIdentity } } };

function getGoogleIdentity() {
  return (window as GoogleIdentityWindow).google?.accounts?.id;
}

let scriptLoad: Promise<GoogleIdentity> | undefined;

export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  const existing = getGoogleIdentity();
  if (existing) return Promise.resolve(existing);
  if (scriptLoad) return scriptLoad;

  scriptLoad = new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE_SCRIPT_URL;
    script.async = true;

    const timeout = window.setTimeout(fail, 15000);
    function fail() {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error('Google Identity Services is unavailable'));
    }

    script.onload = () => {
      const identity = getGoogleIdentity();
      if (!identity) {
        fail();
        return;
      }
      window.clearTimeout(timeout);
      resolve(identity);
    };
    script.onerror = fail;
    document.head.append(script);
  }).catch((error: unknown) => {
    scriptLoad = undefined;
    throw error;
  });

  return scriptLoad;
}

function toBase64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function createGoogleNonce() {
  const nonceVerifier = toBase64Url(window.crypto.getRandomValues(new Uint8Array(32)));
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonceVerifier));
  return { nonce: toBase64Url(new Uint8Array(digest)), nonceVerifier };
}
