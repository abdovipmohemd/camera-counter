import Foundation
import CryptoKit
import SwiftUI

// MARK: - Card design presets (same values as the website)
struct Preset: Identifiable, Hashable {
    let name: String
    let c1: String
    let c2: String
    let preset: String
    var id: String { preset + name }
    var color1: Color { Color(hex: c1) }
    var color2: Color { Color(hex: c2) }
}

let lolyPresets: [Preset] = [
    Preset(name: "كرزي", c1: "#B01E30", c2: "#E0643C", preset: "red"),
    Preset(name: "حبري", c1: "#1B2432", c2: "#35507A", preset: "blue"),
    Preset(name: "زمردي", c1: "#0B5C46", c2: "#1E9E74", preset: "green"),
    Preset(name: "عنبري", c1: "#9A5B0B", c2: "#E9A13B", preset: "orange"),
    Preset(name: "وردي هادي", c1: "#A93A63", c2: "#E58BB0", preset: "red"),
    Preset(name: "سماوي عميق", c1: "#0C5A74", c2: "#2FA3B8", preset: "blue"),
    Preset(name: "أسود ذهبي", c1: "#191410", c2: "#8A6D2F", preset: "dark"),
    Preset(name: "بنفسجي هادي", c1: "#46357E", c2: "#7C6BD9", preset: "purple"),
]

let shopTypes = ["محل عادي", "كافيه", "مطعم", "سوبر ماركت", "ملابس", "حلويات", "عصائر", "خدمات"]

// MARK: - Subscription plans (same ids/limits as server + bot)
enum ShopPlan: String, Codable, CaseIterable, Hashable, Identifiable {
    case trial
    case starter
    case growth
    case pro

    var id: String { rawValue }

    var label: String {
        switch self {
        case .trial: return "تجربة"
        case .starter: return "العادية"
        case .growth: return "الفضية"
        case .pro: return "الذهبية"
        }
    }
    var price: Int {
        switch self {
        case .trial: return 0
        case .starter: return 999
        case .growth: return 1999
        case .pro: return 3999
        }
    }
    var customersLimit: Int {
        switch self {
        case .trial: return 10
        case .starter: return 100
        case .growth: return 300
        case .pro: return 600
        }
    }
    var programsLimit: Int {
        switch self {
        case .trial: return 1
        case .starter: return 1
        case .growth: return 3
        case .pro: return 10
        }
    }
    var branchesLimit: Int {
        switch self {
        case .trial: return 1
        case .starter: return 1
        case .growth: return 1
        case .pro: return 10
        }
    }
    var notificationsPerMonth: Int {
        switch self {
        case .trial: return 50
        case .starter: return 200
        case .growth: return 2000
        case .pro: return 20000
        }
    }
    var hasExport: Bool { self == .growth || self == .pro }
    var hasFullReports: Bool { self == .growth || self == .pro }
    var hasCampaigns: Bool { self == .growth || self == .pro }

    /// "الفضية — 1999" (trial has no price line: "تجربة — 10 كروت")
    var displayName: String {
        self == .trial ? "تجربة — \(customersLimit) كروت" : "\(label) — \(price)"
    }

    /// One-line limits summary for pickers, detail and the activation message.
    var limitsSummary: String {
        var parts = [
            "لحد \(customersLimit) عميل",
            "\(programsLimit) برنامج",
            "\(branchesLimit) فرع",
            "\(notificationsPerMonth) إشعار/شهر",
        ]
        if hasExport { parts.append("تصدير + تقارير كاملة + حملات") }
        return parts.joined(separator: " · ")
    }

    /// Limits as sent in the activation payload (same keys as the server).
    var limitsPayload: [String: Any] {
        [
            "price": price,
            "customers": customersLimit,
            "programs": programsLimit,
            "branches": branchesLimit,
            "notificationsPerMonth": notificationsPerMonth,
            "export": hasExport,
            "fullReports": hasFullReports,
            "campaigns": hasCampaigns,
        ]
    }
}

// MARK: - Shop account (owner-issued)
struct ShopAccount: Identifiable, Codable, Hashable {
    var id: String { username }
    var username: String
    var shop: String
    var type: String
    var reward: String
    var stampsNeeded: Int
    var presetIndex: Int
    var salt: String
    var passwordHash: String
    var active: Bool
    var note: String
    var createdAt: Date
    var lastSync: String
    var plan: ShopPlan = .starter

    var preset: Preset { lolyPresets[min(max(presetIndex, 0), lolyPresets.count - 1)] }
}

