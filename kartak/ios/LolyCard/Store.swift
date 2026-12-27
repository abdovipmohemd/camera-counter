import Foundation
import Security

// MARK: - Tiny Keychain wrapper (server admin key only; never in code)
enum Keychain {
    static func save(_ value: String, key: String) {
        let data = Data(value.utf8)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
        ]
        SecItemDelete(query as CFDictionary)
        var add = query
        add[kSecValueData as String] = data
        add[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        SecItemAdd(add as CFDictionary, nil)
    }
    static func load(key: String) -> String {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return "" }
        return String(data: data, encoding: .utf8) ?? ""
    }
}

// MARK: - Owner store: accounts live on the owner's phone.
// The website has no public signup; accounts are issued here (or via the
// Telegram bot) and reach the shop's phone through an activation link.
// If the owner later hosts server/ + bot/ on always-on hosting, filling the
// server URL + admin key in Settings makes every action also sync centrally.
@MainActor
final class OwnerStore: ObservableObject {
    @Published var accounts: [ShopAccount] = []
    @Published var partners: [PartnerAccount] = []
    @Published var cashiers: [CashierAccount] = []
    @Published var unlocked = false
    @Published var syncMessage = ""

    // Site / defaults (owner-editable)
    @Published var siteURL: String {
        didSet { UserDefaults.standard.set(siteURL, forKey: "loly.siteURL") }
    }
    @Published var serverURL: String {
        didSet { UserDefaults.standard.set(serverURL, forKey: "loly.serverURL") }
    }
    @Published var defaultReward: String {
        didSet { UserDefaults.standard.set(defaultReward, forKey: "loly.defaultReward") }
    }
    @Published var defaultStamps: Int {
        didSet { UserDefaults.standard.set(defaultStamps, forKey: "loly.defaultStamps") }
    }

    private let accountsKey = "loly.accounts.v1"
    private let partnersKey = "loly.partners.v1"
    private let cashiersKey = "loly.cashiers.v1"
    private let ownerSaltKey = "loly.owner.salt"
    private let ownerHashKey = "loly.owner.hash"

    init() {
        siteURL = UserDefaults.standard.string(forKey: "loly.siteURL")
            ?? "https://abdovipmohemd.github.io/camera-counter/kartak"
        serverURL = UserDefaults.standard.string(forKey: "loly.serverURL") ?? ""
        defaultReward = UserDefaults.standard.string(forKey: "loly.defaultReward") ?? "الخامس هدية"
        let s = UserDefaults.standard.integer(forKey: "loly.defaultStamps")
        defaultStamps = s == 0 ? 5 : s
        loadAccounts()
        loadPartners()
        loadCashiers()
    }

    // MARK: Owner key
    var hasOwnerKey: Bool { UserDefaults.standard.string(forKey: ownerHashKey) != nil }

    func setOwnerKey(_ key: String) {
        let salt = LolyCrypto.newSalt()
        UserDefaults.standard.set(salt, forKey: ownerSaltKey)
        UserDefaults.standard.set(LolyCrypto.hashPassword(key, salt: salt), forKey: ownerHashKey)
        unlocked = true
    }

    func checkOwnerKey(_ key: String) -> Bool {
        guard let salt = UserDefaults.standard.string(forKey: ownerSaltKey),
              let hash = UserDefaults.standard.string(forKey: ownerHashKey) else { return false }
        let ok = LolyCrypto.hashPassword(key, salt: salt) == hash
        if ok { unlocked = true }
        return ok
    }

    func lock() { unlocked = false }

    // MARK: Accounts CRUD
    func usernameTaken(_ username: String) -> Bool {
        accounts.contains { $0.username.lowercased() == username.lowercased() }
    }

    @discardableResult
    func createAccount(shop: String, type: String, username: String, password: String,
                       reward: String, stamps: Int, presetIndex: Int, note: String,
                       plan: ShopPlan = .starter) -> ShopAccount {
        let salt = LolyCrypto.newSalt()
        let account = ShopAccount(
            username: username, shop: shop, type: type, reward: reward,
            stampsNeeded: min(12, max(2, stamps)), presetIndex: presetIndex,
            salt: salt, passwordHash: LolyCrypto.hashPassword(password, salt: salt),
            active: true, note: note, createdAt: Date(), lastSync: "", plan: plan)
        accounts.insert(account, at: 0)
        saveAccounts()
        Task { await syncCreate(account, password: password) }
        return account
    }

    func updateAccount(_ account: ShopAccount) {
        guard let i = accounts.firstIndex(where: { $0.username == account.username }) else { return }
        accounts[i] = account
        saveAccounts()
        Task { await syncUpdate(account) }
    }

    func setActive(_ account: ShopAccount, active: Bool) {
        var a = account; a.active = active
        updateAccount(a)
        Task { await syncStatus(a) }
    }

