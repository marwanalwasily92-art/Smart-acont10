/**
 * Hook لاستخدام Native SMS Module
 * يوفر واجهة سهلة للتواصل مع Native Code
 */

import { useEffect, useState, useCallback, useRef } from "react";
import { NativeSMSBridge, SMSProcessedEvent, SMSErrorEvent, SMSNotification } from "@/lib/native-sms-bridge";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Hook لإدارة معالجة SMS التلقائية
 */
export function useNativeSMS() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isServiceRunning, setIsServiceRunning] = useState(false);
  const [hasPermissions, setHasPermissions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastProcessedSMS, setLastProcessedSMS] = useState<SMSProcessedEvent | null>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [banks, setbanks] = useState<any[]>([]);
  const unsubscribeRef = useRef<Array<() => void>>([]);

  /**
   * قراءة البيانات من AsyncStorage
   */
  useEffect(() => {
    const loadData = async () => {
      try {
        const customersData = await AsyncStorage.getItem("customers");
        const banksData = await AsyncStorage.getItem("banks");
        if (customersData) setCustomers(JSON.parse(customersData));
        if (banksData) setbanks(JSON.parse(banksData));
      } catch (err) {
        console.error("خطأ في قراءة البيانات:", err);
      }
    };
    loadData();
  }, []);

  /**
   * تهيئة Native SMS Module
   */
  useEffect(() => {
    const initialize = async () => {
      try {
        // تهيئة البرج
        await NativeSMSBridge.initialize();

        // التحقق من حالة الخدمة
        const running = await NativeSMSBridge.isServiceRunning();
        setIsServiceRunning(running);

        // قراءة حالة التفعيل من AsyncStorage
        const enabled = await AsyncStorage.getItem("sms_processing_enabled");
        setIsEnabled(enabled === "true");

        // الاستماع لأحداث معالجة SMS
        const unsubscribeProcessed = NativeSMSBridge.onSMSProcessed(
          handleSMSProcessed
        );
        const unsubscribeError = NativeSMSBridge.onSMSError(handleSMSError);
        const unsubscribeNotification = NativeSMSBridge.onSMSNotification(
          handleSMSNotification
        );

        unsubscribeRef.current = [
          unsubscribeProcessed,
          unsubscribeError,
          unsubscribeNotification,
        ];

        // تنظيف الاستماع عند إلغاء المكون
        return () => {
          unsubscribeRef.current.forEach((unsub) => unsub());
        };
      } catch (err) {
        console.error("خطأ في تهيئة Native SMS Module:", err);
        setError("فشل تهيئة معالجة SMS");
      }
    };

    initialize();
  }, []);

  /**
   * طلب أذونات قراءة SMS
   */
  const requestPermissions = useCallback(async () => {
    try {
      const granted = await NativeSMSBridge.requestSMSPermissions();
      setHasPermissions(granted);
      setError(null);
      return granted;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "خطأ غير معروف";
      setError(errorMsg);
      return false;
    }
  }, []);

  /**
   * بدء معالجة SMS التلقائية
   */
  const startProcessing = useCallback(async () => {
    try {
      // التحقق من الأذونات أولاً
      if (!hasPermissions) {
        const granted = await requestPermissions();
        if (!granted) {
          setError("لم يتم منح أذونات قراءة SMS");
          return false;
        }
      }

      // تحديث بيانات البنوك والعملاء
      if (banks.length > 0) {
        await NativeSMSBridge.setBanks(banks);
      }
      if (customers.length > 0) {
        await NativeSMSBridge.setCustomers(customers);
      }

      // بدء الخدمة
      await NativeSMSBridge.startSMSProcessing();
      setIsEnabled(true);
      setIsServiceRunning(true);
      setError(null);

      // حفظ الحالة
      await AsyncStorage.setItem("sms_processing_enabled", "true");

      return true;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "خطأ غير معروف";
      setError(errorMsg);
      return false;
    }
  }, [hasPermissions, requestPermissions, banks, customers]);

  /**
   * إيقاف معالجة SMS التلقائية
   */
  const stopProcessing = useCallback(async () => {
    try {
      await NativeSMSBridge.stopSMSProcessing();
      setIsEnabled(false);
      setIsServiceRunning(false);
      setError(null);

      // حفظ الحالة
      await AsyncStorage.setItem("sms_processing_enabled", "false");

      return true;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "خطأ غير معروف";
      setError(errorMsg);
      return false;
    }
  }, []);

  /**
   * معالج حدث معالجة SMS
   */
  const handleSMSProcessed = useCallback(async (event: SMSProcessedEvent) => {
    try {
      console.log("تم معالجة SMS:", event);
      setLastProcessedSMS(event);

      // حفظ الحوالة المعلقة في AsyncStorage
      const existing = await AsyncStorage.getItem("pending_transfers");
      const transfers = existing ? JSON.parse(existing) : [];
      transfers.push({
        id: event.transferId,
        amount: event.amount,
        bankId: event.bankId,
        smsText: event.text,
        status: "pending",
        createdAt: new Date(event.timestamp),
      });
      await AsyncStorage.setItem("pending_transfers", JSON.stringify(transfers));

      setError(null);
    } catch (err) {
      console.error("خطأ في معالجة حدث SMS:", err);
    }
  }, []);

  /**
   * معالج حدث خطأ معالجة SMS
   */
  const handleSMSError = useCallback((event: SMSErrorEvent) => {
    console.error("خطأ في معالجة SMS:", event);
    setError(`خطأ: ${event.error}`);
  }, []);

  /**
   * معالج إشعار معالجة SMS
   */
  const handleSMSNotification = useCallback((notification: SMSNotification) => {
    console.log("إشعار معالجة SMS:", notification);
  }, []);

  return {
    isEnabled,
    isServiceRunning,
    hasPermissions,
    error,
    lastProcessedSMS,
    requestPermissions,
    startProcessing,
    stopProcessing,
  };
}
