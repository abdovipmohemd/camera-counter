import SwiftUI
import ARKit
import SceneKit

struct ContentView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var ar: ARManager
    @State private var tab = 0

    var body: some View {
        TabView(selection: $tab) {
            HomeView(goToCount: { tab = 1 })
                .tabItem { Label("الرئيسية", systemImage: "house.fill") }
                .tag(0)
            CountView()
                .tabItem { Label("الجرد", systemImage: "camera.viewfinder") }
                .tag(1)
            HistoryView()
                .tabItem { Label("السجل", systemImage: "clock.arrow.circlepath") }
                .tag(2)
            SettingsView()
                .tabItem { Label("الإعدادات", systemImage: "gearshape.fill") }
                .tag(3)
        }
        .tint(Theme.gold)
        .onChange(of: tab) { newTab in
            if newTab == 1 {
                ar.start()
            } else {
                ar.pause()
            }
        }
    }
}

// MARK: - Home

struct HomeView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var ar: ARManager
    var goToCount: () -> Void

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Wordmark()
                    .padding(.top, 8)

                Text("جرد مباشر وانت ماشي، وكل قطعة مربوطة بمكانها الحقيقي على الرف")
                    .font(.system(size: 24, weight: .bold))
                    .foregroundColor(Theme.ink)
                    .lineSpacing(4)

                Text("التطبيق بيستخدم ARKit عشان يثبّت كل قطعة في الفراغ الحقيقي، فالمربع يفضل لازق فيها وانت بتلف أو بتقرّب أو بتبعد، واللي اتعدّ ما بيرجعش يتعدّ تاني. كل قطعة محفوظة بصورتها ورقمها، والغلط بيتصلّح بضغطة.")
                    .font(.system(size: 15))
                    .foregroundColor(Theme.mute)
                    .lineSpacing(5)

                if let session = store.activeSession, !session.isFinished, session.total > 0 {
                    Card {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("جرد شغال دلوقتي")
                                .font(.system(size: 13, weight: .semibold))
                                .foregroundColor(Theme.gold)
                            HStack(alignment: .firstTextBaseline) {
                                Text("\(session.total)")
                                    .font(.system(size: 40, weight: .bold, design: .rounded))
                                    .foregroundColor(Theme.ink)
                                Text("قطعة اتعدّت واتحفظت")
                                    .foregroundColor(Theme.mute)
                            }
                            Text(session.name)
                                .font(.system(size: 13))
                                .foregroundColor(Theme.mute)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }
                }

                Button(action: goToCount) {
                    HStack {
                        Image(systemName: "camera.viewfinder")
                        Text(store.activeSession?.isFinished == false && (store.activeSession?.total ?? 0) > 0
                             ? "كمّل الجرد" : "ابدأ الجرد المباشر")
                            .font(.system(size: 17, weight: .bold))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 16)
                    .background(Theme.gold)
                    .foregroundColor(Color.black.opacity(0.85))
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                }

                Button {
                    _ = store.newSession()
                    goToCount()
                } label: {
                    Text("جرد جديد من الصفر")
                        .font(.system(size: 15, weight: .semibold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(Theme.surface)
                        .foregroundColor(Theme.ink)
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Theme.line, lineWidth: 1))
                }

                modelCard

                Card {
                    VStack(alignment: .leading, spacing: 10) {
                        Label("إزاي تجرد صح", systemImage: "list.number")
                            .font(.system(size: 15, weight: .bold))
                            .foregroundColor(Theme.ink)
                        stepRow(1, "امشِ ببطء على الرف من أوله، ووقّف ثانية على الأماكن الزحمة.")
                        stepRow(2, "المربع الدهبي برقم يعني القطعة اتثبتت في مكانها واتحفظت. الأصفر لسه بيأكد.")
                        stepRow(3, "مربع غلط؟ دوس عليه يتشال. قطعة فاتت؟ دوس عليها تتضاف.")
                        stepRow(4, "خلّصت؟ دوس «إنهاء وحفظ» وهتلاقي العدد في السجل جاهز للمشاركة.")
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }

                Text("بصراحة: مفيش عدّ تلقائي مضمون 100% في الزحمة الشديدة، عشان كده القطعة المشكوك فيها ما بتتحسبش غير لما تثبت، والتصحيح باللمس ومراجعة القائمة جزء أساسي من العدد النهائي. كل حاجة بتشتغل على جهازك من غير رفع أي صورة.")
                    .font(.system(size: 13))
                    .foregroundColor(Theme.mute)
                    .lineSpacing(4)

                Text("dev abdo")
                    .font(.system(size: 12, weight: .medium))
                    .tracking(2)
                    .foregroundColor(Theme.mute.opacity(0.7))
                    .frame(maxWidth: .infinity)
                    .padding(.top, 6)
            }
            .padding(20)
        }
        .background(Theme.bg.ignoresSafeArea())
    }

    private func stepRow(_ n: Int, _ text: String) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Text("\(n)")
                .font(.system(size: 13, weight: .bold, design: .rounded))
                .foregroundColor(Color.black.opacity(0.85))
                .frame(width: 24, height: 24)
                .background(Theme.gold)
                .clipShape(Circle())
            Text(text)
                .font(.system(size: 14))
                .foregroundColor(Theme.mute)
                .lineSpacing(3)
        }
    }

    @ViewBuilder
    private var modelCard: some View {
        switch ar.modelState {
        case .ready:
            Card {
                Label("الموديل جاهز وبيشتغل على الجهاز من غير نت", systemImage: "checkmark.circle.fill")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundColor(Theme.green)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        case .downloading(let fraction):
            Card {
                VStack(alignment: .leading, spacing: 8) {
                    Text("بينزّل موديل منتجات الأرفف (مرة واحدة بس، حوالي 11 ميجا)…")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundColor(Theme.ink)
                    ProgressView(value: max(0.02, fraction))
                        .tint(Theme.gold)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        case .failed(let message):
            Card {
                VStack(alignment: .leading, spacing: 8) {
                    Label("الموديل ما نزلش", systemImage: "exclamationmark.triangle.fill")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundColor(Theme.amber)
                    Text(message)
                        .font(.system(size: 13))
                        .foregroundColor(Theme.mute)
                    Button("حاول تاني") { ar.prepareModel() }
                        .font(.system(size: 14, weight: .bold))
                        .foregroundColor(Theme.gold)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        case .idle:
            EmptyView()
        }
    }
}

// MARK: - AR camera view

struct ARCameraView: UIViewRepresentable {
    @EnvironmentObject var ar: ARManager
    @EnvironmentObject var store: Store

    func makeUIView(context: Context) -> ARSCNView {
        let view = ARSCNView(frame: .zero)
        view.automaticallyUpdatesLighting = false
        view.antialiasingMode = .multisampling4X
        ar.attach(sceneView: view, store: store)
        return view
    }

    func updateUIView(_ uiView: ARSCNView, context: Context) {}
}

struct CountView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var ar: ARManager
    @State private var showItems = false
    @State private var showFinishConfirm = false

    var body: some View {
        GeometryReader { geo in
            ZStack {
                ARCameraView()
                    .ignoresSafeArea()
                    .onAppear { ar.setViewportSize(geo.size) }
                    .onChange(of: geo.size) { ar.setViewportSize($0) }

                // Projected boxes, glued to world anchors.
                ForEach(ar.boxes) { box in
                    RoundedRectangle(cornerRadius: 7)
                        .stroke(box.counted ? Theme.goldBright : Theme.amber,
                                style: StrokeStyle(lineWidth: box.counted ? 2 : 1.6,
                                                   dash: box.counted ? [] : [5, 4]))
                        .background(
                            RoundedRectangle(cornerRadius: 7)
                                .fill((box.counted ? Theme.gold : Theme.amber).opacity(0.07))
                        )
                        .frame(width: max(6, box.rect.width), height: max(6, box.rect.height))
                        .position(x: box.rect.midX, y: box.rect.midY)
                        .allowsHitTesting(false)
                }

                ForEach(ar.boxes) { box in
                    if let number = box.number, box.rect.width > 26 {
                        Text("\(number)")
                            .font(.system(size: 11, weight: .bold, design: .rounded))
                            .foregroundColor(Color.black.opacity(0.85))
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(Theme.goldBright)
                            .clipShape(Capsule())
                            .position(x: box.rect.minX + 14, y: box.rect.minY - 2)
                            .allowsHitTesting(false)
                    }
                }

                // Tap layer for correction.
                Color.clear
                    .contentShape(Rectangle())
                    .onTapGesture { location in
                        ar.handleTap(at: location)
                    }

                VStack(spacing: 10) {
                    HStack(alignment: .top) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("\(ar.count)")
                                .font(.system(size: 34, weight: .bold, design: .rounded))
                                .foregroundColor(Theme.goldBright)
                            Text("اتعدّت واتحفظت")
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundColor(Theme.ink.opacity(0.85))
                        }
                        .padding(.horizontal, 14)
                        .padding(.vertical, 10)
                        .background(Color.black.opacity(0.55))
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Theme.line, lineWidth: 1))

                        Spacer()

                        VStack(alignment: .trailing, spacing: 6) {
                            Label(ar.trackingOK ? "التتبّع ثابت" : "بيثبّت التتبّع",
                                  systemImage: ar.trackingOK ? "scope" : "scope")
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundColor(ar.trackingOK ? Theme.green : Theme.amber)
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .background(Color.black.opacity(0.55))
                                .clipShape(Capsule())
                            Text("في الكادر: \(ar.inFrameCount)")
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundColor(Theme.ink.opacity(0.9))
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .background(Color.black.opacity(0.55))
                                .clipShape(Capsule())
                        }
                    }

                    Spacer()

                    Text(ar.statusText)
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundColor(Theme.ink)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 9)
                        .background(Color.black.opacity(0.6))
                        .clipShape(Capsule())
                        .overlay(Capsule().stroke(Theme.line, lineWidth: 1))

                    if ar.zoomRange.upperBound > ar.zoomRange.lowerBound {
                        HStack(spacing: 10) {
                            Image(systemName: "minus.magnifyingglass")
                                .foregroundColor(Theme.mute)
                            Slider(value: Binding(get: { ar.zoom },
                                                  set: { ar.setZoom($0) }),
                                   in: ar.zoomRange)
                                .tint(Theme.gold)
                            Text(String(format: "%.1f×", ar.zoom))
                                .font(.system(size: 13, weight: .bold, design: .rounded))
                                .foregroundColor(Theme.ink)
                                .frame(width: 42)
                        }
                        .padding(.horizontal, 14)
                        .padding(.vertical, 8)
                        .background(Color.black.opacity(0.55))
                        .clipShape(Capsule())
                    }

                    HStack(spacing: 10) {
                        controlButton(icon: ar.torchOn ? "bolt.fill" : "bolt",
                                      title: "فلاش",
                                      active: ar.torchOn) {
                            ar.setTorch(!ar.torchOn)
                        }
                        controlButton(icon: "arrow.uturn.backward",
                                      title: "تراجع",
                                      active: false) {
                            ar.undo()
                        }
                        .opacity(ar.canUndo ? 1 : 0.45)

                        Button {
                            showItems = true
                        } label: {
                            VStack(spacing: 3) {
                                Image(systemName: "square.grid.2x2.fill")
                                Text("القطع (\(ar.count))")
                                    .font(.system(size: 12, weight: .bold))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 11)
                            .background(Color.black.opacity(0.6))
                            .foregroundColor(Theme.ink)
                            .clipShape(RoundedRectangle(cornerRadius: 15))
                            .overlay(RoundedRectangle(cornerRadius: 15).stroke(Theme.line, lineWidth: 1))
                        }

                        Button {
                            showFinishConfirm = true
                        } label: {
                            VStack(spacing: 3) {
                                Image(systemName: "checkmark")
                                Text("إنهاء وحفظ")
                                    .font(.system(size: 12, weight: .bold))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 11)
                            .background(Theme.green)
                            .foregroundColor(Color.black.opacity(0.85))
                            .clipShape(RoundedRectangle(cornerRadius: 15))
                        }
                    }
                }
                .padding(.horizontal, 14)
                .padding(.top, 10)
                .padding(.bottom, 12)
            }
        }
        .background(Color.black.ignoresSafeArea())
        .sheet(isPresented: $showItems) {
            ItemsSheet()
                .environmentObject(store)
                .environmentObject(ar)
                .environment(\.layoutDirection, .rightToLeft)
                .preferredColorScheme(.dark)
        }
        .confirmationDialog("إنهاء الجرد وحفظ العدد النهائي؟",
                            isPresented: $showFinishConfirm,
                            titleVisibility: .visible) {
            Button("إنهاء وحفظ \(ar.count) قطعة") {
                ar.pause()
                store.finishActive()
            }
            Button("لسه شغال", role: .cancel) {}
        }
    }

    private func controlButton(icon: String, title: String, active: Bool,
                               action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 3) {
                Image(systemName: icon)
                Text(title)
                    .font(.system(size: 12, weight: .bold))
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 11)
            .background(active ? Theme.gold : Color.black.opacity(0.6))
            .foregroundColor(active ? Color.black.opacity(0.85) : Theme.ink)
            .clipShape(RoundedRectangle(cornerRadius: 15))
            .overlay(RoundedRectangle(cornerRadius: 15).stroke(Theme.line, lineWidth: 1))
        }
    }
}

