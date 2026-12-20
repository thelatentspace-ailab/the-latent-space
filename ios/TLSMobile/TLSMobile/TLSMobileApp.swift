import SwiftUI

@main
struct TLSMobileApp: App {
    var body: some Scene {
        WindowGroup {
            TLSRootView()
                .tint(Color(red: 0.34, green: 0.52, blue: 1.0))
                .preferredColorScheme(.dark)
        }
    }
}
