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

   المشاريع (بعد التحديث):
   - حذف حقل «الجهة المالكة» نهائياً من النماذج والبحث والتقارير
   - رفع حتى 5 صور للمشروع الواحد (من المعرض أو بالتصوير المباشر بالكاميرا)
   - تصنيف مستقل مكتوب لكل صورة، ويظهر في البطاقات والتقارير
   - البحث باسم المقاول أو باسم المشروع فقط
   - إحصائية لكل مقاول بالمشاريع والصور والاختبارات

   الاختبارات (تبويب جديد):
   - إضافة اختبارات لكل مقاول (اسم الاختبار، النتيجة ناجح/راسب، التاريخ، ملاحظات)
   - عدّاد للاختبارات الناجحة والراسبة لكل مقاول
   - زر «تقرير شامل للمقاول — طباعة/PDF» يجمع مشاريعه وصوره واختباراته

   التقارير:
   - تحديد الفترة: من تاريخ — إلى تاريخ
   - نطاق التقرير باسم المقاول (كل المقاولين أو مقاول محدد)
   - تقرير بالصور: صفحة لكل مقاول (مشاريعه بصورها وتصنيفاتها + جدول اختباراته)
   - أزرار «تعديل» و«حذف» داخل المعاينة (لا تُطبع ولا تُنسخ إلى Word)
   - زر «استخراج الصور»: تنزيل صور المشاريع كملفات مستقلة
   - مخطط إحصائيات في لوحة المعلومات وداخل التقرير (PDF و Word)

   إصلاح الجوال (iPhone و Safari وجميع متصفحات iOS):
   - السبب: متصفحات iOS تحجب «كوكيز الطرف الثالث»، فلا يُحفظ كوكي الجلسة
     القادم من سحابة Appwrite ولا يُرسل — لذلك كان الدخول يبدو بلا أي
     استجابة على الجوال رغم عمله تماماً على الكمبيوتر.
   - الحل: نفس آلية حزمة Appwrite الرسمية (X-Fallback-Cookies):
     السحابة ترسل بيانات الجلسة في ترويسة الاستجابة، نخزّنها محلياً
     في المتصفح (localStorage) ونرسلها في ترويسة كل طلب لاحق.
   - كما أُضيفت معالجة مرئية لكل الأخطاء (لا فشل صامت)، وربط مباشر
     بزر «تسجيل الدخول» بجانب حدث النموذج لضمان العمل على كل الأجهزة.
   - ملاحظة توافق مهمة: هذا الملف يكتب بجملة JavaScript قديمة متوافقة
     مع iOS القديم (بدون ?./??) حتى لا يفشل تحميله في أي متصفح.
   ============================================================ */

// ========================= 1) الإعدادات العامة (معرّفات عامة فقط) =========================

const ENDPOINT   = "https://fra.cloud.appwrite.io/v1";   // عنوان السحابة
const PROJECT_ID = "6b2241c40017e2b61aa7";               // معرّف المشروع (عام - ليس سراً)
const DATABASE_ID = "6b2248b700258bb3d085";              // معرّف قاعدة البيانات
const COLLECTION_ID = "6b224905001d0729ef7e";            // معرّف جدول المشاريع
const TESTS_COLLECTION_ID = "tests";                     // معرّف جدول اختبارات المقاولين
const BUCKET_ID  = "project-images";                     // معرّف مستودع الصور

// رابط شعار الأمانة (مفتوح للجمهور - يظهر في كل شاشة وفي التقارير)
const LOGO_URL = ENDPOINT + "/storage/buckets/" + BUCKET_ID + "/files/logo-ahsa/view?project=" + PROJECT_ID;

// الحد الأقصى لعدد صور المشروع الواحد
const MAX_IMAGES = 5;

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
    document_missing_attributes: "تأكد من تعبئة الحقول الإلزامية (اسم المشروع)",
    general_argument_invalid: "بيانات غير صحيحة — راجع الحقول المدخلة",
  };
  if (map[code]) return map[code];
  return (err && err.message) || "تعذر إتمام العملية — حاول من جديد";
}

// ========================= 2-أ) بديل الكوكيز للجوال (iPhone/Safari) =========================

// متصفحات iOS تحجب كوكيز الطرف الثالث، فنخزن بيانات الجلسة محلياً ونرسلها
// في ترويسة X-Fallback-Cookies — وهي نفس آلية حزمة Appwrite الرسمية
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
  // فحص حقلي الإحداثيات في السحابة (بلا انتظار — لا يعطل فتح التطبيق)
  checkGeoSchema();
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

// ========================= 3-ج) أدوات التقارير: زر استخراج الصور =========================

