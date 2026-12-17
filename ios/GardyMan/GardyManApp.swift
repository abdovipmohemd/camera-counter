import SwiftUI

@main
struct GardyManApp: App {
    @StateObject private var store = Store()
    @StateObject private var ar = ARManager()
    @State private var showSplash = true

    var body: some Scene {
        WindowGroup {
            ZStack {
                ContentView()
                    .environmentObject(store)
                    .environmentObject(ar)
                    .environment(\.layoutDirection, .rightToLeft)
                    .preferredColorScheme(.dark)
                if showSplash {
                    SplashView()
                        .transition(.opacity)
                        .onTapGesture { dismissSplash() }
                }
            }
            .onAppear {
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.6) { dismissSplash() }
            }
        }
    }

    private func dismissSplash() {
        withAnimation(.easeOut(duration: 0.45)) { showSplash = false }
    }
}

struct SplashView: View {
    @State private var appeared = false
    var body: some View {
        ZStack {
            Theme.bg.ignoresSafeArea()
            VStack(spacing: 18) {
                ShelfMark(size: 92)
                    .scaleEffect(appeared ? 1 : 0.86)
                    .opacity(appeared ? 1 : 0)
                VStack(spacing: 6) {
                    Text("GARDY MAN")
                        .font(.system(size: 34, weight: .semibold, design: .serif))
                        .tracking(6)
                        .foregroundColor(Theme.ink)
                    Text("جردي مان — جرد مباشر بالكاميرا")
                        .font(.system(size: 15, weight: .medium))
                        .foregroundColor(Theme.gold)
                }
                .opacity(appeared ? 1 : 0)
                .offset(y: appeared ? 0 : 10)
            }
            .environment(\.layoutDirection, .leftToRight)
        }
        .onAppear {
            withAnimation(.easeOut(duration: 0.7)) { appeared = true }
        }
    }
}
