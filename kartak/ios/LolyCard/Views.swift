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

// MARK: - Luxury dark/gold design system (1.2)
struct LuxuryBackground: View {
    var body: some View {
        ZStack {
            LinearGradient(colors: [Theme.bgTop, Theme.cream, Theme.bgBottom],
                           startPoint: .top, endPoint: .bottom)
            Circle().fill(Theme.gold.opacity(0.14))
                .frame(width: 300, height: 300).blur(radius: 90)
                .offset(x: -150, y: -340)
            Circle().fill(Theme.cherryDark.opacity(0.20))
                .frame(width: 280, height: 280).blur(radius: 90)
                .offset(x: 160, y: -280)
        }
        .ignoresSafeArea()
    }
}

extension View {
    /// Dark luxury backdrop behind a Form/List (keeps every control as-is).
    func lolyForm() -> some View {
        self.scrollContentBackground(.hidden)
            .background(LuxuryBackground())
    }
    /// Gold-bordered dark card surface.
    func luxuryCard() -> some View {
        self.background(
                LinearGradient(colors: [Theme.surface2, Theme.surface],
                               startPoint: .topLeading, endPoint: .bottomTrailing))
            .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous)
                .stroke(LinearGradient(colors: [Theme.gold.opacity(0.65), Theme.gold.opacity(0.15)],
                                       startPoint: .topLeading, endPoint: .bottomTrailing),
                        lineWidth: 1))
            .shadow(color: .black.opacity(0.45), radius: 14, y: 7)
    }
}

struct GoldButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .foregroundColor(Theme.ink)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 13)
            .background(LinearGradient(colors: [Theme.goldBright, Theme.gold],
                                       startPoint: .top, endPoint: .bottom))
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .opacity(configuration.isPressed ? 0.82 : 1)
            .shadow(color: Theme.gold.opacity(0.30), radius: 10, y: 5)
    }
}

/// Premium header card used at the top of the main tabs.
struct LuxuryHeader: View {
    let title: String
    let subtitle: String
    var body: some View {
        HStack(spacing: 14) {
            LogoMark(size: 58)
            VStack(alignment: .leading, spacing: 3) {
                Text(title).font(.title3.bold()).foregroundColor(Theme.creamText)
                Text(subtitle).font(.caption).foregroundColor(Theme.muted)
            }
            Spacer()
            Image(systemName: "star.fill").foregroundColor(Theme.gold)
        }
        .padding(18)
        .luxuryCard()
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
                    .buttonStyle(GoldButtonStyle())

                    if store.hasOwnerKey {
                        Button {
                            unlockWithBiometrics()
                        } label: {
                            Label("افتح ببصمة الوجه / الإصبع", systemImage: "faceid")
                        }
                        .buttonStyle(.bordered)
                        .tint(Theme.goldBright)
                    }
                }
                .padding(18)
                .background(LinearGradient(colors: [Theme.surface2, Theme.surface], startPoint: .topLeading, endPoint: .bottomTrailing))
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
            PartnersView()
                .tabItem { Label("الشريك/الأدمن", systemImage: "key.fill") }
            SiteControlView()
                .tabItem { Label("التحكم في الموقع", systemImage: "slider.horizontal.3") }
            SettingsView()
                .tabItem { Label("الإعدادات", systemImage: "gearshape.fill") }
        }
        .tint(Theme.gold)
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
                    LuxuryHeader(title: "Loly Card",
                                 subtitle: "حسابات المحلات من تليفونك انت بس")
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
                Section {
                    HStack(spacing: 12) {
                        StatBox(title: "شريك/أدمن", value: "\(store.partners.count)")
                        StatBox(title: "اشتراكات شهرية متوقعة (جنيه)",
                                value: "\(store.accounts.filter { $0.active }.reduce(0) { $0 + $1.plan.price })")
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
                                    .font(.caption.bold()).foregroundColor(Theme.goldBright)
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
            .lolyForm()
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
        VStack(spacing: 3) {
            Text(value).font(.title2.bold()).foregroundColor(Theme.goldBright)
            Text(title).font(.caption).foregroundColor(Theme.muted)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 14)
        .padding(.horizontal, 6)
        .luxuryCard()
    }
}

