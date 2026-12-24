import SwiftUI
import UIKit
import LocalAuthentication

// MARK: - Logo mark (approved app icon: cream L, cherry stamp star, amber line)
struct LogoMark: View {
    var size: CGFloat = 56
    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: size * 0.24, style: .continuous)
                .fill(LinearGradient(colors: [Color(hex: "#241A12"), Theme.ink],
                                     startPoint: .topLeading, endPoint: .bottomTrailing))
                .overlay(
                    RoundedRectangle(cornerRadius: size * 0.24, style: .continuous)
                        .stroke(Theme.amber.opacity(0.55), lineWidth: max(1, size * 0.012))
                )
            Path { p in
                p.move(to: CGPoint(x: size * 0.36, y: size * 0.27))
                p.addLine(to: CGPoint(x: size * 0.36, y: size * 0.68))
                p.addLine(to: CGPoint(x: size * 0.63, y: size * 0.68))
            }
            .stroke(Theme.paper, style: StrokeStyle(lineWidth: size * 0.135, lineCap: .round, lineJoin: .round))
            Capsule().fill(Theme.amber)
                .frame(width: size * 0.38, height: size * 0.035)
                .offset(x: size * 0.02, y: size * 0.30)
            ZStack {
                Circle().fill(Theme.cherry)
                Circle().stroke(Theme.paper, lineWidth: size * 0.022)
                Image(systemName: "star.fill")
                    .font(.system(size: size * 0.17, weight: .bold))
                    .foregroundColor(Theme.paper)
            }
            .frame(width: size * 0.34, height: size * 0.34)
            .offset(x: size * 0.24, y: -size * 0.24)
            Image(systemName: "sparkle")
                .font(.system(size: size * 0.10, weight: .bold))
                .foregroundColor(Theme.amber)
                .offset(x: -size * 0.32, y: -size * 0.30)
        }
        .frame(width: size, height: size)
        .shadow(color: Theme.ink.opacity(0.25), radius: size * 0.08, y: size * 0.04)
    }
}

struct CardPreview: View {
    let shop: String
    let reward: String
    let stamps: Int
    let preset: Preset
    var body: some View {
        ZStack(alignment: .topTrailing) {
            LinearGradient(colors: [preset.color1, preset.color2],
                           startPoint: .topTrailing, endPoint: .bottomLeading)
            LinearGradient(colors: [.white.opacity(0.28), .clear, .black.opacity(0.18)],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    LogoMark(size: 34)
                    VStack(alignment: .leading, spacing: 0) {
                        Text("Loly Card").font(.headline).foregroundColor(.white)
                        Text("اختم واكسب").font(.caption).foregroundColor(.white.opacity(0.85))
                    }
                    Spacer()
                }
                Text(shop.isEmpty ? "محلّك هنا" : shop)
                    .font(.title2.bold()).foregroundColor(.white)
                Text("🎁 \(reward.isEmpty ? "المكافأة" : reward) · بعد \(stamps) أختام")
                    .font(.subheadline).foregroundColor(.white.opacity(0.92))
                HStack(spacing: 8) {
                    ForEach(0..<stamps, id: \.self) { i in
                        ZStack {
                            Circle().fill(i < 2 ? Color.white : Color.white.opacity(0.25))
                            if i < 2 {
                                Image(systemName: "star.fill")
                                    .font(.caption).foregroundColor(preset.color1)
                            }
                        }
                        .frame(width: 30, height: 30)
                    }
                }
                GeometryReader { geo in
                    ZStack(alignment: .leading) {
                        Capsule().fill(Color.white.opacity(0.25))
                        Capsule().fill(Color.white)
                            .frame(width: geo.size.width * min(1, 2.0 / Double(max(stamps, 1))))
                    }
                }
                .frame(height: 6)
                .environment(\.layoutDirection, .leftToRight)
            }
            .padding(18)
        }
        .frame(height: 190)
        .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
        .shadow(color: preset.color1.opacity(0.35), radius: 16, y: 8)
    }
}

