const PROJECT_ID = 'nashglamlashesadmin'; // same project as src/firebase.ts

/**
 * Reads the Firebase key file pasted into FIREBASE_SERVICE_ACCOUNT. Forgives
 * common paste mistakes: text around it, or line breaks inside the key.
 * Returns { key } or { problem }, and never includes the key in a message.
 */
export function readServiceAccount(raw) {
  const pasted = (raw ?? '').slice((raw ?? '').indexOf('{'), (raw ?? '').lastIndexOf('}') + 1);
  const attempts = [
    () => pasted,
    () => pasted.replace(/"(?:[^"\\]|\\.)*"/gs, (s) => s.replace(/\r?\n/g, '\\n')), // real line breaks inside the key
    () => JSON.parse(`"${pasted}"`), // the whole file was escaped as text
  ];
  for (const attempt of attempts) {
    try {
      const key = JSON.parse(attempt());
      if (!key.private_key || !key.client_email) return { problem: 'firebase_key_wrong_file' };
      if (key.project_id !== PROJECT_ID) return { problem: 'firebase_key_wrong_project' };
      return { key };
    } catch { /* try the next one */ }
  }
  return { problem: 'firebase_key_unreadable' };
}
