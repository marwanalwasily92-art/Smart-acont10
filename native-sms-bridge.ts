/**
 * React Native Bridge للتواصل مع Native Module
 * يسمح بتمرير البيانات بين React Native و Android Native Code
 */

import { NativeModules, NativeEventEmitter, Platform } from "react-native";

const { SMSNativeModule } = NativeModules;

/**
 * واجهة للتواصل مع Native SMS Module
 */
export class NativeSMSBridge {
  private static eventEmitter: NativeEventEmitter | null = null;

  /**
   * تهيئة البرج
   */
  static async initialize(): Promise<void> {
    if (Platform.OS !== "android") {
      console.warn("Native SMS Module متاح فقط على Android");
      return;
    }

    try {
      // إنشاء Event Emitter للاستماع للأحداث من Native
      if (SMSNativeModule) {
        this.eventEmitter = new NativeEventEmitter(SMSNativeModule);
        console.log("تم تهيئة Native SMS Bridge");
      }
    } catch (error) {
      console.error("خطأ في تهيئة Native SMS Bridge:", error);
    }
  }

  /**
   * طلب أذونات قراءة SMS
   */
  static async requestSMSPermissions(): Promise<boolean> {
    if (!SMSNativeModule) {
      console.warn("Native SMS Module غير متاح");
      return false;
    }

    try {
      const result = await SMSNativeModule.requestSMSPermissions();
      console.log("نتيجة طلب الأذونات:", result);
      return result;
    } catch (error) {
      console.error("خطأ في طلب الأذونات:", error);
      return false;
    }
  }

  /**
   * بدء خدمة معالجة SMS
   */
  static async startSMSProcessing(): Promise<void> {
    if (!SMSNativeModule) {
      console.warn("Native SMS Module غير متاح");
      return;
    }

    try {
      await SMSNativeModule.startSMSProcessing();
      console.log("تم بدء خدمة معالجة SMS");
    } catch (error) {
      console.error("خطأ في بدء خدمة معالجة SMS:", error);
    }
  }

  /**
   * إيقاف خدمة معالجة SMS
   */
  static async stopSMSProcessing(): Promise<void> {
    if (!SMSNativeModule) {
      console.warn("Native SMS Module غير متاح");
      return;
    }

    try {
      await SMSNativeModule.stopSMSProcessing();
      console.log("تم إيقاف خدمة معالجة SMS");
    } catch (error) {
      console.error("خطأ في إيقاف خدمة معالجة SMS:", error);
    }
  }

  /**
   * تمرير بيانات البنوك إلى Native Module
   */
  static async setBanks(banks: any[]): Promise<void> {
    if (!SMSNativeModule) {
      console.warn("Native SMS Module غير متاح");
      return;
    }

    try {
      await SMSNativeModule.setBanks(JSON.stringify(banks));
      console.log("تم تمرير بيانات البنوك إلى Native Module");
    } catch (error) {
      console.error("خطأ في تمرير بيانات البنوك:", error);
    }
  }

  /**
   * تمرير بيانات العملاء إلى Native Module
   */
  static async setCustomers(customers: any[]): Promise<void> {
    if (!SMSNativeModule) {
      console.warn("Native SMS Module غير متاح");
      return;
    }

    try {
      await SMSNativeModule.setCustomers(JSON.stringify(customers));
      console.log("تم تمرير بيانات العملاء إلى Native Module");
    } catch (error) {
      console.error("خطأ في تمرير بيانات العملاء:", error);
    }
  }

  /**
   * الاستماع لأحداث معالجة SMS
   */
  static onSMSProcessed(
    callback: (data: SMSProcessedEvent) => void
  ): () => void {
    if (!this.eventEmitter) {
      console.warn("Event Emitter غير متاح");
      return () => {};
    }

    const subscription = this.eventEmitter.addListener(
      "onSMSProcessed",
      (data) => {
        try {
          const parsedData = JSON.parse(data);
          callback(parsedData);
        } catch (error) {
          console.error("خطأ في معالجة حدث SMS:", error);
        }
      }
    );

    // إرجاع دالة لإلغاء الاستماع
    return () => subscription.remove();
  }

  /**
   * الاستماع لأخطاء معالجة SMS
   */
  static onSMSError(callback: (error: SMSErrorEvent) => void): () => void {
    if (!this.eventEmitter) {
      console.warn("Event Emitter غير متاح");
      return () => {};
    }

    const subscription = this.eventEmitter.addListener(
      "onSMSError",
      (data) => {
        try {
          const parsedData = JSON.parse(data);
          callback(parsedData);
        } catch (error) {
          console.error("خطأ في معالجة حدث خطأ:", error);
        }
      }
    );

    return () => subscription.remove();
  }

  /**
   * الاستماع لإشعارات معالجة SMS
   */
  static onSMSNotification(
    callback: (notification: SMSNotification) => void
  ): () => void {
    if (!this.eventEmitter) {
      console.warn("Event Emitter غير متاح");
      return () => {};
    }

    const subscription = this.eventEmitter.addListener(
      "onSMSNotification",
      (data) => {
        try {
          const parsedData = JSON.parse(data);
          callback(parsedData);
        } catch (error) {
          console.error("خطأ في معالجة إشعار:", error);
        }
      }
    );

    return () => subscription.remove();
  }

  /**
   * التحقق من حالة الخدمة
   */
  static async isServiceRunning(): Promise<boolean> {
    if (!SMSNativeModule) {
      return false;
    }

    try {
      const result = await SMSNativeModule.isServiceRunning();
      return result;
    } catch (error) {
      console.error("خطأ في التحقق من حالة الخدمة:", error);
      return false;
    }
  }

  /**
   * الحصول على إحصائيات معالجة SMS
   */
  static async getStatistics(): Promise<SMSStatistics> {
    if (!SMSNativeModule) {
      return {
        totalProcessed: 0,
        totalSuccessful: 0,
        totalFailed: 0,
        totalAmount: 0,
      };
    }

    try {
      const result = await SMSNativeModule.getStatistics();
      return JSON.parse(result);
    } catch (error) {
      console.error("خطأ في الحصول على الإحصائيات:", error);
      return {
        totalProcessed: 0,
        totalSuccessful: 0,
        totalFailed: 0,
        totalAmount: 0,
      };
    }
  }
}

/**
 * حدث معالجة SMS
 */
export interface SMSProcessedEvent {
  transferId: string;
  sender: string;
  text: string;
  amount: number;
  bankId: string;
  bankName: string;
  timestamp: number;
  success: boolean;
}

/**
 * حدث خطأ معالجة SMS
 */
export interface SMSErrorEvent {
  sender: string;
  text: string;
  error: string;
  timestamp: number;
}

/**
 * إشعار معالجة SMS
 */
export interface SMSNotification {
  title: string;
  message: string;
  transferId: string;
  timestamp: number;
}

/**
 * إحصائيات معالجة SMS
 */
export interface SMSStatistics {
  totalProcessed: number;
  totalSuccessful: number;
  totalFailed: number;
  totalAmount: number;
}