// MARK: - Root: intro video, then owner key gate, then tabs
struct RootView: View {
    @EnvironmentObject var store: OwnerStore
    @State private var showIntro = true
    var body: some View {
        ZStack {
            Group {
                if store.unlocked {
                    MainTabs()
                } else {
                    GateView()
                }
            }
            .background(Theme.cream.ignoresSafeArea())

            if showIntro {
                IntroView {
                    withAnimation(.easeInOut(duration: 0.45)) { showIntro = false }
                }
                .transition(.opacity)
                .zIndex(1)
            }
        }
    }
}

struct GateView: View {
    @EnvironmentObject var store: OwnerStore
    @State private var key = ""
    @State private var key2 = ""
    @State private var error = ""

    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(hex: "#171009"), Color(hex: "#2A1408"), Color(hex: "#3D0E18")],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
                .ignoresSafeArea()
            Circle().fill(Theme.cherry.opacity(0.35))
                .frame(width: 320, height: 320).blur(radius: 90)
                .offset(x: -140, y: -320)
            Circle().fill(Theme.amber.opacity(0.30))
                .frame(width: 300, height: 300).blur(radius: 90)
                .offset(x: 150, y: -260)
            ScrollView {
            VStack(spacing: 18) {
                Spacer(minLength: 40)
                LogoMark(size: 96)
                Text("Loly Card").font(.largeTitle.bold()).foregroundColor(Theme.paper)
                Text("لوحة تحكم المالك")
                    .font(.headline).foregroundColor(Theme.amber)
                Text(store.hasOwnerKey
                     ? "اكتب مفتاح المالك عشان تفتح اللوحة وتتحكم في حسابات المحلات والموقع."
                     : "أول مرة: اختار مفتاح مالك خاص بيك (٨ حروف على الأقل). المفتاح بيتحفظ مشفّر على تليفونك بس، ومفيش استرجاع لو ضاع.")
                    .multilineTextAlignment(.center)
                    .foregroundColor(Theme.paper.opacity(0.78))
                    .padding(.horizontal, 8)

                VStack(spacing: 12) {
                    SecureField("مفتاح المالك", text: $key)
                        .textFieldStyle(.roundedBorder)
                    if !store.hasOwnerKey {
                        SecureField("اكتبه تاني", text: $key2)
                            .textFieldStyle(.roundedBorder)
                    }
                    if !error.isEmpty {
                        Text(error).font(.footnote).foregroundColor(Theme.cherry)
                    }
                    Button(store.hasOwnerKey ? "افتح اللوحة" : "اعمل مفتاح المالك وافتح اللوحة") {
                        submit()
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(Theme.cherryDark)
                    .frame(maxWidth: .infinity)

                    if store.hasOwnerKey {
                        Button {
                            unlockWithBiometrics()
                        } label: {
                            Label("افتح ببصمة الوجه / الإصبع", systemImage: "faceid")
                        }
                        .buttonStyle(.bordered)
                    }
                }
                .padding(18)
                .background(Theme.paper.opacity(0.96))
                .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 24).stroke(Theme.amber.opacity(0.45)))
                .shadow(color: .black.opacity(0.35), radius: 24, y: 12)
                Text("اختم · اكسب · ارجع تاني")
                    .font(.footnote.bold()).foregroundColor(Theme.paper.opacity(0.65))
            }
            .padding(20)
            }
        }
    }

    private func submit() {
        if store.hasOwnerKey {
            if !store.checkOwnerKey(key) { error = "مفتاح المالك غلط." }
        } else {
            guard key.count >= 8 else { error = "المفتاح لازم ٨ حروف على الأقل."; return }
            guard key == key2 else { error = "المفتاحين مش زي بعض."; return }
            store.setOwnerKey(key)
        }
    }

    private func unlockWithBiometrics() {
        let ctx = LAContext()
        var err: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err) else {
            error = "البصمة مش مفعّلة على الجهاز، اكتب المفتاح."
            return
        }
        ctx.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics,
                           localizedReason: "فتح لوحة تحكم Loly Card") { ok, _ in
            DispatchQueue.main.async {
                if ok { store.unlocked = true }
                else { error = "البصمة ما اتعرفتش، اكتب المفتاح." }
            }
        }
    }
}