// MARK: - Counted items sheet

struct ItemsSheet: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var ar: ARManager
    @Environment(\.dismiss) var dismiss

    var body: some View {
        NavigationStack {
            Group {
                if let session = store.activeSession, !session.items.isEmpty {
                    ScrollView {
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: 96), spacing: 12)],
                                  spacing: 12) {
                            ForEach(session.items.sorted(by: { $0.number < $1.number })) { item in
                                VStack(spacing: 6) {
                                    ZStack(alignment: .topLeading) {
                                        if let image = store.thumbnail(for: item) {
                                            Image(uiImage: image)
                                                .resizable()
                                                .scaledToFill()
                                                .frame(height: 96)
                                                .clipped()
                                        } else {
                                            Theme.surface2.frame(height: 96)
                                                .overlay(Image(systemName: "cube.box")
                                                    .foregroundColor(Theme.mute))
                                        }
                                        Text("\(item.number)")
                                            .font(.system(size: 12, weight: .bold, design: .rounded))
                                            .foregroundColor(Color.black.opacity(0.85))
                                            .padding(.horizontal, 7)
                                            .padding(.vertical, 2)
                                            .background(Theme.goldBright)
                                            .clipShape(Capsule())
                                            .padding(6)
                                    }
                                    .clipShape(RoundedRectangle(cornerRadius: 12))
                                    Button(role: .destructive) {
                                        ar.removeItem(id: item.id)
                                    } label: {
                                        Label("شيلها", systemImage: "trash")
                                            .font(.system(size: 12, weight: .semibold))
                                    }
                                }
                            }
                        }
                        .padding(16)
                    }
                } else {
                    VStack(spacing: 10) {
                        Image(systemName: "cube.box")
                            .font(.system(size: 40))
                            .foregroundColor(Theme.mute)
                        Text("لسه مفيش قطع اتعدّت")
                            .foregroundColor(Theme.mute)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
            .background(Theme.bg.ignoresSafeArea())
            .navigationTitle("القطع المعدودة (\(store.activeSession?.total ?? 0))")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("تمام") { dismiss() }
                        .foregroundColor(Theme.gold)
                }
            }
        }
    }
}

