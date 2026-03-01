# دليل معالجة رسائل SMS المتقدمة

**النسخة:** 1.0.0  
**التاريخ:** فبراير 2026  
**المؤلف:** Manus AI

---

## نظرة عامة

يوفر التطبيق خمسة خيارات مختلفة لمعالجة رسائل SMS الواردة من البنوك. يمكنك اختيار الخيار الذي يناسب احتياجاتك وإمكانياتك التقنية.

---

## الخيارات المتاحة

### 1. Native Module (Android)

#### الوصف
تطوير Native Module مخصص لـ Android يقرأ رسائل SMS تلقائياً من النظام ويعالجها في الخلفية حتى لو كان التطبيق مغلقاً.

#### المميزات
- قراءة تلقائية لجميع رسائل SMS الواردة
- معالجة الرسائل في الخلفية دون تدخل المستخدم
- تحديث الأرصدة فوراً عند استلام حوالة
- إشعارات فورية للمستخدم

#### المتطلبات
- مطور Android متخصص
- معرفة بـ Java أو Kotlin
- فهم Broadcast Receiver و Background Services
- أذونات `READ_SMS` و `RECEIVE_SMS`

#### خطوات التطوير
1. **إنشاء BroadcastReceiver:**
```kotlin
class SMSReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        // قراءة الرسالة
        val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
        for (message in messages) {
            val sender = message.originatingAddress
            val text = message.messageBody
            
            // معالجة الرسالة
            processSMS(sender, text)
        }
    }
}
```

2. **تسجيل في AndroidManifest.xml:**
```xml
<receiver android:name=".SMSReceiver">
    <intent-filter>
        <action android:name="android.provider.Telephony.SMS_RECEIVED" />
    </intent-filter>
</receiver>

<uses-permission android:name="android.permission.READ_SMS" />
<uses-permission android:name="android.permission.RECEIVE_SMS" />
```

3. **معالجة الرسالة:**
```kotlin
fun processSMS(sender: String, text: String) {
    // استخراج المبلغ والبنك
    val amount = extractAmount(text)
    val bankId = identifyBank(sender)
    
    // إنشاء حوالة معلقة
    createPendingTransfer(amount, bankId, text)
    
    // إرسال إشعار
    sendNotification("حوالة جديدة: $amount ريال")
}
```

#### التحديات
- يؤثر على استهلاك البطارية
- قد تطلب Google Play Store أذونات إضافية
- يتطلب اختبار على أجهزة مختلفة

#### الخطوات التالية
1. استئجار مطور Android متخصص
2. تطوير Native Module
3. اختبار على أجهزة مختلفة
4. نشر على Google Play Store

---

### 2. تطبيق Helper (SMS Gateway)

#### الوصف
تطبيق منفصل يعمل على الهاتف ويقرأ رسائل SMS ويرسل البيانات إلى التطبيق الرئيسي عبر Bluetooth أو شبكة محلية.

#### المميزات
- لا يؤثر على أداء التطبيق الرئيسي
- يمكن تشغيله على جهاز منفصل
- سهل التطوير والصيانة
- لا يتطلب اتصال إنترنت

#### المتطلبات
- تطوير تطبيق Android منفصل
- نظام اتصال بين التطبيقين (Intent أو Socket)
- معرفة بـ Bluetooth أو شبكات محلية

#### خطوات التطوير

**الخطوة 1: إنشاء تطبيق Helper**
```kotlin
class SMSGatewayService : Service() {
    private val smsReceiver = SMSReceiver()
    
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // تسجيل BroadcastReceiver
        registerReceiver(smsReceiver, IntentFilter(Telephony.Sms.Intents.SMS_RECEIVED_ACTION))
        return START_STICKY
    }
}
```

**الخطوة 2: إرسال البيانات عبر Bluetooth**
```kotlin
fun sendSMSToMainApp(sender: String, text: String) {
    val bluetoothSocket = bluetoothAdapter.getRemoteDevice(mainAppAddress).createRfcommSocketToServiceRecord(UUID)
    val outputStream = bluetoothSocket.outputStream
    
    val data = JSONObject().apply {
        put("sender", sender)
        put("text", text)
        put("timestamp", System.currentTimeMillis())
    }
    
    outputStream.write(data.toString().toByteArray())
}
```