struct MainTabs: View {
    var body: some View {
        TabView {
            AccountsView()
                .tabItem { Label("الحسابات", systemImage: "person.2.fill") }
            CreateAccountView()
                .tabItem { Label("حساب جديد", systemImage: "plus.circle.fill") }
            SiteControlView()
                .tabItem { Label("التحكم في الموقع", systemImage: "slider.horizontal.3") }
            SettingsView()
                .tabItem { Label("الإعدادات", systemImage: "gearshape.fill") }
        }
        .tint(Theme.cherryDark)
    }
}

// MARK: - Accounts list + detail
struct AccountsView: View {
    @EnvironmentObject var store: OwnerStore
    @State private var search = ""

    var filtered: [ShopAccount] {
        search.isEmpty ? store.accounts
            : store.accounts.filter { $0.shop.contains(search) || $0.username.contains(search.lowercased()) }
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    HStack(spacing: 14) {
                        LogoMark(size: 58)
                        VStack(alignment: .leading, spacing: 3) {
                            Text("Loly Card").font(.title3.bold()).foregroundColor(Theme.paper)
                            Text("حسابات المحلات من تليفونك انت بس")
                                .font(.caption).foregroundColor(Theme.paper.opacity(0.8))
                        }
                        Spacer()
                        Image(systemName: "star.fill").foregroundColor(Theme.amber)
                    }
                    .padding(18)
                    .background(LinearGradient(colors: [Color(hex: "#241A12"), Theme.cherryDark],
                                               startPoint: .topLeading, endPoint: .bottomTrailing))
                    .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
                }
                Section {
                    HStack(spacing: 12) {
                        StatBox(title: "حساب محل", value: "\(store.accounts.count)")
                        StatBox(title: "شغال", value: "\(store.accounts.filter { $0.active }.count)")
                        StatBox(title: "موقوف", value: "\(store.accounts.filter { !$0.active }.count)")
                    }
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
                }
                if filtered.isEmpty {
                    Section {
                        VStack(spacing: 8) {
                            LogoMark(size: 52)
                            Text("لسه مفيش حسابات").font(.headline)
                            Text("من تبويب «حساب جديد» اطلع أول حساب محل بيوزر وباسورد ولينك تفعيل.")
                                .font(.footnote).foregroundColor(Theme.muted)
                                .multilineTextAlignment(.center)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                    }
                }
                ForEach(filtered) { account in
                    NavigationLink {
                        AccountDetailView(username: account.username)
                    } label: {
                        HStack(spacing: 12) {
                            ZStack {
                                RoundedRectangle(cornerRadius: 12)
                                    .fill(LinearGradient(colors: [account.preset.color1, account.preset.color2],
                                                         startPoint: .top, endPoint: .bottom))
                                    .frame(width: 48, height: 48)
                                Image(systemName: "star.fill").foregroundColor(.white)
                            }
                            VStack(alignment: .leading, spacing: 2) {
                                Text(account.shop).font(.headline)
                                Text(account.username)
                                    .font(.caption.monospaced()).foregroundColor(Theme.muted)
                                    .environment(\.layoutDirection, .leftToRight)
                                Text("\(account.stampsNeeded) أختام = \(account.reward)")
                                    .font(.caption).foregroundColor(Theme.muted)
                                Text("الباقة \(account.plan.displayName)")
                                    .font(.caption.bold()).foregroundColor(Theme.cherryDark)
                            }
                            Spacer()
                            Text(account.active ? "شغال" : "موقوف")
                                .font(.caption.bold())
                                .padding(.horizontal, 10).padding(.vertical, 4)
                                .background((account.active ? Theme.green : Theme.cherry).opacity(0.15))
                                .foregroundColor(account.active ? Theme.green : Theme.cherry)
                                .clipShape(Capsule())
                        }
                    }
                }
            }
            .searchable(text: $search, prompt: "دوّر باسم المحل أو اليوزر")
            .navigationTitle("حسابات المحلات")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button { store.lock() } label: { Label("اقفل", systemImage: "lock.fill") }
                }
            }
        }
    }
}

