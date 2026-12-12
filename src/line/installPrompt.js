let promptEvent = null;
export function setupInstallPrompt() {
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault(); promptEvent = event; window.dispatchEvent(new Event("chat-install-ready"));
  });
  window.addEventListener("appinstalled", () => { promptEvent = null; window.dispatchEvent(new Event("chat-install-ready")); });
}
export const canInstall = () => !!promptEvent;
export async function installApp() {
  if (!promptEvent) return false;
  const event = promptEvent; promptEvent = null;
  await event.prompt();
  const result = await event.userChoice;
  window.dispatchEvent(new Event("chat-install-ready"));
  return result.outcome === "accepted";
}