struct AccountDetailView: View {
    @EnvironmentObject var store: OwnerStore
    @Environment(\.dismiss) var dismiss
    let username: String
    @State private var showDelete = false
    @State private var newPasswordShown: String? = nil
    @State private var copied = ""
    @State private var showNewCashier = false
    @State private var newCashierName = ""
    @State private var cashierCopied = ""
    @State private var cashierNotice = ""
    @State private var cashierToRevoke: CashierAccount? = nil
    @State private var cashierToDelete: CashierAccount? = nil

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
                    Section("الكاشير") {
                        Text("كل كاشير ليه لينك وكود خاص بيه، وينفع تعمل أكتر من كاشير لنفس المحل. الكود مرة واحدة وبينتهي بعد 48 ساعة من إصداره، وبيتفتح على جهاز المحل اللي حسابه متفعل عليه.")
                            .font(.footnote).foregroundColor(Theme.muted)
                        let shopCashiers = store.cashiers(for: account)
                        if shopCashiers.isEmpty {
                            Text("لسه مفيش كاشير للمحل ده.")
                                .font(.footnote).foregroundColor(Theme.muted)
                        }
                        ForEach(shopCashiers) { cashier in
                            VStack(alignment: .leading, spacing: 8) {
                                HStack(spacing: 8) {
                                    Image(systemName: "person.badge.key.fill")
                                        .foregroundColor(Theme.goldBright)
                                    Text(cashier.name).font(.headline)
                                    Spacer()
                                    Text(cashier.statusLabel)
                                        .font(.caption.bold())
                                        .padding(.horizontal, 10).padding(.vertical, 4)
                                        .background(cashierStatusColor(cashier).opacity(0.15))
                                        .foregroundColor(cashierStatusColor(cashier))
                                        .clipShape(Capsule())
                                }
                                HStack(spacing: 6) {
                                    Text("الكود:").font(.subheadline).foregroundColor(Theme.muted)
                                    Text(cashier.code)
                                        .font(.title3.monospaced().bold())
                                        .environment(\.layoutDirection, .leftToRight)
                                    Spacer()
                                    Text("ينتهي: \(cashier.exp.formatted(date: .abbreviated, time: .shortened))")
                                        .font(.footnote).foregroundColor(Theme.muted)
                                }
                                if cashier.isUsable {
                                    HStack(spacing: 8) {
                                        ShareLink(item: CashierActivation.message(cashier: cashier)) {
                                            Label("ابعت الرسالة", systemImage: "paperplane.fill")
                                        }
                                        .buttonStyle(.bordered)
                                        Button {
                                            copyCashier(CashierActivation.message(cashier: cashier), label: "رسالة الكاشير")
                                        } label: { Label("انسخ الرسالة", systemImage: "doc.on.doc") }
                                        .buttonStyle(.bordered)
                                    }
                                    HStack(spacing: 8) {
                                        Button {
                                            copyCashier(cashier.link, label: "لينك الكاشير")
                                        } label: { Label("انسخ اللينك", systemImage: "link") }
                                        .buttonStyle(.bordered)
                                        Button {
                                            copyCashier(cashier.code, label: "كود الكاشير")
                                        } label: { Label("انسخ الكود", systemImage: "number") }
                                        .buttonStyle(.bordered)
                                    }
                                } else {
                                    Text(cashier.revoked
                                         ? "الكود ده ملغي ومش هيتشارك من هنا تاني. لو عايز كاشير جديد اعمله من تحت."
                                         : "الكود ده انتهى. لو عايز كاشير جديد اعمله من تحت.")
                                        .font(.footnote).foregroundColor(Theme.muted)
                                }
                                HStack(spacing: 8) {
                                    if !cashier.revoked {
                                        Button(role: .destructive) {
                                            cashierToRevoke = cashier
                                        } label: { Label("إلغاء الكود", systemImage: "xmark.circle") }
                                        .buttonStyle(.bordered)
                                    }
                                    Button(role: .destructive) {
                                        cashierToDelete = cashier
                                    } label: { Label("حذف", systemImage: "trash") }
                                    .buttonStyle(.bordered)
                                }
                            }
                            .padding(.vertical, 4)
                        }
                        Button {
                            newCashierName = store.nextCashierName(for: account)
                            cashierNotice = ""
                            showNewCashier = true
                        } label: { Label("كاشير جديد", systemImage: "person.badge.plus") }
                        if !cashierNotice.isEmpty {
                            Text(cashierNotice).font(.footnote).foregroundColor(Theme.green)
                        }
                        if !cashierCopied.isEmpty {
                            Text("اتنسخ \(cashierCopied) ✓").font(.footnote).foregroundColor(Theme.green)
                        }
                        Text("الإلغاء من التطبيق بيمنع إصدار/مشاركة الكود من هنا، وإلغاء جهاز متفعل بيتم من إعدادات المحل لحد الاستضافة المركزية. ولو غيّرت باسورد المحل، أكواد الكاشير اللي لسه ما اتفعلتش هتبطل تشتغل ولازم تعمل أكواد جديدة.")
                            .font(.footnote).foregroundColor(Theme.muted)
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
                .lolyForm()
                .navigationTitle(account.shop)
                .confirmationDialog("حذف حساب \(account.shop)؟", isPresented: $showDelete, titleVisibility: .visible) {
                    Button("أيوه، احذف نهائيًا", role: .destructive) {
                        store.deleteAccount(account)
                        dismiss()
                    }
                    Button("لأ، خليه", role: .cancel) {}
                }
                .alert("كاشير جديد", isPresented: $showNewCashier) {
                    TextField("اسم الكاشير", text: $newCashierName)
                    Button("اعمل الكود") {
                        let cashier = store.createCashier(account: account, name: newCashierName)
                        cashierNotice = "اتعمل \(cashier.name) ✓ ابعتله الرسالة (لينك + كود) من قسم الكاشير."
                    }
                    Button("إلغاء", role: .cancel) {}
                } message: {
                    Text("هيطلع لينك وكود 6 أرقام مرة واحدة، بينتهي بعد 48 ساعة. الكاشير يفتح اللينك على جهاز المحل اللي حسابه متفعل عليه ويدخّل الكود أول مرة بس.")
                }
                .confirmationDialog("إلغاء كود \(cashierToRevoke?.name ?? "الكاشير")؟",
                                    isPresented: Binding(get: { cashierToRevoke != nil },
                                                         set: { if !$0 { cashierToRevoke = nil } }),
                                    titleVisibility: .visible) {
                    Button("أيوه، الغي الكود", role: .destructive) {
                        if let cashier = cashierToRevoke { store.revokeCashier(cashier) }
                        cashierToRevoke = nil
                    }
                    Button("لأ، خليه", role: .cancel) { cashierToRevoke = nil }
                } message: {
                    Text("الإلغاء من التطبيق بيمنع إصدار/مشاركة الكود من هنا، وإلغاء جهاز متفعل بيتم من إعدادات المحل لحد الاستضافة المركزية.")
                }
                .confirmationDialog("حذف \(cashierToDelete?.name ?? "الكاشير")؟",
                                    isPresented: Binding(get: { cashierToDelete != nil },
                                                         set: { if !$0 { cashierToDelete = nil } }),
                                    titleVisibility: .visible) {
                    Button("أيوه، احذف", role: .destructive) {
                        if let cashier = cashierToDelete { store.deleteCashier(cashier) }
                        cashierToDelete = nil
                    }
                    Button("لأ، خليه", role: .cancel) { cashierToDelete = nil }
                } message: {
                    Text("هيتمسح من التطبيق هنا بس، ومش هتقدر ترجع للينك والكود بتوعه.")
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

    private func copyCashier(_ text: String, label: String) {
        UIPasteboard.general.string = text
        cashierCopied = label
    }

    private func cashierStatusColor(_ cashier: CashierAccount) -> Color {
        if cashier.revoked { return Theme.cherry }
        if cashier.isExpired { return Theme.muted }
        return Theme.amber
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
        .lolyForm()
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
                            .overlay(Circle().stroke(selection == index ? Theme.gold : Color.clear, lineWidth: 3))
                        Text(preset.name).font(.caption2).foregroundColor(Theme.creamText)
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
                    .buttonStyle(GoldButtonStyle())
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
            .lolyForm()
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
                    LabeledContent("شركاء/أدمن", value: "\(store.partners.count)")
                }
            }
            .lolyForm()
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
    @State private var importPartnersText = ""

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

                Section("نسخة احتياطية للشركاء") {
                    ShareLink(item: store.exportPartnersBackup()) {
                        Label("صدّر نسخة الشركاء", systemImage: "square.and.arrow.up")
                    }
                    TextField("الصق نسخة شركاء للاسترجاع", text: $importPartnersText, axis: .vertical)
                        .lineLimit(3...6)
                        .font(.footnote)
                    Button("استرجع نسخة الشركاء") {
                        message = store.importPartnersBackup(importPartnersText)
                            ? "اترجع الشركاء ✓" : "نسخة الشركاء دي مش سليمة."
                        if message.hasPrefix("اترجع") { importPartnersText = "" }
                    }
                    .disabled(importPartnersText.isEmpty)
                    Text("النسخة فيها الشركاء وصلاحياتهم والـPIN بتاعهم مشفّر، احفظها في مكان آمن.")
                        .font(.footnote).foregroundColor(Theme.muted)
                }

                if !message.isEmpty {
                    Section { Text(message).font(.footnote) }
                }

                Section {
                    Text("Loly Card Owner · نسخة 1.2.0\nالحسابات بتطلع منك انت بس: مفيش تسجيل عام على الموقع، وكل محل بيوصله يوزر وباسورد ولينك تفعيل من تليفونك.")
                        .font(.footnote).foregroundColor(Theme.muted)
                }
            }
            .lolyForm()
            .navigationTitle("الإعدادات")
        }
    }
}

