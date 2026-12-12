/// <reference types="vite/client" />

// The repo-root version.json is the single version source (see
// scripts/bump-version.mjs); it is the only JSON the frontend imports.
declare module '*.json' {
  const value: { version: string; minVersion: string };
  export default value;
}