    func deleteAccount(_ account: ShopAccount) {
        accounts.removeAll { $0.username == account.username }
        saveAccounts()
        // The shop's cashiers belong to the account; drop them with it.
        cashiers.removeAll { $0.username == account.username }
        saveCashiers()
        Task { await syncDelete(account) }
    }

    /// New password (generated or typed). Returns the plain password once,
    /// so the owner can send it with a fresh activation link.
    func resetPassword(_ account: ShopAccount, to newPassword: String? = nil) -> String {
        let password = newPassword ?? LolyCrypto.genPassword()
        var a = account
        a.salt = LolyCrypto.newSalt()
        a.passwordHash = LolyCrypto.hashPassword(password, salt: a.salt)
        a.active = true
        updateAccount(a)
        Task { await syncCreate(a, password: password) }
        return password
    }

    // MARK: Partners (الشريك/الأدمن) — stored locally on the owner's phone.
    // A partner reaches their Android app through a LOLYP1. activation code.
    // Editing permissions generates a NEW code; it only takes effect when the
    // partner pastes it. Instant updates need central hosting (server sync).
    @discardableResult
    func createPartner(partner: String, shop: String, username: String,
                       reward: String, stamps: Int, presetIndex: Int,
                       perms: PartnerPerms, pin: String) -> PartnerAccount {
        let salt = LolyCrypto.newSalt()
        var account = PartnerAccount(
            partner: partner, shop: shop, username: username, reward: reward,
            stampsNeeded: min(12, max(2, stamps)), presetIndex: presetIndex,
            perms: perms, pinSalt: salt,
            pinHash: LolyCrypto.hashPassword(pin, salt: salt),
            codeId: UUID().uuidString, issuedAt: Date(), createdAt: Date(),
            lastCode: "")
        account.lastCode = PartnerCode.make(account)
        partners.insert(account, at: 0)
        savePartners()
        return account
    }

    /// Save edited partner fields/permissions and mint a fresh code
    /// (new codeId + issuedAt). Pass newPIN to also change the PIN;
    /// otherwise the existing PIN hash is kept, so the PIN stays the same.
    @discardableResult
    func regeneratePartnerCode(_ partner: PartnerAccount, newPIN: String? = nil) -> PartnerAccount {
        var p = partner
        if let newPIN, !newPIN.isEmpty {
            p.pinSalt = LolyCrypto.newSalt()
            p.pinHash = LolyCrypto.hashPassword(newPIN, salt: p.pinSalt)
        }
        p.codeId = UUID().uuidString
        p.issuedAt = Date()
        p.lastCode = PartnerCode.make(p)
        if let i = partners.firstIndex(where: { $0.id == p.id }) {
            partners[i] = p
        } else {
            partners.insert(p, at: 0)
        }
        savePartners()
        return p
    }

    func deletePartner(_ partner: PartnerAccount) {
        partners.removeAll { $0.id == partner.id }
        savePartners()
    }

    private func loadPartners() {
        guard let data = UserDefaults.standard.data(forKey: partnersKey),
              let decoded = try? JSONDecoder().decode([PartnerAccount].self, from: data) else { return }
        partners = decoded
    }
    private func savePartners() {
        if let data = try? JSONEncoder().encode(partners) {
            UserDefaults.standard.set(data, forKey: partnersKey)
        }
    }

    func exportPartnersBackup() -> String {
        guard let data = try? JSONEncoder().encode(partners) else { return "" }
        return String(data: data, encoding: .utf8) ?? ""
    }
    func importPartnersBackup(_ text: String) -> Bool {
        guard let data = text.data(using: .utf8),
              let decoded = try? JSONDecoder().decode([PartnerAccount].self, from: data) else { return false }
        partners = decoded
        savePartners()
        return true
    }

    // MARK: Cashiers (الكاشير) — stored locally on the owner's phone.
    // A cashier reaches the shop device through a #/cashier/ link + 6-digit
    // one-time code (48h). Revoking here only stops issuing/sharing the code
    // from this app; revoking an already-activated device happens from the
    // shop settings until central hosting exists.
    func cashiers(for account: ShopAccount) -> [CashierAccount] {
        cashiers.filter { $0.username == account.username }
    }

    /// Next default name for a shop: "كاشير 1", "كاشير 2", … (skips taken numbers).
    func nextCashierName(for account: ShopAccount) -> String {
        let taken = Set(cashiers(for: account).compactMap { cashier -> Int? in
            let prefix = "كاشير "
            guard cashier.name.hasPrefix(prefix) else { return nil }
            return Int(cashier.name.dropFirst(prefix.count))
        })
        var n = 1
        while taken.contains(n) { n += 1 }
        return "كاشير \(n)"
    }

