/**
 * نظام إدارة التخزين المحلي باستخدام AsyncStorage
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Customer,
  CustomerInput,
  Transaction,
  TransactionInput,
  TransactionType,
  Bank,
  BankInput,
  PendingTransfer,
  PendingTransferInput,
  PendingTransferStatus,
  AppSettings,
  BackupData,
} from "./app-types";

// مفاتيح التخزين
const STORAGE_KEYS = {
  CUSTOMERS: "@customers",
  TRANSACTIONS: "@transactions",
  BANKS: "@banks",
  PENDING_TRANSFERS: "@pending_transfers",
  SETTINGS: "@settings",
  PROCESSED_SMS: "@processed_sms",
};

// الإعدادات الافتراضية
const DEFAULT_SETTINGS: AppSettings = {
  smsProcessingEnabled: true,
  notificationsEnabled: true,
  autoBackupEnabled: false,
  language: "ar",
  theme: "auto",
};

/**
 * توليد معرف فريد
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * حفظ البيانات في التخزين المحلي
 */
async function saveData<T>(key: string, data: T): Promise<void> {
  try {
    const jsonData = JSON.stringify(data);
    await AsyncStorage.setItem(key, jsonData);
  } catch (error) {
    console.error(`Error saving data to ${key}:`, error);
    throw error;
  }
}

/**
 * قراءة البيانات من التخزين المحلي
 */
async function loadData<T>(key: string, defaultValue: T): Promise<T> {
  try {
    const jsonData = await AsyncStorage.getItem(key);
    if (jsonData === null) {
      return defaultValue;
    }
    return JSON.parse(jsonData);
  } catch (error) {
    console.error(`Error loading data from ${key}:`, error);
    return defaultValue;
  }
}

// ==================== إدارة العملاء ====================

/**
 * الحصول على جميع العملاء
 */
export async function getAllCustomers(): Promise<Customer[]> {
  const customers = await loadData<Customer[]>(STORAGE_KEYS.CUSTOMERS, []);
  // تحويل التواريخ من strings إلى Date objects
  return customers.map((c) => ({
    ...c,
    createdAt: new Date(c.createdAt),
    updatedAt: new Date(c.updatedAt),
  }));
}

/**
 * الحصول على عميل بواسطة المعرف
 */
export async function getCustomerById(id: string): Promise<Customer | null> {
  const customers = await getAllCustomers();
  return customers.find((c) => c.id === id) || null;
}

/**
 * إضافة عميل جديد
 */
