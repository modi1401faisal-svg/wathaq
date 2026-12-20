/* ============================================================
   وَثِّق — منصة توثيق وأرشفة مشاريع أمانة الأحساء
   ملف المنطق — كل وظائف التطبيق والربط بالسحابة (Appwrite)
   الدخول بحسابات الموظفين — لا توجد أي مفاتيح سرية في هذا الملف

   نظام الدخول: اسم الموظف + كلمة المرور (بدون بريد إلكتروني)
   - أي اسم جديد يُنشئ حساباً مستقلاً تلقائياً عند أول دخول
   - كلمة المرور العامة للموظفين: watheq1
     (تُحوَّل داخلياً إلى watheq1wq عند إرسالها للسحابة لأن المنصة
      تشترط كلمة مرور بطول 8 أحرف على الأقل)
   - يستطيع كل موظف تغيير كلمة مروره لاحقاً من زر «كلمة المرور»

   التقارير:
   - تضمين الصور مفعّل افتراضياً — التقرير بالصور: صفحة لكل مقاول
     (تضم مشاريع المقاول مع صورها وبياناتها، وتكمل في صفحات تالية عند الحاجة)
   - أزرار «تعديل» و«حذف» داخل معاينة التقرير (على الشاشة فقط —
     لا تُطبع في PDF ولا تُنسخ إلى Word)
   - زر «استخراج الصور»: تنزيل صور المشاريع كملفات مستقلة لبرامج أخرى
   - مخطط إحصائيات في لوحة المعلومات وداخل التقرير (PDF و Word)

   إصلاح الجوال (iPhone و Safari وجميع متصفحات iOS):
   - السبب: متصفحات iOS تحجب «كوكيز الطرف الثالث»، فلا يُحفظ كوكي الجلسة
     القادم من سحابة Appwrite ولا يُرسل — لذلك كان الدخول يبدو بلا أي
     استجابة على الجوال رغم عمله تماماً على الكمبيوتر.
   - الحل: نفس آلية حزمة Appwrite الرسمية (X-Fallback-Cookies):
     السحابة ترسل بيانات الجلسة في ترويسة الاستجابة، نخزّنها محلياً
     في المتصفح (localStorage) ونرسلها في ترويسة كل طلب لاحق،
     فيعمل الدخول والصور والتقارير على الجوال دون أي تغيير
     في قاعدة البيانات أو الحسابات أو بيانات الموظفين.
   - كما أُضيفت معالجة مرئية لكل الأخطاء (لا فشل صامت بعد الآن)،
     وربط مباشر بزر «تسجيل الدخول» بجانب حدث النموذج لضمان العمل على كل الأجهزة.
   ============================================================ */

// ========================= 1) الإعدادات العامة (معرّفات عامة فقط) =========================

const ENDPOINT   = "https://fra.cloud.appwrite.io/v1";   // عنوان السحابة
const PROJECT_ID = "6b2241c40017e2b61aa7";               // معرّف المشروع (عام - ليس سراً)
const DATABASE_ID = "6b2248b700258bb3d085";              // معرّف قاعدة البيانات
const COLLECTION_ID = "6b224905001d0729ef7e";            // معرّف جدول المشاريع
const BUCKET_ID  = "project-images";                     // معرّف مستودع الصور

// رابط شعار الأمانة (مفتوح للجمهور - يظهر في كل شاشة وفي التقارير)
const LOGO_URL = ENDPOINT + "/storage/buckets/" + BUCKET_ID + "/files/logo-ahsa/view?project=" + PROJECT_ID;

// التصنيفات الثلاثة + أخرى
const CATS = {
  electricity_company: { label: "شركة الكهرباء السعودية",  short: "كهرباء",    cls: "cat-electricity" },
  water_company:       { label: "شركة المياه الوطنية",     short: "مياه",      cls: "cat-water" },
  telecom_company:     { label: "شركة الاتصالات السعودية", short: "اتصالات",   cls: "cat-telecom" },
  other:               { label: "أخرى",                    short: "أخرى",      cls: "cat-other" },
};

// ========================= 1-ب) نظام الدخول باسم الموظف =========================

// كلمة المرور التي يكتبها الموظف (عامة للجميع)
const GATE_PASSWORD = "watheq1";
// الكلمة الفعلية المحفوظة في السحابة — منصة Appwrite تشترط 8 أحرف فأكثر
const REAL_PASSWORD = GATE_PASSWORD + "wq";
// نطاق بريد داخلي (وهمي) يُشتق من الاسم — لا يُستخدم للمراسلة إطلاقاً
const EMAIL_DOMAIN = "@watheq.app";

// جدول تحويل الحروف العربية إلى لاتينية (لإنشاء بريد ثابت من الاسم)
const AR_MAP = {
  "ا":"a","أ":"a","إ":"i","آ":"a","ٱ":"a","ب":"b","ت":"t","ث":"th","ج":"j","ح":"h",
  "خ":"kh","د":"d","ذ":"dh","ر":"r","ز":"z","س":"s","ش":"sh","ص":"s","ض":"d","ط":"t",
  "ظ":"z","ع":"a","غ":"gh","ف":"f","ق":"q","ك":"k","ل":"l","م":"m","ن":"n","ه":"h",
  "و":"w","ي":"y","ى":"a","ة":"h","ء":"","ئ":"y","ؤ":"w",
  "َ":"","ُ":"","ِ":"","ّ":"","ْ":"","ً":"","ٌ":"","ٍ":"","ٰ":"","ـ":"",
};

// تحويل اسم الموظف إلى بريد ثابت (نفس الاسم يعطي نفس الحساب دائماً)
function nameToEmail(name) {
  const clean = String(name || "").trim().replace(/[\u064B-\u0652\u0670\u0640]/g, "");
  let out = "";
  for (const ch of clean) {
    if (Object.prototype.hasOwnProperty.call(AR_MAP, ch)) { out += AR_MAP[ch]; continue; }
    const low = ch.toLowerCase();
    if (/[a-z0-9]/.test(low)) out += low;
  }
  out = out.replace(/[^a-z0-9]/g, "");
  if (out.length < 2) return null;
  if (out.length > 50) out = out.slice(0, 50);
  return out + EMAIL_DOMAIN;
}

// ========================= 2) أدوات مساعدة =========================

const $ = (id) => document.getElementById(id);