struct StatBox: View {
    let title: String
    let value: String
    var body: some View {
        VStack(spacing: 2) {
            Text(value).font(.title2.bold()).foregroundColor(Theme.ink)
            Text(title).font(.caption).foregroundColor(Theme.muted)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 14)
        .background(Theme.paper)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Theme.line))
    }
}

struct AccountDetailView: View {
    @EnvironmentObject var store: OwnerStore
    @Environment(\.dismiss) var dismiss
    let username: String
    @State private var showDelete = false
    @State private var newPasswordShown: String? = nil
    @State private var copied = ""

    var account: ShopAccount? { store.accounts.first { $0.username == username } }

    var body: some View {
        Group {
            if let account {
                Form {
                    Section {
                        CardPreview(shop: account.shop, reward: account.reward,
                                    stamps: account.stampsNeeded, preset: account.preset)
                            .listRowInsets(EdgeInsets())
                            .listRowBackground(Color.clear)
                    }
                    Section("بيانات الحساب") {
                        LabeledContent("المحل", value: account.shop)
                        LabeledContent("النوع", value: account.type)
                        LabeledContent("اليوزر") {
                            Text(account.username).font(.body.monospaced())
                                .environment(\.layoutDirection, .leftToRight)
                        }
                        LabeledContent("المكافأة", value: account.reward)
                        LabeledContent("الأختام", value: "\(account.stampsNeeded)")
                        LabeledContent("الباقة", value: account.plan.displayName)
                        Text(account.plan.limitsSummary)
                            .font(.footnote).foregroundColor(Theme.muted)
                        LabeledContent("الحالة", value: account.active ? "شغال ✓" : "موقوف")
                        if !account.note.isEmpty { LabeledContent("ملحوظة", value: account.note) }
                        if !account.lastSync.isEmpty {
                            Text(account.lastSync).font(.footnote).foregroundColor(Theme.muted)
                        }
                    }
                    Section("ابعت للعميل") {
                        Button {
                            copy(Activation.link(siteURL: store.siteURL, account: account), label: "لينك التفعيل")
                        } label: { Label("انسخ لينك التفعيل", systemImage: "link") }
                        if let pw = newPasswordShown {
                            Text("الباسورد الجديد: \(pw)")
                                .font(.body.monospaced().bold())
                                .environment(\.layoutDirection, .leftToRight)
                            ShareLink(item: Activation.message(siteURL: store.siteURL, account: account, password: pw)) {
                                Label("ابعت الرسالة كاملة (لينك + يوزر + باسورد)", systemImage: "paperplane.fill")
                            }
                            Button {
                                copy(Activation.message(siteURL: store.siteURL, account: account, password: pw), label: "الرسالة")
                            } label: { Label("انسخ الرسالة كاملة", systemImage: "doc.on.doc") }
                        } else {
                            Text("الباسورد الحالي مش بيظهر لأنه محفوظ مشفّر. لو العميل نسيه، اعمل باسورد جديد من تحت وهيطلع لك مع لينك تفعيل جديد تبعتهوله.")
                                .font(.footnote).foregroundColor(Theme.muted)
                        }
                        if !copied.isEmpty {
                            Text("اتنسخ \(copied) ✓").font(.footnote).foregroundColor(Theme.green)
                        }
                    }
                    Section("تحكم") {
                        NavigationLink {
                            EditAccountView(username: account.username)
                        } label: { Label("عدّل بيانات المحل والكارت", systemImage: "pencil") }
                        Button {
                            newPasswordShown = store.resetPassword(account)
                        } label: { Label("باسورد جديد + لينك تفعيل جديد", systemImage: "key.fill") }
                        Button {
                            store.setActive(account, active: !account.active)
                        } label: {
                            Label(account.active ? "إيقاف الحساب" : "تشغيل الحساب",
                                  systemImage: account.active ? "pause.circle" : "play.circle")
                        }
                        Button(role: .destructive) { showDelete = true } label: {
                            Label("حذف الحساب نهائيًا", systemImage: "trash")
                        }
                    }
                    Section {
                        Text("بصراحة: نسخة الموقع الحالية بياناتها على جهاز العميل، ولينك التفعيل هو اللي بينقل الحساب لتليفونه. الإيقاف والحذف من هنا بيأثروا على نسختك، وبيوصلوا لكل الأجهزة فورًا لما السيرفر يتنشر على استضافة دائمة ويتربط من الإعدادات.")
                            .font(.footnote).foregroundColor(Theme.muted)
                    }
                }
                .navigationTitle(account.shop)
                .confirmationDialog("حذف حساب \(account.shop)؟", isPresented: $showDelete, titleVisibility: .visible) {
                    Button("أيوه، احذف نهائيًا", role: .destructive) {
                        store.deleteAccount(account)
                        dismiss()
                    }
                    Button("لأ، خليه", role: .cancel) {}
                }
            } else {
                Text("الحساب ده اتحذف.").foregroundColor(Theme.muted)
            }
        }
    }