// MARK: - Partner / admin (الشريك/الأدمن)
struct PermTogglesView: View {
    @Binding var perms: PartnerPerms
    var body: some View {
        Toggle(isOn: $perms.editCard) {
            Label("تعديل شكل الكارت", systemImage: "paintpalette.fill")
        }
        Toggle(isOn: $perms.addCustomer) {
            Label("إضافة عميل", systemImage: "person.badge.plus")
        }
        Toggle(isOn: $perms.scanStamp) {
            Label("سكان وختم", systemImage: "qrcode.viewfinder")
        }
        Toggle(isOn: $perms.notifications) {
            Label("إشعارات", systemImage: "bell.fill")
        }
        Toggle(isOn: $perms.reports) {
            Label("تقارير", systemImage: "chart.bar.fill")
        }
    }
}

/// Shows a partner activation code with copy / share-message actions.
/// `pin` is the plain PIN only right after creating or changing it.
struct PartnerCodeShareView: View {
    let partner: PartnerAccount
    let code: String
    let pin: String?
    @State private var copied = ""

    var body: some View {
        Text(code)
            .font(.footnote.monospaced())
            .foregroundColor(Theme.goldBright)
            .textSelection(.enabled)
            .environment(\.layoutDirection, .leftToRight)
        Button {
            UIPasteboard.general.string = code
            copied = "الكود"
        } label: { Label("انسخ كود التفعيل", systemImage: "doc.on.doc") }
        ShareLink(item: PartnerCode.message(partner: partner, code: code, pin: pin)) {
            Label("ابعت الرسالة للشريك (الكود + الـPIN + الشرح)", systemImage: "paperplane.fill")
        }
        Button {
            UIPasteboard.general.string = PartnerCode.message(partner: partner, code: code, pin: pin)
            copied = "الرسالة"
        } label: { Label("انسخ الرسالة كاملة", systemImage: "doc.on.doc.fill") }
        if !copied.isEmpty {
            Text("اتنسخ \(copied) ✓").font(.footnote).foregroundColor(Theme.green)
        }
    }
}

