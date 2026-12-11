import { adminStoreStorageKey, requestsStorageKey } from "./admin-data";

export const adminStoreChangeEvent = "gracai-admin-store-change";
export const requestsChangeEvent = "gracai-whatsapp-requests-change";

function subscribeToLocalStorage(eventName: string, onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(eventName, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(eventName, onChange);
  };
}

export function subscribeToAdminStore(onChange: () => void) {
  return subscribeToLocalStorage(adminStoreChangeEvent, onChange);
}

export function subscribeToRequests(onChange: () => void) {
  return subscribeToLocalStorage(requestsChangeEvent, onChange);
}

export function getAdminStoreSnapshot() {
  return window.localStorage.getItem(adminStoreStorageKey);
}

export function getRequestsSnapshot() {
  return window.localStorage.getItem(requestsStorageKey);
}

export function getServerAdminStoreSnapshot() {
  return null;
}

export function getServerRequestsSnapshot() {
  return null;
}
