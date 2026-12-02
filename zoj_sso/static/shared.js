import { showAccountSuspension } from './zoj-shared/v9/zoj-account-suspension.js';

const query = new URLSearchParams(location.search);
let lastSuspension;

export const client = query.get('client');
export const next = query.get('next');

export async function api(path, { method = 'GET', body } = {}) {
  const binary = body instanceof Blob;
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': binary ? body.type : 'application/json' },
    body: body === undefined ? undefined : binary ? body : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error?.message || '잠시 후 다시 시도해 주세요.');
    error.status = response.status;
    error.code = result.error?.code;
    error.details = result.error?.details;
    if (error.code === 'account_suspended') showAccountSuspension(error.details?.reason);
    throw error;
  }
  return result.data;
}

export async function configuration({ resume = false } = {}) {
  const values = new URLSearchParams();
  if (client) values.set('client', client);
  if (next) values.set('next', next);
  if (resume) values.set('resume', 'true');
  const config = await api('/api/browser?' + values);
  const reason = config.account_suspended ? config.suspension_reason : null;
  if (reason && reason !== lastSuspension) showAccountSuspension(reason);
  lastSuspension = reason;
  return config;
}

export function accountRoute(path) {
  const params = new URLSearchParams();
  if (client) params.set('client', client);
  if (next) params.set('next', next);
  return params.size ? path + '?' + params : path;
}

export function notice(message, error = false) {
  const status = document.querySelector('#status');
  status.textContent = message;
  status.dataset.error = String(error);
  status.hidden = !message;
}

export function passkeysAvailable() {
  return typeof PublicKeyCredential !== 'undefined' && window.isSecureContext;
}

function fromBase64(value) {
  const raw = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

function toBase64(value) {
  if (!value) return null;
  const bytes = new Uint8Array(value);
  const raw = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function requestOptions(options, registration = false) {
  const descriptors = (items) => items?.map((item) => ({ ...item, id: fromBase64(item.id) }));
  return registration
    ? {
        ...options,
        challenge: fromBase64(options.challenge),
        user: { ...options.user, id: fromBase64(options.user.id) },
        excludeCredentials: descriptors(options.excludeCredentials),
      }
    : {
        ...options,
        challenge: fromBase64(options.challenge),
        allowCredentials: descriptors(options.allowCredentials),
      };
}

export function credentialJson(credential) {
  if (typeof credential.toJSON === 'function') return credential.toJSON();
  const response = credential.response;
  const data = {
    clientDataJSON: toBase64(response.clientDataJSON),
  };
  if ('attestationObject' in response) {
    data.attestationObject = toBase64(response.attestationObject);
    data.transports = response.getTransports?.() ?? [];
  } else {
    data.authenticatorData = toBase64(response.authenticatorData);
    data.signature = toBase64(response.signature);
    data.userHandle = toBase64(response.userHandle);
  }
  return { id: credential.id, rawId: toBase64(credential.rawId), type: credential.type, response: data };
}