    private func copy(_ text: String, label: String) {
        UIPasteboard.general.string = text
        copied = label
    }
}

struct EditAccountView: View {
    @EnvironmentObject var store: OwnerStore
    @Environment(\.dismiss) var dismiss
    let username: String
    @State private var shop = ""
    @State private var type = "محل عادي"
    @State private var reward = ""
    @State private var stamps = 5
    @State private var presetIndex = 0
    @State private var note = ""
    @State private var plan: ShopPlan = .starter
    @State private var loaded = false

    var body: some View {
        Form {
            Section("بيانات المحل") {
                TextField("اسم المحل", text: $shop)
                Picker("نوع المحل", selection: $type) {
                    ForEach(shopTypes, id: \.self) { Text($0) }
                }
                TextField("المكافأة", text: $reward)
                Stepper("عدد الأختام: \(stamps)", value: $stamps, in: 2...12)
                TextField("ملحوظة خاصة بيك (مش بتظهر للعميل)", text: $note)
            }
            Section("الباقة") {
                PlanPicker(selection: $plan)
            }
            Section("لون الكارت") {
                PresetPicker(selection: $presetIndex)
                CardPreview(shop: shop, reward: reward, stamps: stamps,
                            preset: lolyPresets[min(presetIndex, lolyPresets.count - 1)])
                    .listRowInsets(EdgeInsets())
                    .listRowBackground(Color.clear)
            }
            Section {
                Button("احفظ التعديلات") { save() }
                    .frame(maxWidth: .infinity)
                Text("بعد الحفظ ابعت للعميل لينك تفعيل جديد من صفحة الحساب عشان التعديل يوصل لتليفونه.")
                    .font(.footnote).foregroundColor(Theme.muted)
            }
        }
        .navigationTitle("تعديل الحساب")
        .onAppear {
            guard !loaded, let a = store.accounts.first(where: { $0.username == username }) else { return }
            shop = a.shop; type = a.type; reward = a.reward
            stamps = a.stampsNeeded; presetIndex = a.presetIndex; note = a.note
            plan = a.plan
            loaded = true
        }
    }

    private func save() {
        guard var a = store.accounts.first(where: { $0.username == username }) else { return }
        a.shop = shop; a.type = type; a.reward = reward
        a.stampsNeeded = stamps; a.presetIndex = presetIndex; a.note = note
        a.plan = plan
        store.updateAccount(a)
        dismiss()
    }
}

struct PlanPicker: View {
    @Binding var selection: ShopPlan
    var body: some View {
        Picker("الباقة", selection: $selection) {
            ForEach(ShopPlan.allCases) { plan in
                Text(plan.displayName).tag(plan)
            }
        }
        Text(selection.limitsSummary)
            .font(.footnote).foregroundColor(Theme.muted)
    }
}

