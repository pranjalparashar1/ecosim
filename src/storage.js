// Every localStorage read and write goes through here. The game itself saves no progress.

export const KEYS = {
  dev: 'dollarcounter.dev',
  dock: 'dollarcounter.dev.dock.v1',
  curtain: 'dollarcounter.curtain.v1',
  reloadedFrom: 'dollarcounter.reloadedFrom.v1',
};

let onFail = () => {};
let told = false;

/** `fn` is called once, the first time a write does not go through. */
export const onStorageFail = (fn) => { onFail = fn; };

export function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage is blocked here. Nothing stored is needed to play.
  }
}

/** Pass null to remove the key. Returns whether the write went through. */
export function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch (error) {
    if (!told) {
      told = true;
      onFail(error);
    }
    return false;
  }
}