**الخطوة 3: استقبال البيانات في التطبيق الرئيسي**
```kotlin
// في التطبيق الرئيسي
val bluetoothSocket = bluetoothAdapter.listenUsingRfcommWithServiceRecord("SMSGateway", UUID)
val inputStream = bluetoothSocket.inputStream

val buffer = ByteArray(1024)
val bytes = inputStream.read(buffer)
val data = String(buffer, 0, bytes)
val json = JSONObject(data)

// معالجة البيانات
processSMS(json.getString("sender"), json.getString("text"))
```

#### الخطوات التالية
1. تطوير تطبيق Helper
2. اختبار الاتصال بين التطبيقين
3. نشر تطبيق Helper على Google Play Store

---

### 3. Zapier / Make.com

#### الوصف
استخدام منصات الأتمتة مثل Zapier أو Make.com لربط خدمة SMS مع التطبيق.

#### المميزات
- لا يتطلب تطوير كود معقد
- يدعم تكاملات متعددة
- سهل التعديل والصيانة
- توثيق شامل ودعم فني

#### المتطلبات
- حساب على Zapier أو Make.com
- حساب على خدمة SMS (Twilio, Vonage, إلخ)
- Webhook URL للتطبيق

#### خطوات الإعداد

**الخطوة 1: إعداد خدمة SMS (Twilio)**
1. انتقل إلى [twilio.com](https://twilio.com)
2. أنشئ حساب جديد
3. احصل على رقم هاتف Twilio
4. احصل على Account SID و Auth Token

**الخطوة 2: إعداد Zapier**
1. انتقل إلى [zapier.com](https://zapier.com)
2. أنشئ حساب جديد
3. انقر على "Create" لإنشاء Zap جديد
4. اختر "If This" واختر Twilio
5. اختر "Incoming SMS"
6. اختر "Then That" واختر Webhooks
7. اختر "POST"
8. أدخل URL التطبيق:
```
https://your-app-url/api/sms/webhook
```
9. أدخل البيانات:
```json
{
  "from": "{{From}}",
  "text": "{{Body}}",
  "timestamp": "{{Date}}"
}
```
10. اختبر الاتصال

**الخطوة 3: إنشاء API Endpoint في التطبيق**
```javascript
// في الخادم الخاص بك (Node.js)
app.post('/api/sms/webhook', (req, res) => {
  const { from, text, timestamp } = req.body;
  
  // معالجة الرسالة
  processSMS(from, text);
  
  res.json({ success: true });
});
```

#### الخطوات التالية
1. إنشاء حساب على Zapier/Make.com
2. ربط خدمة SMS
3. إنشاء Zap
4. اختبار الاتصال

---

### 4. IFTTT

#### الوصف
استخدام IFTTT (If This Then That) للأتمتة البسيطة والسهلة.

#### المميزات
- واجهة بسيطة وسهلة الاستخدام
- مناسب للعمليات الأساسية
- لا يتطلب معرفة تقنية عميقة
- مجاني للعمليات البسيطة

#### المتطلبات
- حساب على IFTTT
- حساب على خدمة SMS
- Webhook URL للتطبيق

#### خطوات الإعداد

1. **انتقل إلى [ifttt.com](https://ifttt.com)**
2. **أنشئ حساب جديد أو سجل دخول**
3. **انقر على "Create"**
4. **اختر "If This":**
   - ابحث عن "SMS"
   - اختر "New SMS from [number]"
   - أدخل رقم البنك
5. **اختر "Then That":**
   - ابحث عن "Webhooks"
   - اختر "Make a web request"
6. **أدخل تفاصيل الـ Webhook:**
   - URL: `https://your-app-url/api/sms/webhook`
   - Method: `POST`
   - Content Type: `application/json`
   - Body:
   ```json
   {
     "from": "{{From}}",
     "text": "{{Text}}",
     "timestamp": "{{ReceivedAt}}"
   }
   ```
7. **اختبر الاتصال**

#### الخطوات التالية
1. إنشاء حساب على IFTTT
2. إنشاء Applet
3. اختبار الاتصال

---

### 5. API مخصصة

#### الوصف
تطوير API خاصة بك للتحكم الكامل على معالجة الرسائل.

#### المميزات
- تحكم كامل على العملية
- أمان عالي
- مرونة في المعالجة
- قابلية التوسع

#### المتطلبات
- خادم ويب (Cloud Server)
- معرفة بـ Backend Development
- خدمة SMS (Twilio, AWS SNS, إلخ)

#### خطوات التطوير

**الخطوة 1: اختيار Framework**
```javascript
// Node.js + Express
const express = require('express');
const app = express();

app.use(express.json());

// Endpoint لاستقبال الرسائل
app.post('/api/sms/receive', (req, res) => {
  const { from, text, timestamp } = req.body;
  
  // معالجة الرسالة
  processSMS(from, text);
  
  res.json({ success: true });
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

**الخطوة 2: ربط خدمة SMS**
```javascript
const twilio = require('twilio');

const client = twilio(accountSid, authToken);

// استقبال الرسائل
app.post('/sms', (req, res) => {
  const message = req.body.Body;
  const sender = req.body.From;
  
  processSMS(sender, message);
  
  res.send('Message received');
});
```

**الخطوة 3: معالجة الرسالة**
```javascript
function processSMS(sender, text) {
  // استخراج المبلغ
  const amount = extractAmount(text);
  
  // التعرف على البنك
  const bankId = identifyBank(sender);
  
  // إنشاء حوالة معلقة
  createPendingTransfer({
    amount,
    bankId,
    smsText: text,
    createdAt: new Date()
  });
  
  // إرسال إشعار للتطبيق
  notifyApp({
    type: 'new_transfer',
    amount,
    bankId
  });
}
```

**الخطوة 4: نشر على Cloud**
```bash
# استخدام Heroku
heroku create your-app-name
git push heroku main

# استخدام AWS Lambda
sam build
sam deploy
```

#### الخطوات التالية
1. اختيار Framework و Cloud Provider
2. تطوير API
3. ربط خدمة SMS
4. اختبار الاتصال
5. نشر على الإنتاج

---

## المقارنة بين الخيارات

| الخيار | التعقيد | التكلفة | الأداء | الأمان | الصيانة |
|--------|--------|--------|--------|--------|--------|
| Native Module | عالي | منخفضة | عالي | عالي | متوسط |
| Helper App | متوسط | منخفضة | متوسط | متوسط | منخفض |
| Zapier/Make | منخفض | متوسطة | متوسط | عالي | منخفض |
| IFTTT | منخفض جداً | منخفضة | منخفض | متوسط | منخفض |
| API مخصصة | عالي | متوسطة | عالي | عالي | عالي |

---

## التوصيات

### للمبتدئين
ابدأ بـ **IFTTT** أو **Zapier** - سهلة وسريعة وتتطلب معرفة تقنية قليلة.

### للمتوسطين
استخدم **Helper App** - توازن جيد بين السهولة والمرونة.

### للمتقدمين
طور **API مخصصة** أو **Native Module** - تحكم كامل وأداء عالي.

---

## الخطوات التالية

1. **اختر الخيار المناسب** بناءً على احتياجاتك وإمكانياتك
2. **اتبع خطوات الإعداد** الخاصة بالخيار المختار
3. **اختبر الاتصال** للتأكد من أن كل شيء يعمل بشكل صحيح
4. **راقب الأداء** وقم بالتحسينات اللازمة

---

## الدعم والمساعدة

للحصول على دعم إضافي أو توضيح أي نقطة، تواصل مع:
- فريق التطوير: development@manus.im
- الدعم الفني: support@manus.im
- الموقع الرسمي: https://manus.im

---

**© 2026 Manus AI. جميع الحقوق محفوظة.**