struct PartnersView: View {
    @EnvironmentObject var store: OwnerStore

    var body: some View {
        NavigationStack {
            List {
                Section {
                    LuxuryHeader(title: "الشريك/الأدمن",
                                 subtitle: "حسابات شركاء بصلاحيات انت اللي بتحددها")
                        .listRowBackground(Color.clear)
                        .listRowInsets(EdgeInsets())
                }
                Section {
                    HStack(spacing: 12) {
                        StatBox(title: "شريك", value: "\(store.partners.count)")
                        StatBox(title: "يقدر يسكان ويختم",
                                value: "\(store.partners.filter { $0.perms.scanStamp }.count)")
                        StatBox(title: "يقدر يشوف تقارير",
                                value: "\(store.partners.filter { $0.perms.reports }.count)")
                    }
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
                }
                Section {
                    NavigationLink {
                        CreatePartnerView()
                    } label: {
                        Label("اعمل حساب شريك جديد", systemImage: "person.badge.plus")
                            .font(.headline)
                            .foregroundColor(Theme.goldBright)
                    }
                    Text("الشريك بيوصله كود تفعيل يلصقه في تطبيق الأندرويد ويدخل بالـPIN اللي انت اخترته، وبيشتغل بالصلاحيات اللي حددتها بس.")
                        .font(.footnote).foregroundColor(Theme.muted)
                }
                if store.partners.isEmpty {
                    Section {
                        VStack(spacing: 8) {
                            LogoMark(size: 52)
                            Text("لسه مفيش شركاء").font(.headline)
                            Text("من «اعمل حساب شريك جديد» طلّع أول شريك وحدد صلاحياته وابعتله الكود.")
                                .font(.footnote).foregroundColor(Theme.muted)
                                .multilineTextAlignment(.center)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                    }
                }
                ForEach(store.partners) { partner in
                    NavigationLink {
                        PartnerDetailView(partnerId: partner.id)
                    } label: {
                        HStack(spacing: 12) {
                            ZStack {
                                RoundedRectangle(cornerRadius: 12)
                                    .fill(LinearGradient(colors: [partner.preset.color1, partner.preset.color2],
                                                         startPoint: .top, endPoint: .bottom))
                                    .frame(width: 48, height: 48)
                                Image(systemName: "key.fill").foregroundColor(.white)
                            }
                            VStack(alignment: .leading, spacing: 2) {
                                Text(partner.partner).font(.headline)
                                Text(partner.shop)
                                    .font(.caption).foregroundColor(Theme.muted)
                                if !partner.username.isEmpty {
                                    Text(partner.username)
                                        .font(.caption.monospaced()).foregroundColor(Theme.muted)
                                        .environment(\.layoutDirection, .leftToRight)
                                }
                            }
                            Spacer()
                            Text("\(partner.perms.enabledCount)/5 صلاحيات")
                                .font(.caption.bold())
                                .padding(.horizontal, 10).padding(.vertical, 4)
                                .background(Theme.gold.opacity(0.18))
                                .foregroundColor(Theme.goldBright)
                                .clipShape(Capsule())
                        }
                    }
                }
                Section {
                    Text("بصراحة: تعديل صلاحيات أي شريك بيولّد كود جديد، والتحديث يوصل للشريك لما يلصق الكود الجديد في تطبيق الأندرويد. التحديث الفوري على كل الأجهزة محتاج استضافة مركزية للسيرفر.")
                        .font(.footnote).foregroundColor(Theme.muted)
                }
            }
            .lolyForm()
            .navigationTitle("الشريك/الأدمن")
        }
    }
}

struct CreatePartnerView: View {
    @EnvironmentObject var store: OwnerStore
    @State private var partnerName = ""
    @State private var linkedUsername = ""
    @State private var freeShop = ""
    @State private var reward = ""
    @State private var stamps = 5
    @State private var presetIndex = 0
    @State private var pin = ""
    @State private var perms = PartnerPerms()
    @State private var error = ""
    @State private var created: PartnerAccount? = nil
    @State private var createdPIN = ""

