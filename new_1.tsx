import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { Customer, TransactionType } from "@/lib/app-types";
import { getCustomerById, addTransaction } from "@/lib/storage";

export default function NewTransactionScreen() {
  const colors = useColors();
  const router = useRouter();
  const { customerId, type } = useLocalSearchParams<{ customerId: string; type: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const isWithdrawal = type === "withdrawal";

  // تحميل بيانات العميل
  useEffect(() => {
    const loadCustomer = async () => {
      if (!customerId) return;

      try {
        const data = await getCustomerById(customerId);
        setCustomer(data);
      } catch (error) {
        console.error("Error loading customer:", error);
        Alert.alert("خطأ", "فشل تحميل بيانات العميل");
      } finally {
        setLoading(false);
      }
    };

    loadCustomer();
  }, [customerId]);

  // حفظ العملية
  const handleSave = async () => {
    if (!customer) return;

    // التحقق من البيانات
    if (!amount.trim() || parseFloat(amount) <= 0) {
      Alert.alert("خطأ", "يرجى إدخال مبلغ صحيح");
      return;
    }

    try {
      setSaving(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      await addTransaction({
        customerId: customer.id,
        type: isWithdrawal ? TransactionType.WITHDRAWAL : TransactionType.TRANSFER,
        amount: parseFloat(amount),
        description: description.trim() || undefined,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("نجح", "تم إضافة العملية بنجاح", [
        {
          text: "موافق",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error saving transaction:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("خطأ", "فشل حفظ العملية");
    } finally {
      setSaving(false);
    }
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

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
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
              إضافة {isWithdrawal ? "مسحوبات" : "حوالة"}
            </Text>
            <Text
              style={{
                fontSize: 16,
                color: "#FFFFFF",
              }}
            >
              {customer.name}
            </Text>
          </View>

          {/* Customer Info Card */}
          <View
            style={{
              backgroundColor: colors.surface,
              margin: 16,
              padding: 16,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View>
                <Text
                  style={{
                    fontSize: 14,
                    color: colors.muted,
                    marginBottom: 4,
                  }}
                >
                  الرصيد الحالي
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: customer.balance > 0 ? colors.error : colors.success,
                  }}
                >
                  {Math.abs(customer.balance).toFixed(2)} ر.س
                </Text>
              </View>
              <IconSymbol
                name={customer.balance > 0 ? "arrow.up.circle.fill" : "arrow.down.circle.fill"}
                size={40}
                color={customer.balance > 0 ? colors.error : colors.success}
              />
            </View>
          </View>

          {/* Form */}
          <View style={{ padding: 16 }}>
            {/* المبلغ */}
            <View style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                المبلغ *
              </Text>
              <TextInput
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 14,
                  fontSize: 24,
                  fontWeight: "bold",
                  color: colors.foreground,
                  borderWidth: 1,
                  borderColor: colors.border,
                  textAlign: "right",
                }}
                placeholder="0.00"
                placeholderTextColor={colors.muted}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
              />
            </View>

            {/* الوصف */}
            <View style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                الوصف (اختياري)
              </Text>
              <TextInput
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 14,
                  fontSize: 16,
                  color: colors.foreground,
                  borderWidth: 1,
                  borderColor: colors.border,
                  textAlign: "right",
                  minHeight: 100,
                }}
                placeholder="أضف وصف للعملية"
                placeholderTextColor={colors.muted}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            {/* معاينة الرصيد الجديد */}
            {amount && parseFloat(amount) > 0 && (
              <View
                style={{
                  backgroundColor: colors.surface,
                  padding: 16,
                  borderRadius: 12,
                  marginBottom: 20,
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
                  الرصيد بعد العملية
                </Text>
                <Text
                  style={{
                    fontSize: 28,
                    fontWeight: "bold",
                    color: isWithdrawal
                      ? colors.error
                      : customer.balance - parseFloat(amount) > 0
                      ? colors.error
                      : colors.success,
                  }}
                >
                  {Math.abs(
                    isWithdrawal
                      ? customer.balance + parseFloat(amount)
                      : customer.balance - parseFloat(amount)
                  ).toFixed(2)}{" "}
                  ر.س
                </Text>
              </View>
            )}

            {/* أزرار الحفظ والإلغاء */}
            <View style={{ flexDirection: "row", gap: 12, marginTop: 24 }}>
              <TouchableOpacity
                onPress={handleSave}
                disabled={saving}
                style={{
                  flex: 1,
                  backgroundColor: colors.primary,
                  paddingVertical: 16,
                  borderRadius: 12,
                  alignItems: "center",
                  opacity: saving ? 0.6 : 1,
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontSize: 18,
                    fontWeight: "600",
                  }}
                >
                  {saving ? "جاري الحفظ..." : "حفظ"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.back()}
                disabled={saving}
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  paddingVertical: 16,
                  borderRadius: 12,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={{
                    color: colors.foreground,
                    fontSize: 18,
                    fontWeight: "600",
                  }}
                >
                  إلغاء
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
