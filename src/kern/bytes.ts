/** Eingebettete Datei lesen. data:-Adressen werden selbst entschlüsselt: `fetch('data:…')` ist auf file:// nicht in jedem Browser erlaubt. */
export async function bytes(url: string): Promise<ArrayBuffer> {
  if (!url.startsWith('data:')) return (await fetch(url)).arrayBuffer();
  const komma = url.indexOf(','), s = /;base64$/i.test(url.slice(0, komma)) ? atob(url.slice(komma + 1)) : decodeURIComponent(url.slice(komma + 1));
  const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer;
}
