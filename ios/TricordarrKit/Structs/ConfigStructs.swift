//
//  ConfigStructs.swift
//  Tricordarr
//
//  Created by Grant Cohoe on 11/4/25.
//

import Foundation

/// The settings JS hands to native through `setAppConfig`.
/// https://github.com/jocosocial/tricordarr/blob/main/src/Context/Providers/ConfigProvider.tsx
///
/// This is deliberately only what native reads, not a mirror of the JS AppConfig, so adding or
/// removing a UI setting on the JS side can never break decoding here. Per-account notification
/// settings and per-server values travel with the accounts (see `PushAccountConfig`).
struct AppConfigData: Codable {
	var enableDeveloperOptions: Bool
	var fgsWorkerHealthTimer: Int
}