export async function addCustomer(input: CustomerInput): Promise<Customer> {
  const customers = await getAllCustomers();
  const newCustomer: Customer = {
    id: generateId(),
    name: input.name,
    phone: input.phone,
    balance: input.initialBalance || 0,
    notes: input.notes,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  customers.push(newCustomer);
  await saveData(STORAGE_KEYS.CUSTOMERS, customers);
  return newCustomer;
}

/**
 * تحديث عميل
 */
export async function updateCustomer(
  id: string,
  updates: Partial<CustomerInput>
): Promise<Customer | null> {
  const customers = await getAllCustomers();
  const index = customers.findIndex((c) => c.id === id);
  if (index === -1) return null;

  customers[index] = {
    ...customers[index],
    ...updates,
    updatedAt: new Date(),
  };
  await saveData(STORAGE_KEYS.CUSTOMERS, customers);
  return customers[index];
}

/**
 * حذف عميل
 */
export async function deleteCustomer(id: string): Promise<boolean> {
  const customers = await getAllCustomers();
  const filtered = customers.filter((c) => c.id !== id);
  if (filtered.length === customers.length) return false;

  await saveData(STORAGE_KEYS.CUSTOMERS, filtered);
  // حذف جميع العمليات المرتبطة بالعميل
  const transactions = await getAllTransactions();
  const filteredTransactions = transactions.filter((t) => t.customerId !== id);
  await saveData(STORAGE_KEYS.TRANSACTIONS, filteredTransactions);
  return true;
}

/**
 * تحديث رصيد عميل
 */
export async function updateCustomerBalance(
  id: string,
  amount: number,
  type: TransactionType
): Promise<Customer | null> {
  const customers = await getAllCustomers();
  const index = customers.findIndex((c) => c.id === id);
  if (index === -1) return null;

  // حساب الرصيد الجديد
  if (type === TransactionType.WITHDRAWAL) {
    customers[index].balance += amount; // زيادة الدين
  } else if (type === TransactionType.TRANSFER) {
    customers[index].balance -= amount; // تقليل الدين
  }

  customers[index].updatedAt = new Date();
  await saveData(STORAGE_KEYS.CUSTOMERS, customers);
  return customers[index];
}

// ==================== إدارة العمليات المالية ====================

/**
 * الحصول على جميع العمليات
 */
export async function getAllTransactions(): Promise<Transaction[]> {
  const transactions = await loadData<Transaction[]>(
    STORAGE_KEYS.TRANSACTIONS,
    []
  );
  return transactions.map((t) => ({
    ...t,
    createdAt: new Date(t.createdAt),
  }));
}

/**
 * الحصول على عمليات عميل معين
 */
export async function getCustomerTransactions(
  customerId: string
): Promise<Transaction[]> {
  const transactions = await getAllTransactions();
  return transactions
    .filter((t) => t.customerId === customerId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * إضافة عملية مالية جديدة
 */
export async function addTransaction(
  input: TransactionInput
): Promise<Transaction> {
  const transactions = await getAllTransactions();
  const newTransaction: Transaction = {
    id: generateId(),
    customerId: input.customerId,
    type: input.type,
    amount: input.amount,
    description: input.description,
    bankId: input.bankId,
    createdAt: new Date(),
  };
  transactions.push(newTransaction);
  await saveData(STORAGE_KEYS.TRANSACTIONS, transactions);

  // تحديث رصيد العميل
  await updateCustomerBalance(input.customerId, input.amount, input.type);

  return newTransaction;
}

/**
 * حذف عملية مالية
 */
export async function deleteTransaction(id: string): Promise<boolean> {
  const transactions = await getAllTransactions();
  const transaction = transactions.find((t) => t.id === id);
  if (!transaction) return false;

  const filtered = transactions.filter((t) => t.id !== id);
  await saveData(STORAGE_KEYS.TRANSACTIONS, filtered);

  // عكس تأثير العملية على الرصيد
  const reverseAmount = -transaction.amount;
  await updateCustomerBalance(
    transaction.customerId,
    reverseAmount,
    transaction.type
  );

  return true;
}

// ==================== إدارة البنوك ====================

/**
 * الحصول على جميع البنوك
 */
export async function getAllBanks(): Promise<Bank[]> {
  const banks = await loadData<Bank[]>(STORAGE_KEYS.BANKS, []);
  return banks.map((b) => ({
    ...b,
    createdAt: new Date(b.createdAt),
    updatedAt: new Date(b.updatedAt),
  }));
}

/**
 * الحصول على بنك بواسطة المعرف
 */
export async function getBankById(id: string): Promise<Bank | null> {
  const banks = await getAllBanks();
  return banks.find((b) => b.id === id) || null;
}

/**
 * إضافة بنك جديد
 */
export async function addBank(input: BankInput): Promise<Bank> {
  const banks = await getAllBanks();
  const newBank: Bank = {
    id: generateId(),
    name: input.name,
    senderNumber: input.senderNumber,
    keyword: input.keyword,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  banks.push(newBank);
  await saveData(STORAGE_KEYS.BANKS, banks);
  return newBank;
}

/**
 * تحديث بنك
 */
export async function updateBank(
  id: string,
  updates: Partial<BankInput & { isActive: boolean }>
): Promise<Bank | null> {
  const banks = await getAllBanks();
  const index = banks.findIndex((b) => b.id === id);
  if (index === -1) return null;

  banks[index] = {
    ...banks[index],
    ...updates,
    updatedAt: new Date(),
  };
  await saveData(STORAGE_KEYS.BANKS, banks);
  return banks[index];
}

/**
 * حذف بنك
 */
export async function deleteBank(id: string): Promise<boolean> {
  const banks = await getAllBanks();
  const filtered = banks.filter((b) => b.id !== id);
  if (filtered.length === banks.length) return false;

  await saveData(STORAGE_KEYS.BANKS, filtered);
  return true;
}

/**
 * البحث عن بنك بواسطة رقم المرسل
 */
export async function findBankBySender(sender: string): Promise<Bank | null> {
  const banks = await getAllBanks();
  return (
    banks.find((b) => b.isActive && b.senderNumber === sender) || null
  );
}

// ==================== إدارة الحوالات المعلقة ====================

/**
 * الحصول على جميع الحوالات المعلقة
 */
export async function getAllPendingTransfers(): Promise<PendingTransfer[]> {
  const transfers = await loadData<PendingTransfer[]>(
    STORAGE_KEYS.PENDING_TRANSFERS,
    []
  );
  return transfers.map((t) => ({
    ...t,
    createdAt: new Date(t.createdAt),
    processedAt: t.processedAt ? new Date(t.processedAt) : undefined,
  }));
}

/**
 * الحصول على الحوالات المعلقة فقط
 */
export async function getPendingTransfers(): Promise<PendingTransfer[]> {
  const transfers = await getAllPendingTransfers();
  return transfers
    .filter((t) => t.status === PendingTransferStatus.PENDING)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * إضافة حوالة معلقة جديدة
 */
export async function addPendingTransfer(
  input: PendingTransferInput
): Promise<PendingTransfer> {
  const transfers = await getAllPendingTransfers();
  const newTransfer: PendingTransfer = {
    id: generateId(),
    amount: input.amount,
    bankId: input.bankId,
    smsText: input.smsText,
    status: PendingTransferStatus.PENDING,
    createdAt: new Date(),
  };
  transfers.push(newTransfer);
  await saveData(STORAGE_KEYS.PENDING_TRANSFERS, transfers);
  return newTransfer;
}

/**
 * تأكيد حوالة معلقة
 */
export async function confirmPendingTransfer(
  id: string,
  customerId: string
): Promise<boolean> {
  const transfers = await getAllPendingTransfers();
  const index = transfers.findIndex((t) => t.id === id);
  if (index === -1) return false;

  const transfer = transfers[index];
  transfers[index] = {
    ...transfer,
    status: PendingTransferStatus.CONFIRMED,
    customerId,
    processedAt: new Date(),
  };
  await saveData(STORAGE_KEYS.PENDING_TRANSFERS, transfers);

  // إضافة عملية مالية للعميل
  await addTransaction({
    customerId,
    type: TransactionType.TRANSFER,
    amount: transfer.amount,
    bankId: transfer.bankId,
    description: "حوالة من رسالة SMS",
  });

  return true;
}

/**
 * رفض حوالة معلقة
 */
export async function rejectPendingTransfer(id: string): Promise<boolean> {
  const transfers = await getAllPendingTransfers();
  const index = transfers.findIndex((t) => t.id === id);
  if (index === -1) return false;

  transfers[index] = {
    ...transfers[index],
    status: PendingTransferStatus.REJECTED,
    processedAt: new Date(),
  };
  await saveData(STORAGE_KEYS.PENDING_TRANSFERS, transfers);
  return true;
}

// ==================== إدارة الإعدادات ====================

/**
 * الحصول على الإعدادات
 */
export async function getSettings(): Promise<AppSettings> {
  return await loadData<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
}

/**
 * تحديث الإعدادات
 */
export async function updateSettings(
  updates: Partial<AppSettings>
): Promise<AppSettings> {
  const settings = await getSettings();
  const newSettings = { ...settings, ...updates };
  await saveData(STORAGE_KEYS.SETTINGS, newSettings);
  return newSettings;
}

// ==================== إدارة رسائل SMS المعالجة ====================

/**
 * التحقق من معالجة رسالة SMS سابقاً
 */
export async function isSMSProcessed(smsId: string): Promise<boolean> {
  const processedIds = await loadData<string[]>(
    STORAGE_KEYS.PROCESSED_SMS,
    []
  );
  return processedIds.includes(smsId);
}

/**
 * تسجيل رسالة SMS كمعالجة
 */
export async function markSMSAsProcessed(smsId: string): Promise<void> {
  const processedIds = await loadData<string[]>(
    STORAGE_KEYS.PROCESSED_SMS,
    []
  );
  if (!processedIds.includes(smsId)) {
    processedIds.push(smsId);
    await saveData(STORAGE_KEYS.PROCESSED_SMS, processedIds);
  }
}

// ==================== النسخ الاحتياطي ====================

/**
 * تصدير جميع البيانات
 */
export async function exportAllData(): Promise<BackupData> {
  const [customers, transactions, banks, pendingTransfers, settings] =
    await Promise.all([
      getAllCustomers(),
      getAllTransactions(),
      getAllBanks(),
      getAllPendingTransfers(),
      getSettings(),
    ]);

  return {
    version: "1.0.0",
    exportDate: new Date(),
    customers,
    transactions,
    banks,
    pendingTransfers,
    settings,
  };
}

/**
 * استيراد جميع البيانات
 */
export async function importAllData(data: BackupData): Promise<void> {
  await Promise.all([
    saveData(STORAGE_KEYS.CUSTOMERS, data.customers),
    saveData(STORAGE_KEYS.TRANSACTIONS, data.transactions),
    saveData(STORAGE_KEYS.BANKS, data.banks),
    saveData(STORAGE_KEYS.PENDING_TRANSFERS, data.pendingTransfers),
    saveData(STORAGE_KEYS.SETTINGS, data.settings),
  ]);
}

/**
 * مسح جميع البيانات
 */
export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
}
