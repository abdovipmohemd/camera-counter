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
    case starter
    case growth
    case pro

    var id: String { rawValue }

    var label: String {
        switch self {
        case .starter: return "العادية"
        case .growth: return "الفضية"
        case .pro: return "الذهبية"
        }
    }
    var price: Int {
        switch self {
        case .starter: return 999
        case .growth: return 1999
        case .pro: return 3999
        }
    }
    var customersLimit: Int {
        switch self {
        case .starter: return 500
        case .growth: return 3000
        case .pro: return 20000
        }
    }
    var programsLimit: Int {
        switch self {
        case .starter: return 1
        case .growth: return 3
        case .pro: return 10
        }
    }
    var branchesLimit: Int {
        switch self {
        case .starter: return 1
        case .growth: return 1
        case .pro: return 10
        }
    }
    var notificationsPerMonth: Int {
        switch self {
        case .starter: return 200
        case .growth: return 2000
        case .pro: return 20000
        }
    }
    var hasExport: Bool { self != .starter }
    var hasFullReports: Bool { self != .starter }
    var hasCampaigns: Bool { self != .starter }

    /// "الفضية — 1999"
    var displayName: String { "\(label) — \(price)" }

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

// MARK: - Theme (Loly Card v6 identity: warm cream, warm ink, cherry, amber)
enum Theme {
    static let cream = Color(hex: "#FAF5EC")
    static let paper = Color(hex: "#FFFDF8")
    static let ink = Color(hex: "#191410")
    static let cherry = Color(hex: "#D92B3F")
    static let cherryDark = Color(hex: "#B01E30")
    static let amber = Color(hex: "#E9A13B")
    static let muted = Color(hex: "#6E6259")
    static let line = Color(hex: "#E8DDD0")
    static let green = Color(hex: "#1E9E74")
}