    var linkedAccount: ShopAccount? {
        store.accounts.first { $0.username == linkedUsername }
    }

    var body: some View {
        Form {
            Section("الشريك") {
                TextField("اسم الشريك", text: $partnerName)
                Picker("المحل المرتبط", selection: $linkedUsername) {
                    Text("من غير ربط — اسم محل حر").tag("")
                    ForEach(store.accounts) { account in
                        Text("\(account.shop) (\(account.username))").tag(account.username)
                    }
                }
                if let account = linkedAccount {
                    LabeledContent("المحل", value: account.shop)
                    LabeledContent("المكافأة", value: account.reward)
                    LabeledContent("الأختام", value: "\(account.stampsNeeded)")
                    LabeledContent("لون الكارت", value: account.preset.name)
                    Text("بيانات الكارت دي هتتنقل لحساب الشريك من حساب المحل المرتبط.")
                        .font(.footnote).foregroundColor(Theme.muted)
                } else {
                    TextField("اسم المحل", text: $freeShop)
                    TextField("المكافأة", text: $reward)
                    Stepper("عدد الأختام: \(stamps)", value: $stamps, in: 2...12)
                    PresetPicker(selection: $presetIndex)
                }
            }
            Section("الصلاحيات") {
                PermTogglesView(perms: $perms)
                    .tint(Theme.gold)
            }
            Section("الـPIN (انت اللي بتختاره)") {
                HStack {
                    TextField("PIN من ٤ لـ ٨ أرقام", text: $pin)
                        .keyboardType(.numberPad)
                        .environment(\.layoutDirection, .leftToRight)
                    Button("ولّد") { pin = Self.randomPIN() }
                }
                Text("الشريك هيدخل بالـPIN ده بعد ما يلصق كود التفعيل في تطبيق الأندرويد. الـPIN بيتبعتله في الرسالة، وبيتحفظ عندك مشفّر بس.")
                    .font(.footnote).foregroundColor(Theme.muted)
            }
            if !error.isEmpty {
                Section { Text(error).foregroundColor(Theme.cherry) }
            }
            Section {
                Button {
                    create()
                } label: {
                    Label("اعمل حساب الشريك وطلّع الكود", systemImage: "checkmark.seal.fill")
                }
                .buttonStyle(GoldButtonStyle())
                .listRowBackground(Color.clear)
            }
            if let created {
                Section("اتعمل حساب \(created.partner) ✓") {
                    Text("ابعت للشريك الرسالة دي في رسالة خاصة: فيها كود التفعيل والـPIN وشرح إنه يلصقه في تطبيق الأندرويد.")
                        .font(.footnote).foregroundColor(Theme.muted)
                    PartnerCodeShareView(partner: created, code: created.lastCode, pin: createdPIN)
                }
            }
        }
        .lolyForm()
        .navigationTitle("شريك جديد")
        .onAppear {
            if reward.isEmpty { reward = store.defaultReward }
            stamps = store.defaultStamps
            if pin.isEmpty { pin = Self.randomPIN() }
        }
    }

