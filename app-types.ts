/**
 * أنواع البيانات الخاصة بالتطبيق
 */

/**
 * نوع العميل
 */
export interface Customer {
  id: string;
  name: string;
  phone: string;
  balance: number; // الرصيد الحالي (موجب = دين على العميل، سالب = دين للعميل)
  createdAt: Date;
  updatedAt: Date;
  notes?: string;
}

/**
 * نوع إدخال عميل جديد
 */
export interface CustomerInput {
  name: string;
  phone: string;
  initialBalance?: number;
  notes?: string;
}

/**
 * نوع العملية المالية
 */
export interface Transaction {
  id: string;
  customerId: string;
  type: TransactionType;
  amount: number;
  description?: string;
  bankId?: string; // معرف البنك (للحوالات فقط)
  createdAt: Date;
}

/**
 * نوع العملية المالية
 */
export enum TransactionType {
  WITHDRAWAL = "withdrawal", // مسحوبات (زيادة الدين)
  TRANSFER = "transfer", // حوالة (تقليل الدين)
}

/**
 * نوع إدخال عملية مالية جديدة
 */
export interface TransactionInput {
  customerId: string;
  type: TransactionType;
  amount: number;
  description?: string;
  bankId?: string;
}

/**
 * نوع البنك
 */
export interface Bank {
  id: string;
  name: string;
  senderNumber: string; // رقم هاتف المرسل
  keyword: string; // الكلمة المفتاحية للتعرف على الرسائل
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * نوع إدخال بنك جديد
 */
export interface BankInput {
  name: string;
  senderNumber: string;
  keyword: string;
}

/**
 * نوع الحوالة المعلقة
 */
export interface PendingTransfer {
  id: string;
  amount: number;
  bankId: string;
  smsText: string; // نص الرسالة الأصلي
  status: PendingTransferStatus;
  createdAt: Date;
  processedAt?: Date;
  customerId?: string; // معرف العميل بعد الربط
}

/**
 * حالة الحوالة المعلقة
 */
export enum PendingTransferStatus {
  PENDING = "pending", // معلقة
  CONFIRMED = "confirmed", // مؤكدة
  REJECTED = "rejected", // مرفوضة
}

/**
 * نوع إدخال حوالة معلقة جديدة
 */
export interface PendingTransferInput {
  amount: number;
  bankId: string;
  smsText: string;
}

/**
 * نوع رسالة SMS
 */
export interface SMSMessage {
  id: string;
  sender: string;
  body: string;
  timestamp: Date;
  processed: boolean;
}

/**
 * نوع الإحصائيات
 */
export interface Statistics {
  totalCustomers: number;
  totalDebt: number; // إجمالي الديون
  totalTransfers: number; // إجمالي الحوالات
  totalWithdrawals: number; // إجمالي المسحوبات
  todayTransfers: number;
  todayWithdrawals: number;
  weekTransfers: number;
  weekWithdrawals: number;
  monthTransfers: number;
  monthWithdrawals: number;
}

/**
 * نوع تقرير العميل
 */
export interface CustomerReport {
  customer: Customer;
  totalTransactions: number;
  totalTransfers: number;
  totalWithdrawals: number;
  lastTransaction?: Transaction;
}

/**
 * نوع الفلتر
 */
export interface CustomerFilter {
  searchQuery?: string;
  minDebt?: number;
  maxDebt?: number;
  hasRecentTransfer?: boolean;
  sortBy?: "name" | "balance" | "updatedAt";
  sortOrder?: "asc" | "desc";
}

/**
 * نوع إعدادات التطبيق
 */
export interface AppSettings {
  smsProcessingEnabled: boolean;
  notificationsEnabled: boolean;
  autoBackupEnabled: boolean;
  language: "ar" | "en";
  theme: "light" | "dark" | "auto";
}

/**
 * نوع بيانات النسخ الاحتياطي
 */
export interface BackupData {
  version: string;
  exportDate: Date;
  customers: Customer[];
  transactions: Transaction[];
  banks: Bank[];
  pendingTransfers: PendingTransfer[];
  settings: AppSettings;
}