// MARK: - History

struct HistoryView: View {
    @EnvironmentObject var store: Store
    @State private var shareItems: [Any] = []
    @State private var showShare = false
    @State private var renameTarget: InventorySession?
    @State private var renameText = ""

    var body: some View {
        NavigationStack {
            Group {
                if store.sessions.isEmpty {
                    VStack(spacing: 10) {
                        Image(systemName: "clock.arrow.circlepath")
                            .font(.system(size: 40))
                            .foregroundColor(Theme.mute)
                        Text("لسه مفيش جرد محفوظ")
                            .foregroundColor(Theme.mute)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    List {
                        ForEach(store.sessions) { session in
                            VStack(alignment: .leading, spacing: 6) {
                                HStack {
                                    Text(session.name)
                                        .font(.system(size: 16, weight: .bold))
                                        .foregroundColor(Theme.ink)
                                    Spacer()
                                    Text("\(session.total)")
                                        .font(.system(size: 22, weight: .bold, design: .rounded))
                                        .foregroundColor(Theme.goldBright)
                                    Text("قطعة")
                                        .font(.system(size: 12))
                                        .foregroundColor(Theme.mute)
                                }
                                Text(session.isFinished ? "منتهي ومحفوظ" : "لسه شغال")
                                    .font(.system(size: 12, weight: .semibold))
                                    .foregroundColor(session.isFinished ? Theme.green : Theme.amber)
                                HStack(spacing: 14) {
                                    Button {
                                        shareItems = [store.exportText(for: session)]
                                        showShare = true
                                    } label: {
                                        Label("مشاركة", systemImage: "square.and.arrow.up")
                                    }
                                    if let csv = store.exportCSV(for: session) {
                                        Button {
                                            shareItems = [csv]
                                            showShare = true
                                        } label: {
                                            Label("CSV", systemImage: "tablecells")
                                        }
                                    }
                                    Button {
                                        renameTarget = session
                                        renameText = session.name
                                    } label: {
                                        Label("تسمية", systemImage: "pencil")
                                    }
                                }
                                .font(.system(size: 13, weight: .semibold))
                                .foregroundColor(Theme.gold)
                            }
                            .padding(.vertical, 6)
                            .listRowBackground(Theme.surface)
                        }
                        .onDelete { offsets in
                            for index in offsets {
                                store.deleteSession(store.sessions[index])
                            }
                        }
                    }
                    .listStyle(.insetGrouped)
                    .scrollContentBackground(.hidden)
                }
            }
            .background(Theme.bg.ignoresSafeArea())
            .navigationTitle("السجل")
            .sheet(isPresented: $showShare) {
                ShareSheet(items: shareItems)
            }
            .alert("تسمية الجرد", isPresented: Binding(
                get: { renameTarget != nil },
                set: { if !$0 { renameTarget = nil } }
            )) {
                TextField("الاسم", text: $renameText)
                Button("حفظ") {
                    if let target = renameTarget {
                        store.renameSession(target, to: renameText)
                    }
                    renameTarget = nil
                }
                Button("إلغاء", role: .cancel) { renameTarget = nil }
            }
        }
    }
}

struct ShareSheet: UIViewControllerRepresentable {
    var items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }
    func updateUIViewController(_ uiViewController: UIActivityViewController, context: Context) {}
}