// Old saved accounts / backups have no "plan" key: decode them as .starter
// instead of failing the whole accounts list. Unknown plan ids also fall
// back to .starter. (In an extension so the memberwise init stays available.)
extension ShopAccount {
    enum CodingKeys: String, CodingKey {
        case username, shop, type, reward, stampsNeeded, presetIndex
        case salt, passwordHash, active, note, createdAt, lastSync, plan
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        username = try c.decode(String.self, forKey: .username)
        shop = try c.decode(String.self, forKey: .shop)
        type = try c.decode(String.self, forKey: .type)
        reward = try c.decode(String.self, forKey: .reward)
        stampsNeeded = try c.decode(Int.self, forKey: .stampsNeeded)
        presetIndex = try c.decode(Int.self, forKey: .presetIndex)
        salt = try c.decode(String.self, forKey: .salt)
        passwordHash = try c.decode(String.self, forKey: .passwordHash)
        active = try c.decode(Bool.self, forKey: .active)
        note = try c.decode(String.self, forKey: .note)
        createdAt = try c.decode(Date.self, forKey: .createdAt)
        lastSync = try c.decode(String.self, forKey: .lastSync)
        let rawPlan = try c.decodeIfPresent(String.self, forKey: .plan)
        plan = rawPlan.flatMap(ShopPlan.init(rawValue:)) ?? .starter
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(username, forKey: .username)
        try c.encode(shop, forKey: .shop)
        try c.encode(type, forKey: .type)
        try c.encode(reward, forKey: .reward)
        try c.encode(stampsNeeded, forKey: .stampsNeeded)
        try c.encode(presetIndex, forKey: .presetIndex)
        try c.encode(salt, forKey: .salt)
        try c.encode(passwordHash, forKey: .passwordHash)
        try c.encode(active, forKey: .active)
        try c.encode(note, forKey: .note)
        try c.encode(createdAt, forKey: .createdAt)
        try c.encode(lastSync, forKey: .lastSync)
        try c.encode(plan, forKey: .plan)
    }
}

// MARK: - Crypto helpers (compatible with the website: sha256(salt + ":" + password))
enum LolyCrypto {
    static func sha256Hex(_ text: String) -> String {
        SHA256.hash(data: Data(text.utf8)).map { String(format: "%02x", $0) }.joined()
    }
    static func newSalt() -> String {
        (0..<12).map { _ in String(format: "%02x", UInt8.random(in: 0...255)) }.joined()
    }
    static func hashPassword(_ password: String, salt: String) -> String {
        sha256Hex(salt + ":" + password)
    }
    static func genPassword() -> String {
        let chars = Array("abcdefghjkmnpqrstuvwxyz23456789")
        return String((0..<10).map { _ in chars[Int.random(in: 0..<chars.count)] })
    }
    static func base64URL(_ data: Data) -> String {
        data.base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}

// MARK: - Activation link (same payload the website's #/activate/ route reads)
enum Activation {
    static func link(siteURL: String, account: ShopAccount) -> String {
        let design: [String: Any] = [
            "c1": account.preset.c1, "c2": account.preset.c2, "preset": account.preset.preset,
            "icon": "★", "pattern": "circles", "bg": "aurora", "type": account.type,
            "logo": "", "logoEmoji": "★", "finish": "glossy", "tagline": "اختم واكسب",
        ]
        let payload: [String: Any] = [
            "v": 1, "username": account.username, "shop": account.shop,
            "reward": account.reward, "stampsNeeded": account.stampsNeeded,
            "plan": account.plan.rawValue, "limits": account.plan.limitsPayload,
            "design": design, "salt": account.salt, "passwordHash": account.passwordHash,
        ]
        let data = (try? JSONSerialization.data(withJSONObject: payload)) ?? Data()
        var base = siteURL.trimmingCharacters(in: .whitespacesAndNewlines)
        if base.hasSuffix("/") { base.removeLast() }
        return base + "/#/activate/" + LolyCrypto.base64URL(data)
    }