    @discardableResult
    func createCashier(account: ShopAccount, name: String) -> CashierAccount {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        var cashier = CashierActivation.make(
            siteURL: siteURL, account: account,
            name: trimmed.isEmpty ? nextCashierName(for: account) : trimmed)
        // cashierId is random; regenerate on the (near-impossible) collision.
        while cashiers.contains(where: { $0.id == cashier.id }) {
            cashier = CashierActivation.make(siteURL: siteURL, account: account, name: cashier.name)
        }
        cashiers.insert(cashier, at: 0)
        saveCashiers()
        return cashier
    }

    func revokeCashier(_ cashier: CashierAccount) {
        guard let i = cashiers.firstIndex(where: { $0.id == cashier.id }) else { return }
        cashiers[i].revoked = true
        saveCashiers()
    }

    func deleteCashier(_ cashier: CashierAccount) {
        cashiers.removeAll { $0.id == cashier.id }
        saveCashiers()
    }

    private func loadCashiers() {
        guard let data = UserDefaults.standard.data(forKey: cashiersKey),
              let decoded = try? JSONDecoder().decode([CashierAccount].self, from: data) else { return }
        cashiers = decoded
    }
    private func saveCashiers() {
        if let data = try? JSONEncoder().encode(cashiers) {
            UserDefaults.standard.set(data, forKey: cashiersKey)
        }
    }

    // MARK: Persistence
    private func loadAccounts() {
        guard let data = UserDefaults.standard.data(forKey: accountsKey),
              let decoded = try? JSONDecoder().decode([ShopAccount].self, from: data) else { return }
        accounts = decoded
    }
    private func saveAccounts() {
        if let data = try? JSONEncoder().encode(accounts) {
            UserDefaults.standard.set(data, forKey: accountsKey)
        }
    }

    func exportBackup() -> String {
        guard let data = try? JSONEncoder().encode(accounts) else { return "" }
        return String(data: data, encoding: .utf8) ?? ""
    }
    func importBackup(_ text: String) -> Bool {
        guard let data = text.data(using: .utf8),
              let decoded = try? JSONDecoder().decode([ShopAccount].self, from: data) else { return false }
        accounts = decoded
        saveAccounts()
        return true
    }

    // MARK: Optional central server sync (server/ on always-on hosting)
    var serverConfigured: Bool {
        !serverURL.trimmingCharacters(in: .whitespaces).isEmpty
            && !Keychain.load(key: "loly.adminKey").isEmpty
    }

    private func adminPost(_ path: String, body: [String: Any]) async -> Bool {
        var base = serverURL.trimmingCharacters(in: .whitespacesAndNewlines)
        if base.hasSuffix("/") { base.removeLast() }
        guard let url = URL(string: base + path) else { return false }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(Keychain.load(key: "loly.adminKey"), forHTTPHeaderField: "x-admin-key")
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)
        req.timeoutInterval = 15
        do {
            let (_, response) = try await URLSession.shared.data(for: req)
            return (response as? HTTPURLResponse).map { (200..<300).contains($0.statusCode) } ?? false
        } catch { return false }
    }

    private func markSync(_ username: String, ok: Bool) {
        guard let i = accounts.firstIndex(where: { $0.username == username }) else { return }
        accounts[i].lastSync = ok ? "اتزامن مع السيرفر ✓" : "المزامنة فشلت — اتحفظ على التليفون بس"
        saveAccounts()
        syncMessage = accounts[i].lastSync
    }

    private func syncCreate(_ a: ShopAccount, password: String) async {
        guard serverConfigured else { return }
        let ok = await adminPost("/api/admin/users", body: [
            "username": a.username, "password": password, "shop": a.shop,
            "reward": a.reward, "stampsNeeded": a.stampsNeeded, "plan": a.plan.rawValue,
        ])
        markSync(a.username, ok: ok)
    }
    private func syncUpdate(_ a: ShopAccount) async {
        guard serverConfigured else { return }
        let ok = await adminPost("/api/admin/users/update", body: [
            "username": a.username, "shop": a.shop,
            "reward": a.reward, "stampsNeeded": a.stampsNeeded, "plan": a.plan.rawValue,
        ])
        markSync(a.username, ok: ok)
    }
    private func syncStatus(_ a: ShopAccount) async {
        guard serverConfigured else { return }
        let ok = await adminPost("/api/admin/users/status", body: [
            "username": a.username, "active": a.active,
        ])
        markSync(a.username, ok: ok)
    }
    private func syncDelete(_ a: ShopAccount) async {
        guard serverConfigured else { return }
        _ = await adminPost("/api/admin/users/delete", body: ["username": a.username])
    }

    func testServer() async -> Bool {
        var base = serverURL.trimmingCharacters(in: .whitespacesAndNewlines)
        if base.hasSuffix("/") { base.removeLast() }
        guard let url = URL(string: base + "/api/health") else { return false }
        do {
            let (_, response) = try await URLSession.shared.data(from: url)
            return (response as? HTTPURLResponse)?.statusCode == 200
        } catch { return false }
    }
}
