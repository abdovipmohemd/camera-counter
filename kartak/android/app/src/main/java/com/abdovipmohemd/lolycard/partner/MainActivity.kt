package com.abdovipmohemd.lolycard.partner

import android.Manifest
import android.app.AlertDialog
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.text.InputType
import android.util.Base64
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.util.concurrent.Executors

// ---------- Models ----------

data class Perms(
    val editCard: Boolean,
    val addCustomer: Boolean,
    val scanStamp: Boolean,
    val notifications: Boolean,
    val reports: Boolean
)

data class Partner(
    val partner: String,
    val shop: String,
    val username: String,
    val reward: String,
    val stampsNeeded: Int,
    val presetIndex: Int,
    val perms: Perms,
    val pinSalt: String,
    val pinHash: String,
    val codeId: String,
    val issuedAt: String,
    val rawJson: String
)

data class Customer(
    var name: String,
    var phone: String,
    val code: String,
    var stamps: Int,
    var rewards: Int,
    val createdAt: Long
)

data class Preset(val name: String, val c1: String, val c2: String)

// Same presets as the Loly Card website / iOS app.
val PRESETS = listOf(
    Preset("كرزي", "#B01E30", "#E0643C"),
    Preset("حبري", "#1B2432", "#35507A"),
    Preset("زمردي", "#0B5C46", "#1E9E74"),
    Preset("عنبري", "#9A5B0B", "#E9A13B"),
    Preset("وردي هادي", "#A93A63", "#E58BB0"),
    Preset("سماوي عميق", "#0C5A74", "#2FA3B8"),
    Preset("أسود ذهبي", "#191410", "#8A6D2F"),
    Preset("بنفسجي هادي", "#46357E", "#7C6BD9")
)

class MainActivity : ComponentActivity() {

    // Palette: dark / gold / cream
    private val bg = Color.parseColor("#100E0B")
    private val surface = Color.parseColor("#1C1813")
    private val surface2 = Color.parseColor("#262019")
    private val gold = Color.parseColor("#C9A227")
    private val goldLight = Color.parseColor("#E9C46A")
    private val cream = Color.parseColor("#FFF6E3")
    private val muted = Color.parseColor("#B8A98C")
    private val danger = Color.parseColor("#E0643C")
    private val okGreen = Color.parseColor("#3FBF7F")

    private lateinit var prefs: SharedPreferences
    private var partner: Partner? = null
    private var pendingPartner: Partner? = null
    private var customers = mutableListOf<Customer>()
    private var currentSection = "home"

    private lateinit var contentBox: LinearLayout
    private lateinit var navBox: LinearLayout
    private lateinit var rootBox: LinearLayout

    private var cameraProvider: ProcessCameraProvider? = null
    private var lastScanCode: String = ""
    private var lastScanAt: Long = 0L
    private val analysisExecutor = Executors.newSingleThreadExecutor()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = getSharedPreferences("loly_partner", Context.MODE_PRIVATE)
        loadCustomers()
        partner = prefs.getString("activation_json", null)?.let { parsePartnerJson(it) }