    static func message(siteURL: String, account: ShopAccount, password: String) -> String {
        """
        حساب محلك على Loly Card جاهز 🎉
        باقتك: \(account.plan.displayName) (\(account.plan.limitsSummary))
        افتح لينك التفعيل ده على تليفونك الأول (هيفتح حسابك على طول، واليوزر والباسورد لوحدهم من غير اللينك مش هيدخّلوك):
        \(link(siteURL: siteURL, account: account))
        وبعدين سجّل دخول:
        اليوزر: \(account.username)
        الباسورد: \(password)
        """
    }
}

// MARK: - Color from hex
extension Color {
    init(hex: String) {
        var s = hex.trimmingCharacters(in: .whitespaces)
        if s.hasPrefix("#") { s.removeFirst() }
        var v: UInt64 = 0
        Scanner(string: s).scanHexInt64(&v)
        let r = Double((v >> 16) & 0xFF) / 255
        let g = Double((v >> 8) & 0xFF) / 255
        let b = Double(v & 0xFF) / 255
        self.init(red: r, green: g, blue: b)
    }
}

// MARK: - Theme (Loly Card 1.2 identity: luxurious dark, gold, cream)
// `cream` is the app background (near-black warm), `paper` stays the light
// cream used for text on dark and the logo mark, `ink` is dark text on cream.
enum Theme {
    static let cream = Color(hex: "#120E09")
    static let paper = Color(hex: "#FBF3E2")
    static let ink = Color(hex: "#211810")
    static let cherry = Color(hex: "#F0566B")
    static let cherryDark = Color(hex: "#B01E30")
    static let amber = Color(hex: "#D9A441")
    static let muted = Color(hex: "#B8A586")
    static let line = Color(hex: "#3D3222")
    static let green = Color(hex: "#2FBF8F")
    // Luxury dark/gold additions
    static let gold = Color(hex: "#D9A441")
    static let goldBright = Color(hex: "#F0D08A")
    static let surface = Color(hex: "#1D1710")
    static let surface2 = Color(hex: "#2A2115")
    static let creamText = Color(hex: "#FBF3E2")
    static let bgTop = Color(hex: "#1A130B")
    static let bgBottom = Color(hex: "#0C0906")
}

// MARK: - Partner / admin account (owner-issued, for the Android partner app)
struct PartnerPerms: Codable, Hashable {
    var editCard: Bool = false
    var addCustomer: Bool = true
    var scanStamp: Bool = true
    var notifications: Bool = false
    var reports: Bool = false

    var enabledCount: Int {
        [editCard, addCustomer, scanStamp, notifications, reports].filter { $0 }.count
    }
    /// Arabic summary lines, e.g. "✓ سكان وختم" / "✗ تقارير"
    var summaryLines: [String] {
        [
            (editCard, "تعديل شكل الكارت"),
            (addCustomer, "إضافة عميل"),
            (scanStamp, "سكان وختم"),
            (notifications, "إشعارات"),
            (reports, "تقارير"),
        ].map { ($0.0 ? "✓ " : "✗ ") + $0.1 }
    }
    var payload: [String: Any] {
        [
            "editCard": editCard,
            "addCustomer": addCustomer,
            "scanStamp": scanStamp,
            "notifications": notifications,
            "reports": reports,
        ]
    }
}

struct PartnerAccount: Identifiable, Codable, Hashable {
    var id: String = UUID().uuidString
    var partner: String
    var shop: String
    /// Linked shop account username, or "" when the shop name is free text.
    var username: String
    var reward: String
    var stampsNeeded: Int
    var presetIndex: Int
    var perms: PartnerPerms
    var pinSalt: String
    var pinHash: String
    var codeId: String
    var issuedAt: Date
    var createdAt: Date
    /// Last generated activation code, kept so the owner can re-copy/share it.
    var lastCode: String

    var preset: Preset { lolyPresets[min(max(presetIndex, 0), lolyPresets.count - 1)] }
}

// MARK: - Partner activation code: "LOLYP1." + base64url(JSON)
// Unified format the Android partner app reads. pinHash = sha256(pinSalt + ":" + pin)
// via LolyCrypto.hashPassword, same as shop passwords. The plain PIN is never stored.
enum PartnerCode {
    static func make(_ partner: PartnerAccount) -> String {
        let formatter = ISO8601DateFormatter()
        let payload: [String: Any] = [
            "v": 1,
            "kind": "partner",
            "partner": partner.partner,
            "shop": partner.shop,
            "username": partner.username,
            "reward": partner.reward,
            "stampsNeeded": partner.stampsNeeded,
            "presetIndex": partner.presetIndex,
            "perms": partner.perms.payload,
            "pinSalt": partner.pinSalt,
            "pinHash": partner.pinHash,
            "codeId": partner.codeId,
            "issuedAt": formatter.string(from: partner.issuedAt),
        ]
        let data = (try? JSONSerialization.data(withJSONObject: payload, options: [.sortedKeys])) ?? Data()
        return "LOLYP1." + LolyCrypto.base64URL(data)
    }