struct PresetPicker: View {
    @Binding var selection: Int
    var body: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 64), spacing: 10)], spacing: 10) {
            ForEach(Array(lolyPresets.enumerated()), id: \.offset) { index, preset in
                Button { selection = index } label: {
                    VStack(spacing: 4) {
                        Circle()
                            .fill(LinearGradient(colors: [preset.color1, preset.color2],
                                                 startPoint: .top, endPoint: .bottom))
                            .frame(width: 40, height: 40)
                            .overlay(Circle().stroke(selection == index ? Theme.ink : Color.clear, lineWidth: 3))
                        Text(preset.name).font(.caption2).foregroundColor(Theme.ink)
                    }
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.vertical, 4)
    }
}

// MARK: - Create account
struct CreateAccountView: View {
    @EnvironmentObject var store: OwnerStore
    @State private var shop = ""
    @State private var type = "محل عادي"
    @State private var username = ""
    @State private var password = ""
    @State private var reward = ""
    @State private var stamps = 5
    @State private var presetIndex = 0
    @State private var note = ""
    @State private var plan: ShopPlan = .starter
    @State private var error = ""
    @State private var created: ShopAccount? = nil
    @State private var createdPassword = ""
    @State private var copied = false

    var body: some View {
        NavigationStack {
            Form {
                Section("المحل") {
                    TextField("اسم المحل", text: $shop)
                    Picker("نوع المحل", selection: $type) {
                        ForEach(shopTypes, id: \.self) { Text($0) }
                    }
                }
                Section("الحساب (انت اللي بتطلّعه)") {
                    TextField("اسم المستخدم بالإنجليزي", text: $username)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .environment(\.layoutDirection, .leftToRight)
                    HStack {
                        TextField("كلمة المرور", text: $password)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .environment(\.layoutDirection, .leftToRight)
                        Button("ولّد") { password = LolyCrypto.genPassword() }
                    }
                }
                Section("الباقة") {
                    PlanPicker(selection: $plan)
                }
                Section("الكارت") {
                    TextField("المكافأة", text: $reward)
                    Stepper("عدد الأختام: \(stamps)", value: $stamps, in: 2...12)
                    PresetPicker(selection: $presetIndex)
                    CardPreview(shop: shop, reward: reward, stamps: stamps,
                                preset: lolyPresets[min(presetIndex, lolyPresets.count - 1)])
                        .listRowInsets(EdgeInsets())
                        .listRowBackground(Color.clear)
                    TextField("ملحوظة خاصة بيك (اختياري)", text: $note)
                }
                if !error.isEmpty {
                    Section { Text(error).foregroundColor(Theme.cherry) }
                }
                Section {
                    Button {
                        create()
                    } label: {
                        Label("اعمل الحساب وطلّع لينك التفعيل", systemImage: "checkmark.seal.fill")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(Theme.cherryDark)
                    .listRowBackground(Color.clear)
                }
                if let created {
                    Section("اتعمل حساب \(created.shop) ✓") {
                        Text("ابعت للعميل الرسالة دي في رسالة خاصة. يفتح لينك التفعيل على تليفونه مرة واحدة، وبعدين يدخل باليوزر والباسورد.")
                            .font(.footnote).foregroundColor(Theme.muted)
                        Text(Activation.message(siteURL: store.siteURL, account: created, password: createdPassword))
                            .font(.footnote)
                            .textSelection(.enabled)
                        ShareLink(item: Activation.message(siteURL: store.siteURL, account: created, password: createdPassword)) {
                            Label("ابعت الرسالة (واتساب وغيره)", systemImage: "paperplane.fill")
                        }
                        Button {
                            UIPasteboard.general.string =
                                Activation.message(siteURL: store.siteURL, account: created, password: createdPassword)
                            copied = true
                        } label: {
                            Label(copied ? "اتنسخت ✓" : "انسخ الرسالة كاملة", systemImage: "doc.on.doc")
                        }
                    }
                }
            }
            .navigationTitle("حساب محل جديد")
            .onAppear {
                if password.isEmpty { password = LolyCrypto.genPassword() }
                if reward.isEmpty { reward = store.defaultReward }
                stamps = store.defaultStamps
            }
        }
    }

    private func create() {
        let user = username.trimmingCharacters(in: .whitespaces).lowercased()
        let pattern = "^[a-z0-9._-]{3,32}$"
        guard shop.trimmingCharacters(in: .whitespaces).count >= 2 else {
            error = "اكتب اسم المحل."; return
        }
        guard user.range(of: pattern, options: .regularExpression) != nil else {
            error = "اسم المستخدم لازم ٣ لـ ٣٢ حرف إنجليزي صغير أو أرقام أو . _ - من غير مسافات."; return
        }
        guard !store.usernameTaken(user) else {
            error = "اسم المستخدم ده موجود قبل كده، اختار غيره."; return
        }
        guard password.count >= 8 else {
            error = "كلمة المرور لازم ٨ حروف على الأقل."; return
        }
        guard !reward.trimmingCharacters(in: .whitespaces).isEmpty else {
            error = "اكتب المكافأة."; return
        }
        error = ""
        copied = false
        createdPassword = password
        created = store.createAccount(
            shop: shop.trimmingCharacters(in: .whitespaces), type: type,
            username: user, password: password,
            reward: reward.trimmingCharacters(in: .whitespaces),
            stamps: stamps, presetIndex: presetIndex, note: note, plan: plan)
        // Prepare the next account
        shop = ""; username = ""; note = ""
        password = LolyCrypto.genPassword()
    }
}

// MARK: - Site control
struct SiteControlView: View {
    @EnvironmentObject var store: OwnerStore
    @State private var serverTest = ""

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    HStack(spacing: 12) {
                        LogoMark(size: 48)
                        VStack(alignment: .leading, spacing: 2) {
                            Text("Loly Card").font(.headline)
                            Text(store.siteURL)
                                .font(.caption).foregroundColor(Theme.muted)
                                .environment(\.layoutDirection, .leftToRight)
                                .lineLimit(1)
                        }
                    }
                    if let url = URL(string: store.siteURL) {
                        Link(destination: url) {
                            Label("افتح الموقع", systemImage: "safari")
                        }
                    }
                    if let url = URL(string: store.siteURL + "/#/login") {
                        Link(destination: url) {
                            Label("صفحة تسجيل دخول المحلات", systemImage: "person.crop.circle")
                        }
                    }
                    if let url = URL(string: store.siteURL + "/#/owner") {
                        Link(destination: url) {
                            Label("لوحة مالك الويب", systemImage: "key.fill")
                        }
                    }
                    Button {
                        UIPasteboard.general.string = store.siteURL
                    } label: { Label("انسخ لينك الموقع", systemImage: "doc.on.doc") }
                } header: { Text("الموقع") }

