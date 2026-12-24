import SwiftUI

@main
struct LolyCardApp: App {
    @StateObject private var store = OwnerStore()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(store)
                .environment(\.layoutDirection, .rightToLeft)
                .preferredColorScheme(.light)
        }
    }
}
