# دليل تطوير Native Module لمعالجة SMS التلقائية

**النسخة:** 1.0.0  
**التاريخ:** فبراير 2026  
**الهدف:** قراءة رسائل SMS تلقائياً من النظام وخصم الرصيد فوراً بدون إنترنت

---

## نظرة عامة

هذا الدليل يشرح كيفية تطوير Native Module لـ Android يقرأ رسائل SMS تلقائياً ويعالجها محلياً بدون الحاجة للإنترنت.

### المميزات الرئيسية

✅ **قراءة تلقائية:** استقبال رسائل SMS من النظام تلقائياً  
✅ **عمل في الخلفية:** تعمل حتى لو كان التطبيق مغلقاً  
✅ **بدون إنترنت:** جميع العمليات محلية 100%  
✅ **خصم فوري:** تحديث الرصيد فوراً عند استقبال الحوالة  
✅ **إشعارات فورية:** إخطار المستخدم بالعمليات الجديدة  

---

## المتطلبات

### 1. البيئة التطويرية

- **Android Studio** (آخر نسخة)
- **Android SDK** (API 30+)
- **Kotlin** (1.8+)
- **Gradle** (8.0+)

### 2. المعرفة المطلوبة

- Kotlin أو Java
- Android Development
- BroadcastReceiver و Services
- React Native Bridge

### 3. الأذونات المطلوبة

```xml
<!-- في AndroidManifest.xml -->
<uses-permission android:name="android.permission.READ_SMS" />
<uses-permission android:name="android.permission.RECEIVE_SMS" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
```

---

## بنية الملفات

```
android/
├── SMSReceiver.kt              # استقبال رسائل SMS
├── SMSProcessingService.kt     # خدمة المعالجة في الخلفية
├── SMSNativeModule.kt          # React Native Bridge
└── AndroidManifest.xml         # تسجيل المكونات
```

---

## الخطوات التطويرية

### الخطوة 1: إنشاء SMSReceiver

```kotlin
// android/SMSReceiver.kt
class SMSReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        // استخراج الرسائل
        val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
        
        for (message in messages) {
            val sender = message.originatingAddress
            val text = message.messageBody
            
            // معالجة الرسالة
            processSMS(context, sender, text)
        }
    }
}
```

**الوظيفة:**
- استقبال رسائل SMS الواردة من النظام
- استخراج رقم المرسل ونص الرسالة
- تمرير البيانات لمعالج SMS

### الخطوة 2: إنشاء خدمة المعالجة

```kotlin
// android/SMSProcessingService.kt
class SMSProcessingService : Service() {
    override fun onCreate() {
        super.onCreate()
        // تسجيل SMSReceiver
        registerReceiver(smsReceiver, intentFilter)
    }
    
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_STICKY
    }
}
```

**الوظيفة:**
- تشغيل الخدمة في الخلفية
- تسجيل SMSReceiver
- ضمان استمرار العمل حتى لو تم إيقاف التطبيق

### الخطوة 3: إنشاء React Native Bridge

```kotlin
// android/SMSNativeModule.kt
@ReactModule(name = "SMSNativeModule")
class SMSNativeModule(reactContext: ReactApplicationContext) : 
    ReactContextBaseJavaModule(reactContext) {
    
    @ReactMethod
    fun startSMSProcessing(promise: Promise) {
        try {
            val intent = Intent(reactContext, SMSProcessingService::class.java)
            reactContext.startService(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }
}
```

**الوظيفة:**
- توفير واجهة للتواصل بين React Native و Native Code
- تمرير البيانات ثنائية الاتجاه
- إرسال الأحداث والإشعارات

### الخطوة 4: تسجيل المكونات

```xml
<!-- android/AndroidManifest.xml -->
<receiver
    android:name=".sms.SMSReceiver"
    android:exported="true"
    android:permission="android.permission.RECEIVE_SMS">
    <intent-filter android:priority="999">
        <action android:name="android.provider.Telephony.SMS_RECEIVED" />
    </intent-filter>
</receiver>

<service
    android:name=".sms.SMSProcessingService"
    android:exported="false" />
```

---

## معالجة البيانات

### استخراج المبلغ

```kotlin
fun extractAmount(text: String): Double {
    val patterns = listOf(
        Regex("""(\d+[\.,]\d{2}|\d+)\s*(?:ريال|رس|SAR)"""),
        Regex("""(?:مبلغ|حوالة)[\s:]*(\d+[\.,]\d{2}|\d+)"""),
        Regex("""(\d+[\.,]\d{2}|\d+)""")
    )
    
    for (pattern in patterns) {
        val match = pattern.find(text)
        if (match != null) {
            return match.groupValues[1].replace(",", ".").toDouble()
        }
    }
    return 0.0
}
```

### التعرف على البنك

```kotlin
fun identifyBank(sender: String, banks: List<BankInfo>): BankInfo? {
    // البحث عن بنك يطابق رقم المرسل
    for (bank in banks) {
        if (bank.senderNumber == sender) {
            return bank
        }
    }
    
    // البحث عن بنك يطابق الكلمة المفتاحية
    for (bank in banks) {
        if (sender.contains(bank.keyword, ignoreCase = true)) {
            return bank
        }
    }
    
    return null
}
```

### تحديث الرصيد