function buildReportTools() {
  // تضمين الصور في التقرير مفعّل افتراضياً (يمكن إلغاؤه يدوياً)
  const cb = $("report-images");
  if (cb) {
    cb.checked = true;
    // تحديث نص الخيار ليعكس أسلوب الصفحة لكل مقاول مع الاختبارات
    const line = cb.closest(".check-line");
    if (line) {
      line.textContent = "";
      line.appendChild(cb);
      line.appendChild(document.createTextNode(" تقرير بالصور الشامل (صفحة لكل مقاول مع صور مشاريعه واختباراته)"));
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
  const list = [];
  reportList().forEach((p) => {
    (p.images || []).forEach((im, i) => { if (im && im.url) list.push({ p: p, im: im, idx: i }); });
  });
  if (!list.length) { toast("لا توجد صور ضمن النطاق المحدد", true); return; }
  const btn = $("btn-report-images");
  const oldLabel = btn.textContent;
  btn.disabled = true;
  syncBusy(true);
  let done = 0, failed = 0;
  try {
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      btn.textContent = "جارٍ التنزيل " + (i + 1) + "/" + list.length + "...";
      try {
        const fileId = (String(item.im.url).match(/\/files\/([^\/?]+)/) || [])[1];
        if (!fileId) throw new Error("no-file");
        const blob = await apiBlob("/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view");
        let ext = String(blob.type || "image/jpeg").split("/").pop() || "jpeg";
        if (ext === "jpeg") ext = "jpg";
        if (ext === "svg+xml") ext = "svg";
        const contractor = (String(item.p.contractorName || "").trim() || "بدون-مقاول").replace(/[\\\/:*?"<>|]/g, " ").trim();
        const proj = (item.p.projectName || "مشروع").replace(/[\\\/:*?"<>|]/g, " ").trim().slice(0, 50) || "مشروع";
        const label = item.im.label ? String(item.im.label).replace(/[\\\/:*?"<>|]/g, " ").trim().slice(0, 40) : "";
        const name = String(i + 1).padStart(2, "0") + "-" + contractor + "-" + proj + (label ? "-" + label : "") + "." + ext;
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
let tests = [];               // كل اختبارات المقاولين محملة من السحابة
const blobCache = new Map();  // ذاكرة مؤقتة لروابط الصور المحمية

// قراءة مصفوفة صور المشروع من الحقل المخزن (JSON) مع دعم المشاريع القديمة (صورة واحدة)
function parseImages(d) {
  try {
    const raw = String(d.images || "").trim();
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        return arr
          .filter((im) => im && im.url)
          .map((im) => ({ fileId: im.fileId || "", url: im.url, label: im.label || "", fileName: im.fileName || "" }));
      }
    }
  } catch (e) {}
  if (d.imageUrl) return [{ fileId: "", url: d.imageUrl, label: "", fileName: d.fileName || "" }];
  return [];
}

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
  return out.map(mapProjectDoc);
}

// تحويل سجل المشروع من Appwrite إلى الشكل المستخدم في الواجهة
// مشترك بين الجلب الكامل والتحديث — مع قراءة الإحداثيات من مصدرين:
// 1) حقلا latitude وlongitude المخصصان (الطريقة الإتقانية)
// 2) بصمة [GEO:lat,lng] داخل نص الموقع (الحفظ المضمون تلقائياً إذا لم تُضف الحقول بعد)
function mapProjectDoc(d) {
  let latitude = d.latitude ? String(d.latitude) : "";
  let longitude = d.longitude ? String(d.longitude) : "";
  let location = String(d.location || "");
  if ((!latitude || !longitude) && location) {
    const m = location.match(/\[GEO:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
    if (m) {
      latitude = m[1];
      longitude = m[2];
      location = stripGeoSuffix(location);
    }
  }
  return {
    id: d.$id,
    projectName: d.projectName || "",
    contractorName: d.contractorName || "",
    location: location,
    projectDate: d.projectDate ? String(d.projectDate).slice(0, 10) : "",
    notes: d.notes || "",
    images: parseImages(d),
    // الموقع الجغرافي المحفوظ (من حقوله أو من داخل نص الموقع)
    latitude: latitude,
    longitude: longitude,
    enteredBy: d.enteredBy || "",
    createdAt: d.$createdAt || "",
  };
}

// تحويل سجل الاختبار من Appwrite إلى الشكل المستخدم في الواجهة
// (مشترك بين الجلب الكامل والتحديث الفوري بعد الإضافة/التعديل — لضمان تطابق البيانات)
function mapTestDoc(d) {
  return {
    id: d.$id,
    contractorName: d.contractorName || "",
    testName: d.testName || "",
    result: d.result || "",
    testDate: d.testDate ? String(d.testDate).slice(0, 10) : "",
    notes: d.notes || "",
    enteredBy: d.enteredBy || "",
    createdAt: d.$createdAt || "",
  };
}

async function fetchTests() {
  const out = [];
  let offset = 0;
  for (;;) {
    const res = await api(
      "/databases/" + DATABASE_ID + "/collections/" + TESTS_COLLECTION_ID +
      "/documents?limit=100&offset=" + offset
    );
    out.push(...(res.documents || []));
    if (!res.documents || res.documents.length < 100) break;
    offset += 100;
  }
  out.sort((a, b) => String(b.$createdAt || "").localeCompare(String(a.$createdAt || "")));
  return out.map(mapTestDoc);
}

async function refreshData(silent) {
  if (!silent) toast("جارٍ التحديث من السحابة...");
  syncBusy(true);
  try {
    projects = await fetchAll();
    try { tests = await fetchTests(); } catch (e) {
      if (e.code === "user_session_not_found") throw e;
      // تعذر جلب الاختبارات (تقطّع في الاتصال مثلاً): نُبقي آخر نسخة معروضة
      // بدل تفريغها — حماية لجدول الاختبارات من الاختفاء حتى تنجح المزامنة القادمة
      if (!silent) toast("تعذر جلب الاختبارات الآن — تُعرض آخر نسخة محفوظة", true);
    }
    renderDashboard();
    renderProjects();
    renderTests();
    renderReportsAnalytics();
    refreshContractorInputs();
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

// قائمة أسماء المقاولين (من المشاريع والاختبارات معاً بدون تكرار ومرتبة)
function contractorOptions() {
  const set = {};
  projects.forEach((p) => { const n = String(p.contractorName || "").trim(); if (n) set[n] = true; });
  tests.forEach((t) => { const n = String(t.contractorName || "").trim(); if (n) set[n] = true; });
  return Object.keys(set).sort((a, b) => a.localeCompare(b, "ar"));
}

// تعبئة قائمة نطاق التقرير + قائمة اقتراح أسماء المقاولين في تبويب الاختبارات
function refreshContractorInputs() {
  const names = contractorOptions();
  const dl = $("contractors-dl");
  if (dl) dl.innerHTML = names.map((n) => '<option value="' + esc(n) + '"></option>').join("");
  // قائمة اقتراح أسماء المشاريع لنافذة إضافة المشروع (تعبئة تلقائية)
  const pdl = $("project-names-dl");
  if (pdl) {
    const pset = {};
    projects.forEach((p) => { const n = String(p.projectName || "").trim(); if (n) pset[n] = true; });
    pdl.innerHTML = Object.keys(pset).sort((a, b) => a.localeCompare(b, "ar")).map((n) => '<option value="' + esc(n) + '"></option>').join("");
  }
  const sel = $("report-contractor");
  if (sel) {
    const cur = sel.value || "all";
    sel.innerHTML = '<option value="all">كل المقاولين</option>' +
      names.map((n) => '<option value="' + esc(n) + '">' + esc(n) + "</option>").join("");
    sel.value = (cur === "all" || names.indexOf(cur) !== -1) ? cur : "all";
  }
}

// لوحة المعلومات
function renderDashboard() {
  const contractors = contractorOptions();
  const totalImgs = projects.reduce((s, p) => s + (p.images ? p.images.length : 0), 0);
  const passN = tests.filter((t) => t.result === "ناجح").length;
  const failN = tests.filter((t) => t.result === "راسب").length;
  $("stat-total").textContent = projects.length;
  $("stat-contractors").textContent = contractors.length;
  $("stat-images").textContent = totalImgs;
  $("stat-tests-total").textContent = tests.length;
  $("stat-tests-pass").textContent = passN;
  $("stat-tests-fail").textContent = failN;
  const recent = $("recent-grid");
  const first = projects.slice(0, 6);
  recent.innerHTML = first.length
    ? first.map((p) => cardHtml(p)).join("")
    : '<div class="empty" style="grid-column:1/-1">لا توجد مشاريع بعد — ابدأ من تبويب «المشاريع»</div>';
  resolveImagesIn(recent);
  renderStats();
  renderContractorStats();
  // لوحة التحليلات الاحترافية تتجدد مع كل مزامنة
  renderDashBoard();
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

// مخطط الإحصائيات في لوحة المعلومات (توزيع المشاريع على المقاولين)
function buildStatsUI() {
  const view = $("view-dashboard");
  if (!view || $("stats-chart")) return;
  const box = document.createElement("div");
  box.id = "stats-chart";
  box.style.cssText =
    "background:#FFFFFF;border:1px solid #E3D9BF;border-radius:14px;padding:16px 18px;margin-top:18px;box-shadow:0 2px 10px rgba(27,42,78,0.06)";
  const h = document.createElement("h3");
  h.textContent = "الإحصائيات — توزيع المشاريع على المقاولين";
  h.style.cssText = "margin:0 0 10px;color:#1B2A4E;font-size:16px";
  // المخططات الدائرية (دونات) ثم الأعمدة التفصيلية تحتها
  const donuts = document.createElement("div");
  donuts.id = "stats-donuts";
  const holder = document.createElement("div");
  holder.id = "stats-bars";
  box.appendChild(h);
  box.appendChild(donuts);
  box.appendChild(holder);
  const title = view.querySelector(".section-title");
  if (title) view.insertBefore(box, title);
  else view.appendChild(box);
}

function renderStats() {
  const holder = $("stats-bars");
  if (!holder) return;
  renderDonuts();
  // عدد مشاريع كل مقاول
  const counts = {};
  projects.forEach((p) => {
    const n = String(p.contractorName || "").trim() || "بدون مقاول";
    counts[n] = (counts[n] || 0) + 1;
  });
  const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 8);
  const total = projects.length || 1;
  const colors = ["#C9A961", "#8B6F47", "#1B2A4E", "#A89B7E", "#D9A441", "#5C4A30", "#2A3C66", "#B08D57"];
  const rows = keys.map((k, i) => {
    const n = counts[k];
    const pct = Math.round((n / total) * 100);
    const color = colors[i % colors.length];
    return (
      '<div style="display:flex;align-items:center;gap:10px;margin:9px 0">' +
        '<span style="min-width:110px;font-weight:700;color:#1B2A4E;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(k) + "</span>" +
        '<div style="flex:1;height:14px;background:#F4ECD8;border:1px solid #DCD1B5;border-radius:8px;overflow:hidden">' +
          '<i style="display:block;height:100%;width:' + pct + '%;background:' + color + '"></i>' +
        "</div>" +
        '<b style="min-width:90px;font-size:12.5px;color:#8B6F47;text-align:left">' + n + " (" + pct + "%)</b>" +
      "</div>"
    );
  }).join("");
  holder.innerHTML =
    '<div style="display:flex;justify-content:space-between;font-size:12px;color:#8B6F47;margin-bottom:6px">' +
      "<span>إجمالي المشاريع: " + projects.length + "</span>" +
      "<span>النسب من إجمالي المشاريع الموثقة</span>" +
    "</div>" +
    (rows || '<div style="color:#8B6F47;font-size:12.5px">لا توجد مشاريع بعد</div>');
}

// ========================= المخططات الدائرية (دونات) لتوزيع المشاريع على المقاولين =========================
// دوائر احترافية بألوان هوية الأمانة: دائرة كبيرة للتوزيع العام + بطاقة دائرية لكل مقاول

const DONUT_COLORS = [
  "#C9A961", "#8B6F47", "#1B2A4E", "#A89B7E", "#D9A441",
  "#5C4A30", "#2A3C66", "#B08D57", "#7B2D26", "#4A6B8A",
];

// عدد مشاريع كل مقاول مرتباً من الأكثر إلى الأقل
function contractorCounts() {
  const counts = {};
  projects.forEach((p) => {
    const n = String(p.contractorName || "").trim() || "بدون مقاول";
    counts[n] = (counts[n] || 0) + 1;
  });
  return Object.keys(counts)
    .sort((a, b) => counts[b] - counts[a] || a.localeCompare(b, "ar"))
    .map((k) => ({ name: k, count: counts[k] }));
}

// قطاع دائري SVG — frac نسبة القوس (0..1) و off بدايته كنسبة من المحيط
function donutSegment(cx, cy, r, frac, off, color, w) {
  const C = 2 * Math.PI * r;
  const len = Math.max(frac * C - 2, 0.8);
  return (
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + color +
    '" stroke-width="' + w + '" stroke-dasharray="' + len.toFixed(2) + " " + (C - len).toFixed(2) +
    '" stroke-dashoffset="' + (-off * C).toFixed(2) +
    '" transform="rotate(-90 ' + cx + " " + cy + ')"></circle>'
  );
}

// دائرة التوزيع العام — قطاع بلون كل مقاول فوق مسار رملي فاتح
function donutMultiSvg(items, size, w) {
  const c = size / 2;
  const r = c - w / 2 - 3;
  const total = items.reduce((s, it) => s + it.count, 0) || 1;
  let off = 0;
  let segs = "";
  items.forEach((it) => {
    const frac = it.count / total;
    segs += donutSegment(c, c, r, frac, off, it.color, w);
    off += frac;
  });
  return (
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + " " + size + '">' +
    '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="#F4ECD8" stroke-width="' + w + '"></circle>' +
    segs + "</svg>"
  );
}

// دائرة مقاول واحد — قوس بنسبة مشاريعه من الإجمالي مع أطراف مستديرة
function donutOneSvg(frac, color, size, w) {
  const c = size / 2;
  const r = c - w / 2 - 3;
  const C = 2 * Math.PI * r;
  const len = Math.max(frac * C - 1, 0);
  return (
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + " " + size + '">' +
    '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="#F4ECD8" stroke-width="' + w + '"></circle>' +
    '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="' + color +
    '" stroke-width="' + w + '" stroke-linecap="round" stroke-dasharray="' + len.toFixed(2) + " " + (C - len).toFixed(2) +
    '" transform="rotate(-90 ' + c + " " + c + ')"></circle>' +
    "</svg>"
  );
}

function renderDonuts() {
  const holder = $("stats-donuts");
  if (!holder) return;
  const data = contractorCounts();
  if (!data.length) { holder.innerHTML = ""; return; }
  const total = data.reduce((s, d) => s + d.count, 0);
  const items = data.map((d, i) => ({
    name: d.name,
    count: d.count,
    color: DONUT_COLORS[i % DONUT_COLORS.length],
    pct: Math.round((d.count / total) * 100),
  }));

  const legend = items.map((it) =>
    '<div class="dl-row">' +
      '<i class="dl-dot" style="background:' + it.color + '"></i>' +
      '<span class="dl-name" title="' + esc(it.name) + '">' + esc(it.name) + "</span>" +
      '<span class="dl-count">' + it.count + " مشروع</span>" +
      '<span class="dl-pct">' + it.pct + "%</span>" +
    "</div>"
  ).join("");

  const cards = items.map((it) => {
    const list = projects.filter((p) => (String(p.contractorName || "").trim() || "بدون مقاول") === it.name);
    const imgsN = list.reduce((s, p) => s + (p.images ? p.images.length : 0), 0);
    const tList = tests.filter((t) => String(t.contractorName || "").trim() === it.name);
    const passN = tList.filter((t) => t.result === "ناجح").length;
    const failN = tList.filter((t) => t.result === "راسب").length;
    return (
      '<div class="donut-card">' +
        '<div class="donut-ring">' + donutOneSvg(it.pct / 100, it.color, 96, 13) +
          '<div class="ring-center"><b>' + it.count + "</b><span>مشروع</span></div>" +
        "</div>" +
        '<div class="dc-name" title="' + esc(it.name) + '">' + esc(it.name) + "</div>" +
        '<div class="dc-sub">' + it.pct + "% من المشاريع</div>" +
        '<div class="dc-chips"><span>الصور: ' + imgsN + '</span><span class="ok">ناجح: ' + passN + '</span><span class="bad">راسب: ' + failN + "</span></div>" +
      "</div>"
    );
  }).join("");

  holder.innerHTML =
    '<div class="donut-board">' +
      '<div class="donut-main">' + donutMultiSvg(items, 180, 26) +
        '<div class="donut-center"><b>' + total + "</b><span>مشروع موثق</span></div>" +
      "</div>" +
      '<div class="donut-legend">' + legend + "</div>" +
    "</div>" +
    '<div class="donut-cards">' + cards + "</div>";
}

// جدول إحصائية كل مقاول: المشاريع والصور والاختبارات الناجحة والراسبة
function renderContractorStats() {
  const holder = $("contractors-stats");
  if (!holder) return;
  const rows = [];
  const names = contractorOptions();
  names.forEach((name) => {
    const list = projects.filter((p) => (String(p.contractorName || "").trim() || "بدون مقاول") === name);
    const imgs = list.reduce((s, p) => s + (p.images ? p.images.length : 0), 0);
    const tList = tests.filter((t) => String(t.contractorName || "").trim() === name);
    const passN = tList.filter((t) => t.result === "ناجح").length;
    const failN = tList.filter((t) => t.result === "راسب").length;
    rows.push(
      "<tr>" +
        '<td class="cs-name">' + esc(name) + "</td>" +
        "<td>" + list.length + "</td>" +
        "<td>" + imgs + "</td>" +
        '<td style="color:#2C6B50;font-weight:700">' + passN + "</td>" +
        '<td style="color:#7B2D26;font-weight:700">' + failN + "</td>" +
      "</tr>"
    );
  });
  holder.innerHTML = rows.length
    ? '<table class="cs-table">' +
        "<thead><tr><th>المقاول</th><th>المشاريع</th><th>الصور</th><th>اختبارات ناجحة</th><th>اختبارات راسبة</th></tr></thead>" +
        "<tbody>" + rows.join("") + "</tbody>" +
      "</table>"
    : '<div class="empty">لا توجد بيانات بعد — أضف مشاريع أو اختبارات لتظهر الإحصائيات</div>';
}

// ========================= لوحة التحليلات الاحترافية (داش بورد) =========================
// لوحة كحلية داكنة بروح لوحات المؤشرات الاحترافية: مؤشرات سريعة + رسم اتجاه شهري مركب
// (أعمدة المشاريع الذهبية + خط الاختبارات) + دائرة نتائج الاختبارات + أكثر المواقع تكراراً للملاحظات
// كل الرسوم SVG مولّدة محلياً بألوان هوية الأمانة — تعمل على كل المتصفحات وبدون أي مكتبات خارجية

// أسماء الأشهر الميلادية ثابتة (بدل Intl لضمان نفس النتيجة على كل المتصفحات القديمة)
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

// مفتاح الشهر «YYYY-MM» من أي تاريخ (ISO أو YYYY-MM-DD)
function monthKeyOf(v) { return String(v || "").slice(0, 7); }

// آخر n أشهر حتى الشهر الحالي مرتبة من الأقدم
function lastMonthKeys(n) {
  const out = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const t = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2));
  }
  return out;
}

function monthLabel(key) {
  const p = String(key || "").split("-");
  const m = parseInt(p[1], 10);
  return ((m >= 1 && m <= 12) ? AR_MONTHS[m - 1] : "") + " " + String(p[0]).slice(2);
}

// أعلى قيمة مرتبة لمحور الرسم (4/5/10/15/20...×)
function niceAxisMax(v) {
  const steps = [4, 5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 300, 400, 500];
  for (let i = 0; i < steps.length; i++) { if (v <= steps[i]) return steps[i]; }
  return Math.ceil(v / 100) * 100;
}

// أيقونات المؤشرات السريعة داخل اللوحة
const DASH_ICONS = {
  pin: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>',
  note: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6m4 18H6V4h7v5h5v11z"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
  cal: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H5V9h14v10zM5 7V5h14v2H5z"/></svg>',
};

// بناء هيكل اللوحة مرة واحدة (تُستدعى من bindEvents — قبل أول عرض للبيانات)
function buildDashBoard() {
  const view = $("view-dashboard");
  if (!view || $("dash-board")) return;
  const board = document.createElement("div");
  board.id = "dash-board";
  board.className = "dash-board";
  board.innerHTML =
    '<div class="dash-head">' +
      '<span class="dash-badge" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>' +
      "</span>" +
      "<div>" +
        '<h3 class="dash-title">لوحة التحليلات الاحترافية</h3>' +
        '<div class="dash-sub">نظرة شاملة لحظية — اتجاه التوثيق الشهري، نتائج الاختبارات، وتحليل المواقع الأكثر تكراراً للملاحظات</div>' +
      "</div>" +
      '<span class="dash-date" id="dash-date"></span>' +
    "</div>" +
    '<div class="dash-kpis" id="dash-kpis"></div>' +
    '<div class="dash-grid">' +
      '<div class="dash-card wide">' +
        "<h4>اتجاه التوثيق الشهري</h4>" +
        '<div class="dc-sub2">المشاريع والاختبارات المضافة إلى المنصة خلال آخر 8 أشهر — الأعمدة الذهبية للمشاريع والخط المزرق للاختبارات</div>' +
        '<div id="dash-trend"></div>' +
        '<div class="dash-legend">' +
          '<span class="lg-item"><i class="lg-dot" style="background:#C9A961"></i>المشاريع المضافة</span>' +
          '<span class="lg-item"><i class="lg-dot lg-line"></i>الاختبارات المضافة</span>' +
        "</div>" +
      "</div>" +
      '<div class="dash-card">' +
        "<h4>نتائج الاختبارات</h4>" +
        '<div class="dc-sub2">نسبة نجاح اختبارات المقاولين المسجلة في المنصة</div>' +
        '<div id="dash-results"></div>' +
        '<div class="dash-legend" id="dash-results-legend"></div>' +
      "</div>" +
      '<div class="dash-card">' +
        "<h4>أكثر المواقع تكراراً للملاحظات</h4>" +
        '<div class="dc-sub2">مواقع المشاريع الأكثر تسجيلاً للملاحظات — مع اسم المشروع واسم المقاول</div>' +
        '<div id="dash-locs"></div>' +
      "</div>" +
    "</div>";
  const grid = view.querySelector(".stats-grid");
  if (grid) view.insertBefore(board, grid.nextSibling);
  else view.appendChild(board);
}

// تعبئة اللوحة بالبيانات الحية — تُستدعى من renderDashboard مع كل مزامنة
function renderDashBoard() {
  const board = $("dash-board");
  if (!board) return;
  const dateEl = $("dash-date");
  if (dateEl) dateEl.textContent = todayAr();

  // ===== المؤشرات السريعة (معلومات غير مكررة في بطاقات الأعلى) =====
  const passN = tests.filter((t) => t.result === "ناجح").length;
  const failN = tests.filter((t) => t.result === "راسب").length;
  const passRate = tests.length ? Math.round((passN / tests.length) * 100) : 0;
  const geoN = projects.filter((p) => p.latitude && p.longitude).length;
  const notesN = projects.filter((p) => String(p.notes || "").trim()).length;
  const curKey = monthKeyOf(new Date().toISOString());
  const monthN = projects.filter((p) => monthKeyOf(p.createdAt) === curKey).length;
  const kpi = $("dash-kpis");
  if (kpi) {
    kpi.innerHTML =
      '<div class="dash-kpi"><span class="dk-icon dk-gold">' + DASH_ICONS.pin + '</span><span class="dk-body"><b class="dk-num">' + geoN + '</b><span class="dk-label">مواقع محفوظة على الخريطة</span></span></div>' +
      '<div class="dash-kpi"><span class="dk-icon dk-earth">' + DASH_ICONS.note + '</span><span class="dk-body"><b class="dk-num">' + notesN + '</b><span class="dk-label">مشاريع بها ملاحظات</span></span></div>' +
      '<div class="dash-kpi"><span class="dk-icon dk-green">' + DASH_ICONS.check + '</span><span class="dk-body"><b class="dk-num">' + passRate + '%</b><span class="dk-label">نسبة نجاح الاختبارات</span></span></div>' +
      '<div class="dash-kpi"><span class="dk-icon dk-blue">' + DASH_ICONS.cal + '</span><span class="dk-body"><b class="dk-num">' + monthN + '</b><span class="dk-label">مشاريع أُضيفت هذا الشهر</span></span></div>';
  }
  renderDashTrend();
  renderDashResults(passN, failN);
  renderDashLocs();
}

// ===== رسم الاتجاه الشهري المركب (أعمدة المشاريع + خط الاختبارات) =====
function renderDashTrend() {
  const el = $("dash-trend");
  if (!el) return;
  const months = lastMonthKeys(8);
  const proj = months.map((mk) => projects.filter((p) => monthKeyOf(p.createdAt) === mk).length);
  const tst = months.map((mk) => tests.filter((t) => monthKeyOf(t.createdAt) === mk).length);
  const hasAny = proj.concat(tst).some((n) => n > 0);
  if (!hasAny) {
    el.innerHTML = '<div class="db-empty">لا توجد بيانات بعد — يُرسم الاتجاه الشهري تلقائياً فور إضافة المشاريع والاختبارات</div>';
    return;
  }
  const W = 760, H = 265, padR = 54, padL = 12, padT = 14, padB = 40;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const maxV = niceAxisMax(Math.max.apply(null, proj.concat(tst)));
  const step = plotW / months.length;
  const bw = Math.min(step * 0.4, 30);
  // مواضع النقاط مسبقاً (للأعمدة والخط والتسميات)
  const pos = [];
  for (let i = 0; i < months.length; i++) {
    pos.push({
      cx: padL + step * i + step / 2,
      by: padT + plotH - (proj[i] / maxV) * plotH,
      bh: Math.max((proj[i] / maxV) * plotH, proj[i] > 0 ? 2 : 0),
      cy: padT + plotH - (tst[i] / maxV) * plotH,
    });
  }
  let svg =
    '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" style="display:block" role="img" aria-label="اتجاه التوثيق الشهري">' +
    '<defs><linearGradient id="dashGoldGrad" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#E7D9B4"/><stop offset="1" stop-color="#C9A961"/></linearGradient></defs>';
  // الشبكة الأفقية وقيم المحور على اليمين
  for (let g = 0; g <= 4; g++) {
    const y = padT + plotH - (plotH * g / 4);
    const val = Math.round(maxV * g / 4);
    svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="rgba(250,245,233,.10)" stroke-width="1"/>';
    svg += '<text x="' + (W - padR + 8) + '" y="' + (y + 3.5).toFixed(1) + '" font-size="10" fill="#9FB0D0">' + val + "</text>";
  }
  // الأعمدة الذهبية (المشاريع)
  for (let i = 0; i < pos.length; i++) {
    if (proj[i] > 0) {
      svg += '<rect x="' + (pos[i].cx - bw / 2).toFixed(1) + '" y="' + pos[i].by.toFixed(1) + '" width="' + bw.toFixed(1) +
        '" height="' + pos[i].bh.toFixed(1) + '" rx="4" fill="url(#dashGoldGrad)"><title>' +
        monthLabel(months[i]) + " — المشاريع: " + proj[i] + "</title></rect>";
    }
  }
  // خط الاختبارات فوق الأعمدة
  const pts = pos.map((d) => d.cx.toFixed(1) + "," + d.cy.toFixed(1)).join(" ");
  svg += '<polyline points="' + pts + '" fill="none" stroke="#8FB3E8" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
  for (let i = 0; i < pos.length; i++) {
    svg += '<circle cx="' + pos[i].cx.toFixed(1) + '" cy="' + pos[i].cy.toFixed(1) + '" r="4" fill="#FAF5E9" stroke="#8FB3E8" stroke-width="2.5"><title>' +
      monthLabel(months[i]) + " — الاختبارات: " + tst[i] + "</title></circle>";
    svg += '<text x="' + pos[i].cx.toFixed(1) + '" y="' + (H - 12) + '" font-size="10.5" fill="#9FB0D0" text-anchor="middle">' + monthLabel(months[i]) + "</text>";
  }
  svg += "</svg>";
  el.innerHTML = svg;
}

// ===== دائرة نتائج الاختبارات (ناجح/راسب) مع نسبة النجاح في المركز =====
function renderDashResults(passN, failN) {
  const el = $("dash-results");
  const lg = $("dash-results-legend");
  if (!el) return;
  const total = passN + failN;
  if (!total) {
    el.innerHTML = '<div class="db-empty">لا توجد اختبارات بعد — تظهر دائرة النتائج تلقائياً عند إضافة الاختبارات لكل مقاول</div>';
    if (lg) lg.innerHTML = "";
    return;
  }
  const size = 170, w = 25, c = size / 2, r = c - w / 2 - 2;
  const frac = passN / total;
  let svg =
    '<div class="db-ring-wrap"><svg viewBox="0 0 ' + size + " " + size + '" width="170" height="170" role="img" aria-label="نتائج الاختبارات">' +
    '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="rgba(250,245,233,.10)" stroke-width="' + w + '"/>';
  if (passN) svg += donutSegment(c, c, r, frac, 0, "#3E8E6E", w);
  if (failN) svg += donutSegment(c, c, r, 1 - frac, frac, "#C0564A", w);
  svg +=
    '<text x="' + c + '" y="' + (c - 1) + '" text-anchor="middle" font-size="27" font-weight="800" fill="#C9A961">' + Math.round(frac * 100) + "%</text>" +
    '<text x="' + c + '" y="' + (c + 21) + '" text-anchor="middle" font-size="11.5" fill="#9FB0D0">نسبة النجاح</text>' +
    "</svg></div>";
  el.innerHTML = svg;
  if (lg) {
    lg.innerHTML =
      '<span class="lg-item"><i class="lg-dot" style="background:#3E8E6E"></i>ناجح: ' + passN + "</span>" +
      '<span class="lg-item"><i class="lg-dot" style="background:#C0564A"></i>راسب: ' + failN + "</span>" +
      '<span class="lg-item"><i class="lg-dot" style="background:#C9A961"></i>الإجمالي: ' + total + "</span>";
  }
}

// ===== أكثر المواقع تكراراً للملاحظات (أعمدة أفقية ذهبية + بطاقات المشروع والمقاول) =====
function renderDashLocs() {
  const el = $("dash-locs");
  if (!el) return;
  const groups = notesByLocation(projects);
  const totalNotes = groups.reduce((s, g) => s + g.count, 0);
  if (!totalNotes) {
    el.innerHTML = '<div class="db-empty">لا توجد ملاحظات مسجلة بعد — تُكتب الملاحظات من نافذة إضافة أو تعديل المشروع وتتجمع إحصائياتها هنا تلقائياً</div>';
    return;
  }
  const maxCount = groups[0].count;
  el.innerHTML = groups.slice(0, 5).map((g, gi) => {
    const pct = Math.round((g.count / maxCount) * 100);
    const chips = g.items.slice(0, 2).map((p) =>
      '<span class="db-chip"><b>' + esc(p.projectName || "مشروع بدون اسم") + "</b>" +
      "<i>" + (p.contractorName ? "المقاول: " + p.contractorName : "بدون مقاول") + "</i></span>"
    ).join("") +
    (g.items.length > 2 ? '<span class="db-chip more">+ ' + (g.items.length - 2) + (g.items.length - 2 === 1 ? " مشروع" : " مشاريع") + "</span>" : "");
    return (
      '<div class="db-row">' +
        '<span class="db-rank' + (gi === 0 ? " r1" : "") + '">' + (gi + 1) + "</span>" +
        '<span class="db-loc" title="' + esc(g.location) + '">' + esc(g.location) + "</span>" +
        '<div class="db-track"><i style="width:' + pct + '%"></i></div>' +
        '<b class="db-count">' + g.count + "</b>" +
      "</div>" +
      '<div class="db-chips">' + chips + "</div>"
    );
  }).join("") +
  '<div class="db-foot">إجمالي الملاحظات: ' + totalNotes + " — عدد المواقع: " + groups.length + " — الترتيب من الأكثر تكراراً إلى الأقل</div>";
}

// المشاريع مع البحث باسم المقاول أو اسم المشروع
function renderProjects() {
  const term = $("search-input").value.trim().toLowerCase();
  let list = projects;
  if (term) {
    list = list.filter((p) =>
      (p.projectName + " " + p.contractorName).toLowerCase().indexOf(term) !== -1
    );
  }
  const grid = $("projects-grid");
  grid.innerHTML = list.length
    ? list.map((p) => cardHtml(p)).join("")
    : "";
  $("empty-state").classList.toggle("hidden", list.length > 0);
  resolveImagesIn(grid);
}

// بطاقة مشروع (تطابق تصميم style.css) — تعرض جميع صور المشروع داخل شريط صور
// مع تصنيف كل صورة أسفلها، والضغط على أي صورة يفتحها بالحجم الكامل
function cardHtml(p) {
  const imgs = p.images || [];
  const imgCount = imgs.length;
  // هل للمشروع موقع جغرافي محفوظ؟ (تظهر حينها أزرار واتساب والخريطة)
  const hasGeo = !!(p.latitude && p.longitude);
  // نص الملاحظة المحفوظ — يظهر دائماً في البطاقة حتى لو فارغاً (حتى يعرف الموظف أين تُكتب)
  const notesText = String(p.notes || "").trim();
  const media = imgCount
    ? '<div class="img-strip">' + imgs.map((im, i) => {
        const cap = im.label ? esc(im.label) : "صورة " + (i + 1);
        return (
          '<figure class="strip-item' + (imgCount === 1 ? " single" : "") + '">' +
            '<img alt="' + cap + '" data-img="' + esc(im.url) + '" data-label="' + cap + '">' +
            "<figcaption>" + cap + "</figcaption>" +
          "</figure>"
        );
      }).join("") + "</div>"
    : '<div class="no-img">لا توجد صورة</div>';
  return (
    '<div class="card">' +
      '<div class="card-media">' + media + "</div>" +
      '<div class="card-body">' +
        '<div class="card-top">' +
          '<h3 class="card-title">' + esc(p.projectName) + "</h3>" +
          (imgCount > 1 ? '<span class="badge cat-other">' + imgCount + " صور</span>" : "") +
        "</div>" +
        '<div class="card-meta">' +
          '<div class="meta-row"><span class="meta-k">المقاول:</span><span class="meta-v">' + (esc(p.contractorName) || "—") + "</span></div>" +
          '<div class="meta-row"><span class="meta-k">الموقع:</span><span class="meta-v">' + (esc(p.location) || "—") + "</span></div>" +
          // رابط الموقع على الخريطة — يظهر في كل بطاقة مشروع لها موقع محفوظ
          mapLinkMetaRow(p) +
          '<div class="meta-row"><span class="meta-k">التاريخ:</span><span class="meta-v">' + (esc(p.projectDate) || "—") + "</span></div>" +
          '<div class="meta-row"><span class="meta-k">الصور:</span><span class="meta-v">' + (imgCount ? imgCount + (imgCount === 1 ? " صورة" : " صور") : "—") + "</span></div>" +
        "</div>" +
        // صندوق الملاحظات المحفوظ — يظهر في كل بطاقة (لوحة المعلومات + صفحة المشاريع)
        // ويحافظ على فواصل الأسطر كما كُتبت في النموذج
        '<div class="card-notes' + (notesText ? "" : " cn-empty") + '">' +
          '<span class="cn-icon" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24" width="15" height="15"><path fill="currentColor" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6m4 18H6V4h7v5h5v11zM8 12h8v1.5H8V12zm0 3h8V16.5H8V15zm0 3h5V19.5H8V18z"/></svg>' +
          "</span>" +
          '<span class="cn-body"><b>الملاحظات:</b>' +
            (notesText ? '<span class="cn-text">' + esc(notesText) + "</span>" : '<span class="cn-none">لا توجد ملاحظات</span>') +
          "</span>" +
        "</div>" +
        '<div class="card-actions">' +
          '<button class="icon-btn" data-act="edit" data-id="' + p.id + '">تعديل</button>' +
          '<button class="icon-btn danger" data-act="delete" data-id="' + p.id + '">حذف</button>' +
        "</div>" +
        (hasGeo
          ? '<div class="card-actions geo-actions">' +
              '<button class="icon-btn wa-btn" data-act="wa-share" data-id="' + p.id + '">' +
                '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.92 9.92 0 0 0 4.79 1.22h.01c5.46 0 9.9-4.45 9.9-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m0 1.82a8 8 0 0 1 5.7 2.36 8 8 0 0 1 2.35 5.7c0 4.45-3.62 8.06-8.06 8.06a8.1 8.1 0 0 1-4.15-1.14l-.3-.18-3.12.82.83-3.04-.2-.31a8.05 8.05 0 0 1-1.24-4.31c0-4.44 3.61-8.06 8.06-8.06M8.6 7.1c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.44 1.03 2.6c.12.17 1.78 2.72 4.31 3.81 2.1.9 2.53.72 2.99.68.46-.05 1.48-.61 1.69-1.19.2-.59.2-1.09.14-1.19-.06-.1-.23-.17-.48-.29-.25-.13-1.48-.73-1.7-.81-.23-.09-.4-.13-.56.12-.17.25-.65.81-.8.98-.14.17-.29.19-.54.06-.25-.12-1.06-.39-2.02-1.24-.75-.66-1.25-1.48-1.4-1.73-.14-.25-.01-.39.11-.51.11-.11.25-.29.37-.44.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.14z"/></svg>' +
                "واتساب" +
              "</button>" +
              '<button class="icon-btn" data-act="show-map" data-id="' + p.id + '">الخريطة</button>' +
            "</div>"
          : "") +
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
        const item = img.closest(".strip-item");
        if (item) { item.innerHTML = '<div class="no-img strip-noimg">تعذر تحميل الصورة</div>'; return; }
        const box = img.closest(".card-media, .rp-photo, .rp-imgframe");
        if (box) box.innerHTML = '<div class="no-img">تعذر تحميل الصورة</div>';
      });
  });
}

// ========================= عارض الصور بالحجم الكامل =========================
// يفتح بالضغط على أي صورة داخل شريط صور البطاقات (لوحة المعلومات أو المشاريع)

function ensureLightbox() {
  if ($("lightbox-overlay")) return;
  const ov = document.createElement("div");
  ov.id = "lightbox-overlay";
  ov.className = "hidden";
  ov.innerHTML =
    '<img id="lb-img" alt="عرض الصورة">' +
    '<div class="lb-label" id="lb-label"></div>' +
    '<button class="lb-close" id="lb-close">إغلاق</button>';
  document.body.appendChild(ov);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });
}

function openLightbox(src, label) {
  ensureLightbox();
  $("lb-img").src = src;
  $("lb-label").textContent = label || "";
  $("lightbox-overlay").classList.remove("hidden");
}

function closeLightbox() {
  const ov = $("lightbox-overlay");
  if (ov) { ov.classList.add("hidden"); $("lb-img").src = ""; }
}

// ========================= 5) نافذة إضافة / تعديل مشروع (حتى 5 صور + تصنيف كل صورة) =========================

let editingId = null;
let editImages = [];     // الصور الموجودة في المشروع (وضع التعديل)
let removedImages = [];  // الصور الموجودة التي أزالها المستخدم (تُحذف ملفاتها بعد الحفظ)
let newFiles = [];       // الملفات الجديدة المختارة {file, label, preview}

function openModal(mode, p) {
  editingId = mode === "edit" ? p.id : null;
  $("modal-title").textContent = mode === "edit" ? "تعديل المشروع" : "إضافة مشروع";
  $("f-projectName").value = p ? p.projectName : "";
  $("f-contractor").value = p ? p.contractorName : "";
  $("f-location").value = p ? p.location : "";
  $("f-date").value = p ? p.projectDate : "";
  $("f-notes").value = p ? p.notes : "";
  // استعادة الموقع الجغرافي المحفوظ عند التعديل (أو تفريغه عند الإضافة)
  pendingGeo = (p && p.latitude && p.longitude)
    ? { lat: parseFloat(p.latitude), lng: parseFloat(p.longitude) }
    : null;
  renderGeoUI();
  editImages = p ? (p.images || []).map((im) => ({ fileId: im.fileId, url: im.url, label: im.label, fileName: im.fileName })) : [];
  removedImages = [];
  newFiles = [];
  renderImagesQueue();
  $("f-error").classList.add("hidden");
  $("modal-overlay").classList.remove("hidden");
}

function closeModal() {
  newFiles.forEach((nf) => { try { URL.revokeObjectURL(nf.preview); } catch (e) {} });
  newFiles = [];
  removedImages = [];
  editImages = [];
  editingId = null;
  pendingGeo = null;
  renderGeoUI();
  $("modal-overlay").classList.add("hidden");
}

// عرض قائمة الصور داخل النافذة (موجودة + جديدة) مع خانة تصنيف لكل صورة
function renderImagesQueue() {
  const list = $("f-images-list");
  let html = "";
  editImages.forEach((im, i) => {
    html +=
      '<div class="img-row">' +
        '<img class="img-thumb" alt="صورة" data-img="' + esc(im.url) + '">' +
        '<div class="img-row-body">' +
          '<input type="text" class="img-label" placeholder="تصنيف الصورة (مثال: حفر الأساسات)" data-kind="existing" data-idx="' + i + '" value="' + esc(im.label) + '">' +
          '<button type="button" class="icon-btn danger img-remove" data-kind="existing" data-idx="' + i + '">إزالة الصورة</button>' +
        "</div>" +
      "</div>";
  });
  newFiles.forEach((nf, i) => {
    html +=
      '<div class="img-row">' +
        '<img class="img-thumb" src="' + esc(nf.preview) + '" alt="صورة">' +
        '<div class="img-row-body">' +
          '<input type="text" class="img-label" placeholder="تصنيف الصورة (مثال: حفر الأساسات)" data-kind="new" data-idx="' + i + '" value="' + esc(nf.label) + '">' +
          '<button type="button" class="icon-btn danger img-remove" data-kind="new" data-idx="' + i + '">إزالة الصورة</button>' +
        "</div>" +
      "</div>";
  });
  list.innerHTML = html || '<p class="upload-empty">لم تُضف صور بعد — الحد الأقصى ' + MAX_IMAGES + " صور للمشروع</p>";
  resolveImagesIn(list);
}

// استقبال الصور المختارة أو المصوّرة مباشرة (من المعرض أو الكاميرا)
function addPickedFiles(fileList) {
  const files = Array.prototype.slice.call(fileList || []).filter((f) => f && f.type && f.type.indexOf("image/") === 0);
  let rejected = false;
  files.forEach((f) => {
    if (editImages.length + newFiles.length >= MAX_IMAGES) { rejected = true; return; }
    newFiles.push({ file: f, label: "", preview: URL.createObjectURL(f) });
  });
  if (rejected) toast("الحد الأقصى " + MAX_IMAGES + " صور للمشروع — لم تُضف الصور الزائدة", true);
  renderImagesQueue();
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

// حفظ (إضافة أو تعديل) — يرفع الصور الجديدة ويحفظ تصنيف كل صورة
async function saveProject(ev) {
  ev.preventDefault();
  const errBox = $("f-error");
  errBox.classList.add("hidden");
  const projectName = $("f-projectName").value.trim();
  if (!projectName) {
    errBox.textContent = "اسم المشروع إلزامي";
    errBox.classList.remove("hidden");
    return;
  }
  const editing = editingId ? projects.find((p) => p.id === editingId) : null;
  const totalImages = editImages.length + newFiles.length;
  if (!editingId && totalImages === 0) {
    errBox.textContent = "أضف صورة واحدة للمشروع على الأقل (حتى " + MAX_IMAGES + " صور)";
    errBox.classList.remove("hidden");
    return;
  }
  const btn = $("f-save");
  btn.disabled = true;
  btn.textContent = editingId ? "جارٍ التحديث..." : "جارٍ الحفظ...";
  try {
    // رفع الصور الجديدة واحدة تلو الأخرى
    const uploaded = [];
    for (let i = 0; i < newFiles.length; i++) {
      btn.textContent = "جارٍ رفع الصورة " + (i + 1) + " من " + newFiles.length + "...";
      const compressed = await compressImage(newFiles[i].file);
      const fileId = await uploadImage(compressed);
      uploaded.push({
        fileId: fileId,
        url: ENDPOINT + "/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view?project=" + PROJECT_ID,
        label: newFiles[i].label,
        fileName: compressed.name,
      });
    }
    // الصور النهائية: الموجودة المتبقية + الجديدة (تصنيف كل صورة محفوظ)
    const finalImages = editImages
      .map((im) => ({ fileId: im.fileId, url: im.url, label: im.label, fileName: im.fileName }))
      .concat(uploaded);
    const first = finalImages.length ? finalImages[0] : null;
    // نص الموقع نظيفاً بلا أي بصمة إحداثيات قديمة داخل النص
    const locationText = stripGeoSuffix($("f-location").value.trim());
    const data = {
      projectName: projectName,
      contractorName: $("f-contractor").value.trim(),
      location: locationText,
      notes: $("f-notes").value.trim(),
      // اسم من قام بإضافة المشروع — يُثبّت عند الإنشاء ولا يتغير عند التعديل
      enteredBy: editingId ? ((editing && editing.enteredBy) || "") : ((currentUser && (currentUser.name || currentUser.email)) || ""),
      images: JSON.stringify(finalImages),
    };
    if (first) { data.imageUrl = first.url; data.fileName = first.fileName; }
    const dateVal = $("f-date").value;
    if (dateVal) data.projectDate = dateVal;
    // إحداثيات الموقع الجغرافي — تُحفظ دائماً إن حُددت، من مصدرين:
    // - إذا كان حقلا latitude وlongitude مضافين في Appwrite → تُحفظ في حقولهما المخصصة
    // - إذا لم يُضافا بعد → بصمة [GEO:lat,lng] داخل نص الموقع (مضمونة ولا تضيع)
    const geoVal = (pendingGeo && isFinite(pendingGeo.lat) && isFinite(pendingGeo.lng))
      ? { lat: pendingGeo.lat, lng: pendingGeo.lng } : null;
    if (geoVal) {
      if (geoSchemaState === "missing") {
        data.location = appendGeoSuffix(locationText, geoVal);
      } else {
        data.latitude = String(geoVal.lat);
        data.longitude = String(geoVal.lng);
      }
    }

    // حفظ مع حماية مزدوجة: إن رفضت السحابة الحقول المخصصة أعادنا الكود تلقائياً
    // مع حفظ الإحداثيات داخل نص الموقع — الموقع لا يضيع في أي حالة
    const saveRes = await apiSaveProjectDoc(data, editingId, geoVal);
    if (saveRes.geoFallback) {
      toast("تم حفظ المشروع والموقع محفوظ ومضمون — ولإتقان التخزين أضف حقلي latitude وlongitude في Appwrite (الخطوات أعلى صفحة المشاريع)", true);
    }
    if (editingId) {
      // حذف ملفات الصور التي أزالها المستخدم من السحابة
      for (let i = 0; i < removedImages.length; i++) await deleteStorageFile(removedImages[i].url);
      toast("تم تحديث المشروع بنجاح" + (removedImages.length ? " وحذف " + removedImages.length + " صورة" : ""));
    } else {
      toast("تمت إضافة المشروع بنجاح" + (finalImages.length > 1 ? " بـ " + finalImages.length + " صور" : ""));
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

// ========================= 5-ب) الموقع الجغرافي للمشروع (خريطة + حفظ + واتساب) =========================

// حفظ مستند المشروع مع حماية مزدوجة:
// 1) نحاول الحفظ في حقلي latitude وlongitude المخصصين (الطريقة الإتقانية)
// 2) إن رفضت السحابة الحقول (غير مضافة في المجموعة بعد) نعيد المحاولة مع
//    حفظ الإحداثيات بصمة [GEO:lat,lng] داخل نص الموقع — الموقع لا يضيع أبداً
async function apiSaveProjectDoc(data, editingId, geo) {
  const url = "/databases/" + DATABASE_ID + "/collections/" + COLLECTION_ID + "/documents" +
    (editingId ? "/" + editingId : "");
  try {
    await api(url, editingId
      ? { method: "PUT", body: { data } }
      : { method: "POST", body: { documentId: uid(), data } });
    return { geoDropped: false, geoFallback: false };
  } catch (e) {
    const msg = String((e && e.message) || "");
    const schemaIssue = data.latitude && /latitude|longitude/i.test(msg);
    if (!schemaIssue) throw e;
    const d2 = Object.assign({}, data);
    delete d2.latitude;
    delete d2.longitude;
    if (geo) {
      geoSchemaState = "missing";
      d2.location = appendGeoSuffix(String(d2.location || ""), geo);
      renderGeoBanner();
    }
    await api(url, editingId
      ? { method: "PUT", body: { data: d2 } }
      : { method: "POST", body: { documentId: uid(), data: d2 } });
    return { geoDropped: !!geo, geoFallback: !!geo };
  }
}

// الموقع المحدد بانتظار الحفظ داخل نافذة المشروع {lat, lng} أو null
let pendingGeo = null;

// حالة حقلي الإحداثيات في مجموعة Appwrite:
// ok = الحقلان مضافان ويُحفظ كل شيء في حقوله | missing = غير مضافين → الحفظ داخل نص الموقع
// unknown = تعذر الفحص → نحاول الحقول أولاً ثم نتحول تلقائياً عند الحاجة
let geoSchemaState = "unknown";

// إزالة بصمة الإحداثيات من نص الموقع
function stripGeoSuffix(s) {
  return String(s || "").replace(/\s*\[GEO:[^\]]*\]/g, "").trim();
}

// إلحاق بصمة الإحداثيات بنص الموقع (حفظ مضمون دون الحاجة لإضافة حقول Appwrite)
function appendGeoSuffix(s, geo) {
  const base = stripGeoSuffix(s);
  return (base ? base + " " : "") + "[GEO:" + Number(geo.lat).toFixed(6) + "," + Number(geo.lng).toFixed(6) + "]";
}

// فحص وجود حقلي latitude وlongitude في مجموعة المشاريع (مرة بعد الدخول + زر إعادة الفحص)
async function checkGeoSchema() {
  try {
    const col = await api("/databases/" + DATABASE_ID + "/collections/" + COLLECTION_ID, { pass401: true });
    const attrs = (col && col.attributes) || [];
    const has = (k) => attrs.some((a) => a && a.key === k);
    geoSchemaState = (has("latitude") && has("longitude")) ? "ok" : "missing";
  } catch (e) {
    geoSchemaState = "unknown";
  }
  renderGeoBanner();
}

// لوحة الإرشادات أعلى صفحة المشاريع — تظهر فقط عند الحاجة (الحقول غير مضافة)
function renderGeoBanner() {
  const view = $("view-projects");
  if (!view) return;
  const b = $("geo-banner");
  if (geoSchemaState !== "missing") { if (b) b.remove(); return; }
  if ($("geo-banner")) return;
  const panel = document.createElement("div");
  panel.id = "geo-banner";
  panel.innerHTML =
    '<div class="geo-banner">' +
      '<b>تفعيل الحفظ الإتقاني للموقع الجغرافي — خطوتان في Appwrite</b>' +
      "<p>المواقع التي تحددها محفوظة الآن تلقائياً داخل وصف الموقع ولن تضيع، ولتحفظ في حقول منفصلة أدق:</p>" +
      "<ol>" +
        '<li>افتح <b>console.cloud.appwrite.io</b> ← مشروع وَثّق ← Databases ← قاعدة بيانات وَثّق ← مجموعة <b>المشاريع</b></li>' +
        '<li>تبويب Attributes ← Create attribute ← نوع <b>String</b> ← المفتاح <b>latitude</b> ← الطول 40 ← اترك Required فارغاً ← Create</li>' +
        '<li>كرر الخطوة نفسها بالمفتاح <b>longitude</b></li>' +
        '<li>عد هنا واضغط «إعادة الفحص» — سيتحول الحفظ تلقائياً إلى الحقول المخصصة، والمواقع القديمة تُقرأ كما هي</li>' +
      "</ol>" +
      '<div class="geo-banner-actions">' +
        '<button type="button" id="btn-geo-recheck">إعادة الفحص بعد إضافة الحقلين</button>' +
      "</div>" +
    "</div>";
  view.insertBefore(panel, view.firstChild);
  const rb = $("btn-geo-recheck");
  if (rb) rb.addEventListener("click", async () => {
    rb.disabled = true;
    rb.textContent = "جارٍ الفحص...";
    await checkGeoSchema();
    if (geoSchemaState === "ok") {
      toast("تم التفعيل — الحفظ الجديد سيكون في حقلي latitude وlongitude المخصصين");
    } else {
      toast("لم يُعثر على الحقلين بعد — تأكد من كتابة الاسمين latitude وlongitude حرفياً وبنوع String", true);
      rb.disabled = false;
      rb.textContent = "إعادة الفحص بعد إضافة الحقلين";
    }
  });
}

// رابط خرائط Google الجاهز للفتح في أي جهاز
function gmapsUrl(lat, lng) {
  return "https://www.google.com/maps?q=" + lat + "," + lng;
}

// صف «الموقع على الخريطة» داخل بطاقة المشروع (البطاقات في لوحة المعلومات وصفحة المشاريع)
// يظهر كرابط أخضر مسطّر بنفس صورة المشاركة — الوصف فوقه واتساب والخريطة تحته
function mapLinkMetaRow(p) {
  if (!(p.latitude && p.longitude)) return "";
  const u = gmapsUrl(p.latitude, p.longitude);
  return (
    '<div class="meta-row meta-map"><span class="meta-k">الموقع على الخريطة:</span>' +
      '<span class="meta-v"><a class="map-link" target="_blank" rel="noopener" href="' + u + '">' + u + "</a></span>" +
    "</div>"
  );
}

// صف «الموقع على الخريطة» داخل بطاقة المشروع في التقرير (معاينة + طباعة/PDF)
// الرابط ظاهر كنص كامل وقابل للنقر — مطابق لصورة المشاركة
function mapLinkReportRow(p) {
  if (!(p.latitude && p.longitude)) return "";
  const u = gmapsUrl(p.latitude, p.longitude);
  return (
    '<div class="rp-info-row rp-map-row"><b>الموقع على الخريطة:</b>' +
      '<a class="rp-maplink" target="_blank" rel="noopener" href="' + u + '">' + u + "</a>" +
    "</div>"
  );
}

// سطر رابط صغير داخل خلية «الموقع» بالجداول (التقرير الجدولي المطبوع + تصدير Word)
function mapLinkCell(p, word) {
  if (!(p.latitude && p.longitude)) return "";
  const u = gmapsUrl(p.latitude, p.longitude);
  if (word) {
    return '<br><a href="' + u + '" style="color:#2C6B50;text-decoration:underline;font-size:10px;word-break:break-all">' + u + "</a>";
  }
  return '<br><a class="rp-loc-url" target="_blank" rel="noopener" href="' + u + '">' + u + "</a>";
}

// رابط مشاركة واتساب: نص المشروع + رابط خرائط Google قابل للفتح
function waShareUrl(p) {
  const lines = "موقع مشروع: " + (p.projectName || "بدون اسم") +
    (p.contractorName ? "\nالمقاول: " + p.contractorName : "") +
    (p.location ? "\nالوصف: " + p.location : "") +
    "\nالموقع على الخريطة: " + gmapsUrl(p.latitude, p.longitude) +
    "\n— أرسل من تطبيق وَثِّق | أمانة الأحساء";
  return "https://wa.me/?text=" + encodeURIComponent(lines);
}

// تحديث واجهة قسم الموقع داخل نافذة المشروع (الإحداثيات + معاينة الخريطة)
function renderGeoUI() {
  const st = $("f-geo-status");
  const pv = $("f-geo-preview");
  const rm = $("btn-remove-geo");
  if (!st || !pv || !rm) return;
  if (pendingGeo && isFinite(pendingGeo.lat) && isFinite(pendingGeo.lng)) {
    st.textContent = "الإحداثيات المحفوظة: " + pendingGeo.lat.toFixed(6) + " , " + pendingGeo.lng.toFixed(6) +
      (geoSchemaState === "missing" ? " — سيُحفظ الموقع داخل وصف الموقع (أضف الحقلين في Appwrite للحقول المخصصة)" : "");
    st.classList.remove("hidden");
    rm.classList.remove("hidden");
    const d = 0.004;
    pv.innerHTML =
      '<iframe loading="lazy" title="موقع المشروع" src="https://www.openstreetmap.org/export/embed.html?bbox=' +
      (pendingGeo.lng - d * 2) + "%2C" + (pendingGeo.lat - d) + "%2C" + (pendingGeo.lng + d * 2) + "%2C" + (pendingGeo.lat + d) +
      "&marker=" + pendingGeo.lat + "%2C" + pendingGeo.lng + '"></iframe>';
    pv.classList.remove("hidden");
  } else {
    st.classList.add("hidden");
    pv.classList.add("hidden");
    pv.innerHTML = "";
    rm.classList.add("hidden");
  }
}

// ========================= نافذة الخريطة (Leaflet + OpenStreetMap — مجانية وبدون مفتاح) =========================

let leafletReady = null;
function ensureLeafletAssets() {
  if (leafletReady) return leafletReady;
  leafletReady = new Promise((ok) => {
    // ورقة أنماط Leaflet (مرة واحدة)
    if (!document.querySelector('link[data-leaflet="1"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      link.setAttribute("data-leaflet", "1");
      document.head.appendChild(link);
    }
    loadScriptOnce("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js").then(ok);
  });
  return leafletReady;
}

let mapObj = null;      // كائن الخريطة (يُنشأ مرة واحدة ويُعاد استخدامه)
let mapMarker = null;   // الدبوس الحالي
let mapPin = null;      // الإحداثيات المحددة داخل النافذة {lat, lng}
let mapMode = "pick";   // pick = تحديد موقع جديد | view = عرض موقع محفوظ
let mapProject = null;  // المشروع في وضع العرض (للمشاركة)

function goldPinIcon() {
  return L.divIcon({
    className: "wa-pin",
    html: '<span class="wa-pin-dot"></span>',
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -22],
  });
}

// إنشاء الخريطة مرة واحدة (بعد ظهور النافذة لضمان صحة الأبعاد)
function ensureMap() {
  return ensureLeafletAssets().then(() => {
    if (!mapObj) {
      mapObj = L.map("map-picker", { zoomControl: true }).setView([25.385, 49.625], 12); // الأحساء — الهفوف
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(mapObj);
      mapObj.on("click", (e) => {
        if (mapMode !== "pick") return;
        setMapPin(e.latlng.lat, e.latlng.lng);
      });
    }
    return mapObj;
  });
}

// وضع الدبوس وتحديث سطر الإحداثيات
// يُعاد إنشاء الدبوس إن تغير وضع السحب (اختيار قابل للسحب / عرض ثابت)
function setMapPin(lat, lng, center) {
  mapPin = { lat: lat, lng: lng };
  const wantDrag = mapMode === "pick";
  if (!mapMarker || !!mapMarker.options.draggable !== wantDrag) {
    if (mapMarker) mapObj.removeLayer(mapMarker);
    mapMarker = L.marker([lat, lng], { icon: goldPinIcon(), draggable: wantDrag }).addTo(mapObj);
    mapMarker.on("dragend", () => {
      const ll = mapMarker.getLatLng();
      mapPin = { lat: ll.lat, lng: ll.lng };
      updateMapStatus();
    });
  } else {
    mapMarker.setLatLng([lat, lng]);
  }
  if (center) mapObj.setView([lat, lng], Math.max(mapObj.getZoom(), 15));
  updateMapStatus();
}

function updateMapStatus() {
  const st = $("map-status");
  if (mapPin) {
    st.textContent = "الإحداثيات المحددة: " + mapPin.lat.toFixed(6) + " , " + mapPin.lng.toFixed(6) +
      (mapMode === "pick" ? " — اضغط «اعتماد الموقع» للتثبيت" : "");
    $("btn-map-clear").classList.toggle("hidden", false);
  } else {
    st.textContent = mapMode === "pick"
      ? "اضغط على الخريطة لتحديد موقع المشروع، أو استخدم موقعك الحالي، أو ابحث بالاسم أعلاه"
      : "لا يوجد موقع محفوظ لهذا المشروع";
    $("btn-map-clear").classList.toggle("hidden", true);
  }
}

// فتح النافذة: pick من نموذج المشروع | view من بطاقة مشروع
function openMapModal(mode, p) {
  mapMode = mode;
  mapProject = mode === "view" ? p : null;
  mapPin = null;
  $("map-title").textContent = mode === "pick" ? "تحديد موقع المشروع" : "موقع المشروع";
  // عناصر تحديد الموقع تظهر فقط في وضع الاختيار
  $("map-search-row").classList.toggle("hidden", mode === "view");
  $("map-results").classList.add("hidden");
  $("map-tools-row").classList.toggle("hidden", mode === "view");
  $("btn-map-ok").classList.toggle("hidden", mode === "view");
  $("map-cancel").classList.toggle("hidden", mode === "view");
  // أزرار المشاركة تظهر فقط في وضع العرض
  $("map-share-row").classList.toggle("hidden", mode !== "view");
  if (mode === "view" && p) {
    $("btn-map-wa").onclick = () => window.open(waShareUrl(p), "_blank");
    $("btn-map-gmaps").onclick = () => window.open(gmapsUrl(p.latitude, p.longitude), "_blank");
  }
  $("map-overlay").classList.remove("hidden");
  ensureMap().then((m) => {
    // إعادة قياس بعد الظهور (الخريطة داخل نافذة مخفية لا تُرسم صحيحة)
    setTimeout(() => { m.invalidateSize(); }, 60);
    if (mode === "pick" && pendingGeo) {
      setMapPin(pendingGeo.lat, pendingGeo.lng, true);
    } else if (mode === "view" && p && p.latitude && p.longitude) {
      setMapPin(parseFloat(p.latitude), parseFloat(p.longitude), true);
    } else {
      updateMapStatus();
    }
  });
}

function closeMapModal() {
  $("map-overlay").classList.add("hidden");
  $("map-results").classList.add("hidden");
}

// البحث عن مكان بالاسم (Nominatim من OpenStreetMap — مجاني وبدون مفتاح)
async function geocodeQuery(q) {
  const url = "https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=ar&q=" + encodeURIComponent(q);
  const res = await fetch(url, { headers: { "Accept": "application/json" } });
  if (!res.ok) throw new Error("تعذر البحث — حاول مرة أخرى");
  return res.json();
}

function runMapSearch() {
  const q = String($("map-search").value || "").trim();
  if (!q) return;
  const box = $("map-results");
  box.innerHTML = '<div class="map-searching">جارٍ البحث...</div>';
  box.classList.remove("hidden");
  geocodeQuery(q).then((rows) => {
    if (!rows || !rows.length) {
      box.innerHTML = '<div class="map-searching">لا توجد نتائج مطابقة — جرّب كتابة المكان بالإنجليزية (مثال: Al Hofuf) أو حدد الموقع بالضغط على الخريطة مباشرة</div>';
      return;
    }
    box.innerHTML = rows.map((r, i) =>
      '<button type="button" class="map-result-item" data-i="' + i + '">' + esc(r.display_name) + "</button>"
    ).join("");
    Array.prototype.forEach.call(box.querySelectorAll(".map-result-item"), (b) => {
      b.addEventListener("click", () => {
        const r = rows[parseInt(b.dataset.i, 10)];
        setMapPin(parseFloat(r.lat), parseFloat(r.lon), true);
        box.classList.add("hidden");
        $("map-search").value = "";
      });
    });
  }).catch((e) => {
    box.innerHTML = '<div class="map-searching">' + esc(e.message || "تعذر البحث") + "</div>";
  });
}

// استخدام موقع الموظف الحالي (GPS) — يعمل على الجوال والكمبيوتر
function useMyLocation() {
  if (!navigator.geolocation) { toast("جهازك لا يدعم تحديد الموقع الجغرافي", true); return; }
  toast("جارٍ تحديد موقعك الحالي...");
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      setMapPin(pos.coords.latitude, pos.coords.longitude, true);
      toast("تم تحديد موقعك الحالي — يمكنك تعديل الدبوس بالسحب أو الضغط على الخريطة");
    },
    () => toast("تعذر الوصول لموقعك — اسمح للمتصفح بالوصول إلى الموقع من إعدادات الجهاز", true),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
  );
}

// اعتماد الموقع في نموذج المشروع
function confirmMapPick() {
  if (!mapPin) { toast("حدد الموقع على الخريطة أولاً", true); return; }
  pendingGeo = { lat: mapPin.lat, lng: mapPin.lng };
  renderGeoUI();
  closeMapModal();
  toast("تم اعتماد موقع المشروع — سيُحفظ مع بيانات المشروع عند الضغط على «حفظ»");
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
  const imgCount = p.images ? p.images.length : 0;
  askConfirm('هل تريد حذف المشروع "' + p.projectName + '" نهائياً مع صوره (' + imgCount + " صورة)؟ لا يمكن التراجع.", async () => {
    try {
      await api("/databases/" + DATABASE_ID + "/collections/" + COLLECTION_ID + "/documents/" + id,
        { method: "DELETE" });
      for (let i = 0; i < (p.images || []).length; i++) await deleteStorageFile(p.images[i].url);
      toast("تم حذف المشروع");
      await refreshData(true);
      await refreshReportIfOpen();
    } catch (e) {
      if (e.code === "user_session_not_found") { showLoginAgain(); return; }
      toast(e.message, true);
    }
  });
}

// ========================= 6-د) تحليلات الملاحظات (رسم بياني + سجل) =========================
// تظهر في صفحة التقارير مباشرة وتتجدد مع نطاق التقرير (المقاول + الفترة) وبعد كل حفظ أو حذف
// وتضاف تلقائياً صفحة تحليل ملاحظات إلى التقرير المطبوع/PDF إن وجدت ملاحظات ضمن النطاق

// تجميع المشاريع التي بها ملاحظات حسب الموقع — من الأكثر تكراراً إلى الأقل
function notesByLocation(list) {
  const groups = {};
  list.forEach((p) => {
    const note = String(p.notes || "").trim();
    if (!note) return;
    const loc = String(p.location || "").trim() || "موقع غير محدد";
    if (!groups[loc]) groups[loc] = { location: loc, count: 0, items: [] };
    groups[loc].count++;
    groups[loc].items.push(p);
  });
  return Object.keys(groups)
    .sort((a, b) => groups[b].count - groups[a].count || a.localeCompare(b, "ar"))
    .map((k) => groups[k]);
}

// صفوف الرسم البياني (أعمدة أفقية بألوان الهوية): أكثر المواقع تكراراً للملاحظات
// تحت كل موقع تظهر بطاقات باسم المشروع واسم المقاول صاحب الملاحظة
function notesChartRows(list) {
  const groups = notesByLocation(list);
  const totalNotes = groups.reduce((s, g) => s + g.count, 0);
  if (!totalNotes) {
    return (
      '<div class="na-empty">لا توجد ملاحظات مسجلة ضمن النطاق المحدد بعد — ' +
      "تُكتب الملاحظات من نافذة إضافة أو تعديل المشروع في حقل «الملاحظات»، وهنا تتجمع إحصائياتها تلقائياً</div>"
    );
  }
  const maxCount = groups[0].count;
  return groups.slice(0, 8).map((g, gi) => {
    const widthPct = Math.round((g.count / maxCount) * 100);
    const sharePct = Math.round((g.count / totalNotes) * 100);
    const shown = g.items.slice(0, 3);
    const extra = g.items.length - shown.length;
    const chips = shown.map((p) =>
      '<span class="na-chip">' +
        "<b>" + (p.projectName || "مشروع بدون اسم") + "</b>" +
        '<i>' + (p.contractorName ? "المقاول: " + p.contractorName : "بدون مقاول") + "</i>" +
      "</span>"
    ).join("") +
    (extra > 0 ? '<span class="na-chip more">+ ' + extra + (extra === 1 ? " مشروع آخر" : " مشاريع أخرى") + "</span>" : "");
    return (
      '<div class="na-row">' +
        '<div class="na-row-head">' +
          '<span class="na-rank' + (gi === 0 ? " r1" : "") + '">' + (gi + 1) + "</span>" +
          '<span class="na-loc" title="' + esc(g.location) + '">' + esc(g.location) + "</span>" +
          '<div class="na-track"><i class="na-fill" style="width:' + widthPct + '%"></i></div>' +
          '<b class="na-count">' + g.count + (g.count === 1 ? " ملاحظة" : " ملاحظات") +
            ' <span>(' + sharePct + "%)</span></b>" +
        "</div>" +
        '<div class="na-chips">' + chips + "</div>" +
      "</div>"
    );
  }).join("") +
  '<div class="na-foot">إجمالي الملاحظات: ' + totalNotes + " — عدد المواقع: " + groups.length +
    " — الترتيب من الأكثر تكراراً إلى الأقل</div>";
}

// بطاقة الرسم البياني الكاملة (لصفحة التقارير الحية)
function renderNotesChartCard(list) {
  const totalNotes = list.filter((p) => String(p.notes || "").trim()).length;
  return (
    '<div class="na-card">' +
      '<div class="na-head">' +
        '<div class="na-badge" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z"/></svg>' +
        "</div>" +
        "<div>" +
          '<h3 class="na-title">تحليل الملاحظات — أكثر المواقع تكراراً</h3>' +
          '<div class="na-sub">توزيع الملاحظات المسجلة على مواقع المشاريع مع اسم المقاول واسم المشروع</div>' +
        "</div>" +
        '<div class="na-total"><b>' + totalNotes + "</b><span>" + (totalNotes === 1 ? "ملاحظة" : "ملاحظات") + "</span></div>" +
      "</div>" +
      '<div class="na-chart">' + notesChartRows(list) + "</div>" +
    "</div>"
  );
}

// بطاقة سجل الملاحظات ضمن نطاق التقرير (جدول حي)
function renderNotesTableCard(list) {
  const notesList = list.filter((p) => String(p.notes || "").trim());
  if (!notesList.length) return "";
  const rows = notesList.map((p, i) => {
    return (
      "<tr>" +
        "<td>" + (i + 1) + "</td>" +
        "<td>" + esc(p.projectName || "—") + "</td>" +
        "<td>" + (esc(p.contractorName) || "—") + "</td>" +
        "<td>" + (esc(p.location) || "—") + "</td>" +
        "<td>" + (esc(p.projectDate) || "—") + "</td>" +
        '<td class="na-note-text">' + esc(String(p.notes || "").trim()) + "</td>" +
      "</tr>"
    );
  }).join("");
  return (
    '<div class="na-card">' +
      '<div class="na-head">' +
        '<div class="na-badge" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6m4 18H6V4h7v5h5v11z"/></svg>' +
        "</div>" +
        "<div>" +
          '<h3 class="na-title">سجل الملاحظات ضمن نطاق التقرير</h3>' +
          '<div class="na-sub">جميع المشاريع التي تحمل ملاحظات — مع اسم المقاول والموقع والتاريخ</div>' +
        "</div>" +
        '<div class="na-total"><b>' + notesList.length + "</b><span>سجل</span></div>" +
      "</div>" +
      '<div class="na-table-wrap">' +
      '<table class="na-table">' +
        "<thead><tr><th>م</th><th>اسم المشروع</th><th>المقاول</th><th>الموقع</th><th>التاريخ</th><th>الملاحظات</th></tr></thead>" +
        "<tbody>" + rows + "</tbody>" +
      "</table>" +
      "</div>" +
    "</div>"
  );
}

// عرض التحليلات الحية في صفحة التقارير — تُستدعى عند فتح التبويب وبعد كل تغيير
function renderReportsAnalytics() {
  const holder = $("reports-analytics");
  if (!holder) return;
  const list = reportList();
  holder.innerHTML = renderNotesChartCard(list) + renderNotesTableCard(list);
}

// ========================= 7) التقارير =========================

function todayAr() {
  try { return new Date().toLocaleDateString("ar-SA-u-ca-gregory"); }
  catch (e) { return new Date().toISOString().slice(0, 10); }
}

// قائمة المشاريع ضمن نطاق التقرير: المقاول + فترة من تاريخ إلى تاريخ
function reportList() {
  const c = $("report-contractor").value;
  const from = $("report-from").value;
  const to = $("report-to").value;
  let list = projects;
  if (c && c !== "all") list = list.filter((p) => (String(p.contractorName || "").trim() || "بدون مقاول") === c);
  if (from) list = list.filter((p) => p.projectDate && p.projectDate >= from);
  if (to) list = list.filter((p) => p.projectDate && p.projectDate <= to);
  return list;
}

// الاختبارات ضمن نفس نطاق التقرير (المقاول + فترة تاريخ الاختبار)
function reportTests() {
  const c = $("report-contractor").value;
  const from = $("report-from").value;
  const to = $("report-to").value;
  let list = tests;
  if (c && c !== "all") list = list.filter((t) => String(t.contractorName || "").trim() === c);
  if (from) list = list.filter((t) => t.testDate && t.testDate >= from);
  if (to) list = list.filter((t) => t.testDate && t.testDate <= to);
  return list;
}

// تجميع المشاريع حسب المقاول (للتقرير بالصور: صفحة لكل مقاول)
function groupByContractor(list) {
  const groups = [];
  const index = new Map();
  list.forEach((p) => {
    const name = String(p.contractorName || "").trim() || "بدون مقاول";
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

// غلاف التقرير — إحصائيات المشاريع والمقاولين والصور والاختبارات
function rpCover(title, subtitle, author, list, withImages) {
  const groups = groupByContractor(list);
  const totalImgs = list.reduce((s, p) => s + (p.images ? p.images.length : 0), 0);
  const tList = reportTests();
  const passN = tList.filter((t) => t.result === "ناجح").length;
  const failN = tList.filter((t) => t.result === "راسب").length;
  const from = $("report-from").value;
  const to = $("report-to").value;
  const periodText = (from || to) ? "من " + (from || "البداية") + " إلى " + (to || "اليوم") : "كل التواريخ";
  const rows = [
    ["تاريخ التقرير:", todayAr()],
    ["الفترة:", periodText],
    ["أعده:", author || "—"],
    ["إجمالي المشاريع:", String(list.length)],
    ["عدد المقاولين:", String(groups.length)],
    ["إجمالي الصور:", String(totalImgs)],
    ["مشاريع بها ملاحظات:", String(list.filter((p) => String(p.notes || "").trim()).length)],
    ["الاختبارات:", "ناجحة " + passN + " — راسبة " + failN],
  ];
  if (withImages) rows.push(["نوع التقرير:", "شامل بالصور — صفحة لكل مقاول"]);

  // أشرطة الإحصائيات: توزيع المشاريع على المقاولين (أعلى 6)
  const cCounts = {};
  list.forEach((p) => {
    const n = String(p.contractorName || "").trim() || "بدون مقاول";
    cCounts[n] = (cCounts[n] || 0) + 1;
  });
  const tops = Object.keys(cCounts).map((k) => [k, cCounts[k]]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const total = list.length || 1;
  const statBars = tops.map((r) => {
    const pct = Math.round((r[1] / total) * 100);
    return (
      '<div style="display:flex;align-items:center;gap:8px;margin:8px 0;font-size:11.5px">' +
        '<span style="min-width:150px;color:#1B2A4E;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r[0]) + "</span>" +
        '<div style="flex:1;height:13px;background:#F4ECD8;border:1px solid #C9A961;border-radius:7px;overflow:hidden">' +
          '<i style="display:block;height:100%;width:' + pct + '%;background:#C9A961"></i>' +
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
      "</div>" +
      '<div class="rp-info-box" style="margin-top:12px">' +
        '<div style="font-weight:bold;color:#1B2A4E;font-size:13px;margin-bottom:6px">الإحصائيات — توزيع المشاريع على المقاولين</div>' +
        (statBars || '<div style="color:#8B6F47;font-size:12px">لا توجد مشاريع ضمن النطاق</div>') +
      "</div>" +
      '<div class="rp-cover-foot">خاص بالاستخدام الداخلي — أمانة الأحساء</div>' +
    "</div>"
  );
}

// تقدير ارتفاع بطاقة المشروع داخل صفحة التقرير (لتوزيع متوازن على الصفحات)
function estimateEntryHeight(p) {
  const n = p.images ? p.images.length : 0;
  if (n <= 1) return 285;
  if (n <= 4) return 450;
  return 650;
}

// بطاقة مشروع داخل صفحة المقاول: صوره كلها مع تصنيف كل صورة + أزرار تعديل وحذف
function rpContractorEntry(p, num, ofTotal) {
  const imgs = p.images || [];
  const imgCount = imgs.length;
  const info = [
    ["اسم المشروع:", p.projectName || "—"],
    ["اسم الملف:", imgCount && imgs[0].fileName ? imgs[0].fileName : "—"],
    ["الموقع:", p.location || "—"],
    ["التاريخ:", p.projectDate || "—"],
    ["أدخله:", p.enteredBy || "—"],
    ["الملاحظات:", p.notes || "—"],
  ].map((r) => '<div class="rp-info-row"><b>' + r[0] + "</b><span>" + esc(r[1]) + "</span></div>").join("") +
    // رابط الموقع على الخريطة — نص كامل قابل للنقر (يُطبع ويُصدَّر في PDF)
    mapLinkReportRow(p);
  const tools =
    '<span class="rp-tools">' +
      '<button type="button" class="icon-btn" data-act="edit" data-id="' + p.id + '">تعديل</button>' +
      '<button type="button" class="icon-btn danger" data-act="delete" data-id="' + p.id +
        '" style="margin-right:6px">حذف</button>' +
    "</span>";
  let mediaHtml = "";
  if (imgCount <= 1) {
    // تخطيط مضغوط: الصورة والبيانات جنباً إلى جنب (صورة واحدة أو بلا صور)
    const im = imgCount === 1 ? imgs[0] : null;
    const caption = im && im.label
      ? '<span style="position:absolute;bottom:0;right:0;left:0;background:rgba(250,245,233,.92);color:#5C4A30;font-size:11px;text-align:center;padding:2px 4px">التصنيف: ' + esc(im.label) + "</span>"
      : "";
    mediaHtml =
      '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:stretch;margin-top:8px">' +
        '<div class="rp-photo" style="flex:0 0 40%;width:40%;min-width:210px;height:215px;background:#F4ECD8;' +
          'border:1.5px solid #C9A961;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;position:relative;margin:0">' +
          (im
            ? '<img alt="صورة المشروع" data-img="' + esc(im.url) + '" style="width:100%;height:100%;object-fit:contain;display:block">' + caption
            : '<div class="no-img">لا توجد صورة</div>') +
        "</div>" +
        '<div class="rp-info-card" style="flex:1 1 55%;width:auto;min-width:0;margin:0">' + info + "</div>" +
      "</div>";
  } else {
    // عدة صور: شبكة صور مع تصنيف تحت كل صورة ثم بيانات المشروع
    const imgsHtml = imgs.map((im) =>
      '<figure class="rp-imgbox">' +
        '<span class="rp-imgframe"><img alt="صورة المشروع" data-img="' + esc(im.url) + '"></span>' +
        "<figcaption>" + (im.label ? esc(im.label) : "بدون تصنيف") + "</figcaption>" +
      "</figure>"
    ).join("");
    mediaHtml =
      '<div class="rp-imgs">' + imgsHtml + "</div>" +
      '<div class="rp-info-card">' + info + "</div>";
  }
  return (
    '<div style="background:#FFFFFF;border:1px solid #E3D9BF;border-radius:12px;padding:10px 12px;margin-bottom:14px">' +
      '<div class="rp-project-head" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        "مشروع رقم <span>" + num + "</span> من " + ofTotal + " — " + esc(p.projectName) +
        '<i style="flex:1"></i>' +
        tools +
      "</div>" +
      mediaHtml +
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
  const tList = reportTests();

  const bodies = [];  // جسم كل صفحة (بدون الترويسة والتذييل)

  if (!withImages) {
    // ===== التقرير التفصيلي بالجدول (بدون الجهة المالكة) =====
    const PER = 14;
    const pages = Math.max(1, Math.ceil(list.length / PER));
    for (let pi = 0; pi < pages; pi++) {
      const slice = list.slice(pi * PER, (pi + 1) * PER);
      const rows = slice.map((p, i) => {
        return (
          "<tr>" +
            "<td>" + (pi * PER + i + 1) + "</td>" +
            "<td>" + (esc(p.projectName)) + "</td>" +
            "<td>" + (esc(p.contractorName) || "—") + "</td>" +
            "<td>" + (esc(p.location) || "—") + mapLinkCell(p, false) + "</td>" +
            "<td>" + (esc(p.projectDate) || "—") + "</td>" +
            "<td>" + (esc(p.enteredBy) || "—") + "</td>" +
            "<td>" + (esc(p.notes) || "—") + "</td>" +
          "</tr>"
        );
      }).join("");
      bodies.push(
        '<div class="rp-sec-title">التقرير التفصيلي للمشاريع (' + (pi * PER + 1) + " — " + (pi * PER + slice.length) + ")</div>" +
        '<table class="rp-table">' +
          "<thead><tr><th>م</th><th>اسم المشروع</th><th>المقاول</th><th>الموقع</th><th>التاريخ</th><th>أدخله</th><th>الملاحظات</th></tr></thead>" +
          "<tbody>" + (rows || '<tr><td colspan="7">لا توجد مشاريع</td></tr>') + "</tbody>" +
        "</table>"
      );
    }
  } else {
    // ===== التقرير الشامل بالصور: صفحة لكل مقاول (مشاريعه + اختباراته) =====
    const groups = groupByContractor(list);
    // مقاولون لهم اختبارات فقط بلا مشاريع ضمن النطاق
    const gNames = {};
    groups.forEach((g) => { gNames[g.name] = true; });
    tList.forEach((t) => {
      const n = String(t.contractorName || "").trim() || "بدون مقاول";
      if (!gNames[n]) { gNames[n] = true; groups.push({ name: n, items: [] }); }
    });

    const USABLE = 890; // الارتفاع المتاح تقريبياً لمحتوى الصفحة
    groups.forEach((g) => {
      const gTests = tList.filter((t) => (String(t.contractorName || "").trim() || "بدون مقاول") === g.name);
      const gImgs = g.items.reduce((s, p) => s + (p.images ? p.images.length : 0), 0);
      const passN = gTests.filter((t) => t.result === "ناجح").length;
      const failN = gTests.filter((t) => t.result === "راسب").length;
      const summaryLine =
        '<div style="font-size:11.5px;color:#8B6F47;margin:-2px 0 10px">الصور: ' + gImgs +
        " — الاختبارات: ناجحة " + passN + " / راسبة " + failN +
        (gTests.length ? " — الإجمالي " + gTests.length : "") + "</div>";

      // صفحات مشاريع المقاول (تعبئة متوازنة حسب عدد صور كل مشروع)
      if (g.items.length) {
        const entries = g.items.map((p, i) => ({ p: p, num: i + 1 }));
        let chunk = [], chunkH = 0, chunkFirst = false;
        const flushChunk = () => {
          if (!chunk.length) return;
          bodies.push(
            '<div class="rp-sec-title">المقاول: ' + esc(g.name) + " — مشاريع: " + g.items.length + "</div>" +
            (chunkFirst ? summaryLine : "") +
            chunk.map((c) => rpContractorEntry(c.p, c.num, g.items.length)).join("")
          );
          chunk = [];
          chunkH = 0;
          chunkFirst = false;
        };
        entries.forEach((e) => {
          const h = estimateEntryHeight(e.p);
          if (chunkH + h > USABLE && chunk.length) flushChunk();
          if (!chunk.length) chunkFirst = true;
          chunk.push(e);
          chunkH += h;
        });
        flushChunk();
      }

      // صفحة (أو صفحات) اختبارات المقاول
      const PER_T = 16;
      for (let ti = 0; ti < gTests.length; ti += PER_T) {
        const slice = gTests.slice(ti, ti + PER_T);
        const rows = slice.map((t, i) => {
          const resColor = t.result === "راسب" ? "#7B2D26" : "#2C6B50";
          return (
            "<tr>" +
              "<td>" + (ti + i + 1) + "</td>" +
              "<td>" + esc(t.testName) + "</td>" +
              "<td>" + (t.testDate ? esc(t.testDate) : "—") + "</td>" +
              '<td style="color:' + resColor + ';font-weight:700">' + esc(t.result || "—") + "</td>" +
              "<td>" + (esc(t.notes) || "—") + "</td>" +
            "</tr>"
          );
        }).join("");
        bodies.push(
          '<div class="rp-sec-title">اختبارات المقاول: ' + esc(g.name) + "</div>" +
          '<div style="font-size:11.5px;color:#8B6F47;margin:-2px 0 10px">النتيجة الإجمالية: ناجحة ' + passN + " — راسبة " + failN + " — الإجمالي " + gTests.length + "</div>" +
          '<table class="rp-table">' +
            "<thead><tr><th>م</th><th>الاختبار</th><th>التاريخ</th><th>النتيجة</th><th>الملاحظات</th></tr></thead>" +
            "<tbody>" + rows + "</tbody>" +
          "</table>"
        );
      }
    });
  }

  // ===== صفحة (أو صفحات) تحليل الملاحظات: الرسم البياني + سجل الملاحظات =====
  // تضاف تلقائياً في نهاية التقرير فقط عند وجود ملاحظات ضمن النطاق
  // وإذا كان عدد الملاحظات صغيراً (12 أو أقل) تُدمج مع الجدول في صفحة واحدة متوازنة
  const notesList = list.filter((p) => String(p.notes || "").trim());
  if (notesList.length) {
    const chartPart =
      '<div class="rp-sec-title">تحليل الملاحظات — أكثر المواقع تكراراً</div>' +
      '<div class="na-card na-print">' + notesChartRows(list) + "</div>";
    const PER_N = 12;
    const printNotesTable = function (slice, startIdx) {
      const nRows = slice.map((p, i) => {
        return (
          "<tr>" +
            "<td>" + (startIdx + i + 1) + "</td>" +
            "<td>" + esc(p.projectName || "—") + "</td>" +
            "<td>" + (esc(p.contractorName) || "—") + "</td>" +
            "<td>" + (esc(p.location) || "—") + "</td>" +
            "<td>" + (esc(p.projectDate) || "—") + "</td>" +
            "<td>" + esc(String(p.notes || "").trim()) + "</td>" +
          "</tr>"
        );
      }).join("");
      return (
        '<table class="rp-table">' +
          "<thead><tr><th>م</th><th>اسم المشروع</th><th>المقاول</th><th>الموقع</th><th>التاريخ</th><th>الملاحظات</th></tr></thead>" +
          "<tbody>" + nRows + "</tbody>" +
        "</table>"
      );
    };
    if (notesList.length <= PER_N) {
      bodies.push(
        chartPart +
        '<div class="rp-sec-title" style="margin-top:16px">سجل الملاحظات ضمن النطاق (' + notesList.length + ")</div>" +
        printNotesTable(notesList, 0)
      );
    } else {
      bodies.push(chartPart);
      for (let ni = 0; ni < notesList.length; ni += PER_N) {
        const slice = notesList.slice(ni, ni + PER_N);
        bodies.push(
          '<div class="rp-sec-title">سجل الملاحظات (' + (ni + 1) + " — " + (ni + slice.length) + ")</div>" +
          printNotesTable(slice, ni)
        );
      }
    }
  }

  const promises = [];
  const totalPages = bodies.length + 1;
  let html = rpCover(title, subtitle, author, list, withImages);
  // شريط تنبيه يظهر على الشاشة فقط ويخفى تلقائياً عند الطباعة
  html +=
    '<div class="rp-notice" style="background:#F4ECD8;border:1.5px dashed #C9A961;border-radius:10px;' +
    'padding:10px 14px;margin:14px 0;color:#8B6F47;font-size:13px;text-align:center">' +
    "أزرار «تعديل» و«حذف» تعمل من داخل المعاينة — ولا تظهر في النسخة المطبوعة (PDF) ولا في ملف Word" +
    "</div>";
  bodies.forEach((b, i) => {
    const page = i + 2;
    html +=
      '<div class="report-page">' +
        rpHeader(title, page, totalPages) +
        '<div class="rp-body">' + b + "</div>" +
        rpFooter(page, totalPages) +
      "</div>";
  });

  const holder = $("report-preview");
  holder.innerHTML = html;
  holder.classList.remove("hidden");
  // تحميل صور التقرير المحمية قبل العرض أو الطباعة
  holder.querySelectorAll("img[data-img]").forEach((img) => {
    promises.push(resolveImageForReport(img));
  });
  return promises;
}

// خزنة صور التقرير المصغّرة (منفصلة عن خزنة الصور الأصلية للعارض)
const reportImgCache = new Map();

// تصغير صورة التقرير عبر Canvas — يخفف الذاكرة ويجعل معاينة الطباعة
// تُحمّل بسرعة على الجوال (الصورة الأصلية تُترك للعارض كما هي)
function shrinkBlobForReport(blob) {
  return new Promise((resolve) => {
    try {
      const im = new Image();
      const u = URL.createObjectURL(blob);
      im.onload = () => {
        const MAX = 1200;
        const sc = Math.min(1, MAX / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
        if (sc >= 1) { URL.revokeObjectURL(u); resolve(null); return; }
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.naturalWidth * sc));
        c.height = Math.max(1, Math.round(im.naturalHeight * sc));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        c.toBlob((b) => { URL.revokeObjectURL(u); resolve(b || null); }, "image/jpeg", 0.85);
      };
      im.onerror = () => { URL.revokeObjectURL(u); resolve(null); };
      im.src = u;
    } catch (e) { resolve(null); }
  });
}

function resolveImageForReport(imgEl) {
  const url = imgEl.dataset.img;
  const fileId = (String(url || "").match(/\/files\/([^\/?]+)/) || [])[1];
  if (!fileId) return Promise.resolve();
  if (reportImgCache.has(fileId)) { imgEl.src = reportImgCache.get(fileId); return Promise.resolve(); }
  return apiBlob("/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view")
    .then((blob) => shrinkBlobForReport(blob).then((small) => {
      const objUrl = URL.createObjectURL(small || blob);
      reportImgCache.set(fileId, objUrl);
      imgEl.src = objUrl;
    }))
    .catch(() => {
      const box = imgEl.closest(".rp-imgframe, .rp-photo");
      if (box) box.innerHTML = '<div class="no-img">تعذر تحميل الصورة</div>';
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
// مع تجديد تحليلات الملاحظات الحية دائماً (حتى بدون معاينة مفتوحة)
async function refreshReportIfOpen() {
  renderReportsAnalytics();
  const holder = $("report-preview");
  if (!holder || holder.classList.contains("hidden")) return;
  if (!reportList().length && !reportTests().length) {
    holder.innerHTML = "";
    holder.classList.add("hidden");
    return;
  }
  try { await Promise.all(buildReport()); } catch (e) { /* تجاهل أخطاء التحديث الصامت */ }
}

// معاينة التقرير
async function previewReport() {
  if (!reportList().length && !reportTests().length) { toast("لا توجد مشاريع أو اختبارات ضمن النطاق المحدد", true); return; }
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

// طباعة / حفظ PDF — تعمل على اللابتوب والجوال
async function printReport() {
  if (!reportList().length && !reportTests().length) { toast("لا توجد مشاريع أو اختبارات ضمن النطاق المحدد", true); return; }
  syncBusy(true);
  try {
    const promises = buildReport();
    await Promise.all(promises);
    if (isMobileDevice()) {
      // متصفحات الجوال (آيفون وأندرويد) ترفض فتح لوحة الطباعة إذا انتهت
      // إيماءة اللمس أثناء تجهيز التقرير، لذلك نظهر زر طباعة مباشراً
      // يُضغط بلمسة حقيقية = مضمون العمل 100% على كل المتصفحات
      showPrintBar();
      toast("تم تجهيز التقرير — صدّره PDF أو اطبع من الشريط أسفل الشاشة");
    } else {
      // اللابتوب: طباعة مباشرة كما في السابق
      setTimeout(() => window.print(), 350);
    }
  } catch (e) {
    toast(e.message, true);
  } finally {
    syncBusy(false);
  }
}

// هل الجهاز جوال؟ (آيفون / أندرويد / آيباد)
function isMobileDevice() {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
         ((navigator.maxTouchPoints || 0) > 1 && /Safari/i.test(navigator.userAgent));
}

// شريط الطباعة للجوال: زر تصدير PDF مباشر + زر طباعة، كلاهما بإيماءة المستخدم
function showPrintBar() {
  let bar = $("print-bar");
  if (!bar) {
    if (!document.getElementById("print-bar-style")) {
      const st = document.createElement("style");
      st.id = "print-bar-style";
      st.textContent =
        "#print-bar{position:fixed;right:14px;left:14px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;" +
        "display:flex;align-items:center;gap:12px;background:#1B2A4E;color:#FAF5E9;border:1.5px solid #C9A961;" +
        "border-radius:14px;padding:12px 14px;box-shadow:0 10px 30px rgba(27,42,78,.45);font-size:13.5px}" +
        "#print-bar .pb-text{flex:1;line-height:1.7}" +
        "#print-bar .pb-text b{color:#C9A961}" +
        "#print-bar #btn-pdf-now{flex-shrink:0;border:none;cursor:pointer;background:#C9A961;color:#1B2A4E;" +
        "font-weight:bold;font-family:inherit;font-size:14.5px;padding:12px 22px;border-radius:10px}" +
        "#print-bar #btn-print-now{flex-shrink:0;border:1.5px solid #C9A961;cursor:pointer;background:transparent;color:#FAF5E9;" +
        "font-weight:bold;font-family:inherit;font-size:14.5px;padding:11px 20px;border-radius:10px}" +
        "#print-bar .pb-close{flex-shrink:0;background:transparent;color:#FAF5E9;border:none;font-size:17px;" +
        "cursor:pointer;padding:4px 6px;line-height:1;font-family:inherit}" +
        "@media (max-width:480px){#print-bar{flex-wrap:wrap}#print-bar #btn-pdf-now{flex:1 1 100%;order:3}" +
        "#print-bar #btn-print-now{flex:1 1 100%;order:4}}" +
        "@media print{#print-bar{display:none !important}}";
      document.head.appendChild(st);
    }
    bar = document.createElement("div");
    bar.id = "print-bar";
    bar.innerHTML =
      '<div class="pb-text"><b>التقرير جاهز</b> — صدّره ملف PDF مباشرة أو افتح لوحة الطباعة</div>' +
      '<button type="button" id="btn-pdf-now">تصدير PDF</button>' +
      '<button type="button" id="btn-print-now">طباعة</button>' +
      '<button type="button" class="pb-close" title="إغلاق">✕</button>';
    document.body.appendChild(bar);
    bar.querySelector("#btn-pdf-now").addEventListener("click", exportPdfReport);
    bar.querySelector("#btn-print-now").addEventListener("click", () => window.print());
    bar.querySelector(".pb-close").addEventListener("click", () => { bar.style.display = "none"; });
  }
  bar.style.display = "flex";
}

function hidePrintBar() {
  const bar = $("print-bar");
  if (bar) bar.style.display = "none";
}

// تحميل مكتبة خارجية مرة واحدة فقط (لأجل تصدير PDF على الجوال)
const _loadedScripts = {};
function loadScriptOnce(src) {
  if (_loadedScripts[src]) return _loadedScripts[src];
  _loadedScripts[src] = new Promise((ok, bad) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => { delete _loadedScripts[src]; bad(new Error("تعذر تحميل مكتبة PDF — تحقق من الاتصال")); };
    document.head.appendChild(s);
  });
  return _loadedScripts[src];
}

// تحويل رابط صورة إلى Data URL حتى لا يتلطخ لوح الرسم عند التصدير
async function urlToDataUrl(url) {
  const fileId = (String(url || "").match(/\/files\/([^\/?]+)/) || [])[1];
  const blob = fileId
    ? await apiBlob("/storage/buckets/" + BUCKET_ID + "/files/" + fileId + "/view")
    : await (await fetch(url)).blob();
  return new Promise((ok, bad) => {
    const fr = new FileReader();
    fr.onload = () => ok(fr.result);
    fr.onerror = () => bad(new Error("تعذر تجهيز الصورة"));
    fr.readAsDataURL(blob);
  });
}

// تصدير التقرير ملف PDF مباشرة — يعمل على الجوال بدون الاعتماد على لوحة الطباعة
async function exportPdfReport() {
  if (!reportList().length && !reportTests().length) { toast("لا توجد مشاريع أو اختبارات ضمن النطاق المحدد", true); return; }
  syncBusy(true);
  let fixStyle = null;
  try {
    await Promise.all(buildReport());
    // تثبيت الصور الخارجية (الشعار) داخل الصفحة قبل التصوير
    const outs = document.querySelectorAll("#report-preview img");
    for (let i = 0; i < outs.length; i++) {
      const src = outs[i].getAttribute("src") || "";
      if (src && !src.startsWith("blob:") && !src.startsWith("data:")) {
        try { outs[i].src = await urlToDataUrl(src); } catch (ignore) {}
      }
    }
    toast("جارٍ تصدير ملف PDF — قد يستغرق لحظات حسب عدد الصور");
    await loadScriptOnce("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
    await loadScriptOnce("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
    // نضبط عرض صفحات التقرير على مقاس A4 أثناء التصوير (نفس تخطيط اللابتوب)
    fixStyle = document.createElement("style");
    fixStyle.textContent = "#report-preview .report-page{width:794px !important;max-width:794px !important}";
    document.head.appendChild(fixStyle);
    const pages = Array.prototype.slice.call(document.querySelectorAll("#report-preview .report-page"));
    if (!pages.length) throw new Error("لا يوجد تقرير لتصديره");
    const jsPDFCtor = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
    if (!jsPDFCtor) throw new Error("تعذر تجهيز مكتبة PDF");
    const pdf = new jsPDFCtor({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
    const PW = 210, PH = 297;
    for (let i = 0; i < pages.length; i++) {
      const canvas = await html2canvas(pages[i], { scale: 2, backgroundColor: "#FFFFFF", useCORS: true, logging: false });
      const img = canvas.toDataURL("image/jpeg", 0.92);
      const imgH = PW * canvas.height / canvas.width;
      if (i > 0) pdf.addPage();
      let offset = 0;
      let firstSlice = true;
      while (offset < imgH - 0.5) {
        if (!firstSlice) pdf.addPage();
        pdf.addImage(img, "JPEG", 0, -(offset), PW, imgH);
        offset += PH;
        firstSlice = false;
      }
    }
    const fname = (($("report-title").value.trim() || "تقرير مشاريع أمانة الأحساء").replace(/[\\/:*?"<>|]/g, "-")) + ".pdf";
    pdf.save(fname);
    hidePrintBar();
    toast("تم تصدير ملف PDF بنجاح — تجده في التنزيلات");
  } catch (e) {
    toast(e.message || "تعذر تصدير PDF", true);
  } finally {
    if (fixStyle && fixStyle.parentNode) fixStyle.parentNode.removeChild(fixStyle);
    syncBusy(false);
  }
}

// تنزيل Word — غلاف + جدول تفصيلي أو قسم شامل لكل مقاول (صوره واختباراته)
async function exportWord() {
  const list = reportList();
  if (!list.length && !reportTests().length) { toast("لا توجد مشاريع أو اختبارات ضمن النطاق المحدد", true); return; }
  syncBusy(true);
  const title = $("report-title").value.trim() || "تقرير مشاريع أمانة الأحساء";
  const subtitle = $("report-subtitle").value.trim();
  const author = $("report-author").value.trim();
  const withImages = $("report-images").checked;
  try {
    toast("جارٍ تجهيز ملف Word...");
    const NAVY = "#1B2A4E", GOLD = "#C9A961", EARTH = "#8B6F47", PALE = "#F4ECD8", CREAM = "#FAF5E9";
    const tList = reportTests();
    const passN = tList.filter((t) => t.result === "ناجح").length;
    const failN = tList.filter((t) => t.result === "راسب").length;
    const totalImgs = list.reduce((s, p) => s + (p.images ? p.images.length : 0), 0);
    const from = $("report-from").value;
    const to = $("report-to").value;
    const periodText = (from || to) ? "من " + (from || "البداية") + " إلى " + (to || "اليوم") : "كل التواريخ";
    const groupsAll = groupByContractor(list);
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
        '<div style="display:flex;justify-content:space-between"><b>الفترة:</b><span>' + esc(periodText) + "</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>أعده:</b><span>' + esc(author || "—") + "</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>إجمالي المشاريع:</b><span>' + list.length + "</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>عدد المقاولين:</b><span>' + groupsAll.length + "</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>إجمالي الصور:</b><span>' + totalImgs + "</span></div>" +
        '<div style="display:flex;justify-content:space-between"><b>الاختبارات:</b><span>ناجحة ' + passN + " — راسبة " + failN + "</span></div>" +
      "</div>";

    // أشرطة الإحصائيات: توزيع المشاريع على المقاولين (أعلى 6)
    const cCounts = {};
    list.forEach((p) => {
      const n = String(p.contractorName || "").trim() || "بدون مقاول";
      cCounts[n] = (cCounts[n] || 0) + 1;
    });
    const tops = Object.keys(cCounts).map((k) => [k, cCounts[k]]).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const statRows = tops.map((r) => {
      const p = Math.max(2, pctOf(r[1]));
      return (
        "<tr>" +
          '<td style="width:130px;padding:3px 6px;font-size:12px"><b>' + esc(r[0]) + "</b></td>" +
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
        return (
          "<tr>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (i + 1) + "</td>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + esc(p.projectName) + "</td>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (esc(p.contractorName) || "—") + "</td>" +
            '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (esc(p.location) || "—") + mapLinkCell(p, true) + "</td>" +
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
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">المقاول</th>' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">الموقع</th>' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">التاريخ</th>' +
            "<th style=\"padding:7px;border:1px solid " + NAVY + '">الملاحظات</th>' +
          "</tr></thead>" +
          "<tbody>" + rows + "</tbody>" +
        "</table>";
    } else {
      // ===== وضع الصور الشامل: قسم مستقل لكل مقاول (صوره واختباراته) =====
      for (let gi = 0; gi < groupsAll.length; gi++) {
        const g = groupsAll[gi];
        const gTests = tList.filter((t) => (String(t.contractorName || "").trim() || "بدون مقاول") === g.name);
        const passG = gTests.filter((t) => t.result === "ناجح").length;
        const failG = gTests.filter((t) => t.result === "راسب").length;
        body +=
          '<div style="page-break-before:always">' +
            '<div style="color:' + NAVY + ';font-size:18px;font-weight:bold;border-bottom:2px solid ' + GOLD + ';padding-bottom:6px;margin:6px 0 4px">' +
              "المقاول: " + esc(g.name) + " — عدد المشاريع: " + g.items.length +
            "</div>" +
            '<div style="color:' + EARTH + ';font-size:12px;margin-bottom:12px">الاختبارات: ناجحة ' + passG + " — راسبة " + failG +
              (gTests.length ? " — الإجمالي " + gTests.length : "") + "</div>";
        for (let j = 0; j < g.items.length; j++) {
          const p = g.items[j];
          const imgs = p.images || [];
          let imgsHtml = "";
          if (imgs.length) {
            for (let k = 0; k < imgs.length; k++) {
              const dataUrl = await toDataUrl(imgs[k].url);
              if (!dataUrl) continue;
              imgsHtml +=
                '<div style="text-align:center;margin-bottom:8px">' +
                  '<img src="' + dataUrl + '" style="max-width:300px;max-height:210px;border:2px solid ' + GOLD + ';border-radius:8px;padding:4px;background:' + CREAM + '">' +
                  '<div style="font-size:11px;color:' + EARTH + '">التصنيف: ' + (imgs[k].label ? esc(imgs[k].label) : "بدون تصنيف") + "</div>" +
                "</div>";
            }
          }
          if (!imgsHtml) {
            imgsHtml = '<div style="text-align:center;color:' + EARTH + ';background:' + PALE + ';padding:24px;border:1px solid ' + GOLD + ';font-size:12px">لا توجد صورة لهذا المشروع</div>';
          }
          const info = [
            ["اسم المشروع", p.projectName || "—"],
            ["اسم الملف", imgs.length && imgs[0].fileName ? imgs[0].fileName : "—"],
            ["الموقع", p.location || "—"],
            ["التاريخ", p.projectDate || "—"],
            ["أدخله", p.enteredBy || "—"],
            ["الملاحظات", p.notes || "—"],
          ].map((r) =>
            '<div style="display:flex;border-bottom:1px dashed #d8cbb2;padding:4px 0">' +
              '<b style="width:120px;color:' + NAVY + '">' + r[0] + "</b>" +
              "<span>" + esc(r[1]) + "</span>" +
            "</div>"
          ).join("") +
            // رابط الموقع على الخريطة — يظهر في ملف Word كرابط أخضر مسطّر
            ((p.latitude && p.longitude)
              ? '<div style="display:flex;border-bottom:1px dashed #d8cbb2;padding:4px 0">' +
                  '<b style="width:120px;color:' + NAVY + '">الموقع على الخريطة</b>' +
                  '<a href="' + gmapsUrl(p.latitude, p.longitude) + '" style="color:#2C6B50;text-decoration:underline;word-break:break-all">' + gmapsUrl(p.latitude, p.longitude) + "</a>" +
                "</div>"
              : "");
          body +=
            '<table style="width:100%;border-collapse:collapse;margin:0 0 16px">' +
              '<tr style="background:' + NAVY + ';color:' + CREAM + '">' +
                '<td colspan="2" style="padding:6px 10px;font-size:13.5px;font-weight:bold">' +
                  "مشروع " + (j + 1) + " من " + g.items.length + " — " + esc(p.projectName) +
                "</td>" +
              "</tr>" +
              "<tr>" +
                '<td style="width:42%;vertical-align:top;padding:10px;text-align:center;background:' + PALE + ';border:1px solid ' + GOLD + '">' +
                  imgsHtml +
                "</td>" +
                '<td style="vertical-align:top;padding:10px;border:1px solid ' + GOLD + ';font-size:12.5px">' +
                  info +
                "</td>" +
              "</tr>" +
            "</table>";
        }
        // جدول اختبارات المقاول داخل القسم
        if (gTests.length) {
          const rows = gTests.map((t, i) => {
            const resColor = t.result === "راسب" ? "#7B2D26" : "#2C6B50";
            return (
              "<tr>" +
                '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (i + 1) + "</td>" +
                '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + esc(t.testName) + "</td>" +
                '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (t.testDate ? esc(t.testDate) : "—") + "</td>" +
                '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px;color:' + resColor + ';font-weight:bold">' + esc(t.result || "—") + "</td>" +
                '<td style="text-align:center;border:1px solid ' + PALE + ';padding:6px">' + (esc(t.notes) || "—") + "</td>" +
              "</tr>"
            );
          }).join("");
          body +=
            '<div style="color:' + NAVY + ';font-size:16px;font-weight:bold;border-bottom:2px solid ' + GOLD + ';padding-bottom:6px;margin:22px 0 10px">اختبارات المقاول: ' + esc(g.name) + "</div>" +
            '<table style="width:100%;border-collapse:collapse;font-size:12px">' +
              '<thead><tr style="background:' + NAVY + ';color:' + CREAM + '">' +
                "<th style=\"padding:7px;border:1px solid " + NAVY + '">م</th>' +
                "<th style=\"padding:7px;border:1px solid " + NAVY + '">الاختبار</th>' +
                "<th style=\"padding:7px;border:1px solid " + NAVY + '">التاريخ</th>' +
                "<th style=\"padding:7px;border:1px solid " + NAVY + '">النتيجة</th>' +
                "<th style=\"padding:7px;border:1px solid " + NAVY + '">الملاحظات</th>' +
              "</tr></thead>" +
              "<tbody>" + rows + "</tbody>" +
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

// ========================= 7-ب) تبويب الاختبارات =========================

// اسم المقاول المحدد في تبويب الاختبارات
function selectedTestContractor() {
  return String($("tests-contractor").value || "").trim();
}

// حالة ثبات جدول الاختبارات:
// lastTestsSig = بصمة آخر بيانات معروضة (لمنع إعادة البناء إن لم يتغير شيء)
// highlightTestId = معرف الصف المضاف/المعدّل حديثاً ليومض يومضاً ذهبياً هادئاً
let lastTestsSig = null;
let highlightTestId = null;

function renderTests() {
  const name = selectedTestContractor();
  // بدون تحديد مقاول: يُعرض جدول بكل الاختبارات المدخلة (مع عمود المقاول) — لا يختفي الجدول أبداً
  // وعند كتابة/اختيار مقاول تُعرض اختباراته فقط كما في السابق
  const list = name ? tests.filter((t) => String(t.contractorName || "").trim() === name) : tests.slice();
  const scope = list;
  const passN = scope.filter((t) => t.result === "ناجح").length;
  const failN = scope.filter((t) => t.result === "راسب").length;
  $("tests-total").textContent = scope.length;
  $("tests-pass").textContent = passN;
  $("tests-fail").textContent = failN;
  const wrap = $("tests-table-wrap");
  // بصمة البيانات المعروضة: إن لم تتغير البيانات لا نعيد بناء الجدول إطلاقاً
  // (ثبات كامل — لا وميض ولا فقدان لموضع التمرير عند المزامنة الدورية كل 30 ثانية)
  const sig = JSON.stringify(
    [name, list.map((t) => [t.id, t.testName, t.result, t.testDate, t.notes, t.enteredBy])]
  );
  // لا توجد أي اختبارات في التطبيق بعد — رسالة ترحيب فقط
  if (!name && !tests.length) {
    if (sig !== lastTestsSig) {
      wrap.innerHTML = '<div class="empty">لا توجد اختبارات مدخلة بعد — اكتب أو اختر اسم المقاول أعلاه ثم أضف أول اختبار من النموذج</div>';
      lastTestsSig = sig;
    }
    highlightTestId = null;
    return;
  }
  if (name && !list.length) {
    if (sig !== lastTestsSig) {
      wrap.innerHTML = '<div class="empty">لا توجد اختبارات مسجلة للمقاول «' + esc(name) + "» — أضف أول اختبار من النموذج أعلاه</div>";
      lastTestsSig = sig;
    }
    highlightTestId = null;
    return;
  }
  // البيانات كما هي ولا يوجد صف للتمييز: نكتفي بالإبقاء على الجدول كما هو تماماً
  if (sig === lastTestsSig && !highlightTestId) return;
  // البيانات كما هي لكن هناك صف مضاف/معدّل يحتاج توهجاً: نضيف الصنف دون إعادة بناء
  if (sig === lastTestsSig && highlightTestId) {
    const tr = wrap.querySelector('tr[data-tid="' + highlightTestId + '"]');
    if (tr) tr.classList.add("row-flash");
    highlightTestId = null;
    return;
  }
  const rows = list.map((t, i) => {
    const resCls = t.result === "راسب" ? "res-fail" : "res-pass";
    const flashCls = t.id === highlightTestId ? ' class="row-flash"' : "";
    return "<tr" + flashCls + ' data-tid="' + esc(t.id) + '">' +
      "<td>" + (i + 1) + "</td>" +
      "<td>" + esc(t.testName) + "</td>" +
      // عمود المقاول يظهر فقط في العرض الشامل (بدون تحديد مقاول)
      (!name ? '<td class="tc-contractor">' + esc(t.contractorName || "—") + "</td>" : "") +
      "<td>" + (t.testDate ? esc(t.testDate) : "—") + "</td>" +
      '<td><span class="badge ' + resCls + '">' + esc(t.result || "—") + "</span></td>" +
      "<td>" + (esc(t.notes) || "—") + "</td>" +
      "<td>" + (esc(t.enteredBy) || "—") + "</td>" +
      '<td class="row-actions"><button class="icon-btn" data-act="edit-test" data-id="' + t.id + '">تعديل</button>' +
      '<button class="icon-btn danger" data-act="del-test" data-id="' + t.id + '">حذف</button></td>' +
      "</tr>";
  }).join("");
  const html =
    '<table class="tests-table">' +
      "<thead><tr><th>م</th><th>الاختبار</th>" +
      (!name ? "<th>المقاول</th>" : "") +
      "<th>التاريخ</th><th>النتيجة</th><th>الملاحظات</th><th>أدخله</th><th></th></tr></thead>" +
      "<tbody>" + rows + "</tbody>" +
    "</table>";
  // حفظ موضع التمرير الأفقي قبل إعادة البناء واستعادته بعدها (الجدول لا يقفز)
  const keepLeft = wrap.scrollLeft;
  wrap.innerHTML = html;
  if (keepLeft) wrap.scrollLeft = keepLeft;
  lastTestsSig = sig;
  highlightTestId = null;
}

// وضع تعديل اختبار موجود: يملأ النموذج من السجل ويحوّل زر الحفظ لوضع التحديث
let editingTestId = null;

function startEditTest(id) {
  const t = tests.find((x) => x.id === id);
  if (!t) return;
  editingTestId = id;
  $("tests-contractor").value = t.contractorName || "";
  renderTests();
  $("t-name").value = t.testName || "";
  $("t-result").value = t.result || "ناجح";
  $("t-date").value = t.testDate || "";
  $("t-notes").value = t.notes || "";
  $("t-save").textContent = "حفظ التعديل";
  const c = $("btn-test-cancel-edit");
  if (c) c.classList.remove("hidden");
  $("t-name").focus();
  toast("وضع التعديل — عدّل البيانات ثم اضغط «حفظ التعديل»");
}

function cancelEditTest() {
  editingTestId = null;
  $("t-name").value = "";
  $("t-notes").value = "";
  $("t-date").value = "";
  $("t-save").textContent = "+ إضافة الاختبار";
  const c = $("btn-test-cancel-edit");
  if (c) c.classList.add("hidden");
}

// إضافة اختبار جديد للمقاول المحدد
async function addTest(ev) {
  ev.preventDefault();
  const errBox = $("tests-error");
  errBox.classList.add("hidden");
  const contractor = selectedTestContractor();
  const testName = $("t-name").value.trim();
  const result = $("t-result").value;
  if (!contractor) {
    errBox.textContent = "اكتب أو اختر اسم المقاول أولاً (أعلى الصفحة)";
    errBox.classList.remove("hidden");
    return;
  }
  if (!testName) {
    errBox.textContent = "اكتب اسم الاختبار";
    errBox.classList.remove("hidden");
    return;
  }
  const btn = $("t-save");
  btn.disabled = true;
  btn.textContent = "جارٍ الحفظ...";
  try {
    const data = {
      contractorName: contractor,
      testName: testName,
      result: result,
      enteredBy: (currentUser && (currentUser.name || currentUser.email)) || "",
    };
    const d = $("t-date").value;
    const notes = $("t-notes").value.trim();
    if (editingTestId) {
      // تحديث سجل موجود — نرسل كل الحقول حتى يعمل مسح التاريخ والملاحظات
      data.testDate = d;
      data.notes = notes;
      const res = await api("/databases/" + DATABASE_ID + "/collections/" + TESTS_COLLECTION_ID + "/documents/" + editingTestId,
        { method: "PATCH", body: { data: data } });
      // ثبات الجدول: تحديث الصف فوراً من رد السيرفر مع توهج ذهبي — دون انتظار إعادة الجلب الكامل
      const doc = mapTestDoc(res);
      const idx = tests.findIndex((x) => x.id === doc.id);
      if (idx !== -1) tests[idx] = doc; else tests.unshift(doc);
      highlightTestId = doc.id;
      renderTests();
      cancelEditTest();
      toast("تم حفظ تعديل الاختبار");
    } else {
      if (d) data.testDate = d;
      if (notes) data.notes = notes;
      const res = await api("/databases/" + DATABASE_ID + "/collections/" + TESTS_COLLECTION_ID + "/documents",
        { method: "POST", body: { documentId: uid(), data: data } });
      // ثبات الجدول: إدراج الاختبار الجديد فوراً في أعلى الجدول مع توهج ذهبي لحظي
      const doc = mapTestDoc(res);
      tests.unshift(doc);
      highlightTestId = doc.id;
      renderTests();
      $("t-name").value = "";
      $("t-notes").value = "";
      $("t-date").value = "";
      toast("تمت إضافة الاختبار للمقاول «" + contractor + "»");
    }
    await refreshData(true);
  } catch (e) {
    if (e.code === "user_session_not_found") { showLoginAgain(); return; }
    errBox.textContent = e.message;
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "+ إضافة الاختبار";
  }
}

// حذف اختبار
function deleteTest(id) {
  const t = tests.find((x) => x.id === id);
  if (!t) return;
  askConfirm('هل تريد حذف الاختبار "' + t.testName + '" للمقاول ' + t.contractorName + "؟", async () => {
    try {
      await api("/databases/" + DATABASE_ID + "/collections/" + TESTS_COLLECTION_ID + "/documents/" + id,
        { method: "DELETE" });
      // ثبات الجدول: إزالة الصف فوراً من الجدول دون انتظار إعادة الجلب الكامل
      tests = tests.filter((x) => x.id !== id);
      renderTests();
      toast("تم حذف الاختبار");
      await refreshData(true);
    } catch (e) {
      if (e.code === "user_session_not_found") { showLoginAgain(); return; }
      toast(e.message, true);
    }
  });
}

// تقرير شامل لمقاول واحد: يضبط نطاق التقرير على اسمه وينتقل للتقارير ويطبع
function printContractorReport() {
  const name = selectedTestContractor();
  if (!name) { toast("اكتب أو اختر اسم المقاول أولاً", true); return; }
  const sel = $("report-contractor");
  let exists = false;
  Array.prototype.forEach.call(sel.options, (o) => { if (o.value === name) exists = true; });
  if (!exists) {
    const o = document.createElement("option");
    o.value = name;
    o.textContent = name;
    sel.appendChild(o);
  }
  sel.value = name;
  $("report-images").checked = true;
  // انتقل إلى تبويب التقارير ثم اطبع
  document.querySelectorAll("#tabs .tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.view === "reports");
  });
  ["dashboard", "projects", "tests", "reports"].forEach((n) => {
    $("view-" + n).classList.toggle("hidden", n !== "reports");
  });
  printReport();
}

// ========================= 8) ربط الأحداث والتشغيل =========================

// ========================= التعبئة التلقائية المخصصة (تعمل على الجوال والكمبيوتر) =========================
// القائمة الأصلية datalist لا تعمل في معظم متصفحات الجوال — لذلك نبني قائمة اقتراحات
// خاصة تنسدل أسفل الحقل بلمسة إصبع مريحة، بنفس مصادر الأسماء المستخدمة في اللابتوب

// توحيد النص العربي للمقارنة: إزالة التشكيل والتطويل وتوحيد الهمزات
function normAr(s) {
  return String(s || "").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي");
}

let acState = null; // { input, listEl, items, active }
// حماية من إعادة فتح القائمة مباشرة بعد اختيار اقتراح:
// بعض متصفحات الأندرويد القديمة تنقل التركيز رغم preventDefault فتُطلق
// أحداث input/focus تعيد بناء القائمة — نكتمها للحقول التي اختار المستخدم منها للتو
let acSuppressed = null;

function acClose() {
  if (!acState) return;
  const el = acState.listEl;
  if (el && el.parentNode) el.parentNode.removeChild(el);
  acState = null;
}

// تموضع القائمة أسفل الحقل (أو فوقه إن لم يتسع المكان) — تُعاد عند التمرير وتغيير الحجم
function acPosition() {
  if (!acState) return;
  const r = acState.input.getBoundingClientRect();
  const el = acState.listEl;
  const h = el.offsetHeight || 200;
  const below = window.innerHeight - r.bottom;
  let top = r.bottom + 4;
  if (below < h + 12 && r.top > h + 12) top = r.top - h - 4;
  el.style.top = top + "px";
  el.style.left = r.left + "px";
  el.style.width = Math.max(r.width, 180) + "px";
  el.style.maxHeight = Math.min(240, Math.max(140, (window.innerHeight - (top === r.bottom + 4 ? below : r.top))) - 10) + "px";
}

function acPick(item) {
  const input = acState.input;
  input.value = item;
  // إبلاغ التطبيق بالتغيير (يعيد تبويب الاختبارات عرض جدوله فوراً مثلاً)
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  acClose();
  acSuppressed = input;
  setTimeout(() => { if (acSuppressed === input) acSuppressed = null; }, 300);
  input.focus();
}

function acRender() {
  if (!acState) return;
  const input = acState.input;
  const all = acState.all || [];
  const q = normAr(input.value).trim();
  let items = q
    ? all.filter((o) => normAr(o).indexOf(q) !== -1)
    : all.slice();
  items = items.slice(0, 8);
  acState.items = items;
  acState.active = items.length ? 0 : -1;
  const old = acState.listEl;
  const listEl = old || document.createElement("div");
  if (!old) {
    listEl.className = "ac-list";
    document.body.appendChild(listEl);
    acState.listEl = listEl;
  }
  listEl.innerHTML = items.length
    ? items.map((o, i) => '<button type="button" class="ac-item' + (i === acState.active ? " active" : "") + '" data-i="' + i + '">' + esc(o) + "</button>").join("")
    : '<div class="ac-none">لا توجد اقتراحات مطابقة</div>';
  // الاختيار بلمسة واحدة على الجوال (pointerdown يسبق فقدان التركيز)
  Array.prototype.forEach.call(listEl.querySelectorAll(".ac-item"), (b) => {
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      acPick(acState.items[parseInt(b.dataset.i, 10)]);
    });
  });
  acPosition();
}

function attachAutocomplete(input, getOptions) {
  if (!input) return;
  input.setAttribute("autocomplete", "off");
  input.addEventListener("focus", () => {
    if (acSuppressed === input) return;
    acClose();
    acState = { input: input, listEl: null, all: getOptions() || [], items: [], active: -1 };
    acRender();
  });
  input.addEventListener("input", () => {
    if (acSuppressed === input) return;
    if (acState && acState.input === input) acRender();
    else {
      acClose();
      acState = { input: input, listEl: null, all: getOptions() || [], items: [], active: -1 };
      acRender();
    }
  });
  input.addEventListener("keydown", (e) => {
    if (!acState || acState.input !== input) return;
    const items = acState.items || [];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!items.length) return;
      e.preventDefault();
      acState.active = (acState.active + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
      Array.prototype.forEach.call(acState.listEl.querySelectorAll(".ac-item"), (b, i) => {
        b.classList.toggle("active", i === acState.active);
      });
    } else if (e.key === "Enter") {
      if (acState.listEl && items.length && acState.active >= 0) {
        e.preventDefault();
        acPick(items[acState.active]);
      }
    } else if (e.key === "Escape") {
      acClose();
    }
  });
  input.addEventListener("blur", () => setTimeout(() => {
    if (acState && acState.input === input) acClose();
  }, 180));
  // إغلاق عند الضغط خارج القائمة والحقل
  document.addEventListener("pointerdown", (e) => {
    if (!acState) return;
    if (e.target === acState.input || (acState.listEl && acState.listEl.contains(e.target))) return;
    acClose();
  }, true);
  // تحديث الموضع عند التمرير أو تغيير الحجم (لوحة مفاتيح الجوال مثلاً)
  const reposition = () => { if (acState) acPosition(); };
  window.addEventListener("scroll", reposition, true);
  window.addEventListener("resize", reposition);
}

// مصادر الاقتراحات
function projectNameOptions() {
  const set = {};
  projects.forEach((p) => { const n = String(p.projectName || "").trim(); if (n) set[n] = true; });
  return Object.keys(set).sort((a, b) => a.localeCompare(b, "ar"));
}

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
  // هيكل لوحة التحليلات الاحترافية (يُعبّأ بالبيانات عند كل renderDashboard)
  buildDashBoard();

  // التبويبات
  document.querySelectorAll("#tabs .tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll("#tabs .tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const v = tab.dataset.view;
      ["dashboard", "projects", "tests", "reports"].forEach((name) => {
        $("view-" + name).classList.toggle("hidden", name !== v);
      });
      // تحليلات الملاحظات في صفحة التقارير تتجدد عند كل فتح للتبويب
      if (v === "reports") renderReportsAnalytics();
    });
  });

  // المشاريع: بحث وإضافة
  $("search-input").addEventListener("input", renderProjects);
  $("btn-add").addEventListener("click", () => openModal("add", null));

  // أزرار البطاقات (تعديل / حذف / واتساب / الخريطة)
  ["projects-grid", "recent-grid"].forEach((gid) => {
    $(gid).addEventListener("click", (ev) => {
      const btn = ev.target.closest(".icon-btn");
      if (!btn) return;
      const id = btn.dataset.id;
      const p = projects.find((x) => x.id === id);
      if (!p) return;
      if (btn.dataset.act === "edit") openModal("edit", p);
      if (btn.dataset.act === "delete") doDelete(id);
      if (btn.dataset.act === "wa-share") window.open(waShareUrl(p), "_blank");
      if (btn.dataset.act === "show-map") openMapModal("view", p);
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

  // عرض أي صورة من شرائط البطاقات بالحجم الكامل — وإغلاق العارض بالضغط في أي مكان
  document.addEventListener("click", (ev) => {
    const im = ev.target.closest(".strip-item img");
    if (im) {
      openLightbox(im.getAttribute("src") || im.dataset.img || "", im.dataset.label || "");
      return;
    }
    const ov = $("lightbox-overlay");
    if (ov && !ov.classList.contains("hidden")) closeLightbox();
  });

  // نافذة المشروع
  $("project-form").addEventListener("submit", saveProject);
  $("f-cancel").addEventListener("click", closeModal);
  // الموقع الجغرافي: فتح الخريطة، إزالة الموقع، ونافذة الخريطة (تحديد/عرض/مشاركة)
  $("btn-pick-location").addEventListener("click", () => openMapModal("pick"));
  $("btn-remove-geo").addEventListener("click", () => {
    pendingGeo = null;
    renderGeoUI();
    toast("تمت إزالة الموقع من النموذج — لن تُحفظ إحداثيات مع هذا المشروع");
  });
  $("map-close").addEventListener("click", closeMapModal);
  $("map-cancel").addEventListener("click", closeMapModal);
  $("btn-map-gps").addEventListener("click", useMyLocation);
  $("btn-map-ok").addEventListener("click", confirmMapPick);
  $("btn-map-clear").addEventListener("click", () => {
    mapPin = null;
    if (mapMarker) { mapObj.removeLayer(mapMarker); mapMarker = null; }
    updateMapStatus();
  });
  $("map-search-btn").addEventListener("click", runMapSearch);
  $("map-search").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); runMapSearch(); }
  });
  // أزرار رفع الصور: المعرض والتصوير المباشر بالكاميرا
  $("f-pick-btn").addEventListener("click", () => $("f-file").click());
  $("f-camera-btn").addEventListener("click", () => $("f-camera").click());
  $("f-file").addEventListener("change", (e) => { addPickedFiles(e.target.files); e.target.value = ""; });
  $("f-camera").addEventListener("change", (e) => { addPickedFiles(e.target.files); e.target.value = ""; });
  // خانة تصنيف كل صورة + زر إزالة الصورة (تفويض أحداث على حاوية القائمة)
  $("f-images-list").addEventListener("input", (e) => {
    if (!e.target.classList.contains("img-label")) return;
    const kind = e.target.dataset.kind;
    const idx = parseInt(e.target.dataset.idx, 10);
    if (kind === "existing" && editImages[idx]) editImages[idx].label = e.target.value;
    if (kind === "new" && newFiles[idx]) newFiles[idx].label = e.target.value;
  });
  $("f-images-list").addEventListener("click", (e) => {
    const btn = e.target.closest(".img-remove");
    if (!btn) return;
    const kind = btn.dataset.kind;
    const idx = parseInt(btn.dataset.idx, 10);
    if (kind === "existing" && editImages[idx]) {
      removedImages.push(editImages[idx]);
      editImages.splice(idx, 1);
    }
    if (kind === "new" && newFiles[idx]) {
      try { URL.revokeObjectURL(newFiles[idx].preview); } catch (ignore) {}
      newFiles.splice(idx, 1);
    }
    renderImagesQueue();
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
  $("report-contractor").addEventListener("change", () => { refreshReportIfOpen(); renderReportsAnalytics(); });
  $("report-from").addEventListener("change", () => { refreshReportIfOpen(); renderReportsAnalytics(); });
  $("report-to").addEventListener("change", () => { refreshReportIfOpen(); renderReportsAnalytics(); });

  // الاختبارات
  $("test-form").addEventListener("submit", addTest);
  $("tests-contractor").addEventListener("input", renderTests);
  $("tests-contractor").addEventListener("change", renderTests);
  $("btn-contractor-report").addEventListener("click", printContractorReport);
  $("tests-table-wrap").addEventListener("click", (ev) => {
    const editBtn = ev.target.closest('button[data-act="edit-test"]');
    if (editBtn) { startEditTest(editBtn.dataset.id); return; }
    const delBtn = ev.target.closest('button[data-act="del-test"]');
    if (delBtn) { deleteTest(delBtn.dataset.id); return; }
  });
  $("btn-test-cancel-edit").addEventListener("click", cancelEditTest);

  // التعبئة التلقائية المخصصة (تعمل على الجوال): اسم المشروع + اسم المقاول (نموذج المشروع)
  // + اسم المقاول في تبويب الاختبارات — كلها من نفس مصادر الأسماء المحفوظة
  attachAutocomplete($("f-projectName"), projectNameOptions);
  attachAutocomplete($("f-contractor"), contractorOptions);
  attachAutocomplete($("tests-contractor"), contractorOptions);

  // مزامنة تلقائية كل 30 ثانية (إذا كان المستخدم في الصفحة ولا توجد نوافذ مفتوحة)
  setInterval(() => {
    const open =
      !$("modal-overlay").classList.contains("hidden") ||
      !$("confirm-overlay").classList.contains("hidden") ||
      !$("pass-overlay").classList.contains("hidden");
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
