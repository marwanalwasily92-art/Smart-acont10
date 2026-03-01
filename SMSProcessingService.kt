/**
 * SMSProcessingService - خدمة معالجة SMS في الخلفية
 * تعمل بشكل مستمر حتى لو كان التطبيق مغلقاً
 */

package com.offlinemultibanksystem.sms

import android.app.Service
import android.content.Intent
import android.content.IntentFilter
import android.os.IBinder
import android.util.Log
import androidx.core.content.ContextCompat
import android.provider.Telephony

/**
 * خدمة معالجة SMS المستمرة
 */
class SMSProcessingService : Service() {
    
    companion object {
        private const val TAG = "SMSProcessingService"
    }

    private var smsReceiver: SMSReceiver? = null

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "تم بدء خدمة معالجة SMS")
        
        // تسجيل SMSReceiver
        smsReceiver = SMSReceiver()
        val intentFilter = IntentFilter(Telephony.Sms.Intents.SMS_RECEIVED_ACTION)
        intentFilter.priority = 999
        
        try {
            ContextCompat.registerReceiver(
                this,
                smsReceiver!!,
                intentFilter,
                ContextCompat.RECEIVER_EXPORTED
            )
            Log.d(TAG, "تم تسجيل SMSReceiver بنجاح")
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في تسجيل SMSReceiver: ${e.message}")
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "تم استدعاء onStartCommand")
        
        // إعادة بدء الخدمة إذا تم إيقافها
        return START_STICKY
    }

    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "تم إيقاف خدمة معالجة SMS")
        
        // إلغاء تسجيل SMSReceiver
        if (smsReceiver != null) {
            try {
                unregisterReceiver(smsReceiver!!)
                Log.d(TAG, "تم إلغاء تسجيل SMSReceiver")
            } catch (e: Exception) {
                Log.e(TAG, "خطأ في إلغاء تسجيل SMSReceiver: ${e.message}")
            }
        }
    }

    override fun onBind(intent: Intent?): IBinder? {
        return null
    }
}

/**
 * مدير بدء خدمة معالجة SMS
 */
object SMSServiceManager {
    
    companion object {
        private const val TAG = "SMSServiceManager"
    }

    /**
     * بدء خدمة معالجة SMS
     */
    fun startSMSProcessing(context: android.content.Context) {
        try {
            val intent = Intent(context, SMSProcessingService::class.java)
            ContextCompat.startForegroundService(context, intent)
            Log.d(TAG, "تم بدء خدمة معالجة SMS")
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في بدء الخدمة: ${e.message}")
        }
    }

    /**
     * إيقاف خدمة معالجة SMS
     */
    fun stopSMSProcessing(context: android.content.Context) {
        try {
            val intent = Intent(context, SMSProcessingService::class.java)
            context.stopService(intent)
            Log.d(TAG, "تم إيقاف خدمة معالجة SMS")
        } catch (e: Exception) {
            Log.e(TAG, "خطأ في إيقاف الخدمة: ${e.message}")
        }
    }
}