```kotlin
suspend fun updateCustomerBalance(result: SMSProcessResult) {
    // قراءة العملاء من AsyncStorage
    val customers = getCustomersFromStorage()
    
    // البحث عن العميل (يمكن أن يكون تلقائياً أو يتطلب تأكيد)
    for (customer in customers) {
        // تحديث الرصيد
        customer.balance -= result.amount
    }
    
    // حفظ البيانات
    saveCustomersToStorage(customers)
}
```

---

## التواصل مع React Native

### إرسال أحداث

```kotlin
// من Native Module
val eventEmitter = reactContext.getJSModule(RCTNativeAppEventEmitter::class.java)
val params = Arguments.createMap().apply {
    putString("transferId", result.transferId)
    putDouble("amount", result.amount)
}
eventEmitter.emit("onSMSProcessed", params)
```

### استقبال الأحداث

```typescript
// من React Native
const { NativeEventEmitter, NativeModules } = require('react-native');
const { SMSNativeModule } = NativeModules;

const eventEmitter = new NativeEventEmitter(SMSNativeModule);
eventEmitter.addListener('onSMSProcessed', (data) => {
    console.log('تم معالجة SMS:', data);
});
```

---

## الإشعارات

### إنشاء قناة إشعار

```kotlin
fun createNotificationChannel() {
    val channel = NotificationChannel(
        "sms_notifications",
        "إشعارات معالجة SMS",
        NotificationManager.IMPORTANCE_HIGH
    )
    notificationManager.createNotificationChannel(channel)
}
```

### إرسال إشعار

```kotlin
fun sendNotification(title: String, message: String) {
    val notification = NotificationCompat.Builder(context, "sms_notifications")
        .setSmallIcon(R.drawable.ic_notification)
        .setContentTitle(title)
        .setContentText(message)
        .setAutoCancel(true)
        .setVibrate(longArrayOf(0, 500, 250, 500))
        .build()
    
    notificationManager.notify(1, notification)
}
```

---

## معالجة الأخطاء

### تسجيل الأخطاء

```kotlin
try {
    processSMS(sender, text)
} catch (e: Exception) {
    Log.e("SMSProcessor", "خطأ في معالجة SMS: ${e.message}")
    sendErrorNotification("فشل معالجة الرسالة")
}
```

### إعادة المحاولة

```kotlin
suspend fun retryFailedOperations() {
    val failedOps = getFailedOperations()
    
    for (op in failedOps) {
        try {
            executeOperation(op)
            markAsSuccessful(op.id)
        } catch (e: Exception) {
            Log.e("SMSProcessor", "فشل إعادة المحاولة: ${e.message}")
        }
    }
}
```

---

## الاختبار

### اختبار على جهاز حقيقي

```bash
# بناء التطبيق
./gradlew assembleDebug

# تثبيت التطبيق
adb install app/build/outputs/apk/debug/app-debug.apk

# إرسال رسالة SMS تجريبية
adb shell am broadcast -a android.provider.Telephony.SMS_RECEIVED \
  --es pdus "your_sms_pdu_here"
```

### اختبار الأذونات

```kotlin
// التحقق من الأذونات
val hasPermission = ContextCompat.checkSelfPermission(
    context,
    Manifest.permission.READ_SMS
) == PackageManager.PERMISSION_GRANTED
```

---

## الأداء والتحسينات

### تقليل استهلاك البطارية

```kotlin
// استخدام WorkManager للعمليات الثقيلة
val smsWork = OneTimeWorkRequestBuilder<SMSProcessingWorker>()
    .setConstraints(
        Constraints.Builder()
            .setRequiresBatteryNotLow(true)
            .build()
    )
    .build()

WorkManager.getInstance(context).enqueueUniqueWork(
    "sms_processing",
    ExistingWorkPolicy.KEEP,
    smsWork
)
```

### تخزين مؤقت

```kotlin
private val smsCache = mutableMapOf<String, SMSProcessResult>()

fun isSMSProcessed(smsId: String): Boolean {
    return smsCache.containsKey(smsId)
}
```

---

## استكشاف الأخطاء

### المشكلة: لا تُستقبل رسائل SMS

**الحل:**
1. تحقق من الأذونات في الإعدادات
2. تأكد من تسجيل SMSReceiver في AndroidManifest.xml
3. تحقق من أن الخدمة تعمل

### المشكلة: الخدمة توقفت

**الحل:**
1. استخدم START_STICKY لإعادة بدء الخدمة
2. استخدم WorkManager للعمليات المهمة
3. أضف إشعار دائم للخدمة

### المشكلة: الرصيد لم يُحدّث

**الحل:**
1. تحقق من أن البيانات تُحفظ في AsyncStorage
2. تأكد من أن الحوالة تم تأكيدها
3. تحقق من سجل الأخطاء

---

## الخلاصة

هذا الدليل يوفر جميع المعلومات اللازمة لتطوير Native Module كامل لمعالجة SMS التلقائية. النظام يعمل بدون إنترنت ويوفر معالجة فورية للحوالات والإيداعات.

**الخطوات التالية:**
1. تطوير SMSReceiver
2. تطوير SMSProcessingService
3. إنشاء React Native Bridge
4. اختبار على جهاز حقيقي
5. نشر على Google Play

---

**© 2026 Manus AI. جميع الحقوق محفوظة.**
