/// <reference types="vite/client" />

// Values the build puts in place of process.env.X (vite.config.mts)
declare const process: { env: Record<string, string | undefined> };
