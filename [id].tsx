import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { Customer, Transaction, TransactionType } from "@/lib/app-types";
import { getCustomerById, getCustomerTransactions, getBankById } from "@/lib/storage";

export default function CustomerDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  // تحميل بيانات العميل
  const loadCustomerData = useCallback(async () => {
    if (!id) return;

    try {
      const customerData = await getCustomerById(id);
      const transactionsData = await getCustomerTransactions(id);

      setCustomer(customerData);
      setTransactions(transactionsData);
    } catch (error) {
      console.error("Error loading customer data:", error);
      Alert.alert("خطأ", "فشل تحميل بيانات العميل");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCustomerData();
  }, [loadCustomerData]);

  // إرسال إشعار رصيد
  const sendBalanceNotification = async () => {
    if (!customer) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // حساب الإحصائيات
    const todayTransactions = transactions.filter(
      (t) => new Date(t.createdAt).toDateString() === new Date().toDateString()
    );
    const todayWithdrawals = todayTransactions
      .filter((t) => t.type === TransactionType.WITHDRAWAL)
      .reduce((sum, t) => sum + t.amount, 0);
    const todayTransfers = todayTransactions
      .filter((t) => t.type === TransactionType.TRANSFER)
      .reduce((sum, t) => sum + t.amount, 0);

    // تجهيز الرسالة
    const message = `
مرحباً ${customer.name}،

ملخص حسابك:
- مسحوبات اليوم: ${todayWithdrawals.toFixed(2)} ر.س
- حوالات اليوم: ${todayTransfers.toFixed(2)} ر.س
- الرصيد المتبقي: ${Math.abs(customer.balance).toFixed(2)} ر.س ${customer.balance > 0 ? "(دين)" : "(رصيد)"}

شكراً لتعاملكم معنا.
    `.trim();

    // فتح تطبيق الرسائل
    const url = `sms:${customer.phone}?body=${encodeURIComponent(message)}`;
    const canOpen = await Linking.canOpenURL(url);

    if (canOpen) {
      await Linking.openURL(url);
    } else {
      Alert.alert("خطأ", "لا يمكن فتح تطبيق الرسائل");
    }
  };

  // الاتصال بالعميل
  const callCustomer = async () => {
    if (!customer) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const url = `tel:${customer.phone}`;
    const canOpen = await Linking.canOpenURL(url);

    if (canOpen) {
      await Linking.openURL(url);
    } else {
      Alert.alert("خطأ", "لا يمكن إجراء المكالمة");
    }
  };

  // إضافة مسحوبات
  const addWithdrawal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/transaction/new?customerId=${id}&type=withdrawal` as any);
  };

  // عرض عنصر العملية
  const renderTransactionItem = (transaction: Transaction) => {
    const isWithdrawal = transaction.type === TransactionType.WITHDRAWAL;
    const iconName = isWithdrawal ? "arrow.up.circle.fill" : "arrow.down.circle.fill";
    const iconColor = isWithdrawal ? colors.error : colors.success;
    const sign = isWithdrawal ? "+" : "-";

    return (
      <View
        key={transaction.id}
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
          <IconSymbol name={iconName} size={24} color={iconColor} />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                color: colors.foreground,
              }}
            >
              {isWithdrawal ? "مسحوبات" : "حوالة"}
            </Text>
            {transaction.description && (
              <Text
                style={{
                  fontSize: 14,
                  color: colors.muted,
                  marginTop: 2,
                }}
              >
                {transaction.description}
              </Text>
            )}
            <Text
              style={{
                fontSize: 12,
                color: colors.muted,
                marginTop: 2,
              }}
            >
              {new Date(transaction.createdAt).toLocaleString("ar-SA")}
            </Text>
          </View>
        </View>
        <Text
          style={{
            fontSize: 18,
            fontWeight: "700",
            color: iconColor,
          }}
        >
          {sign}{transaction.amount.toFixed(2)} ر.س
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (!customer) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 16 }}>
          <IconSymbol name="person.fill" size={64} color={colors.muted} />
          <Text
            style={{
              fontSize: 18,
              color: colors.muted,
              marginTop: 16,
              textAlign: "center",
            }}
          >
            لم يتم العثور على العميل
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              marginTop: 24,
              backgroundColor: colors.primary,
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 8,
            }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}>
              العودة
            </Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const isDebt = customer.balance > 0;
  const balanceColor = isDebt ? colors.error : colors.success;

  return (
    <ScreenContainer>
      <ScrollView style={{ flex: 1 }}>
        {/* Header */}
        <View
          style={{
            backgroundColor: colors.primary,
            padding: 24,
            paddingTop: 60,
          }}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              position: "absolute",
              top: 60,
              right: 16,
            }}
          >
            <IconSymbol name="arrow.right" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <Text
            style={{
              fontSize: 28,
              fontWeight: "bold",
              color: "#FFFFFF",
              marginBottom: 8,
            }}
          >
            {customer.name}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <IconSymbol name="phone.fill" size={16} color="#FFFFFF" />
            <Text
              style={{
                fontSize: 16,
                color: "#FFFFFF",
                marginLeft: 8,
              }}
            >
              {customer.phone}
            </Text>
          </View>
        </View>

        {/* Balance Card */}
        <View
          style={{
            backgroundColor: colors.surface,
            margin: 16,
            padding: 20,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text
            style={{
              fontSize: 14,
              color: colors.muted,
              marginBottom: 8,
            }}
          >
            الرصيد الحالي
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <IconSymbol
              name={isDebt ? "arrow.up.circle.fill" : "arrow.down.circle.fill"}
              size={32}
              color={balanceColor}
            />
            <Text
              style={{
                fontSize: 36,
                fontWeight: "bold",
                color: balanceColor,
                marginLeft: 12,
              }}
            >
              {Math.abs(customer.balance).toFixed(2)} ر.س
            </Text>
          </View>
          <Text
            style={{
              fontSize: 14,
              color: colors.muted,
              marginTop: 8,
            }}
          >
            {isDebt ? "دين على العميل" : "رصيد للعميل"}
          </Text>
        </View>

        {/* Action Buttons */}
        <View
          style={{
            flexDirection: "row",
            paddingHorizontal: 16,
            marginBottom: 16,
            gap: 12,
          }}
        >
          <TouchableOpacity
            onPress={addWithdrawal}
            style={{
              flex: 1,
              backgroundColor: colors.primary,
              paddingVertical: 14,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
            }}
            activeOpacity={0.8}
          >
            <IconSymbol name="plus.circle.fill" size={20} color="#FFFFFF" />
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 16,
                fontWeight: "600",
                marginLeft: 8,
              }}
            >
              إضافة مسحوبات
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={sendBalanceNotification}
            style={{
              backgroundColor: colors.success,
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderRadius: 12,
              justifyContent: "center",
              alignItems: "center",
            }}
            activeOpacity={0.8}
          >
            <IconSymbol name="envelope.fill" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={callCustomer}
            style={{
              backgroundColor: colors.success,
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderRadius: 12,
              justifyContent: "center",
              alignItems: "center",
            }}
            activeOpacity={0.8}
          >
            <IconSymbol name="phone.fill" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Transactions */}
        <View style={{ paddingHorizontal: 16, paddingBottom: 24 }}>
          <Text
            style={{
              fontSize: 20,
              fontWeight: "bold",
              color: colors.foreground,
              marginBottom: 16,
            }}
          >
            سجل العمليات ({transactions.length})
          </Text>

          {transactions.length === 0 ? (
            <View
              style={{
                backgroundColor: colors.surface,
                padding: 32,
                borderRadius: 12,
                alignItems: "center",
              }}
            >
              <IconSymbol name="doc.text.fill" size={48} color={colors.muted} />
              <Text
                style={{
                  fontSize: 16,
                  color: colors.muted,
                  marginTop: 12,
                  textAlign: "center",
                }}
              >
                لا توجد عمليات بعد
              </Text>
            </View>
          ) : (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              {transactions.map(renderTransactionItem)}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
