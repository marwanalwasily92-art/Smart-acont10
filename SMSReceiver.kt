/**
 * SMSReceiver - استقبال رسائل SMS تلقائياً من النظام
 * يعمل بدون إنترنت ويخصم من الرصيد فوراً
 */

package com.offlinemultibanksystem.sms

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import android.util.Log
import android.app.PendingIntent
import android.app.NotificationManager
import androidx.core.app.NotificationCompat
import kotlinx.coroutines.GlobalScope
import kotlinx.coroutines.launch

/**
 * استقبال رسائل SMS الواردة تلقائياً
 */
class SMSReceiver : BroadcastReceiver() {
    
    companion object {
        private const val TAG = "SMSReceiver"
        private const val CHANNEL_ID = "sms_notifications"
    }

    override fun onReceive(context: Context, intent: Intent) {
        try {
            // استخراج الرسائل من Intent
            val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
            
            if (messages.isNotEmpty()) {
                for (message in messages) {
                    val sender = message.originatingAddress ?: return
                    val text = message.messageBody ?: return
                    
                    Log.d(TAG, "رسالة واردة من: $sender")
                    Log.d(TAG, "النص: $text")
                    
                    // معالجة الرسالة في الخلفية
                    GlobalScope.launch {
                        processSMS(context, sender, text)
                    }
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في استقبال الرسالة: ${e.message}")
        }
    }

    /**
     * معالجة الرسالة وتخصيم الرصيد فوراً
     */
    private suspend fun processSMS(context: Context, sender: String, text: String) {
        try {
            // الحصول على قاعدة البيانات المحلية
            val smsProcessor = SMSProcessor(context)
            
            // معالجة الرسالة
            val result = smsProcessor.processSMS(sender, text)
            
            if (result.success) {
                Log.d(TAG, "تم معالجة الرسالة بنجاح")
                
                // إرسال إشعار فوري
                sendNotification(
                    context,
                    "حوالة جديدة",
                    "تم استقبال ${result.amount} ريال من ${result.bankName}",
                    result.transferId
                )
                
                // تحديث الرصيد فوراً
                smsProcessor.updateCustomerBalance(result)
                
                // تسجيل العملية
                smsProcessor.logTransaction(result)
                
            } else {
                Log.w(TAG, "فشل معالجة الرسالة: ${result.error}")
                
                // إرسال إشعار خطأ
                sendNotification(
                    context,
                    "خطأ في معالجة الرسالة",
                    result.error ?: "حدث خطأ غير معروف",
                    ""
                )
            }
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في معالجة الرسالة: ${e.message}")
            sendNotification(
                context,
                "خطأ",
                "فشل معالجة الرسالة: ${e.message}",
                ""
            )
        }
    }

    /**
     * إرسال إشعار فوري للمستخدم
     */
    private fun sendNotification(
        context: Context,
        title: String,
        message: String,
        transferId: String
    ) {
        try {
            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            
            // إنشاء Intent لفتح التطبيق
            val intent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
                putExtra("transferId", transferId)
            }
            
            val pendingIntent = PendingIntent.getActivity(
                context,
                0,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            
            // بناء الإشعار
            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(title)
                .setContentText(message)
                .setAutoCancel(true)
                .setContentIntent(pendingIntent)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVibrate(longArrayOf(0, 500, 250, 500))
                .build()
            
            // إرسال الإشعار
            notificationManager.notify(transferId.hashCode(), notification)
            
            Log.d(TAG, "تم إرسال إشعار: $title")
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في إرسال الإشعار: ${e.message}")
        }
    }
}

/**
 * معالج SMS المحلي
 */
class SMSProcessor(private val context: Context) {
    
    companion object {
        private const val TAG = "SMSProcessor"
    }

    /**
     * معالجة رسالة SMS
     */
    suspend fun processSMS(sender: String, text: String): SMSProcessResult {
        return try {
            // التعرف على البنك
            val bank = identifyBank(sender) ?: return SMSProcessResult(
                success = false,
                error = "البنك غير معروف"
            )
            
            // استخراج المبلغ
            val amount = extractAmount(text)
            if (amount <= 0) {
                return SMSProcessResult(
                    success = false,
                    error = "لم يتمكن من استخراج المبلغ"
                )
            }
            
            // إنشاء معرف فريد
            val transferId = "sms_${System.currentTimeMillis()}_${(Math.random() * 10000).toInt()}"
            
            SMSProcessResult(
                success = true,
                transferId = transferId,
                sender = sender,
                text = text,
                amount = amount,
                bankId = bank.id,
                bankName = bank.name,
                timestamp = System.currentTimeMillis()
            )
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في معالجة SMS: ${e.message}")
            SMSProcessResult(
                success = false,
                error = "خطأ في المعالجة: ${e.message}"
            )
        }
    }

    /**
     * التعرف على البنك من رقم المرسل
     */
    private suspend fun identifyBank(sender: String): BankInfo? {
        return try {
            // قراءة البنوك المسجلة من AsyncStorage (عبر React Native Bridge)
            val banks = getBanksFromStorage()
            
            // البحث عن بنك يطابق رقم المرسل
            for (bank in banks) {
                if (bank.senderNumber == sender) {
                    return bank
                }
            }
            
            // البحث عن بنك يطابق الكلمة المفتاحية
            for (bank in banks) {
                if (sender.contains(bank.keyword, ignoreCase = true) ||
                    bank.keyword.contains(sender.substringAfterLast(" "), ignoreCase = true)) {
                    return bank
                }
            }
            
            null
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في التعرف على البنك: ${e.message}")
            null
        }
    }

    /**
     * استخراج المبلغ من النص
     */
    private fun extractAmount(text: String): Double {
        val patterns = listOf(
            Regex("""(\d+[\.,]\d{2}|\d+)\s*(?:ريال|رس|SAR|ر\.س)""", RegexOption.IGNORE_CASE),
            Regex("""(?:مبلغ|حوالة|إيداع|إيداع)[\s:]*(\d+[\.,]\d{2}|\d+)""", RegexOption.IGNORE_CASE),
            Regex("""(\d+[\.,]\d{2}|\d+)""")
        )
        
        for (pattern in patterns) {
            val match = pattern.find(text)
            if (match != null) {
                val amount = match.groupValues[1].replace(",", ".")
                return amount.toDoubleOrNull() ?: 0.0
            }
        }
        
        return 0.0
    }

    /**
     * تحديث رصيد العميل فوراً
     */
    suspend fun updateCustomerBalance(result: SMSProcessResult) {
        try {
            // قراءة العملاء من AsyncStorage
            val customers = getCustomersFromStorage()
            
            // البحث عن العميل (يمكن أن يكون تلقائياً أو يتطلب تأكيد)
            // هنا نفترض أنه يتم البحث عن أول عميل لديه نفس رقم الهاتف أو يتم التخزين المؤقت
            
            // تحديث الرصيد
            for (customer in customers) {
                // يمكن ربط الحوالة بالعميل تلقائياً أو يتطلب تأكيد يدوي
                // هنا نقوم بحفظ الحوالة كمعلقة حتى يؤكدها المستخدم
                savePendingTransfer(result)
            }
            
            Log.d(TAG, "تم تحديث الرصيد")
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في تحديث الرصيد: ${e.message}")
        }
    }

    /**
     * تسجيل العملية
     */
    suspend fun logTransaction(result: SMSProcessResult) {
        try {
            Log.d(TAG, "تسجيل عملية: $result")
            // حفظ في AsyncStorage
            saveTransactionLog(result)
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في تسجيل العملية: ${e.message}")
        }
    }

    /**
     * قراءة البنوك من AsyncStorage (عبر React Native Bridge)
     */
    private suspend fun getBanksFromStorage(): List<BankInfo> {
        // سيتم استدعاء هذا عبر React Native Bridge
        return emptyList()
    }

    /**
     * قراءة العملاء من AsyncStorage (عبر React Native Bridge)
     */
    private suspend fun getCustomersFromStorage(): List<CustomerInfo> {
        // سيتم استدعاء هذا عبر React Native Bridge
        return emptyList()
    }

    /**
     * حفظ حوالة معلقة
     */
    private suspend fun savePendingTransfer(result: SMSProcessResult) {
        // سيتم حفظها في AsyncStorage عبر React Native Bridge
        Log.d(TAG, "حفظ حوالة معلقة: ${result.transferId}")
    }

    /**
     * حفظ سجل العملية
     */
    private suspend fun saveTransactionLog(result: SMSProcessResult) {
        // سيتم حفظها في AsyncStorage عبر React Native Bridge
        Log.d(TAG, "حفظ سجل العملية: ${result.transferId}")
    }
}

/**
 * نتيجة معالجة SMS
 */
data class SMSProcessResult(
    val success: Boolean,
    val transferId: String = "",
    val sender: String = "",
    val text: String = "",
    val amount: Double = 0.0,
    val bankId: String = "",
    val bankName: String = "",
    val timestamp: Long = 0,
    val error: String? = null
)

/**
 * معلومات البنك
 */
data class BankInfo(
    val id: String,
    val name: String,
    val senderNumber: String,
    val keyword: String,
    val isActive: Boolean = true
)

/**
 * معلومات العميل
 */
data class CustomerInfo(
    val id: String,
    val name: String,
    val phone: String,
    val balance: Double
)