        rootBox = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(bg)
            layoutDirection = View.LAYOUT_DIRECTION_RTL
        }
        val scroll = ScrollView(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f
            )
            isFillViewport = true
        }
        contentBox = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutDirection = View.LAYOUT_DIRECTION_RTL
            setPadding(dp(18), dp(18), dp(18), dp(24))
        }
        scroll.addView(contentBox)
        navBox = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutDirection = View.LAYOUT_DIRECTION_RTL
            setBackgroundColor(surface)
            setPadding(dp(6), dp(8), dp(6), dp(10))
            visibility = View.GONE
        }
        rootBox.addView(scroll)
        rootBox.addView(navBox)
        setContentView(rootBox)

        val p = partner
        if (p == null) showPasteCodeScreen() else showPinScreen(p, isNewCode = false)
    }

    override fun onPause() {
        super.onPause()
        stopCamera()
    }

    override fun onDestroy() {
        super.onDestroy()
        analysisExecutor.shutdown()
    }

    // ---------- Activation code / PIN ----------

    private fun parseActivationCode(input: String): Partner? {
        val clean = input.trim().replace(Regex("\\s+"), "")
        if (!clean.startsWith("LOLYP1.")) return null
        val b64 = clean.removePrefix("LOLYP1.")
        val jsonText = try {
            val normalized = b64.replace('-', '+').replace('_', '/')
            val padded = normalized + "=".repeat((4 - normalized.length % 4) % 4)
            String(Base64.decode(padded, Base64.DEFAULT), Charsets.UTF_8)
        } catch (e: Exception) {
            return null
        }
        return parsePartnerJson(jsonText)
    }

    private fun parsePartnerJson(jsonText: String): Partner? {
        return try {
            val o = JSONObject(jsonText)
            if (o.optInt("v", 0) != 1) return null
            if (o.optString("kind") != "partner") return null
            val pinSalt = o.optString("pinSalt")
            val pinHash = o.optString("pinHash")
            if (pinSalt.isEmpty() || pinHash.isEmpty()) return null
            val pm = o.optJSONObject("perms") ?: JSONObject()
            Partner(
                partner = o.optString("partner", "شريك"),
                shop = o.optString("shop", "المحل"),
                username = o.optString("username", ""),
                reward = o.optString("reward", "مكافأة"),
                stampsNeeded = o.optInt("stampsNeeded", 5).coerceIn(2, 12),
                presetIndex = o.optInt("presetIndex", 6).coerceIn(0, PRESETS.size - 1),
                perms = Perms(
                    editCard = pm.optBoolean("editCard", false),
                    addCustomer = pm.optBoolean("addCustomer", false),
                    scanStamp = pm.optBoolean("scanStamp", false),
                    notifications = pm.optBoolean("notifications", false),
                    reports = pm.optBoolean("reports", false)
                ),
                pinSalt = pinSalt,
                pinHash = pinHash,
                codeId = o.optString("codeId", ""),
                issuedAt = o.optString("issuedAt", ""),
                rawJson = jsonText
            )
        } catch (e: Exception) {
            null
        }
    }

    private fun sha256Hex(text: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(text.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun verifyPin(p: Partner, pin: String): Boolean =
        sha256Hex(p.pinSalt + ":" + pin).equals(p.pinHash, ignoreCase = true)

    // ---------- Effective card settings (local overrides) ----------

    private fun effShop(): String =
        prefs.getString("ov_shop", null)?.takeIf { it.isNotBlank() } ?: (partner?.shop ?: "المحل")

    private fun effReward(): String =
        prefs.getString("ov_reward", null)?.takeIf { it.isNotBlank() } ?: (partner?.reward ?: "مكافأة")

    private fun effStampsNeeded(): Int {
        val v = prefs.getInt("ov_stamps", -1)
        return if (v in 2..12) v else (partner?.stampsNeeded ?: 5)
    }

    private fun effPresetIndex(): Int {
        val v = prefs.getInt("ov_preset", -1)
        return if (v in PRESETS.indices) v else (partner?.presetIndex ?: 6)
    }

    // ---------- Customers storage ----------

    private fun loadCustomers() {
        customers.clear()
        val raw = prefs.getString("customers_json", "[]") ?: "[]"
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                customers.add(
                    Customer(
                        name = o.optString("name"),
                        phone = o.optString("phone"),
                        code = o.optString("code"),
                        stamps = o.optInt("stamps", 0),
                        rewards = o.optInt("rewards", 0),
                        createdAt = o.optLong("createdAt", 0L)
                    )
                )
            }
        } catch (e: Exception) {
            customers.clear()
        }
    }

    private fun saveCustomers() {
        val arr = JSONArray()
        for (c in customers) {
            arr.put(
                JSONObject()
                    .put("name", c.name)
                    .put("phone", c.phone)
                    .put("code", c.code)
                    .put("stamps", c.stamps)
                    .put("rewards", c.rewards)
                    .put("createdAt", c.createdAt)
            )
        }
        prefs.edit().putString("customers_json", arr.toString()).apply()
    }

    private fun newCustomerCode(): String {
        val chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        while (true) {
            val code = "K-" + (1..6).map { chars.random() }.joinToString("")
            if (customers.none { it.code == code }) return code
        }
    }

    // ---------- UI helpers ----------

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    private fun rounded(color: Int, radius: Int = 16, strokeColor: Int? = null): GradientDrawable =
        GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = dp(radius).toFloat()
            setColor(color)
            if (strokeColor != null) setStroke(dp(1), strokeColor)
        }

    private fun gradient(c1: String, c2: String, radius: Int = 20): GradientDrawable =
        GradientDrawable(
            GradientDrawable.Orientation.TL_BR,
            intArrayOf(Color.parseColor(c1), Color.parseColor(c2))
        ).apply { cornerRadius = dp(radius).toFloat() }

    private fun tv(
        text: String, size: Float = 16f, color: Int = cream,
        bold: Boolean = false, gravity: Int = Gravity.START
    ): TextView = TextView(this).apply {
        this.text = text
        textSize = size
        setTextColor(color)
        this.gravity = gravity
        layoutDirection = View.LAYOUT_DIRECTION_RTL
        if (bold) typeface = Typeface.DEFAULT_BOLD
        setLineSpacing(0f, 1.25f)
    }

    private fun space(h: Int = 12): View = View(this).apply {
        layoutParams = LinearLayout.LayoutParams(1, dp(h))
    }

    private fun card(): LinearLayout = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        layoutDirection = View.LAYOUT_DIRECTION_RTL
        background = rounded(surface, 18, Color.parseColor("#3A3122"))
        setPadding(dp(16), dp(16), dp(16), dp(16))
        layoutParams = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(12) }
    }

    private fun goldButton(text: String, onClick: () -> Unit): Button = Button(this).apply {
        this.text = text
        textSize = 16f
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(Color.parseColor("#171310"))
        background = rounded(gold, 14)
        isAllCaps = false
        layoutParams = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, dp(52)
        ).apply { topMargin = dp(8) }
        setOnClickListener { onClick() }
    }

    private fun ghostButton(text: String, onClick: () -> Unit): Button = Button(this).apply {
        this.text = text
        textSize = 15f
        setTextColor(goldLight)
        background = rounded(surface2, 14, Color.parseColor("#4A3F28"))
        isAllCaps = false
        layoutParams = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, dp(48)
        ).apply { topMargin = dp(8) }
        setOnClickListener { onClick() }
    }

    private fun input(hint: String, numeric: Boolean = false, password: Boolean = false, multi: Boolean = false): EditText =
        EditText(this).apply {
            this.hint = hint
            setHintTextColor(muted)
            setTextColor(cream)
            textSize = 16f
            background = rounded(surface2, 14, Color.parseColor("#4A3F28"))
            setPadding(dp(14), dp(12), dp(14), dp(12))
            layoutDirection = View.LAYOUT_DIRECTION_RTL
            gravity = Gravity.START or Gravity.CENTER_VERTICAL
            inputType = when {
                password -> InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
                numeric -> InputType.TYPE_CLASS_NUMBER
                multi -> InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE
                else -> InputType.TYPE_CLASS_TEXT
            }
            if (multi) { minLines = 3; gravity = Gravity.START or Gravity.TOP }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(8) }
        }

    private fun header(title: String, subtitle: String) {
        contentBox.addView(tv("LOLY CARD", 13f, gold, bold = true))
        contentBox.addView(tv(title, 28f, cream, bold = true))
        if (subtitle.isNotEmpty()) contentBox.addView(tv(subtitle, 15f, muted))
        contentBox.addView(space(16))
    }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_LONG).show()

    private fun dialog(title: String, msg: String) {
        AlertDialog.Builder(this)
            .setTitle(title).setMessage(msg)
            .setPositiveButton("تمام", null).show()
    }

    private fun permLabel(name: String, allowed: Boolean): TextView =
        tv((if (allowed) "✓ " else "✕ ") + name, 15f, if (allowed) okGreen else danger)

    // ---------- Login screens ----------

    private fun showPasteCodeScreen() {
        stopCamera()
        navBox.visibility = View.GONE
        contentBox.removeAllViews()
        header("تطبيق الشريك", "Loly Card Partner — الصق كود التفعيل اللي وصلك من صاحب المحل")
        val c = card()
        c.addView(tv("كود التفعيل", 17f, cream, bold = true))
        c.addView(tv("الكود بيبدأ بـ LOLYP1. وجواه بياناتك وصلاحياتك. الصقه زي ما هو من غير تعديل.", 14f, muted))
        val codeInput = input("LOLYP1.…", multi = true)
        c.addView(codeInput)
        c.addView(goldButton("التالي: إدخال الرقم السري") {
            val parsed = parseActivationCode(codeInput.text.toString())
            if (parsed == null) {
                dialog("الكود مش صحيح", "اتأكد إنك لصقت الكود كامل وبيبدأ بـ LOLYP1. ولو لسه مش شغال، اطلب كود جديد من صاحب المحل.")
            } else {
                pendingPartner = parsed
                showPinScreen(parsed, isNewCode = true)
            }
        })
        if (partner != null) {
            c.addView(ghostButton("رجوع للدخول بالكود المحفوظ") {
                showPinScreen(partner!!, isNewCode = false)
            })
        }
        contentBox.addView(c)
        contentBox.addView(tv("البيانات بتتحفظ على جهازك بس. المزامنة بين الأجهزة والعملاء محتاجة استضافة مركزية لسه مش مربوطة.", 13f, muted))
    }

    private fun showPinScreen(p: Partner, isNewCode: Boolean) {
        stopCamera()
        navBox.visibility = View.GONE
        contentBox.removeAllViews()
        header("أهلًا ${p.partner}", "${p.shop} • ${p.username}")
        val c = card()
        c.addView(tv(if (isNewCode) "الكود اتقرأ بنجاح ✓" else "أدخل الرقم السري", 17f, cream, bold = true))
        c.addView(tv("صلاحياتك في الكود ده:", 14f, muted))
        c.addView(space(4))
        c.addView(permLabel("تعديل شكل الكارت", p.perms.editCard))
        c.addView(permLabel("إضافة عملاء", p.perms.addCustomer))
        c.addView(permLabel("سكان وختم QR", p.perms.scanStamp))
        c.addView(permLabel("إشعارات", p.perms.notifications))
        c.addView(permLabel("تقارير", p.perms.reports))
        val pinInput = input("الرقم السري PIN", password = true)
        c.addView(pinInput)
        c.addView(goldButton("دخول") {
            val pin = pinInput.text.toString().trim()
            if (pin.isEmpty()) { toast("اكتب الرقم السري الأول"); return@goldButton }
            if (!verifyPin(p, pin)) {
                dialog("الرقم السري غلط", "الـPIN مش مطابق للكود ده. جرّب تاني أو اطلب الكود والرقم من صاحب المحل.")
                return@goldButton
            }
            partner = p
            pendingPartner = null
            prefs.edit().putString("activation_json", p.rawJson).apply()
            toast("أهلًا بيك يا ${p.partner}")
            showSection("home")
        })
        c.addView(ghostButton("لصق كود تفعيل جديد") { showPasteCodeScreen() })
        contentBox.addView(c)
    }

    // ---------- Navigation / sections ----------

    private fun buildNav() {
        val p = partner ?: return
        navBox.removeAllViews()
        navBox.visibility = View.VISIBLE
        val items = mutableListOf("home" to "الرئيسية", "customers" to "العملاء")
        if (p.perms.scanStamp) items.add("scan" to "سكان وختم")
        if (p.perms.editCard) items.add("edit" to "الكارت")
        if (p.perms.notifications) items.add("notify" to "إشعارات")
        if (p.perms.reports) items.add("reports" to "تقارير")
        for ((key, label) in items) {
            val selected = key == currentSection
            val b = Button(this).apply {
                text = label
                textSize = 13f
                isAllCaps = false
                typeface = if (selected) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
                setTextColor(if (selected) Color.parseColor("#171310") else muted)
                background = rounded(if (selected) gold else surface, 12)
                setPadding(dp(4), dp(6), dp(4), dp(6))
                layoutParams = LinearLayout.LayoutParams(0, dp(46), 1f).apply {
                    marginStart = dp(2); marginEnd = dp(2)
                }
                setOnClickListener { showSection(key) }
            }
            navBox.addView(b)
        }
    }

    private fun showSection(key: String) {
        val p = partner ?: run { showPasteCodeScreen(); return }
        // Permission enforcement (also hidden from nav).
        val lockedMsg = when (key) {
            "scan" -> if (!p.perms.scanStamp) "السكان والختم مقفولين في صلاحياتك. اطلب كود جديد من صاحب المحل لو محتاجهم." else null
            "edit" -> if (!p.perms.editCard) "تعديل شكل الكارت مقفول في صلاحياتك." else null
            "notify" -> if (!p.perms.notifications) "الإشعارات مقفولة في صلاحياتك." else null
            "reports" -> if (!p.perms.reports) "التقارير مقفولة في صلاحياتك." else null
            else -> null
        }
        if (lockedMsg != null) { dialog("قسم مقفول 🔒", lockedMsg); return }
        if (key != "scan") stopCamera()
        currentSection = key
        contentBox.removeAllViews()
        buildNav()
        when (key) {
            "home" -> sectionHome()
            "customers" -> sectionCustomers()
            "scan" -> sectionScan()
            "edit" -> sectionEditCard()
            "notify" -> sectionNotify()
            "reports" -> sectionReports()
        }
    }

    private fun cardPreview(shop: String, reward: String, needed: Int, presetIdx: Int, stamps: Int = 0): LinearLayout {
        val preset = PRESETS[presetIdx.coerceIn(0, PRESETS.size - 1)]
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutDirection = View.LAYOUT_DIRECTION_RTL
            background = gradient(preset.c1, preset.c2, 22)
            setPadding(dp(18), dp(18), dp(18), dp(18))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(12) }
        }
        box.addView(tv("LOLY CARD ★", 12f, Color.parseColor("#FFE9B0"), bold = true))
        box.addView(tv(shop, 24f, Color.WHITE, bold = true))
        box.addView(tv("المكافأة: $reward", 15f, Color.parseColor("#FFF3D6")))
        val dots = (1..needed).joinToString("  ") { if (it <= stamps) "●" else "○" }
        box.addView(tv(dots, 20f, Color.WHITE))
        box.addView(tv("اجمع $needed أختام وخد مكافأتك", 13f, Color.parseColor("#FFF3D6")))
        return box
    }

    // ---------- Home ----------

    private fun sectionHome() {
        val p = partner ?: return
        header("الرئيسية", "أهلًا ${p.partner} — دي لوحتك في ${effShop()}")
        contentBox.addView(cardPreview(effShop(), effReward(), effStampsNeeded(), effPresetIndex()))

        val info = card()
        info.addView(tv("بيانات الشريك", 17f, cream, bold = true))
        info.addView(tv("الشريك: ${p.partner}", 15f, cream))
        info.addView(tv("المحل: ${effShop()}", 15f, cream))
        info.addView(tv("اسم المستخدم: ${p.username}", 15f, cream))
        if (p.codeId.isNotEmpty()) info.addView(tv("رقم الكود: ${p.codeId}", 14f, muted))
        if (p.issuedAt.isNotEmpty()) info.addView(tv("تاريخ إصدار الكود: ${p.issuedAt}", 14f, muted))
        info.addView(space(8))
        info.addView(tv("صلاحياتك", 16f, goldLight, bold = true))
        info.addView(permLabel("تعديل شكل الكارت", p.perms.editCard))
        info.addView(permLabel("إضافة عملاء", p.perms.addCustomer))
        info.addView(permLabel("سكان وختم QR", p.perms.scanStamp))
        info.addView(permLabel("إشعارات", p.perms.notifications))
        info.addView(permLabel("تقارير", p.perms.reports))
        info.addView(tv("الأقسام المقفولة مش بتظهر في الشريط اللي تحت. لو صاحب المحل غيّر صلاحياتك، الصق الكود الجديد من الزرار اللي تحت وهيتحدّث كل حاجة.", 13f, muted))
        contentBox.addView(info)

        val stats = card()
        stats.addView(tv("ملخص سريع (على الجهاز ده)", 17f, cream, bold = true))
        stats.addView(tv("العملاء: ${customers.size}   •   أختام اتوزعت: ${prefs.getInt("total_stamps", 0)}   •   مكافآت: ${prefs.getInt("total_rewards", 0)}", 15f, cream))
        contentBox.addView(stats)

        val actions = card()
        actions.addView(goldButton("لصق كود تفعيل جديد (تحديث الصلاحيات)") { showPasteCodeScreen() })
        actions.addView(ghostButton("قفل التطبيق (طلب PIN تاني)") { showPinScreen(p, isNewCode = false) })
        contentBox.addView(actions)

        contentBox.addView(tv("تنبيه المزامنة: العملاء والأختام محفوظين على جهاز الشريك ده بس (SharedPreferences). من غير استضافة مركزية، جهاز تاني أو صاحب المحل مش هيشوفوا نفس البيانات لحظيًا.", 13f, muted))
    }

    // ---------- Customers ----------

    private fun sectionCustomers() {
        val p = partner ?: return
        header("العملاء", "قائمة العملاء على الجهاز ده — كل عميل له كود K-XXXXXX")

        if (p.perms.addCustomer) {
            val add = card()
            add.addView(tv("إضافة عميل جديد", 17f, cream, bold = true))
            val nameIn = input("اسم العميل")
            val phoneIn = input("رقم الموبايل (اختياري)", numeric = true)
            add.addView(nameIn); add.addView(phoneIn)
            add.addView(goldButton("إضافة العميل") {
                val name = nameIn.text.toString().trim()
                if (name.isEmpty()) { toast("اكتب اسم العميل"); return@goldButton }
                val c = Customer(name, phoneIn.text.toString().trim(), newCustomerCode(), 0, 0, System.currentTimeMillis())
                customers.add(0, c)
                saveCustomers()
                dialog("اتضاف ✓", "العميل ${c.name}\nالكود: ${c.code}\nادّي العميل الكود ده — الختم بيتم بسكان الـQR اللي فيه الكود أو بكتابة الكود يدويًا.")
                showSection("customers")
            })
            contentBox.addView(add)
        } else {
            val locked = card()
            locked.addView(tv("🔒 إضافة العملاء مقفولة في صلاحياتك", 16f, danger, bold = true))
            locked.addView(tv("تقدر تشوف العملاء الموجودين، بس إضافة عميل جديد محتاجة صلاحية من صاحب المحل (كود تفعيل جديد).", 14f, muted))
            contentBox.addView(locked)
        }

        val searchIn = input("ابحث بالاسم أو الكود أو الموبايل")
        contentBox.addView(searchIn)
        val listBox = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutDirection = View.LAYOUT_DIRECTION_RTL
        }
        contentBox.addView(space(10))
        contentBox.addView(listBox)

        fun render(filter: String) {
            listBox.removeAllViews()
            val f = filter.trim().lowercase()
            val shown = customers.filter {
                f.isEmpty() || it.name.lowercase().contains(f) ||
                    it.code.lowercase().contains(f) || it.phone.contains(f)
            }
            if (shown.isEmpty()) {
                listBox.addView(tv(if (customers.isEmpty()) "لسه مفيش عملاء على الجهاز ده." else "مفيش نتائج للبحث ده.", 15f, muted))
                return
            }
            for (c in shown) {
                val box = card()
                val needed = effStampsNeeded()
                box.addView(tv(c.name, 18f, cream, bold = true))
                box.addView(tv(c.code, 16f, goldLight, bold = true))
                if (c.phone.isNotEmpty()) box.addView(tv("📱 ${c.phone}", 14f, muted))
                val dots = (1..needed).joinToString("  ") { if (it <= c.stamps) "●" else "○" }
                box.addView(tv("$dots   (${c.stamps}/$needed)", 16f, cream))
                box.addView(tv("مكافآت خدها قبل كده: ${c.rewards}", 14f, muted))
                if (p.perms.scanStamp) {
                    box.addView(ghostButton("ختم للعميل ده") {
                        stampCustomer(c.code)
                        showSection("customers")
                    })
                }
                listBox.addView(box)
            }
        }
        render("")
        searchIn.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) { render(s?.toString() ?: "") }
            override fun afterTextChanged(s: android.text.Editable?) {}
        })
    }

    // ---------- Stamping ----------

    private fun extractCustomerCode(raw: String): String? {
        val m = Regex("K-[A-Z0-9]{6}", RegexOption.IGNORE_CASE).find(raw.trim())
        return m?.value?.uppercase()
    }

    /** Returns a human message; shows reward dialog when completed. */
    private fun stampCustomer(codeRaw: String): String {
        val code = extractCustomerCode(codeRaw) ?: codeRaw.trim().uppercase()
        val c = customers.firstOrNull { it.code.equals(code, ignoreCase = true) }
            ?: return "الكود $code مش موجود في عملاء الجهاز ده. اتأكد من الكود، أو ضيف العميل الأول لو عندك صلاحية الإضافة."
        val needed = effStampsNeeded()
        c.stamps += 1
        prefs.edit().putInt("total_stamps", prefs.getInt("total_stamps", 0) + 1).apply()
        return if (c.stamps >= needed) {
            c.stamps = 0
            c.rewards += 1
            prefs.edit().putInt("total_rewards", prefs.getInt("total_rewards", 0) + 1).apply()
            saveCustomers()
            val msg = "🎉 ${c.name} كمّل $needed أختام!\nالمكافأة: ${effReward()}\nسلّمه مكافأته، وبدأ كارت جديد من صفر."
            dialog("مكافأة! 🎉", msg)
            msg
        } else {
            saveCustomers()
            val msg = "✓ اتختم لـ ${c.name} (${c.code})\nالأختام: ${c.stamps}/$needed — فاضل ${needed - c.stamps} على «${effReward()}»"
            toast(msg)
            msg
        }
    }

    // ---------- Scan ----------

    private fun sectionScan() {
        header("سكان وختم", "وجّه الكاميرا على QR العميل، أو اكتب كوده يدويًا")
        val result = tv("", 15f, goldLight)
        val camCard = card()
        camCard.addView(tv("كاميرا السكان", 17f, cream, bold = true))
        val preview = PreviewView(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(320)
            ).apply { topMargin = dp(8) }
            scaleType = PreviewView.ScaleType.FILL_CENTER
        }
        camCard.addView(preview)
        camCard.addView(goldButton("تشغيل الكاميرا") { startCamera(preview, result) })
        camCard.addView(ghostButton("إيقاف الكاميرا") { stopCamera(); toast("الكاميرا وقفت") })
        contentBox.addView(camCard)

        val manual = card()
        manual.addView(tv("إدخال يدوي (بديل لو الكاميرا مش متاحة)", 17f, cream, bold = true))
        val codeIn = input("K-XXXXXX")
        manual.addView(codeIn)
        manual.addView(goldButton("ختم بالكود ده") {
            val v = codeIn.text.toString().trim()
            if (v.isEmpty()) { toast("اكتب كود العميل"); return@goldButton }
            result.text = stampCustomer(v)
        })
        contentBox.addView(manual)
        contentBox.addView(result)
        contentBox.addView(tv("ملحوظة: الختم بيتحفظ على جهاز الشريك ده. كارت العميل في المحفظة (Wallet) مش هيتحدّث لحظيًا إلا بعد ربط استضافة مركزية/WalletWallet.", 13f, muted))

        // Auto-start camera if permission already granted.
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            startCamera(preview, result)
        }
    }

    private fun startCamera(preview: PreviewView, result: TextView) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.CAMERA), 101)
            toast("اسمح للكاميرا وبعدين دوس تشغيل الكاميرا تاني")
            return
        }
        val future = ProcessCameraProvider.getInstance(this)
        future.addListener({
            try {
                val provider = future.get()
                cameraProvider = provider
                val previewUseCase = Preview.Builder().build().also {
                    it.setSurfaceProvider(preview.surfaceProvider)
                }
                val scanner = BarcodeScanning.getClient(
                    com.google.mlkit.vision.barcode.BarcodeScannerOptions.Builder()
                        .setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()
                )
                val analysis = ImageAnalysis.Builder()
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                analysis.setAnalyzer(analysisExecutor) { proxy -> analyzeFrame(proxy, scanner, result) }
                provider.unbindAll()
                provider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, previewUseCase, analysis)
            } catch (e: Exception) {
                runOnUiThread { toast("الكاميرا مشتغلتش: ${e.message}. استخدم الإدخال اليدوي.") }
            }
        }, ContextCompat.getMainExecutor(this))
    }

    @OptIn(ExperimentalGetImage::class)
    private fun analyzeFrame(
        proxy: ImageProxy,
        scanner: com.google.mlkit.vision.barcode.BarcodeScanner,
        result: TextView
    ) {
        val mediaImage = proxy.image
        if (mediaImage == null) { proxy.close(); return }
        val image = InputImage.fromMediaImage(mediaImage, proxy.imageInfo.rotationDegrees)
        scanner.process(image)
            .addOnSuccessListener { barcodes ->
                for (b in barcodes) {
                    val raw = b.rawValue ?: continue
                    val code = extractCustomerCode(raw) ?: continue
                    val now = System.currentTimeMillis()
                    if (code == lastScanCode && now - lastScanAt < 4000) continue
                    lastScanCode = code; lastScanAt = now
                    runOnUiThread { result.text = stampCustomer(code) }
                }
            }
            .addOnCompleteListener { proxy.close() }
    }

    private fun stopCamera() {
        try { cameraProvider?.unbindAll() } catch (e: Exception) { /* ignore */ }
    }

    // ---------- Edit card ----------

    private fun sectionEditCard() {
        header("تعديل شكل الكارت", "غيّر الاسم والمكافأة وعدد الأختام واللون — والمعاينة تحت")
        var selectedPreset = effPresetIndex()
        val shopIn = input("اسم المحل").apply { setText(effShop()) }
        val rewardIn = input("المكافأة (مثال: الخامس هدية)").apply { setText(effReward()) }
        val stampsIn = input("عدد الأختام (2 - 12)", numeric = true).apply { setText(effStampsNeeded().toString()) }

        val previewHolder = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutDirection = View.LAYOUT_DIRECTION_RTL
        }
        fun refreshPreview() {
            previewHolder.removeAllViews()
            val needed = stampsIn.text.toString().toIntOrNull()?.coerceIn(2, 12) ?: effStampsNeeded()
            previewHolder.addView(
                cardPreview(
                    shopIn.text.toString().ifBlank { effShop() },
                    rewardIn.text.toString().ifBlank { effReward() },
                    needed, selectedPreset, stamps = minOf(2, needed)
                )
            )
        }

        val form = card()
        form.addView(tv("بيانات الكارت", 17f, cream, bold = true))
        form.addView(shopIn); form.addView(rewardIn); form.addView(stampsIn)
        form.addView(space(10))
        form.addView(tv("لون الكارت", 16f, goldLight, bold = true))
        // Two rows of four preset swatches.
        for (rowStart in listOf(0, 4)) {
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutDirection = View.LAYOUT_DIRECTION_RTL
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT
                ).apply { topMargin = dp(8) }
            }
            for (i in rowStart until minOf(rowStart + 4, PRESETS.size)) {
                val preset = PRESETS[i]
                val swatch = Button(this).apply {
                    text = preset.name
                    textSize = 12f
                    isAllCaps = false
                    setTextColor(Color.WHITE)
                    background = gradient(preset.c1, preset.c2, 14)
                    layoutParams = LinearLayout.LayoutParams(0, dp(52), 1f).apply {
                        marginStart = dp(3); marginEnd = dp(3)
                    }
                    setOnClickListener {
                        selectedPreset = i
                        refreshPreview()
                        toast("اللون: ${preset.name}")
                    }
                }
                row.addView(swatch)
            }
            form.addView(row)
        }
        form.addView(goldButton("حفظ شكل الكارت") {
            val needed = stampsIn.text.toString().toIntOrNull()
            if (shopIn.text.toString().isBlank() || rewardIn.text.toString().isBlank()) {
                toast("اسم المحل والمكافأة لازم يتمّلوا"); return@goldButton
            }
            if (needed == null || needed !in 2..12) {
                toast("عدد الأختام لازم يكون من 2 لـ 12"); return@goldButton
            }
            prefs.edit()
                .putString("ov_shop", shopIn.text.toString().trim())
                .putString("ov_reward", rewardIn.text.toString().trim())
                .putInt("ov_stamps", needed)
                .putInt("ov_preset", selectedPreset)
                .apply()
            toast("اتحفظ شكل الكارت على الجهاز ده ✓")
            showSection("home")
        })
        form.addView(ghostButton("رجوع لبيانات كود التفعيل الأصلية") {
            prefs.edit().remove("ov_shop").remove("ov_reward")
                .remove("ov_stamps").remove("ov_preset").apply()
            toast("رجعنا لبيانات الكود")
            showSection("edit")
        })
        contentBox.addView(form)
        contentBox.addView(tv("معاينة الكارت", 16f, goldLight, bold = true))
        contentBox.addView(space(6))
        contentBox.addView(previewHolder)
        refreshPreview()
        val watcher = object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) { refreshPreview() }
            override fun afterTextChanged(s: android.text.Editable?) {}
        }
        shopIn.addTextChangedListener(watcher)
        rewardIn.addTextChangedListener(watcher)
        stampsIn.addTextChangedListener(watcher)
        contentBox.addView(tv("الحفظ هنا على جهاز الشريك بس. تحديث كروت العملاء في المحفظة محتاج استضافة مركزية/WalletWallet.", 13f, muted))
    }

    // ---------- Notifications ----------

    private fun sectionNotify() {
        header("الإشعارات", "جهّز رسالة للعملاء — واقرأ التنبيه اللي تحت بصراحة")
        val warn = card()
        warn.addView(tv("⚠️ بصراحة: الإرسال الحقيقي للعملاء لسه مش شغال", 16f, danger, bold = true))
        warn.addView(tv("من غير استضافة مركزية مربوطة وخدمة محفظة (WalletWallet) مفعّلة، التطبيق ده يقدر يعمل إشعار على جهاز الشريك نفسه ويجهّز رسالة جاهزة للنسخ/المشاركة (واتساب مثلًا)، لكنه مش هيبعت إشعار لكروت العملاء في محفظتهم.", 14f, cream))
        contentBox.addView(warn)

        val form = card()
        val titleIn = input("عنوان الرسالة").apply { setText("عرض من ${effShop()} ★") }
        val bodyIn = input("نص الرسالة", multi = true).apply {
            setText("أهلًا بيك في ${effShop()}! اجمع ${effStampsNeeded()} أختام وخد «${effReward()}». مستنيينك.")
        }
        form.addView(titleIn); form.addView(bodyIn)
        form.addView(goldButton("إنشاء إشعار على الجهاز ده") {
            showLocalNotification(titleIn.text.toString(), bodyIn.text.toString())
            logNotification(titleIn.text.toString(), bodyIn.text.toString())
            toast("اتعمل الإشعار على الجهاز (تجربة محلية)")
            showSection("notify")
        })
        form.addView(ghostButton("نسخ الرسالة") {
            val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            cm.setPrimaryClip(ClipData.newPlainText("loly", titleIn.text.toString() + "\n" + bodyIn.text.toString()))
            toast("اتنسخت ✓ الصقها في واتساب أو أي مكان")
        })
        form.addView(ghostButton("مشاركة الرسالة") {
            val intent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, titleIn.text.toString() + "\n" + bodyIn.text.toString())
            }
            startActivity(Intent.createChooser(intent, "شارك الرسالة"))
        })
        contentBox.addView(form)

        val log = prefs.getString("notif_log", "") ?: ""
        if (log.isNotBlank()) {
            val logCard = card()
            logCard.addView(tv("آخر رسائل اتجهزت على الجهاز", 16f, cream, bold = true))
            logCard.addView(tv(log, 14f, muted))
            contentBox.addView(logCard)
        }
    }

    private fun logNotification(title: String, body: String) {
        val old = prefs.getString("notif_log", "") ?: ""
        val entry = "• $title — $body"
        val merged = (entry + "\n" + old).lines().filter { it.isNotBlank() }.take(10).joinToString("\n")
        prefs.edit().putString("notif_log", merged).apply()
    }

    private fun showLocalNotification(title: String, body: String) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 102)
        }
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(
                NotificationChannel("loly_partner", "Loly Card Partner", NotificationManager.IMPORTANCE_DEFAULT)
            )
        }
        val notif = NotificationCompat.Builder(this, "loly_partner")
            .setSmallIcon(android.R.drawable.star_big_on)
            .setContentTitle(title.ifBlank { "Loly Card" })
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .build()
        nm.notify((System.currentTimeMillis() % 100000).toInt(), notif)
    }

    // ---------- Reports ----------

    private fun sectionReports() {
        header("التقارير", "أرقام الجهاز ده بس — من غير استضافة مفيش تجميع من أجهزة تانية")
        val totalStamps = prefs.getInt("total_stamps", 0)
        val totalRewards = prefs.getInt("total_rewards", 0)
        val currentStamps = customers.sumOf { it.stamps }
        val nearReward = customers.count { it.stamps >= effStampsNeeded() - 1 && it.stamps > 0 }

        fun statCard(label: String, value: String): LinearLayout {
            val c = card()
            c.addView(tv(value, 30f, goldLight, bold = true))
            c.addView(tv(label, 15f, muted))
            return c
        }
        contentBox.addView(statCard("عميل مسجل على الجهاز", customers.size.toString()))
        contentBox.addView(statCard("ختم اتوزع من أول ما التطبيق اشتغل هنا", totalStamps.toString()))
        contentBox.addView(statCard("مكافأة اتسلّمت", totalRewards.toString()))
        contentBox.addView(statCard("أختام حالية لسه على الكروت", currentStamps.toString()))
        contentBox.addView(statCard("عميل فاضله ختم واحد أو أقل على المكافأة", nearReward.toString()))

        val top = customers.sortedByDescending { it.rewards * 100 + it.stamps }.take(5)
        if (top.isNotEmpty()) {
            val c = card()
            c.addView(tv("أكتر عملاء نشاطًا", 17f, cream, bold = true))
            for (cust in top) {
                c.addView(tv("${cust.name} (${cust.code}) — أختام ${cust.stamps}/${effStampsNeeded()} • مكافآت ${cust.rewards}", 15f, cream))
            }
            contentBox.addView(c)
        }
    }
}
