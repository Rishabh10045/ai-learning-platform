const profilePrefix = 'ai-learning-platform.local-profile.v1.';
const selectedKey = profilePrefix + 'selected';

function learnerId(input) {
  const id = String(input).trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._@+-]{0,63}$/.test(id)) {
    throw new Error('Use letters, numbers, dots, dashes or an email as your login ID.');
  }
  return id;
}

function passwordText(password) {
  if (!password || password.length > 128) throw new Error('Enter a password up to 128 characters.');
  return password;
}

function asHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function verifier(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password),
    'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: Uint8Array.from(salt), iterations: 150000, hash: 'SHA-256' }, key, 256);
  return asHex(new Uint8Array(bits));
}

export function profileStorageKey(key, accountKey) {
  return accountKey ? key + '.learner.' + encodeURIComponent(accountKey) : key;
}

export function profileStorage(storage, accountKey) {
  if (!accountKey) return storage;
  return {
    getItem: key => storage.getItem(profileStorageKey(key, accountKey)),
    setItem: (key, value) => storage.setItem(profileStorageKey(key, accountKey), value)
  };
}

export class StudyProfiles {
  #local;
  #session;
  #active = null;

  constructor(local, session) {
    this.#local = local;
    this.#session = session;
    try {
      const id = session.getItem(selectedKey);
      if (id && id === learnerId(id) && this.#read(id)) this.#active = id;
    } catch {
      // The guest view remains available if storage is blocked or corrupt.
    }
  }

  get current() { return this.#active; }

  #read(id) {
    const raw = this.#local.getItem(profilePrefix + id);
    return raw ? JSON.parse(raw) : null;
  }

  #select(id) {
    this.#active = id;
    try { this.#session.setItem(selectedKey, id); } catch {}
  }

  async signUp(input, password) {
    const id = learnerId(input);
    passwordText(password);
    if (this.#read(id)) throw new Error('This ID already has a profile in this browser.');
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await verifier(password, salt);
    const save = () => {
      if (this.#read(id)) throw new Error('This ID already has a profile in this browser.');
      this.#local.setItem(profilePrefix + id, JSON.stringify({ salt, hash }));
    };
    if (globalThis.navigator?.locks) await navigator.locks.request(profilePrefix + id, save);
    else save();
    this.#select(id);
  }

  async signIn(input, password) {
    const id = learnerId(input);
    passwordText(password);
    const saved = this.#read(id);
    if (!saved || await verifier(password, saved.salt) !== saved.hash) {
      throw new Error('The ID or password did not match a profile in this browser.');
    }
    this.#select(id);
  }

  signOut() {
    this.#active = null;
    try { this.#session.removeItem(selectedKey); } catch {}
  }
}