// MARK: - Settings

struct SettingsView: View {
    @EnvironmentObject var store: Store
    @EnvironmentObject var ar: ARManager

    var body: some View {
        NavigationStack {
            Form {
                Section("أثناء الجرد") {
                    Toggle("إرشاد صوتي بالعربي", isOn: binding(\.voiceGuidance))
                    Toggle("اهتزاز مع كل قطعة", isOn: binding(\.haptics))
                    Toggle("فلاش تلقائي عند البدء", isOn: binding(\.autoFlash))
                    Toggle("الشاشة ما تنامش أثناء الجرد", isOn: binding(\.wakeLock))
                }
                Section("الموديل") {
                    HStack {
                        Text("موديل منتجات الأرفف SKU-110K")
                        Spacer()
                        switch ar.modelState {
                        case .ready:
                            Text("جاهز").foregroundColor(Theme.green)
                        case .downloading(let f):
                            Text("بينزّل \(Int(f * 100))٪").foregroundColor(Theme.amber)
                        case .failed:
                            Button("حاول تاني") { ar.prepareModel() }
                                .foregroundColor(Theme.gold)
                        case .idle:
                            Text("—").foregroundColor(Theme.mute)
                        }
                    }
                    Text("بيشتغل على الجهاز نفسه، من غير مفتاح API ومن غير رفع أي صورة.")
                        .font(.system(size: 13))
                        .foregroundColor(Theme.mute)
                }
                Section("عن التطبيق") {
                    HStack {
                        Wordmark(compact: true)
                        Spacer()
                        Text("1.0.0")
                            .foregroundColor(Theme.mute)
                    }
                    Text("جرد مباشر بـ ARKit: كل قطعة مربوطة بمكانها الحقيقي على الرف فما بتتعدّش تاني. التصحيح باللمس ومراجعة القائمة جزء أساسي من العدد النهائي.")
                        .font(.system(size: 13))
                        .foregroundColor(Theme.mute)
                }
            }
            .scrollContentBackground(.hidden)
            .background(Theme.bg.ignoresSafeArea())
            .navigationTitle("الإعدادات")
            .tint(Theme.gold)
        }
    }

    private func binding(_ keyPath: WritableKeyPath<AppSettings, Bool>) -> Binding<Bool> {
        Binding(get: { store.settings[keyPath: keyPath] },
                set: { store.settings[keyPath: keyPath] = $0; store.saveSettings() })
    }
}