    static func randomPIN() -> String {
        String(format: "%06d", Int.random(in: 0...999999))
    }

    private func create() {
        let name = partnerName.trimmingCharacters(in: .whitespaces)
        guard name.count >= 2 else { error = "اكتب اسم الشريك."; return }
        let shop: String
        let username: String
        let finalReward: String
        let finalStamps: Int
        let finalPreset: Int
        if let account = linkedAccount {
            shop = account.shop
            username = account.username
            finalReward = account.reward
            finalStamps = account.stampsNeeded
            finalPreset = account.presetIndex
        } else {
            shop = freeShop.trimmingCharacters(in: .whitespaces)
            username = ""
            finalReward = reward.trimmingCharacters(in: .whitespaces)
            finalStamps = stamps
            finalPreset = presetIndex
            guard shop.count >= 2 else { error = "اكتب اسم المحل أو اربطه بحساب محل."; return }
            guard !finalReward.isEmpty else { error = "اكتب المكافأة."; return }
        }
        let cleanPIN = pin.trimmingCharacters(in: .whitespaces)
        guard (4...8).contains(cleanPIN.count), cleanPIN.allSatisfy({ $0.isNumber }) else {
            error = "الـPIN لازم من ٤ لـ ٨ أرقام."; return
        }
        error = ""
        createdPIN = cleanPIN
        created = store.createPartner(
            partner: name, shop: shop, username: username,
            reward: finalReward, stamps: finalStamps, presetIndex: finalPreset,
            perms: perms, pin: cleanPIN)
        // Prepare the next partner
        partnerName = ""
        pin = Self.randomPIN()
    }
}

struct PartnerDetailView: View {
    @EnvironmentObject var store: OwnerStore
    @Environment(\.dismiss) var dismiss
    let partnerId: String
    @State private var loaded = false
    @State private var partnerName = ""
    @State private var shopName = ""
    @State private var perms = PartnerPerms()
    @State private var newPIN = ""
    @State private var error = ""
    @State private var message = ""
    @State private var shownCode: String? = nil
    @State private var shownPIN: String? = nil
    @State private var showDelete = false

    var partner: PartnerAccount? { store.partners.first { $0.id == partnerId } }

