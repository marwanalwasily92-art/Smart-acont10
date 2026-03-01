/**
 * نظام معالجة رسائل SMS محلي بدون إنترنت
 * يعمل بشكل مستقل تماماً ولا يتطلب أي اتصال بالإنترنت
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Bank,
  Customer,
  Transaction,
  PendingTransfer,
  PendingTransferStatus,
} from "@/lib/app-types";

interface SMSPattern {
  bankId: string;
  keywords: string[];
  amountRegex: RegExp;
  description: string;
}

interface ProcessedSMS {
  id: string;
  from: string;
  text: string;
  amount: number;
  bankId: string;
  bankName: string;
  timestamp: number;
  status: "pending" | "confirmed" | "rejected";
  linkedCustomerId?: string;
}

/**
 * معالج رسائل SMS محلي
 * يعمل بشكل كامل بدون إنترنت
 */
export class OfflineSMSProcessor {
  private static readonly STORAGE_KEY = "sms_messages";
  private static readonly PATTERNS_KEY = "sms_patterns";
  private static readonly PENDING_TRANSFERS_KEY = "pending_transfers";

  /**
   * معالجة رسالة SMS واردة
   * تعمل بشكل محلي بدون الحاجة لأي اتصال بالإنترنت
   */
  static async processSMS(
    from: string,
    text: string,
    banks: Bank[]
  ): Promise<ProcessedSMS> {
    try {
      // التعرف على البنك من رقم المرسل
      const bank = this.identifyBank(from, banks);
      if (!bank) {
        throw new Error("البنك غير معروف");
      }

      // استخراج المبلغ من النص
      const amount = this.extractAmount(text, bank);
      if (amount <= 0) {
        throw new Error("لم يتمكن من استخراج المبلغ");
      }

      // إنشاء معرّف فريد للرسالة
      const id = `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // إنشاء كائن الرسالة المعالجة
      const processedSMS: ProcessedSMS = {
        id,
        from,
        text,
        amount,
        bankId: bank.id,
        bankName: bank.name,
        timestamp: Date.now(),
        status: "pending",
      };

      // حفظ الرسالة محلياً
      await this.saveSMSLocally(processedSMS);

      // إنشاء حوالة معلقة
      await this.createPendingTransfer(processedSMS);

      return processedSMS;
    } catch (error) {
      console.error("خطأ في معالجة الرسالة:", error);
      throw error;
    }
  }

  /**
   * التعرف على البنك من رقم المرسل
   */
  private static identifyBank(from: string, banks: Bank[]): Bank | null {
    // البحث عن بنك يطابق رقم المرسل
    for (const bank of banks) {
      if (bank.senderNumber && bank.senderNumber === from) {
        return bank;
      }
    }

    // البحث عن بنك يطابق الكلمة المفتاحية
    for (const bank of banks) {
      if (bank.keyword) {
        if (
          from.includes(bank.keyword) ||
          from.toLowerCase().includes(bank.keyword.toLowerCase())
        ) {
          return bank;
        }
      }
    }

    return null;
  }

  /**
   * استخراج المبلغ من نص الرسالة
   */
  private static extractAmount(text: string, bank: Bank): number {
    // أنماط شائعة لاستخراج المبلغ
    const patterns = [
      /(\d+[\.,]\d{2}|\d+)\s*(?:ريال|رس|SAR|ر\.س)/i, // مع العملة
      /(?:مبلغ|حوالة|إيداع|إيداع)[\s:]*(\d+[\.,]\d{2}|\d+)/i, // مع الكلمات المفتاحية
      /(\d+[\.,]\d{2}|\d+)/, // أي رقم
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        let amount = match[1];
        // تحويل الفاصلة إلى نقطة
        amount = amount.replace(",", ".");
        return parseFloat(amount);
      }
    }

    return 0;
  }

  /**
   * حفظ الرسالة محلياً في AsyncStorage
   */
  private static async saveSMSLocally(sms: ProcessedSMS): Promise<void> {
    try {
      const existing = await AsyncStorage.getItem(this.STORAGE_KEY);
      const messages = existing ? JSON.parse(existing) : [];
      messages.push(sms);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(messages));
    } catch (error) {
      console.error("خطأ في حفظ الرسالة:", error);
      throw error;
    }
  }

  /**
   * إنشاء حوالة معلقة محلياً
   */
  private static async createPendingTransfer(sms: ProcessedSMS): Promise<void> {
    try {
      const pendingTransfer: PendingTransfer = {
        id: sms.id,
        bankId: sms.bankId,
        amount: sms.amount,
        smsText: sms.text,
        createdAt: new Date(sms.timestamp),
        status: PendingTransferStatus.PENDING,
      };

      const existing = await AsyncStorage.getItem(this.PENDING_TRANSFERS_KEY);
      const transfers = existing ? JSON.parse(existing) : [];
      transfers.push(pendingTransfer);
      await AsyncStorage.setItem(
        this.PENDING_TRANSFERS_KEY,
        JSON.stringify(transfers)
      );
    } catch (error) {
      console.error("خطأ في إنشاء حوالة معلقة:", error);
      throw error;
    }
  }

  /**
   * الحصول على جميع الرسائل المحفوظة محلياً
   */
  static async getAllSMSMessages(): Promise<ProcessedSMS[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("خطأ في استرجاع الرسائل:", error);
      return [];
    }
  }

  /**
   * الحصول على الحوالات المعلقة
   */
  static async getPendingTransfers(): Promise<PendingTransfer[]> {
    try {
      const data = await AsyncStorage.getItem(this.PENDING_TRANSFERS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("خطأ في استرجاع الحوالات المعلقة:", error);
      return [];
    }
  }

  /**
   * تأكيد حوالة معلقة وربطها بعميل
   */
  static async confirmTransfer(
    transferId: string,
    customerId: string
  ): Promise<void> {
    try {
      const transfers = await this.getPendingTransfers();
      const updatedTransfers = transfers.map((t) =>
        t.id === transferId
          ? { ...t, status: "confirmed" as const, customerId }
          : t
      );
      await AsyncStorage.setItem(
        this.PENDING_TRANSFERS_KEY,
        JSON.stringify(updatedTransfers)
      );

      // تحديث الرسالة أيضاً
      const messages = await this.getAllSMSMessages();
      const updatedMessages = messages.map((m) =>
        m.id === transferId
          ? { ...m, status: "confirmed" as const, linkedCustomerId: customerId }
          : m
      );
      await AsyncStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify(updatedMessages)
      );
    } catch (error) {
      console.error("خطأ في تأكيد الحوالة:", error);
      throw error;
    }
  }

  /**
   * رفض حوالة معلقة
   */
  static async rejectTransfer(transferId: string): Promise<void> {
    try {
      const transfers = await this.getPendingTransfers();
      const updatedTransfers = transfers.map((t) =>
        t.id === transferId ? { ...t, status: "rejected" as const } : t
      );
      await AsyncStorage.setItem(
        this.PENDING_TRANSFERS_KEY,
        JSON.stringify(updatedTransfers)
      );

      // تحديث الرسالة أيضاً
      const messages = await this.getAllSMSMessages();
      const updatedMessages = messages.map((m) =>
        m.id === transferId ? { ...m, status: "rejected" as const } : m
      );
      await AsyncStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify(updatedMessages)
      );
    } catch (error) {
      console.error("خطأ في رفض الحوالة:", error);
      throw error;
    }
  }

  /**
   * مسح جميع الرسائل المحفوظة (اختياري)
   */
  static async clearAllMessages(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.STORAGE_KEY);
      await AsyncStorage.removeItem(this.PENDING_TRANSFERS_KEY);
    } catch (error) {
      console.error("خطأ في مسح الرسائل:", error);
      throw error;
    }
  }

  /**
   * إحصائيات الرسائل المعالجة
   */
  static async getStatistics(): Promise<{
    totalMessages: number;
    pendingTransfers: number;
    confirmedTransfers: number;
    rejectedTransfers: number;
    totalAmount: number;
  }> {
    try {
      const messages = await this.getAllSMSMessages();
      const transfers = await this.getPendingTransfers();

      const stats = {
        totalMessages: messages.length,
        pendingTransfers: transfers.filter((t) => t.status === "pending").length,
        confirmedTransfers: transfers.filter((t) => t.status === "confirmed")
          .length,
        rejectedTransfers: transfers.filter((t) => t.status === "rejected")
          .length,
        totalAmount: transfers.reduce((sum, t) => sum + t.amount, 0),
      };

      return stats;
    } catch (error) {
      console.error("خطأ في حساب الإحصائيات:", error);
      return {
        totalMessages: 0,
        pendingTransfers: 0,
        confirmedTransfers: 0,
        rejectedTransfers: 0,
        totalAmount: 0,
      };
    }
  }
}

/**
 * نظام المزامنة الاختيارية (عند توفر الإنترنت)
 * هذا النظام اختياري تماماً والتطبيق يعمل بدونه
 */
export class OptionalSyncManager {
  /**
   * مزامنة مع Google Sheets (اختياري)
   * يتم فقط عند توفر الإنترنت
   */
  static async syncWithGoogleSheets(
    spreadsheetId: string,
    apiKey: string
  ): Promise<void> {
    try {
      // التحقق من الإنترنت أولاً
      const isOnline = await this.checkInternet();
      if (!isOnline) {
        console.log("لا يوجد إنترنت - سيتم المزامنة لاحقاً");
        return;
      }

      const transfers = await OfflineSMSProcessor.getPendingTransfers();
      const confirmedTransfers = transfers.filter(
        (t) => t.status === "confirmed"
      );

      // إرسال البيانات إلى Google Sheets
      // هذا مثال فقط - يتطلب تطوير كامل
      console.log("مزامنة مع Google Sheets:", confirmedTransfers.length);
    } catch (error) {
      console.error("خطأ في المزامنة:", error);
    }
  }

  /**
   * التحقق من توفر الإنترنت
   */
  private static async checkInternet(): Promise<boolean> {
    try {
      const response = await fetch("https://www.google.com", {
        method: "HEAD",
        mode: "no-cors",
      });
      return response.ok || response.status === 0;
    } catch {
      return false;
    }
  }
}
