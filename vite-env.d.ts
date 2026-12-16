/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** scoresheet API relay base. Defaults to the Vite dev proxy at /scoresheet-api */
  readonly VITE_SCORESHEET_API_BASE?: string;
  /** Optional Cloudflare Worker WebSocket relay base URL (e.g. https://xxx.workers.dev) */
  readonly VITE_WS_RELAY_URL?: string;
}