    /// Message to send the partner. Pass the plain PIN only right after
    /// creating / changing it; otherwise the message says it is unchanged.
    static func message(partner: PartnerAccount, code: String, pin: String?) -> String {
        let pinLine = pin.map { "الـPIN بتاعك: \($0)" }
            ?? "الـPIN بتاعك زي ما هو من غير تغيير."
        return """
        أهلًا \(partner.partner) 👋
        اتعملك حساب شريك/أدمن على Loly Card لمحل \(partner.shop).
        صلاحياتك:
        \(partner.perms.summaryLines.joined(separator: "\n"))
        افتح تطبيق Loly Card على الأندرويد، والصق كود التفعيل ده في خانة «كود الشريك»:
        \(code)
        \(pinLine)
        بعد اللصق هيطلب منك الـPIN، اكتبه وهيفتح حسابك على طول.
        """
    }
}

// MARK: - Cashier account (owner-issued, per shop; multiple per shop)
// The cashier opens the activation link on the shop device (where the shop
// account is already activated) and types the 6-digit code once; the website
// then remembers that device. The plain code is kept here so the owner can
// re-share it until it is used or expires (48h). Revoking here only stops
// re-sharing from this app; revoking an already-activated device happens
// from the shop settings until central hosting exists.
struct CashierAccount: Identifiable, Codable, Hashable {
    /// cashierId, e.g. "cashier-a1b2c3d4"
    var id: String
    /// Shop account username this cashier belongs to.
    var username: String
    var shop: String
    var name: String
    /// 6-digit one-time code (kept for re-sharing until used/expired).
    var code: String
    /// Full activation link: siteURL + "/#/cashier/" + base64url(JSON)
    var link: String
    var exp: Date
    var createdAt: Date
    var revoked: Bool

    var isExpired: Bool { exp <= Date() }
    /// The owner app cannot see whether the code was used on the shop device.
    var statusLabel: String {
        if revoked { return "ملغي" }
        if isExpired { return "منتهي" }
        return "لسه ما اتفعلش على حد علمنا"
    }
    /// Share/copy actions only make sense while the code can still be used.
    var isUsable: Bool { !revoked && !isExpired }
}

// MARK: - Cashier activation link (same payload the website's #/cashier/ route reads)
// proof = sha256Hex("loly-cashier-v1:" + passwordHash + ":" + username + ":"
//                   + cashierId + ":" + code + ":" + expMs)
// iat/exp are epoch milliseconds as integers, never doubles.
enum CashierActivation {
    static let validityHours: Int64 = 48

    static func make(siteURL: String, account: ShopAccount, name: String,
                     now: Date = Date()) -> CashierAccount {
        let idChars = Array("abcdefghijklmnopqrstuvwxyz0123456789")
        let cashierId = "cashier-" + String((0..<8).map { _ in idChars[Int.random(in: 0..<idChars.count)] })
        let code = String((0..<6).map { _ in Character(String(Int.random(in: 0...9))) })
        let iatMs = Int64(now.timeIntervalSince1970 * 1000)
        let expMs = iatMs + validityHours * 60 * 60 * 1000
        let proof = LolyCrypto.sha256Hex(
            "loly-cashier-v1:" + account.passwordHash + ":" + account.username
            + ":" + cashierId + ":" + code + ":" + String(expMs))
        let payload: [String: Any] = [
            "v": 1,
            "kind": "cashier",
            "username": account.username,
            "shop": account.shop,
            "cashierId": cashierId,
            "name": name,
            "iat": NSNumber(value: iatMs),
            "exp": NSNumber(value: expMs),
            "proof": proof,
        ]
        let data = (try? JSONSerialization.data(withJSONObject: payload, options: [.sortedKeys])) ?? Data()
        var base = siteURL.trimmingCharacters(in: .whitespacesAndNewlines)
        if base.hasSuffix("/") { base.removeLast() }
        return CashierAccount(
            id: cashierId,
            username: account.username,
            shop: account.shop,
            name: name,
            code: code,
            link: base + "/#/cashier/" + LolyCrypto.base64URL(data),
            exp: Date(timeIntervalSince1970: Double(expMs) / 1000),
            createdAt: Date(timeIntervalSince1970: Double(iatMs) / 1000),
            revoked: false)
    }

    /// Message to send the shop/cashier: link and code separately.
    static func message(cashier: CashierAccount) -> String {
        """
        أهلًا \(cashier.name) 👋
        اتعملك حساب كاشير على Loly Card لمحل \(cashier.shop).
        افتح اللينك ده على جهاز المحل اللي حساب المحل متفعل عليه:
        \(cashier.link)
        وبعدين دخّل الكود ده أول مرة بس:
        \(cashier.code)
        الكود ده مرة واحدة وبينتهي بعد 48 ساعة من إصداره، وبعد ما تدخّله أول مرة هيتحفظ على الجهاز ومش هتحتاجه تاني.
        """
    }
}
