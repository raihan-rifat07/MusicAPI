/// MusicAPI desktop shell.
///
/// The window renders the shared React frontend (frontend/dist); all data
/// comes from the hosted MusicAPI backend baked in at build time via
/// VITE_API_BASE. The shell itself only adds native concerns:
///   * `tauri-plugin-updater` — in-app updates from GitHub Releases
///     (see `plugins.updater` in tauri.conf.json and docs/RELEASE.md).
///     The frontend's update banner drives it through
///     `@tauri-apps/plugin-updater`.
///   * `tauri-plugin-process` — `relaunch()` after an update installs,
///     via `@tauri-apps/plugin-process`.
pub fn run() {
    let builder = tauri::Builder::default().plugin(tauri_plugin_process::init());

    // The updater plugin does not support mobile targets.
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_updater::Builder::new().build());

    builder
        .run(tauri::generate_context!())
        .expect("failed to start MusicAPI");
}