// حماية من رموز HTML الخطرة
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// معرّف فريد قصير
function uid() {
  return "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ترجمة أخطاء السحابة إلى رسائل عربية
function translateError(err) {
  const code = (err && (err.type || err.code)) || "";
  const map = {
    user_invalid_credentials: "اسم الموظف أو كلمة المرور غير صحيحة",
    user_already_exists: "هذا الاسم مستخدم بالفعل — جرّب الدخول مباشرة",
    user_session_not_found: "انتهت الجلسة — سجّل الدخول من جديد",
    user_unauthorized: "لا تملك صلاحية تنفيذ هذا الإجراء",
    general_rate_limit_exceeded: "محاولات كثيرة — انتظر لحظة ثم أعد المحاولة",
    storage_file_not_found: "الملف غير موجود في السحابة",
    document_missing_attributes: "تأكد من تعبئة الحقول الإلزامية (اسم المشروع والجهة المالكة)",
    general_argument_invalid: "بيانات غير صحيحة — راجع الحقول المدخلة",
  };
  if (map[code]) return map[code];
  return (err && err.message) || "تعذر إتمام العملية — حاول من جديد";
}

// ========================= 2-أ) بديل الكوكيز للجوال (iPhone/Safari) =========================

// متصفحات iOS تحجب كوكيز الطرف الثالث، فنخزن بيانات الجلسة محلياً ونرسلها
// في ترويسة X-Fallback-Cookies — وهي نفس آلية حزمة Appwrite الرسمية
// (يستخدم نفس المفتاح cookieFallback لتوافق الجلسات مع الحزمة الرسمية)
const FALLBACK_KEY = "cookieFallback";

function getFallback() {
  try { return window.localStorage.getItem(FALLBACK_KEY) || ""; } catch (e) { return ""; }
}

function saveFallback(value) {
  if (!value) return;
  try { window.localStorage.setItem(FALLBACK_KEY, String(value)); } catch (e) {}
}

function clearFallback() {
  try { window.localStorage.removeItem(FALLBACK_KEY); } catch (e) {}
}

// نداء موحد للسحابة (بدون أي مكتبات خارجية)
async function api(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const fallback = getFallback();
  let res;
  try {
    res = await fetch(ENDPOINT + path, {
      method: options.method || "GET",
      credentials: "include",
      headers: Object.assign(
        { "X-Appwrite-Project": PROJECT_ID },
        isForm ? {} : { "Content-Type": "application/json" },
        fallback ? { "X-Fallback-Cookies": fallback } : {},
        options.headers || {}
      ),
      body: isForm ? options.body : options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch (e) {
    const err = new Error("تعذر الاتصال بالسحابة — تحقق من اتصال الإنترنت");
    err.code = "network";
    throw err;
  }
  // السحابة ترسل بيانات الجلسة للمتصفحات التي تحجب الكوكيز — نخزنها فوراً
  const fbResp = res.headers.get("X-Fallback-Cookies");
  if (fbResp) saveFallback(fbResp);
  if (res.status === 401 && !options.pass401) {
    // الجلسة غير صالحة — نحذف النسخة المحلية القديمة ثم نطلب الدخول من جديد
    clearFallback();
    const err = new Error("انتهت الجلسة — سجّل الدخول من جديد");
    err.code = "user_session_not_found";
    throw err;
  }
  if (!res.ok) {
    let e = {};
    try { e = await res.json(); } catch (ignore) {}
    const err = new Error(translateError(e));
    err.code = e.type || "";
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

// نداء يعيد ملفاً (لتحميل الصور محميّة بالجلسة)
async function apiBlob(path) {
  const fallback = getFallback();
  const res = await fetch(ENDPOINT + path, {
    credentials: "include",
    headers: Object.assign(
      { "X-Appwrite-Project": PROJECT_ID },
      fallback ? { "X-Fallback-Cookies": fallback } : {}
    ),
  });
  if (!res.ok) throw new Error("تعذر تحميل الصورة");
  return res.blob();
}

// إشعار عائم
let toastTimer = null;
function toast(msg, isError) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  t.style.borderColor = isError ? "var(--burgundy)" : "var(--gold)";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 3200);
}

// مؤشر المزامنة
function syncBusy(on) {
  const s = $("sync-indicator");
  s.classList.toggle("loading", !!on);
  s.title = on ? "جارٍ المزامنة مع السحابة..." : "البيانات محدثة";
}

// ========================= 3) الجلسة والدخول =========================

let currentUser = null;

async function initSession() {
  adaptLoginScreen();
  bindEvents();
  try {
    currentUser = await api("/account");
    await enterApp();
  } catch (e) {
    setTimeout(() => {
      $("splash").classList.add("hidden");
      $("login-screen").classList.remove("hidden");
    }, 900);
  }
}

async function enterApp() {
  $("splash").classList.add("hidden");
  $("login-screen").classList.add("hidden");
  $("app").classList.remove("hidden");
  $("user-name").textContent = currentUser.name || currentUser.email || "";
  $("report-author").value = currentUser.name || "";
  await refreshData(true);
}

// تجهيز شاشة الدخول: حقل اسم الموظف بدل البريد الإلكتروني + سطر الإدارة
function adaptLoginScreen() {
  const input = $("login-email");
  if (!input) return;
  input.type = "text";
  input.placeholder = "مثال: عبدالله الشهري";
  input.autocomplete = "username";
  const label = document.querySelector('label[for="login-email"]');
  if (label) label.textContent = "اسم الموظف";
  // سطر الإدارة تحت عنوان المنصة في الصفحة الرئيسية (شاشة الدخول)
  const sub = document.querySelector(".login-sub");
  if (sub && !$("login-dept")) {
    const dept = document.createElement("p");
    dept.id = "login-dept";
    dept.textContent = "مختبر جودة المشاريع — الإدارة العامة لجودة المشاريع";
    dept.style.cssText =
      "margin:4px 0 0;color:#C9A961;font-weight:700;font-size:13.5px;letter-spacing:.2px";
    sub.insertAdjacentElement("afterend", dept);
  }
  const note = document.querySelector(".login-note");
  if (note) note.textContent = "أدخل اسمك وكلمة المرور";
}

// تسجيل الدخول باسم الموظف (مع إنشاء الحساب تلقائياً أول مرة)
// loginBusy يمنع التنفيذ المزدوج لأن الزر مربوط بحدثي click و submit معاً
let loginBusy = false;
async function doLogin(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  if (loginBusy) return;
  const name = $("login-email").value.trim();
  const typed = $("login-password").value;
  const errBox = $("login-error");
  const btn = $("btn-login");
  errBox.classList.add("hidden");

  const fail = (msg) => {
    errBox.textContent = msg;
    errBox.classList.remove("hidden");
  };

  const email = nameToEmail(name);
  if (!email) { fail("اكتب اسمك بشكل صحيح (حرفان على الأقل)"); return; }

  // من كتب كلمة المرور العامة نرسل الكلمة الفعلية المكافئة لها
  const isGate = typed === GATE_PASSWORD;
  const authPass = isGate ? REAL_PASSWORD : typed;

  loginBusy = true;
  btn.disabled = true;
  btn.textContent = "جارٍ الدخول...";
  try {
    try {
      await api("/account/sessions/email", { method: "POST", pass401: true, body: { email, password: authPass } });
    } catch (e) {
      const badCreds = e.status === 401 || e.code === "user_invalid_credentials";
      if (!isGate) {
        fail(badCreds ? "كلمة المرور غير صحيحة" : e.message);
        return;
      }
      if (!badCreds) { fail(e.message); return; }
      // اسم جديد + كلمة المرور العامة → إنشاء الحساب تلقائياً ثم الدخول
      try {
        await api("/account", { method: "POST", body: { userId: uid(), email, password: REAL_PASSWORD, name: name } });
        await api("/account/sessions/email", { method: "POST", pass401: true, body: { email, password: REAL_PASSWORD } });
        toast("مرحباً " + name + "! تم إنشاء حسابك — يمكنك تغيير كلمة المرور من زر «كلمة المرور» أعلى الصفحة");
      } catch (e2) {
        if (e2.code === "user_already_exists") {
          fail("هذا الاسم له كلمة مرور شخصية — استخدمها، أو اطلب من المسؤول إعادة تعيين الحساب");
        } else {
          fail(e2.message);
        }
        return;
      }
    }
    currentUser = await api("/account");
    await enterApp();
  } catch (e) {
    // أي خطأ غير متوقع يظهر للموظف بنص واضح — لا فشل صامت (سبب مشكلة الجوال السابقة)
    fail(translateError(e));
  } finally {
    loginBusy = false;
    btn.disabled = false;
    btn.textContent = "تسجيل الدخول";
  }
}

// الخروج
async function doLogout() {
  try { await api("/account/sessions/current", { method: "DELETE", pass401: true }); } catch (ignore) {}
  clearFallback();
  location.reload();
}

// ========================= 3-ب) تغيير كلمة المرور =========================

function buildPasswordUI() {
  // زر في الترويسة بجانب زر الخروج
  const bar = document.querySelector(".topbar-actions");
  if (bar && !$("btn-pass")) {
    const b = document.createElement("button");
    b.id = "btn-pass";
    b.className = "btn-ghost";
    b.textContent = "كلمة المرور";
    b.title = "تغيير كلمة المرور الخاصة بك";
    bar.insertBefore(b, $("btn-logout"));
    b.addEventListener("click", () => {
      $("pass-error").classList.add("hidden");
      $("pass-overlay").classList.remove("hidden");
      $("pass-current").focus();
    });
  }
  // نافذة تغيير كلمة المرور
  if (!$("pass-overlay")) {
    const ov = document.createElement("div");
    ov.id = "pass-overlay";
    ov.className = "overlay hidden";
    ov.innerHTML =
      '<div class="modal modal-small">' +
        "<h3>تغيير كلمة المرور</h3>" +
        '<form id="pass-form">' +
          '<label for="pass-current">كلمة المرور الحالية</label>' +
          '<input type="password" id="pass-current" required autocomplete="current-password">' +
          '<label for="pass-new">كلمة المرور الجديدة (8 أحرف على الأقل)</label>' +
          '<input type="password" id="pass-new" required minlength="8" autocomplete="new-password">' +
          '<label for="pass-confirm">تأكيد كلمة المرور الجديدة</label>' +
          '<input type="password" id="pass-confirm" required minlength="8" autocomplete="new-password">' +
          '<div id="pass-error" class="error-box hidden"></div>' +
          '<div class="modal-actions">' +
            '<button type="button" id="pass-cancel" class="btn-ghost">إلغاء</button>' +
            '<button type="submit" id="pass-save" class="btn-primary">حفظ</button>' +
          "</div>" +
        "</form>" +
      "</div>";
    document.body.appendChild(ov);
    $("pass-cancel").addEventListener("click", closePassModal);
    ov.addEventListener("click", (e) => { if (e.target === ov) closePassModal(); });
    $("pass-form").addEventListener("submit", saveNewPassword);
  }
}

function closePassModal() {
  $("pass-overlay").classList.add("hidden");
  $("pass-current").value = "";
  $("pass-new").value = "";
  $("pass-confirm").value = "";
  $("pass-error").classList.add("hidden");
}

async function saveNewPassword(ev) {
  ev.preventDefault();
  const errBox = $("pass-error");
  errBox.classList.add("hidden");
  const current = $("pass-current").value;
  const new1 = $("pass-new").value;
  const new2 = $("pass-confirm").value;
  if (new1 !== new2) {
    errBox.textContent = "كلمتا المرور الجديدتان غير متطابقتين";
    errBox.classList.remove("hidden");
    return;
  }
  if (new1 === GATE_PASSWORD || new1 === REAL_PASSWORD) {
    errBox.textContent = "اختر كلمة مرور شخصية مختلفة عن كلمة المرور العامة";
    errBox.classList.remove("hidden");
    return;
  }
  const btn = $("pass-save");
  btn.disabled = true;
  btn.textContent = "جارٍ الحفظ...";
  try {
    // إن كانت الحالية هي كلمة المرور العامة نرسل المكافئة الفعلية لها
    const oldPw = current === GATE_PASSWORD ? REAL_PASSWORD : current;
    await api("/account/password", { method: "PATCH", pass401: true, body: { password: new1, oldPassword: oldPw } });
    closePassModal();
    toast("تم تغيير كلمة المرور بنجاح — استخدمها في الدخول القادم");
  } catch (e) {
    errBox.textContent =
      e.status === 401 || e.code === "user_invalid_credentials"
        ? "كلمة المرور الحالية غير صحيحة"
        : e.message;
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "حفظ";
  }
}

// ========================= 3-ج) أدوات التقارير: الصور افتراضياً + استخراج الصور =========================

function buildReportTools() {
  // تضمين الصور في التقرير مفعّل افتراضياً (يمكن إلغاؤه يدوياً)
  const cb = $("report-images");
  if (cb) {
    cb.checked = true;
    // تحديث نص الخيار ليعكس أسلوب الصفحة لكل مقاول
    const line = cb.closest(".check-line");
    if (line) {
      line.textContent = "";
      line.appendChild(cb);
      line.appendChild(document.createTextNode(" تقرير بالصور (صفحة لكل مقاول مع صور مشاريعه)"));
    }
  }
  // إخفاء أزرار التعديل والحذف وشريط التنبيه عند الطباعة أو حفظ PDF
  if (!document.getElementById("rp-tools-style")) {
    const st = document.createElement("style");
    st.id = "rp-tools-style";
    st.textContent = "@media print { .rp-tools, .rp-notice { display:none !important; } }";
    document.head.appendChild(st);
  }
  // زر استخراج الصور بجانب أزرار التقرير
  const actions = document.querySelector(".report-actions");
  if (actions && !$("btn-report-images")) {
    const b = document.createElement("button");
    b.id = "btn-report-images";
    b.type = "button";
    b.className = "btn-ghost";
    b.textContent = "استخراج الصور";
    b.title = "تنزيل صور المشاريع كملفات مستقلة لعمل تقارير في برامج أخرى";
    actions.appendChild(b);
    b.addEventListener("click", extractImages);
  }
}

// استخراج الصور: تنزيل صور المشاريع ضمن نطاق التقرير كملفات مستقلة على الجهاز
async function extractImages() {
  const list = reportList().filter((p) => p.imageUrl);
  if (!list.length) { toast("لا توجد صور ضمن النطاق المحدد", true); return; }
  const btn = $("btn-report-images");
  const oldLabel = btn.textContent;
  btn.disabled = true;
  syncBusy(true);
  let done = 0, failed = 0;
  try {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      btn.textContent = "جارٍ التنزيل " + (i + 1) + "/" + list.length + "...";
      try {
        const fileId = (String(p.imageUrl).match(/\/files\/([^\/?]+)/) || [])[1];
        if (!fileId) throw new Error("no-file");
        const blob = await apiBlob("/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view");
        let ext = String(blob.type || "image/jpeg").split("/").pop() || "jpeg";
        if (ext === "jpeg") ext = "jpg";
        if (ext === "svg+xml") ext = "svg";
        const c = CATS[p.category] || CATS.other;
        const safe = (p.projectName || "مشروع").replace(/[\\\/:*?"<>|]/g, " ").trim().slice(0, 60) || "مشروع";
        const name = String(i + 1).padStart(2, "0") + "-" + c.short + "-" + safe + "." + ext;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        done++;
      } catch (e) { failed++; }
      await new Promise((r) => setTimeout(r, 500));
    }
    if (done) {
      toast("تم تنزيل " + done + " صورة إلى مجلد التنزيلات" + (failed ? " — تعذّرت " + failed + " صورة" : ""));
    } else {
      toast("تعذر تنزيل الصور — حاول من جديد", true);
    }
  } finally {
    syncBusy(false);
    btn.disabled = false;
    btn.textContent = oldLabel;
  }
}

// ========================= 4) تحميل البيانات وعرضها =========================

let projects = [];            // كل المشاريع محملة من السحابة
const blobCache = new Map();  // ذاكرة مؤقتة لروابط الصور المحمية

async function fetchAll() {
  const out = [];
  let offset = 0;
  for (;;) {
    const res = await api(
      "/databases/" + DATABASE_ID + "/collections/" + COLLECTION_ID +
      "/documents?limit=100&offset=" + offset
    );
    out.push(...(res.documents || []));
    if (!res.documents || res.documents.length < 100) break;
    offset += 100;
  }
  // الأحدث أولاً
  out.sort((a, b) => String(b.$createdAt || "").localeCompare(String(a.$createdAt || "")));
  return out.map((d) => ({
    id: d.$id,
    projectName: d.projectName || "",
    category: d.category || "other",
    contractorName: d.contractorName || "",
    location: d.location || "",
    projectDate: d.projectDate ? String(d.projectDate).slice(0, 10) : "",
    notes: d.notes || "",
    imageUrl: d.imageUrl || "",
    fileName: d.fileName || "",
    enteredBy: d.enteredBy || "",
    createdAt: d.$createdAt || "",
  }));
}

async function refreshData(silent) {
  if (!silent) toast("جارٍ التحديث من السحابة...");
  syncBusy(true);
  try {
    projects = await fetchAll();
    renderDashboard();
    renderProjects();
  } catch (e) {
    if (e.code === "user_session_not_found") { showLoginAgain(); return; }
    toast(e.message, true);
  } finally {
    syncBusy(false);
  }
}

function showLoginAgain() {
  $("app").classList.add("hidden");
  $("login-screen").classList.remove("hidden");
}

// لوحة المعلومات
function renderDashboard() {
  const counts = { electricity_company: 0, water_company: 0, telecom_company: 0, other: 0 };
  projects.forEach((p) => { if (counts[p.category] !== undefined) counts[p.category]++; });
  $("stat-total").textContent = projects.length;
  $("stat-electricity").textContent = counts.electricity_company;
  $("stat-water").textContent = counts.water_company;
  $("stat-telecom").textContent = counts.telecom_company;
  $("stat-other").textContent = counts.other;
  const recent = $("recent-grid");
  const first = projects.slice(0, 6);
  recent.innerHTML = first.length
    ? first.map((p) => cardHtml(p)).join("")
    : '<div class="empty" style="grid-column:1/-1">لا توجد مشاريع بعد — ابدأ من تبويب «المشاريع»</div>';
  resolveImagesIn(recent);
  renderStats();
}

// شعار الإدارة أعلى الصفحة الرئيسية (لوحة المعلومات)
function buildDeptBanner() {
  const view = $("view-dashboard");
  if (!view || $("dept-banner")) return;
  const b = document.createElement("div");
  b.id = "dept-banner";
  b.style.cssText =
    "background:#FFFFFF;border:1px solid #E3D9BF;border-right:5px solid #C9A961;" +
    "border-radius:12px;padding:12px 16px;margin-bottom:16px";
  b.innerHTML =
    '<div style="color:#1B2A4E;font-weight:800;font-size:16px">مختبر جودة المشاريع</div>' +
    '<div style="color:#8B6F47;font-size:12.5px;margin-top:2px">الإدارة العامة لجودة المشاريع — أمانة الأحساء</div>';
  view.insertBefore(b, view.firstChild);
}

// مخطط الإحصائيات في لوحة المعلومات (يُبنى مرة واحدة ويُحدّث مع كل مزامنة)
function buildStatsUI() {
  const view = $("view-dashboard");
  if (!view || $("stats-chart")) return;
  const box = document.createElement("div");
  box.id = "stats-chart";
  box.style.cssText =
    "background:#FFFFFF;border:1px solid #E3D9BF;border-radius:14px;padding:16px 18px;margin-top:18px;box-shadow:0 2px 10px rgba(27,42,78,0.06)";
  const h = document.createElement("h3");
  h.textContent = "الإحصائيات — توزيع المشاريع";
  h.style.cssText = "margin:0 0 10px;color:#1B2A4E;font-size:16px";
  const holder = document.createElement("div");
  holder.id = "stats-bars";
  box.appendChild(h);
  box.appendChild(holder);
  const title = view.querySelector(".section-title");
  if (title) view.insertBefore(box, title);
  else view.appendChild(box);
}

function renderStats() {
  const holder = $("stats-bars");
  if (!holder) return;
  const counts = { electricity_company: 0, water_company: 0, telecom_company: 0, other: 0 };
  projects.forEach((p) => { if (counts[p.category] !== undefined) counts[p.category]++; });
  const total = projects.length || 1;
  const colors = { electricity_company: "#C9A961", water_company: "#8B6F47", telecom_company: "#1B2A4E", other: "#A89B7E" };
  const rows = Object.keys(CATS).map((key) => {
    const c = CATS[key];
    const n = counts[key];
    const pct = Math.round((n / total) * 100);
    return (
      '<div style="display:flex;align-items:center;gap:10px;margin:9px 0">' +
        '<span style="min-width:80px;font-weight:700;color:#1B2A4E;font-size:13px">' + c.short + "</span>" +
        '<div style="flex:1;height:14px;background:#F4ECD8;border:1px solid #DCD1B5;border-radius:8px;overflow:hidden">' +
          '<i style="display:block;height:100%;width:' + pct + '%;background:' + colors[key] + '"></i>' +
        "</div>" +
        '<b style="min-width:90px;font-size:12.5px;color:#8B6F47;text-align:left">' + n + " (" + pct + "%)</b>" +
      "</div>"
    );
  }).join("");
  holder.innerHTML =
    '<div style="display:flex;justify-content:space-between;font-size:12px;color:#8B6F47;margin-bottom:6px">' +
      "<span>إجمالي المشاريع: " + projects.length + "</span>" +
      "<span>النسب من إجمالي المشاريع الموثقة</span>" +
    "</div>" + rows;
}

// المشاريع مع البحث والتصفية
function renderProjects() {
  const term = $("search-input").value.trim();
  const cat = $("filter-select").value;
  let list = projects;
  if (cat !== "all") list = list.filter((p) => p.category === cat);
  if (term) {
    const t = term.toLowerCase();
    list = list.filter((p) =>
      (p.projectName + " " + p.contractorName + " " + p.location + " " + p.notes)
        .toLowerCase().includes(t)
    );
  }
  const grid = $("projects-grid");
  grid.innerHTML = list.length
    ? list.map((p) => cardHtml(p)).join("")
    : "";
  $("empty-state").classList.toggle("hidden", list.length > 0);
  resolveImagesIn(grid);
}

// بطاقة مشروع (تطابق تصميم style.css)
function cardHtml(p) {
  const c = CATS[p.category] || CATS.other;
  const media = p.imageUrl
    ? '<img alt="صورة المشروع" data-img="' + esc(p.imageUrl) + '">'
    : '<div class="no-img">لا توجد صورة</div>';
  return (
    '<div class="card">' +
      '<div class="card-media">' + media + "</div>" +
      '<div class="card-body">' +
        '<div class="card-top">' +
          '<h3 class="card-title">' + esc(p.projectName) + "</h3>" +
          '<span class="badge ' + c.cls + '">' + c.short + "</span>" +
        "</div>" +
        '<div class="card-meta">' +
          '<div class="meta-row"><span class="meta-k">المقاول:</span><span class="meta-v">' + (esc(p.contractorName) || "—") + "</span></div>" +
          '<div class="meta-row"><span class="meta-k">الموقع:</span><span class="meta-v">' + (esc(p.location) || "—") + "</span></div>" +
          '<div class="meta-row"><span class="meta-k">التاريخ:</span><span class="meta-v">' + (esc(p.projectDate) || "—") + "</span></div>" +
        "</div>" +
        '<div class="card-actions">' +
          '<button class="icon-btn" data-act="edit" data-id="' + p.id + '">تعديل</button>' +
          '<button class="icon-btn danger" data-act="delete" data-id="' + p.id + '">حذف</button>' +
        "</div>" +
      "</div>" +
    "</div>"
  );
}

// تحميل الصور المحمية (عبر الجلسة) ووضعها في البطاقات
function resolveImagesIn(container) {
  container.querySelectorAll("img[data-img]").forEach((img) => {
    const url = img.dataset.img;
    if (!url) return;
    const fileId = (url.match(/\/files\/([^\/?]+)/) || [])[1];
    if (!fileId) return;
    if (blobCache.has(fileId)) { img.src = blobCache.get(fileId); return; }
    apiBlob("/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view")
      .then((blob) => {
        const objUrl = URL.createObjectURL(blob);
        blobCache.set(fileId, objUrl);
        img.src = objUrl;
      })
      .catch(() => {
        const box = img.closest(".card-media, .rp-photo");
        if (box) box.innerHTML = '<div class="no-img">تعذر تحميل الصورة</div>';
      });
  });
}

// ========================= 5) نافذة إضافة / تعديل مشروع =========================

let editingId = null;

function openModal(mode, p) {
  editingId = mode === "edit" ? p.id : null;
  $("modal-title").textContent = mode === "edit" ? "تعديل المشروع" : "إضافة مشروع";
  $("f-projectName").value = p ? p.projectName : "";
  $("f-category").value = p ? p.category : "electricity_company";
  $("f-contractor").value = p ? p.contractorName : "";
  $("f-location").value = p ? p.location : "";
  $("f-date").value = p ? p.projectDate : "";
  $("f-notes").value = p ? p.notes : "";
  $("f-file").value = "";
  $("f-error").classList.add("hidden");
  const prev = $("f-preview");
  if (p && p.imageUrl) {
    prev.src = "";
    prev.classList.remove("hidden");
    resolveImageDirect(p.imageUrl, prev);
  } else {
    prev.classList.add("hidden");
  }
  $("modal-overlay").classList.remove("hidden");
}

function closeModal() {
  $("modal-overlay").classList.add("hidden");
  editingId = null;
}

// تحميل صورة مباشرة لعنصر معين (للمعاينة في النافذة)
function resolveImageDirect(url, imgEl) {
  const fileId = (url.match(/\/files\/([^\/?]+)/) || [])[1];
  if (!fileId) return;
  if (blobCache.has(fileId)) { imgEl.src = blobCache.get(fileId); return; }
  apiBlob("/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view")
    .then((blob) => {
      const objUrl = URL.createObjectURL(blob);
      blobCache.set(fileId, objUrl);
      imgEl.src = objUrl;
    })
    .catch(() => imgEl.classList.add("hidden"));
}

// ضغط الصورة قبل الرفع (تسريع وتوفير مساحة — بحد 1600 بكسل)
async function compressImage(file) {
  try {
    if (!file.type || !file.type.startsWith("image/")) return file;
    if (file.size < 400 * 1024) return file;
    const url = URL.createObjectURL(file);
    const img = await new Promise((ok, fail) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = fail;
      i.src = url;
    });
    URL.revokeObjectURL(url);
    const MAX = 1600;
    let w = img.naturalWidth, h = img.naturalHeight;
    if (w > MAX || h > MAX) {
      const r = Math.min(MAX / w, MAX / h);
      w = Math.round(w * r);
      h = Math.round(h * r);
    }
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.82));
    if (!blob) return file;
    const baseName = (file.name || "image").replace(/\.[^.]+$/, "");
    return new File([blob], baseName + ".jpg", { type: "image/jpeg" });
  } catch (e) {
    return file;
  }
}

// رفع صورة إلى مستودع السحابة
async function uploadImage(file) {
  const fd = new FormData();
  fd.append("fileId", uid());
  fd.append("file", file);
  const res = await api("/storage/buckets/" + BUCKET_ID + "/files", { method: "POST", body: fd });
  return res.$id;
}

// حذف ملف من المستودع (مع تجاهل الأخطاء)
async function deleteStorageFile(imageUrl) {
  const fileId = (String(imageUrl || "").match(/\/files\/([^\/?]+)/) || [])[1];
  if (!fileId) return;
  try { await api("/storage/buckets/" + BUCKET_ID + "/files/" + fileId, { method: "DELETE" }); } catch (ignore) {}
}

// حفظ (إضافة أو تعديل)
async function saveProject(ev) {
  ev.preventDefault();
  const errBox = $("f-error");
  errBox.classList.add("hidden");
  const projectName = $("f-projectName").value.trim();
  const category = $("f-category").value;
  if (!projectName || !category) {
    errBox.textContent = "اسم المشروع والجهة المالكة إلزاميان";
    errBox.classList.remove("hidden");
    return;
  }
  const fileInput = $("f-file");
  const file = fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
  const editing = editingId ? projects.find((p) => p.id === editingId) : null;
  if (!editing && !file) {
    errBox.textContent = "اختر صورة للمشروع من فضلك";
    errBox.classList.remove("hidden");
    return;
  }
  const btn = $("f-save");
  btn.disabled = true;
  btn.textContent = editingId ? "جارٍ التحديث..." : "جارٍ الحفظ...";
  try {
    const data = {
      projectName,
      category,
      contractorName: $("f-contractor").value.trim(),
      location: $("f-location").value.trim(),
      notes: $("f-notes").value.trim(),
      enteredBy: (currentUser && (currentUser.name || currentUser.email)) || "",
    };
    const dateVal = $("f-date").value;
    if (dateVal) data.projectDate = dateVal;

    if (file) {
      toast("جارٍ رفع الصورة...");
      const compressed = await compressImage(file);
      const fileId = await uploadImage(compressed);
      data.imageUrl = ENDPOINT + "/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view?project=" + PROJECT_ID;
      data.fileName = compressed.name;
    }

    if (editingId) {
      await api("/databases/" + DATABASE_ID + "/collections/" + COLLECTION_ID + "/documents/" + editingId,
        { method: "PUT", body: { data } });
      if (file && editing && editing.imageUrl) await deleteStorageFile(editing.imageUrl);
      toast("تم تحديث المشروع بنجاح");
    } else {
      await api("/databases/" + DATABASE_ID + "/collections/" + COLLECTION_ID + "/documents",
        { method: "POST", body: { documentId: uid(), data } });
      toast("تمت إضافة المشروع بنجاح");
    }
    closeModal();
    await refreshData(true);
    await refreshReportIfOpen();
  } catch (e) {
    if (e.code === "user_session_not_found") { showLoginAgain(); return; }
    errBox.textContent = e.message;
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "حفظ";
  }
}

// ========================= 6) تأكيد الحذف =========================

let confirmCallback = null;
function askConfirm(text, onYes) {
  $("confirm-text").textContent = text;
  confirmCallback = onYes;
  $("confirm-overlay").classList.remove("hidden");
}
async function doDelete(id) {
  const p = projects.find((x) => x.id === id);
  if (!p) return;
  askConfirm('هل تريد حذف المشروع "' + p.projectName + '" نهائياً؟ لا يمكن التراجع.', async () => {
    try {
      await api("/databases/" + DATABASE_ID + "/collections/" + COLLECTION_ID + "/documents/" + id,
        { method: "DELETE" });
      if (p.imageUrl) await deleteStorageFile(p.imageUrl);
      toast("تم حذف المشروع");
      await refreshData(true);
      await refreshReportIfOpen();
    } catch (e) {
      if (e.code === "user_session_not_found") { showLoginAgain(); return; }
      toast(e.message, true);
    }
  });
}

// ========================= 7) التقارير =========================

function todayAr() {
  try { return new Date().toLocaleDateString("ar-SA-u-ca-gregory"); }
  catch (e) { return new Date().toISOString().slice(0, 10); }
}

function reportList() {
  const scope = $("report-scope").value;
  return scope === "all" ? projects : projects.filter((p) => p.category === scope);
}

// تجميع المشاريع حسب المقاول (للتقرير بالصور: صفحة لكل مقاول)
function groupByContractor(list) {
  const groups = [];
  const index = new Map();
  list.forEach((p) => {
    const name = String(p.contractorName || "").trim() || "مقاول غير محدد";
    if (!index.has(name)) {
      index.set(name, groups.length);
      groups.push({ name: name, items: [] });
    }
    groups[index.get(name)].items.push(p);
  });
  return groups;
}

// ترويسة وتذييل صفحات التقرير
function rpHeader(title, pageNum, totalPages) {
  return (
    '<div class="rp-header">' +
      '<img class="rp-logo" src="' + LOGO_URL + '" alt="شعار أمانة الأحساء">' +
      '<div class="rp-head-title">' + esc(title) +
        "<span>وَثِّق — منصة توثيق وأرشفة مشاريع أمانة الأحساء</span>" +
      "</div>" +
      '<div class="rp-page-num">صفحة ' + pageNum + " من " + totalPages + "</div>" +
    "</div>"
  );
}
function rpFooter(pageNum, totalPages) {
  return (
    '<div class="rp-footer">' +
      "<span>وَثِّق — أمانة الأحساء</span>" +
      "<span>" + todayAr() + " | صفحة " + pageNum + " من " + totalPages + "</span>" +
    "</div>"
  );
}

// غلاف التقرير
function rpCover(title, subtitle, author, list, withImages) {
  const counts = { electricity_company: 0, water_company: 0, telecom_company: 0, other: 0 };
  list.forEach((p) => { if (counts[p.category] !== undefined) counts[p.category]++; });
  const groups = withImages ? groupByContractor(list) : [];
  const rows = [
    ["تاريخ التقرير:", todayAr()],
    ["أعده:", author || "—"],
    ["إجمالي المشاريع:", String(list.length)],
  ];
  if (withImages) rows.push(["عدد المقاولين:", String(groups.length)]);
  rows.push(["نوع التقرير:", withImages ? "بالصور — صفحة لكل مقاول" : "تفصيلي بالجدول"]);
  const dist = [
    ["شركة الكهرباء السعودية:", counts.electricity_company],
    ["شركة المياه الوطنية:", counts.water_company],
    ["شركة الاتصالات السعودية:", counts.telecom_company],
    ["أخرى:", counts.other],
  ];
  // أشرطة الإحصائيات (تظهر في غلاف التقرير)
  const total = list.length || 1;
  const statBars = [
    ["شركة الكهرباء السعودية", counts.electricity_company, "#C9A961"],
    ["شركة المياه الوطنية", counts.water_company, "#8B6F47"],
    ["شركة الاتصالات السعودية", counts.telecom_company, "#1B2A4E"],
    ["أخرى", counts.other, "#A89B7E"],
  ].map((r) => {
    const pct = Math.round((r[1] / total) * 100);
    return (
      '<div style="display:flex;align-items:center;gap:8px;margin:8px 0;font-size:11.5px">' +
        '<span style="min-width:150px;color:#1B2A4E">' + r[0] + "</span>" +
        '<div style="flex:1;height:13px;background:#F4ECD8;border:1px solid #C9A961;border-radius:7px;overflow:hidden">' +
          '<i style="display:block;height:100%;width:' + pct + '%;background:' + r[2] + '"></i>' +
        "</div>" +
        '<b style="min-width:75px;color:#8B6F47">' + r[1] + " (" + pct + "%)</b>" +
      "</div>"
    );
  }).join("");

  return (
    '<div class="report-page cover">' +
      '<div class="rp-band">' +
        '<img class="rp-logo" src="' + LOGO_URL + '" alt="شعار أمانة الأحساء">' +
        '<div class="rp-m">وَثِّق</div>' +
        '<div class="rp-m2">منصة توثيق وأرشفة مشاريع أمانة الأحساء — الإدارة العامة لجودة المشاريع</div>' +
        '<div class="rp-m3">مشاريع موثقة، بيانات منظمة، ومتابعة دقيقة</div>' +
      "</div>" +
      '<div class="rp-cover-title">' + esc(title) + "</div>" +
      '<div class="rp-cover-sub">' + esc(subtitle) + "</div>" +
      '<div class="rp-info-box">' +
        rows.map((r) => '<div class="rp-info-row"><b>' + r[0] + "</b><span>" + esc(r[1]) + "</span></div>").join("") +
        '<div class="rp-info-sep"></div>' +
        dist.map((r) => '<div class="rp-info-row"><b>' + r[0] + "</b><span>" + r[1] + "</span></div>").join("") +
      "</div>" +
      '<div class="rp-info-box" style="margin-top:12px">' +
        '<div style="font-weight:bold;color:#1B2A4E;font-size:13px;margin-bottom:6px">الإحصائيات — توزيع المشاريع على الجهات</div>' +
        statBars +
      "</div>" +
      '<div class="rp-cover-foot">خاص بالاستخدام الداخلي — أمانة الأحساء</div>' +
    "</div>"
  );
}

// بطاقة مشروع داخل صفحة المقاول: الصورة والبيانات جنباً إلى جنب + أزرار تعديل وحذف
function rpContractorEntry(p, num, ofTotal) {
  const c = CATS[p.category] || CATS.other;
  const photo = p.imageUrl
    ? '<img alt="صورة المشروع" data-img="' + esc(p.imageUrl) +
      '" style="width:100%;height:100%;object-fit:contain;display:block">'
    : '<div class="no-img">لا توجد صورة</div>';
  const info = [
    ["اسم المشروع:", p.projectName || "—"],
    ["اسم الملف:", p.fileName || "—"],
    ["الجهة المالكة:", c.label],
    ["الموقع:", p.location || "—"],
    ["التاريخ:", p.projectDate || "—"],
    ["أدخله:", p.enteredBy || "—"],
    ["الملاحظات:", p.notes || "—"],
  ].map((r) => '<div class="rp-info-row"><b>' + r[0] + "</b><span>" + esc(r[1]) + "</span></div>").join("");
  return (
    '<div style="background:#FFFFFF;border:1px solid #E3D9BF;border-radius:12px;padding:10px 12px;margin-bottom:14px">' +
      '<div class="rp-project-head" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        "مشروع رقم <span>" + num + "</span> من " + ofTotal + " — " + esc(p.projectName) +
        '<span class="badge ' + c.cls + '">' + c.short + "</span>" +
        '<i style="flex:1"></i>' +
        '<span class="rp-tools">' +
          '<button type="button" class="icon-btn" data-act="edit" data-id="' + p.id + '">تعديل</button>' +
          '<button type="button" class="icon-btn danger" data-act="delete" data-id="' + p.id +
            '" style="margin-right:6px">حذف</button>' +
        "</span>" +
      "</div>" +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:stretch;margin-top:8px">' +
        '<div class="rp-photo" style="flex:0 0 40%;width:40%;min-width:210px;height:215px;background:#F4ECD8;' +
          'border:1.5px solid #C9A961;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center">' +
          photo +
        "</div>" +
        '<div class="rp-info-card" style="flex:1 1 55%;width:auto;min-width:0;margin:0">' + info + "</div>" +
      "</div>" +
    "</div>"
  );
}

// بناء صفحات التقرير كاملة (تعيد قائمة بوعود تحميل الصور)
function buildReport() {
  const title = $("report-title").value.trim() || "تقرير مشاريع أمانة الأحساء";
  const subtitle = $("report-subtitle").value.trim();
  const author = $("report-author").value.trim();
  const withImages = $("report-images").checked;
  const list = reportList();

  // وضع الصور: تجميع المشاريع حسب المقاول — صفحة لكل مقاول
  const PER_PAGE = 3; // عدد المشاريع في صفحة المقاول الواحدة
  const groups = withImages ? groupByContractor(list) : [];
  const totalPages = withImages
    ? 1 + groups.reduce((sum, g) => sum + Math.max(1, Math.ceil(g.items.length / PER_PAGE)), 0)
    : 1 + Math.max(1, Math.ceil(list.length / 14));
  const promises = [];
  let html = rpCover(title, subtitle, author, list, withImages);
  // شريط تنبيه يظهر على الشاشة فقط ويخفى تلقائياً عند الطباعة
  html +=
    '<div class="rp-notice" style="background:#F4ECD8;border:1.5px dashed #C9A961;border-radius:10px;' +
    'padding:10px 14px;margin:14px 0;color:#8B6F47;font-size:13px;text-align:center">' +
    "أزرار «تعديل» و«حذف» تعمل من داخل المعاينة — ولا تظهر في النسخة المطبوعة (PDF) ولا في ملف Word" +
    "</div>";
  let page = 1;

  if (!withImages) {
    const PER = 14;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    for (let pi = 0; pi < pages; pi++) {
      page++;
      const slice = list.slice(pi * PER, (pi + 1) * PER);
      const rows = slice.map((p, i) => {
        const c = CATS[p.category] || CATS.other;
        return (
          "<tr>" +
            "<td>" + (pi * PER + i + 1) + "</td>" +
            "<td>" + esc(p.projectName) + "</td>" +
            "<td>" + c.label + "</td>" +
            "<td>" + (esc(p.contractorName) || "—") + "</td>" +
            "<td>" + (esc(p.location) || "—") + "</td>" +
            "<td>" + (esc(p.projectDate) || "—") + "</td>" +
            "<td>" + (esc(p.notes) || "—") + "</td>" +
          "</tr>"
        );
      }).join("");
      html +=
        '<div class="report-page">' +
          rpHeader(title, page, totalPages) +
          '<div class="rp-body">' +
            '<div class="rp-sec-title">التقرير التفصيلي للمشاريع (' + (pi * PER + 1) + " — " + (pi * PER + slice.length) + ")</div>" +
            '<table class="rp-table">' +
              "<thead><tr><th>م</th><th>اسم المشروع</th><th>الجهة المالكة</th><th>المقاول</th><th>الموقع</th><th>التاريخ</th><th>الملاحظات</th></tr></thead>" +
              "<tbody>" + (rows || '<tr><td colspan="7">لا توجد مشاريع</td></tr>') + "</tbody>" +
            "</table>" +
          "</div>" +
          rpFooter(page, totalPages) +
        "</div>";
    }
  } else {
    // ===== التقرير بالصور: صفحة مستقلة لكل مقاول =====
    groups.forEach((g) => {
      const parts = Math.max(1, Math.ceil(g.items.length / PER_PAGE));
      for (let part = 0; part < parts; part++) {
        page++;
        const slice = g.items.slice(part * PER_PAGE, (part + 1) * PER_PAGE);
        // توزيع مشاريع المقاول على الجهات
        const cc = {};
        g.items.forEach((x) => { cc[x.category] = (cc[x.category] || 0) + 1; });
        const catLine = Object.keys(CATS)
          .filter((k) => cc[k])
          .map((k) => CATS[k].short + " " + cc[k])
          .join("، ");
        html +=
          '<div class="report-page">' +
            rpHeader(title, page, totalPages) +
            '<div class="rp-body">' +
              '<div class="rp-sec-title">المقاول: ' + esc(g.name) + " — مشاريع: " + g.items.length +
                (parts > 1 ? " (جزء " + (part + 1) + " من " + parts + ")" : "") + "</div>" +
              (catLine
                ? '<div style="font-size:11.5px;color:#8B6F47;margin:-2px 0 10px">التوزيع: ' + catLine + "</div>"
                : "") +
              slice
                .map((p, i) => rpContractorEntry(p, part * PER_PAGE + i + 1, g.items.length))
                .join("") +
            "</div>" +
            rpFooter(page, totalPages) +
          "</div>";
      }
    });
  }

  const holder = $("report-preview");
  holder.innerHTML = html;
  holder.classList.remove("hidden");
  // تحميل صور التقرير المحمية قبل العرض أو الطباعة
  holder.querySelectorAll("img[data-img]").forEach((img) => {
    promises.push(resolveImageForReport(img));
  });
  return promises;
}

function resolveImageForReport(imgEl) {
  const url = imgEl.dataset.img;
  const fileId = (String(url || "").match(/\/files\/([^\/?]+)/) || [])[1];
  if (!fileId) return Promise.resolve();
  if (blobCache.has(fileId)) { imgEl.src = blobCache.get(fileId); return Promise.resolve(); }
  return apiBlob("/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view")
    .then((blob) => {
      const objUrl = URL.createObjectURL(blob);
      blobCache.set(fileId, objUrl);
      imgEl.src = objUrl;
    })
    .catch(() => {
      imgEl.closest(".rp-photo").innerHTML = '<div class="no-img">تعذر تحميل الصورة</div>';
    });
}

// تحويل صورة إلى Data URL (لتضمينها داخل ملف Word)
function toDataUrl(url) {
  const fileId = (String(url || "").match(/\/files\/([^\/?]+)/) || [])[1];
  if (!fileId) return Promise.resolve(null);
  return apiBlob("/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view")
    .then((blob) => new Promise((ok) => {
      const fr = new FileReader();
      fr.onload = () => ok(fr.result);
      fr.onerror = () => ok(null);
      fr.readAsDataURL(blob);
    }))
    .catch(() => Promise.resolve(null));
}

// إعادة بناء معاينة التقرير بعد أي تعديل أو حذف (إن كانت المعاينة مفتوحة)
async function refreshReportIfOpen() {
  const holder = $("report-preview");
  if (!holder || holder.classList.contains("hidden")) return;
  if (!reportList().length) {
    holder.innerHTML = "";
    holder.classList.add("hidden");
    return;
  }
  try { await Promise.all(buildReport()); } catch (e) { /* تجاهل أخطاء التحديث الصامت */ }
}

// معاينة التقرير
async function previewReport() {
  if (!reportList().length) { toast("لا توجد مشاريع ضمن النطاق المحدد", true); return; }
  syncBusy(true);
  try {
    await Promise.all(buildReport());
    toast("تمت المعاينة — عدّل أو احذف من الأزرار ثم أعد المعاينة أو اطبع");
  } catch (e) {
    toast(e.message, true);
  } finally {
    syncBusy(false);
  }
}

// طباعة / حفظ PDF
async function printReport() {
  if (!reportList().length) { toast("لا توجد مشاريع ضمن النطاق المحدد", true); return; }
  syncBusy(true);
  try {
    const promises = buildReport();
    await Promise.all(promises);
    setTimeout(() => window.print(), 350);
  } catch (e) {
    toast(e.message, true);
  } finally {
    syncBusy(false);
  }
}

// تنزيل Word
async function exportWord() {
  const list = reportList();
  if (!list.length) { toast("لا توجد مشاريع ضمن النطاق المحدد", true); return; }
  syncBusy(true);
  const title = $("report-title").value.trim() || "تقرير مشاريع أمانة الأحساء";
  const subtitle = $("report-subtitle").value.trim();
  const author = $("report-author").value.trim();
  const withImages = $("report-images").checked;
  try {
    toast("جارٍ تجهيز ملف Word...");
    const NAVY = "#1B2A4E", GOLD = "#C9A961", EARTH = "#8B6F47", PALE = "#F4ECD8", CREAM = "#FAF5E9";
    const counts = { electricity_company: 0, water_company: 0, telecom_company: 0, other: 0 };
    list.forEach((p) => { if (counts[p.category] !== undefined) counts[p.category]++; });

    const total = list.length || 1;
    const pctOf = (n) => Math.round((n / total) * 100);

    let body = "";
    // الغلاف
    body +=
      '<div style="text-align:center;background:' + NAVY + ";color:" + CREAM + ";padding:28px;border-bottom:5px solid " + GOLD + '">' +
        '<img src="' + LOGO_URL + '" width="90" height="90" style="background:#fff;border-radius:12px;padding:5px">' +
        '<div style="font-size:26px;font-weight:bold;margin-top:8px;font-family:Arial">وَثِّق</div>' +
        '<div style="color:' + GOLD + ';font-size:12px">منصة توثيق وأرشفة مشاريع أمانة الأحساء — الإدارة العامة لجودة المشاريع</div>' +
      "</div>" +
      '<div style="text-align:center;margin:40px 0 10px;color:' + NAVY + ';font-size:24px;font-weight:bold">' + esc(title) + "</div>" +
      '<div style="text-align:center;color:' + EARTH + ';font-size:14px">' + esc(subtitle) + "</div>" +
      '<div style="width:70%;margin:24px auto;background:' + PALE + ';border:1.5px solid ' + GOLD + ';border-radius:10px;padding:14px 18px;font-size:13px">' +
        '<div style="display:flex;justify-content:space-between"><b>تاريخ التقرير:</b><span>' + todayAr() + "</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>أعده:</b><span>' + esc(author || "—") + "</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>إجمالي المشاريع:</b><span>' + list.length + "</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>كهرباء:</b><span>' + counts.electricity_company + " (" + pctOf(counts.electricity_company) + "%)</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>مياه:</b><span>' + counts.water_company + " (" + pctOf(counts.water_company) + "%)</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>اتصالات:</b><span>' + counts.telecom_company + " (" + pctOf(counts.telecom_company) + "%)</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>أخرى:</b><span>' + counts.other + " (" + pctOf(counts.other) + "%)</span></div>" +
      "</div>";

    // أشرطة الإحصائيات (جدول ملون يعمل داخل Word)
    const statRows = [
      ["كهرباء", counts.electricity_company],
      ["مياه", counts.water_company],
      ["اتصالات", counts.telecom_company],
      ["أخرى", counts.other],
    ].map((r) => {
      const p = Math.max(2, pctOf(r[1]));
      return (
        "<tr>" +
          '<td style="width:80px;padding:3px 6px;font-size:12px"><b>' + r[0] + "</b></td>" +
          '<td style="padding:2px">' +
            '<table style="width:100%;border-collapse:collapse"><tr>' +
              '<td style="width:' + p + '%;background:' + GOLD + ';font-size:6px">&nbsp;</td>' +
              '<td style="width:' + (100 - p) + '%;background:' + PALE + ';font-size:6px">&nbsp;</td>' +
            "</tr></table>" +
          "</td>" +
          '<td style="width:90px;padding:3px 6px;font-size:12px;color:' + EARTH + '">' + r[1] + " (" + pctOf(r[1]) + "%)</td>" +
        "</tr>"
      );
    }).join("");
    body += '<table style="width:70%;margin:10px auto;border-collapse:collapse">' + statRows + "</table>";

    if (!withImages) {
      const rows = list.map((p, i) => {
        const c = CATS[p.category] || CATS.other;
        return (
          "<tr>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (i + 1) + "</td>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + esc(p.projectName) + "</td>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + c.label + "</td>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (esc(p.contractorName) || "—") + "</td>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (esc(p.location) || "—") + "</td>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (esc(p.projectDate) || "—") + "</td>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (esc(p.notes) || "—") + "</td>" +
          "</tr>"
        );
      }).join("");
      body +=
        '<div style="color:' + NAVY + ';font-size:18px;font-weight:bold;border-bottom:2px solid ' + GOLD + ';padding-bottom:6px;margin:26px 0 12px">التقرير التفصيلي للمشاريع</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:12px">' +
          '<thead><tr style="background:' + NAVY + ';color:' + CREAM + '">' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">م</th>' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">اسم المشروع</th>' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">الجهة المالكة</th>' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">المقاول</th>' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">الموقع</th>' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">التاريخ</th>' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">الملاحظات</th>' +
          "</tr></thead>" +
          "<tbody>" + rows + "</tbody>" +
        "</table>";
    } else {
      // ===== وضع الصور: قسم مستقل لكل مقاول (صفحة جديدة لكل مقاول) =====
      const groups = groupByContractor(list);
      for (let gi = 0; gi < groups.length; gi++) {
        const g = groups[gi];
        body +=
          '<div style="page-break-before:always">' +
            '<div style="color:' + NAVY + ';font-size:18px;font-weight:bold;border-bottom:2px solid ' + GOLD + ';padding-bottom:6px;margin:6px 0 12px">' +
              "المقاول: " + esc(g.name) + " — عدد المشاريع: " + g.items.length +
            "</div>";
        for (let j = 0; j < g.items.length; j++) {
          const p = g.items[j];
          const c = CATS[p.category] || CATS.other;
          let imgHtml =
            '<div style="text-align:center;color:' + EARTH + ';background:' + PALE + ';padding:24px;border:1px solid ' + GOLD + ';font-size:12px">لا توجد صورة لهذا المشروع</div>';
          const dataUrl = p.imageUrl ? await toDataUrl(p.imageUrl) : null;
          if (dataUrl) {
            imgHtml =
              '<div style="text-align:center"><img src="' + dataUrl +
              '" style="max-width:330px;max-height:250px;border:2px solid ' + GOLD + ';border-radius:8px;padding:4px;background:' + CREAM + '"></div>';
          }
          const info = [
            ["اسم المشروع", p.projectName || "—"],
            ["اسم الملف", p.fileName || "—"],
            ["الجهة المالكة", c.label],
            ["الموقع", p.location || "—"],
            ["التاريخ", p.projectDate || "—"],
            ["أدخله", p.enteredBy || "—"],
            ["الملاحظات", p.notes || "—"],
          ].map((r) =>
            '<div style="display:flex;border-bottom:1px dashed #d8cbb2;padding:4px 0">' +
              '<b style="width:120px;color:' + NAVY + '">' + r[0] + "</b>" +
              "<span>" + esc(r[1]) + "</span>" +
            "</div>"
          ).join("");
          body +=
            '<table style="width:100%;border-collapse:collapse;margin:0 0 16px">' +
              '<tr style="background:' + NAVY + ';color:' + CREAM + '">' +
                '<td colspan="2" style="padding:6px 10px;font-size:13.5px;font-weight:bold">' +
                  "مشروع " + (j + 1) + " من " + g.items.length + " — " + esc(p.projectName) +
                  ' <span style="color:' + GOLD + '">(' + c.short + ")</span>" +
                "</td>" +
              "</tr>" +
              "<tr>" +
                '<td style="width:42%;vertical-align:top;padding:10px;text-align:center;background:' + PALE + ';border:1px solid ' + GOLD + '">' +
                  imgHtml +
                "</td>" +
                '<td style="vertical-align:top;padding:10px;border:1px solid ' + GOLD + ';font-size:12.5px">' +
                  info +
                "</td>" +
              "</tr>" +
            "</table>";
        }
        body += "</div>";
      }
    }

    const html =
      '<html dir="rtl" lang="ar"><head><meta charset="UTF-8"><title>' + esc(title) + "</title></head>" +
      '<body style="font-family:Arial;color:' + NAVY + ';direction:rtl">' +
        '<div style="border-bottom:3px solid ' + GOLD + ';padding-bottom:6px;margin-bottom:12px;font-size:13px">' +
          '<img src="' + LOGO_URL + '" width="40" height="40" style="vertical-align:middle;background:#fff;border-radius:6px"> ' +
          "<b>وَثِّق — أمانة الأحساء</b> | " + todayAr() +
        "</div>" +
        body +
        '<div style="margin-top:26px;border-top:2px solid ' + GOLD + ';padding-top:8px;color:' + EARTH + ';font-size:11px;text-align:center">خاص بالاستخدام الداخلي — أمانة الأحساء</div>' +
      "</body></html>";

    const blob = new Blob(["\ufeff" + html], { type: "application/msword;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "wathaq-report-" + Date.now() + ".doc";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("تم تنزيل ملف Word بنجاح");
  } catch (e) {
    if (e.code === "user_session_not_found") { showLoginAgain(); return; }
    toast(e.message, true);
  } finally {
    syncBusy(false);
  }
}

// ========================= 8) ربط الأحداث والتشغيل =========================

function bindEvents() {
  // الدخول والخروج وكلمة المرور
  $("login-form").addEventListener("submit", doLogin);
  // ربط مباشر بزر «تسجيل الدخول» لضمان العمل على كل المتصفحات والجوال
  // (doLogin نفسه يمنع التنفيذ المزدوج عبر loginBusy)
  $("btn-login").addEventListener("click", doLogin);
  $("btn-logout").addEventListener("click", doLogout);
  buildPasswordUI();
  buildReportTools();
  buildStatsUI();
  buildDeptBanner();

  // التبويبات
  document.querySelectorAll("#tabs .tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll("#tabs .tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const v = tab.dataset.view;
      ["dashboard", "projects", "reports"].forEach((name) => {
        $("view-" + name).classList.toggle("hidden", name !== v);
      });
    });
  });

  // المشاريع: بحث وتصفية وإضافة
  $("search-input").addEventListener("input", renderProjects);
  $("filter-select").addEventListener("change", renderProjects);
  $("btn-add").addEventListener("click", () => openModal("add", null));

  // أزرار البطاقات (تعديل / حذف)
  ["projects-grid", "recent-grid"].forEach((gid) => {
    $(gid).addEventListener("click", (ev) => {
      const btn = ev.target.closest(".icon-btn");
      if (!btn) return;
      const id = btn.dataset.id;
      const p = projects.find((x) => x.id === id);
      if (!p) return;
      if (btn.dataset.act === "edit") openModal("edit", p);
      if (btn.dataset.act === "delete") doDelete(id);
    });
  });

  // أزرار التعديل والحذف داخل معاينة التقرير (صفحة لكل مقاول)
  $("report-preview").addEventListener("click", (ev) => {
    const btn = ev.target.closest(".rp-tools .icon-btn");
    if (!btn) return;
    const id = btn.dataset.id;
    const p = projects.find((x) => x.id === id);
    if (!p) return;
    if (btn.dataset.act === "edit") openModal("edit", p);
    if (btn.dataset.act === "delete") doDelete(id);
  });

  // نافذة المشروع
  $("project-form").addEventListener("submit", saveProject);
  $("f-cancel").addEventListener("click", closeModal);
  $("f-file").addEventListener("change", () => {
    const f = $("f-file").files[0];
    const prev = $("f-preview");
    if (f) {
      prev.src = URL.createObjectURL(f);
      prev.classList.remove("hidden");
    } else {
      prev.classList.add("hidden");
    }
  });

  // تأكيد الحذف
  $("confirm-yes").addEventListener("click", () => {
    $("confirm-overlay").classList.add("hidden");
    if (confirmCallback) { const cb = confirmCallback; confirmCallback = null; cb(); }
  });
  $("confirm-no").addEventListener("click", () => {
    $("confirm-overlay").classList.add("hidden");
    confirmCallback = null;
  });

  // التقارير
  $("btn-report-preview").addEventListener("click", previewReport);
  $("btn-report-print").addEventListener("click", printReport);
  $("btn-report-word").addEventListener("click", exportWord);

  // مزامنة تلقائية كل 30 ثانية (إذا كان المستخدم في الصفحة ولا توجد نوافذ مفتوحة)
  setInterval(() => {
    const open =
      !$("modal-overlay").classList.contains("hidden") ||
      !$("confirm-overlay").classList.contains("hidden");
    if (currentUser && !document.hidden && !open) refreshData(true);
  }, 30000);

  // الضغط على مؤشر المزامنة = تحديث يدوي
  $("sync-indicator").addEventListener("click", () => refreshData(false));
}

// شبكة أمان عامة: أي خطأ غير معالج يظهر للموظف بدل الفشل الصامت
// (سبب ظهور «لا يحدث شيء» عند الضغط على زر الدخول في الجوال سابقاً)
window.addEventListener("unhandledrejection", (ev) => {
  try {
    const reason = ev && ev.reason ? ev.reason : {};
    if (reason && reason.code === "user_session_not_found") {
      clearFallback();
      showLoginAgain();
    } else {
      const msg = translateError(reason);
      const loginVisible = !$("login-screen").classList.contains("hidden");
      if (loginVisible && $("login-error")) {
        $("login-error").textContent = msg;
        $("login-error").classList.remove("hidden");
      } else {
        toast(msg, true);
      }
    }
    if (ev && ev.preventDefault) ev.preventDefault();
  } catch (ignore) {}
});

// انطلاق التطبيق
initSession();