                Section("إعدادات الحسابات الجديدة") {
                    TextField("المكافأة الافتراضية", text: $store.defaultReward)
                    Stepper("الأختام الافتراضية: \(store.defaultStamps)",
                            value: $store.defaultStamps, in: 2...12)
                    TextField("لينك الموقع", text: $store.siteURL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .environment(\.layoutDirection, .leftToRight)
                        .font(.footnote)
                }

                Section("التحكم المركزي (اختياري)") {
                    Text(store.serverConfigured
                         ? "السيرفر مربوط: إنشاء وإيقاف وحذف وتغيير باسورد بيوصلوا لكل الأجهزة فورًا."
                         : "لسه مش مربوط. دلوقتي الحسابات بتطلع من تليفونك وبتوصل للعميل بلينك التفعيل. لما تنشر السيرفر والبوت على استضافة دائمة، حط لينكه ومفتاح الإدارة في الإعدادات وهيبقى التحكم مركزي وفوري.")
                        .font(.footnote).foregroundColor(Theme.muted)
                    Button {
                        Task {
                            serverTest = "بجرّب الاتصال…"
                            serverTest = await store.testServer()
                                ? "السيرفر بيرد ✓" : "السيرفر مش بيرد، اتأكد من اللينك والاستضافة."
                        }
                    } label: { Label("اختبر اتصال السيرفر", systemImage: "antenna.radiowaves.left.and.right") }
                    .disabled(store.serverURL.isEmpty)
                    if !serverTest.isEmpty {
                        Text(serverTest).font(.footnote)
                    }
                }

                Section("أرقام سريعة") {
                    LabeledContent("إجمالي الحسابات", value: "\(store.accounts.count)")
                    LabeledContent("شغال", value: "\(store.accounts.filter { $0.active }.count)")
                    LabeledContent("موقوف", value: "\(store.accounts.filter { !$0.active }.count)")
                }
            }
            .navigationTitle("التحكم في الموقع")
        }
    }
}

