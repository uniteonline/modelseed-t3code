import { showBootError } from "./lib/bootError";
import { chunkLoadState, handleChunkLoadErrors } from "./lib/chunkReloadGuard";

handleChunkLoadErrors();

// Safari has no Symbol.dispose, so a lowered `using` finds no disposer there and throws.
for (const name of ["dispose", "asyncDispose"] as const) {
  if (!(name in Symbol)) {
    Object.defineProperty(Symbol, name, { value: Symbol.for(`Symbol.${name}`) });
  }
}

async function startApp() {
  const login = window.desktopBridge?.modelseedLogin;
  if (login) {
    document.documentElement.lang = "ru";
    const { mountModelseedLogin } = await import("./components/ModelseedLogin");
    await mountModelseedLogin(login);
  }
  // Shared dev chunks need the React refresh preamble first. Catch failures before React mounts.
  const { startup } = await import("./main");
  await startup;
}

export const boot = startApp().catch((error: unknown) => {
  if (!chunkLoadState.reloadScheduled) showBootError(error);
});
