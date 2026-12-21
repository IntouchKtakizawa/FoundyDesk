/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FOUNDYTASK_URL?: string;
  readonly VITE_FOUNDYFOCUS_URL?: string;
  readonly VITE_FOUNDYFLOW_URL?: string;
  readonly VITE_FOUNDYCANVAS_URL?: string;
  readonly VITE_DEVFOUNDY_ACADEMY_URL?: string;
  readonly VITE_STAGEWRITE_STUDIO_URL?: string;
  readonly VITE_FOUNDYOS_URL?: string;
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
