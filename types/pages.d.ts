// What the page scripts in renderer/ can rely on. They load as plain scripts in one shared scope
// (tsconfig.pages.json), so a function or const from one script is visible in the others.

/** A call into the main process (src/preload.cjs): resolves to what its handler returns. */
type Bridge<Names extends string> = { [K in Names]: (input?: any) => Promise<any> };

interface Window {
  paddock: Bridge<'read'|'discover'|'connect'|'disconnect'|'forget'|'sync'|'watch'|'rebuild'|'export'|'localLibraries'|'localConnect'|'localSync'|'localDisconnect'|'localForget'|'localRebuild'>;
  /** The setup library and draft files, read and written synchronously. */
  dataFiles: { get(key: string): any; set(key: string, text: string): any; remove(key: string): any };
  backups: Bridge<'status'|'now'|'export'|'restoreSaved'|'restoreFile'|'chooseFolder'|'clearFolder'|'openFolder'>;
  garage: Bridge<'read'|'saveCar'|'saveTrack'|'remove'|'photo'|'reset'>;
  manualLaps: Bridge<'read'|'save'|'delete'|'import'|'recover'|'export'>;
  /** The update check, named alike in every SlotForge app. */
  slotforgeDesktop?: { updateCheck(action: string, payload?: any): Promise<any>; onUpdateChange(callback: () => void): void };
}

// The page's own markup: elements found by a selector are HTML elements (dataset, hidden, onclick…).
// Form controls, dialogs and the like are named with a JSDoc cast where their own properties are used.
// Each script's lookup helper (q, $, byId) is typed as always finding its element: it is only used for the page's
// own markup (renderer/index.html and what the scripts build at start). A lookup that may find nothing uses
// document.querySelector directly and checks the result.
interface ParentNode {
  querySelector<E extends Element = HTMLElement>(selectors: string): E | null;
  querySelectorAll<E extends Element = HTMLElement>(selectors: string): NodeListOf<E>;
}
interface Element {
  closest<E extends Element = HTMLElement>(selectors: string): E | null;
}

/** renderer/update-ui.js (shared with Circuit, not type-checked here): the update window and Settings → Updates. */
declare var UpdateUI: {
  start(options: { settings?: HTMLElement; before?: () => void; say?: (message: string) => void; appName?: string; keeps?: string }): void;
};