// MARK: - Settings
struct SettingsView: View {
    @EnvironmentObject var store: OwnerStore
    @State private var newKey = ""
    @State private var newKey2 = ""
    @State private var adminKey = ""
    @State private var message = ""
    @State private var importText = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("السيرفر المركزي (اختياري)") {
                    TextField("لينك السيرفر https://…", text: $store.serverURL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .environment(\.layoutDirection, .leftToRight)
                    SecureField("مفتاح الإدارة ADMIN_KEY", text: $adminKey)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Button("احفظ مفتاح الإدارة في التليفون") {
                        Keychain.save(adminKey, key: "loly.adminKey")
                        adminKey = ""
                        message = "اتحفظ المفتاح في Keychain التليفون، مش في الكود ولا بيتبعت لحد."
                    }
                    .disabled(adminKey.isEmpty)
                    Text("المفتاح بيتحفظ في Keychain جهازك بس. متحطوش في شات ولا تبعته لحد.")
                        .font(.footnote).foregroundColor(Theme.muted)
                }

                Section("مفتاح المالك") {
                    SecureField("مفتاح مالك جديد (٨+)", text: $newKey)
                    SecureField("اكتبه تاني", text: $newKey2)
                    Button("غيّر مفتاح المالك") {
                        guard newKey.count >= 8 else { message = "المفتاح لازم ٨ حروف على الأقل."; return }
                        guard newKey == newKey2 else { message = "المفتاحين مش زي بعض."; return }
                        store.setOwnerKey(newKey)
                        newKey = ""; newKey2 = ""
                        message = "اتغيّر مفتاح المالك ✓"
                    }
                    Button(role: .destructive) { store.lock() } label: {
                        Label("اقفل اللوحة دلوقتي", systemImage: "lock.fill")
                    }
                }

                Section("نسخة احتياطية للحسابات") {
                    ShareLink(item: store.exportBackup()) {
                        Label("صدّر نسخة احتياطية", systemImage: "square.and.arrow.up")
                    }
                    TextField("الصق نسخة احتياطية للاسترجاع", text: $importText, axis: .vertical)
                        .lineLimit(3...6)
                        .font(.footnote)
                    Button("استرجع النسخة") {
                        message = store.importBackup(importText)
                            ? "اترجعت الحسابات ✓" : "النسخة دي مش سليمة."
                        if message.hasPrefix("اترجعت") { importText = "" }
                    }
                    .disabled(importText.isEmpty)
                    Text("النسخة فيها الحسابات وباسورداتها مشفّرة، احفظها في مكان آمن.")
                        .font(.footnote).foregroundColor(Theme.muted)
                }

                if !message.isEmpty {
                    Section { Text(message).font(.footnote) }
                }

                Section {
                    Text("Loly Card Owner · نسخة 1.1.0\nالحسابات بتطلع منك انت بس: مفيش تسجيل عام على الموقع، وكل محل بيوصله يوزر وباسورد ولينك تفعيل من تليفونك.")
                        .font(.footnote).foregroundColor(Theme.muted)
                }
            }
            .navigationTitle("الإعدادات")
        }
    }
}