    var body: some View {
        Group {
            if let partner {
                Form {
                    Section {
                        LuxuryHeader(title: partner.partner,
                                     subtitle: "شريك/أدمن · \(partner.shop)")
                            .listRowBackground(Color.clear)
                            .listRowInsets(EdgeInsets())
                    }
                    Section("بيانات الشريك") {
                        TextField("اسم الشريك", text: $partnerName)
                        TextField("اسم المحل", text: $shopName)
                        if !partner.username.isEmpty {
                            LabeledContent("المحل المرتبط") {
                                Text(partner.username).font(.body.monospaced())
                                    .environment(\.layoutDirection, .leftToRight)
                            }
                        }
                        LabeledContent("المكافأة", value: partner.reward)
                        LabeledContent("الأختام", value: "\(partner.stampsNeeded)")
                        LabeledContent("لون الكارت", value: partner.preset.name)
                    }
                    Section("الصلاحيات") {
                        PermTogglesView(perms: $perms)
                            .tint(Theme.gold)
                        Text("تعديل الصلاحيات مش هيتفعّل غير لما تحفظ وتولّد كود جديد، والتحديث يوصل للشريك لما يلصق الكود الجديد في تطبيق الأندرويد. التحديث الفوري محتاج استضافة مركزية.")
                            .font(.footnote).foregroundColor(Theme.muted)
                    }
                    Section("PIN جديد (اختياري)") {
                        HStack {
                            TextField("سيبه فاضي لو الـPIN زي ما هو", text: $newPIN)
                                .keyboardType(.numberPad)
                                .environment(\.layoutDirection, .leftToRight)
                            Button("ولّد") { newPIN = CreatePartnerView.randomPIN() }
                        }
                    }
                    if !error.isEmpty {
                        Section { Text(error).foregroundColor(Theme.cherry) }
                    }
                    if !message.isEmpty {
                        Section { Text(message).font(.footnote).foregroundColor(Theme.green) }
                    }
                    Section {
                        Button {
                            save(partner)
                        } label: {
                            Label("احفظ وولّد كود جديد", systemImage: "arrow.triangle.2.circlepath")
                        }
                        .buttonStyle(GoldButtonStyle())
                        .listRowBackground(Color.clear)
                    }
                    Section("كود التفعيل الحالي") {
                        PartnerCodeShareView(partner: partner,
                                             code: shownCode ?? partner.lastCode,
                                             pin: shownPIN)
                        if shownPIN == nil {
                            Text("الـPIN الحالي مش بيظهر لأنه محفوظ مشفّر. لو الشريك نسيه، اعمل PIN جديد من فوق وولّد كود جديد وابعتله الرسالة.")
                                .font(.footnote).foregroundColor(Theme.muted)
                        }
                    }
                    Section {
                        Button(role: .destructive) { showDelete = true } label: {
                            Label("حذف الشريك من عندك", systemImage: "trash")
                        }
                        Text("الحذف من هنا بيشيل الشريك من تليفونك بس. الكود اللي اتبعت واتلصق قبل كده على تليفون الشريك مش بيتلغي فورًا من غير استضافة مركزية.")
                            .font(.footnote).foregroundColor(Theme.muted)
                    }
                }
                .lolyForm()
                .navigationTitle(partner.partner)
                .confirmationDialog("حذف الشريك \(partner.partner)؟",
                                    isPresented: $showDelete, titleVisibility: .visible) {
                    Button("أيوه، احذف من عندي", role: .destructive) {
                        store.deletePartner(partner)
                        dismiss()
                    }
                    Button("لأ، خليه", role: .cancel) {}
                }
                .onAppear {
                    guard !loaded else { return }
                    partnerName = partner.partner
                    shopName = partner.shop
                    perms = partner.perms
                    loaded = true
                }
            } else {
                Text("الشريك ده اتحذف.").foregroundColor(Theme.muted)
            }
        }
    }

    private func save(_ partner: PartnerAccount) {
        let name = partnerName.trimmingCharacters(in: .whitespaces)
        let shop = shopName.trimmingCharacters(in: .whitespaces)
        guard name.count >= 2 else { error = "اكتب اسم الشريك."; return }
        guard shop.count >= 2 else { error = "اكتب اسم المحل."; return }
        let cleanPIN = newPIN.trimmingCharacters(in: .whitespaces)
        if !cleanPIN.isEmpty {
            guard (4...8).contains(cleanPIN.count), cleanPIN.allSatisfy({ $0.isNumber }) else {
                error = "الـPIN الجديد لازم من ٤ لـ ٨ أرقام."; return
            }
        }
        error = ""
        var edited = partner
        edited.partner = name
        edited.shop = shop
        edited.perms = perms
        let updated = store.regeneratePartnerCode(
            edited, newPIN: cleanPIN.isEmpty ? nil : cleanPIN)
        shownCode = updated.lastCode
        shownPIN = cleanPIN.isEmpty ? nil : cleanPIN
        newPIN = ""
        message = "اتحفظ واتولّد كود جديد ✓ ابعته للشريك يلصقه في تطبيق الأندرويد عشان التحديث يوصله."
    }
}
