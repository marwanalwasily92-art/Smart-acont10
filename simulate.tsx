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
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { Bank } from "@/lib/app-types";
import { getAllBanks, addPendingTransfer } from "@/lib/storage";

export default function SimulateSMSScreen() {
  const colors = useColors();
  const router = useRouter();
  const [banks, setBanks] = useState<Bank[]>([]);
  const [selectedBankId, setSelectedBankId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [smsText, setSmsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // تحميل البنوك
  useEffect(() => {
    const loadBanks = async () => {
      try {
        const data = await getAllBanks();
        const activeBanks = data.filter((b) => b.isActive);
        setBanks(activeBanks);
        if (activeBanks.length > 0) {
          setSelectedBankId(activeBanks[0].id);
        }
      } catch (error) {
        console.error("Error loading banks:", error);
        Alert.alert("خطأ", "فشل تحميل بيانات البنوك");
      } finally {
        setLoading(false);
      }
    };

    loadBanks();
  }, []);

  // حفظ الحوالة المحاكاة
  const handleSave = async () => {
    // التحقق من البيانات
    if (!selectedBankId) {
      Alert.alert("خطأ", "يرجى اختيار البنك");
      return;
    }

    if (!amount.trim() || parseFloat(amount) <= 0) {
      Alert.alert("خطأ", "يرجى إدخال مبلغ صحيح");
      return;
    }

    if (!smsText.trim()) {
      Alert.alert("خطأ", "يرجى إدخال نص الرسالة");
      return;
    }

    try {
      setSaving(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      await addPendingTransfer({
        amount: parseFloat(amount),
        bankId: selectedBankId,
        smsText: smsText.trim(),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("نجح", "تم إضافة الحوالة المعلقة بنجاح", [
        {
          text: "موافق",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error saving pending transfer:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("خطأ", "فشل حفظ الحوالة");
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

  if (banks.length === 0) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 16 }}>
          <IconSymbol name="building.columns.fill" size={64} color={colors.muted} />
          <Text
            style={{
              fontSize: 18,
              color: colors.muted,
              marginTop: 16,
              textAlign: "center",
            }}
          >
            لا توجد بنوك نشطة
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: colors.muted,
              marginTop: 8,
              textAlign: "center",
            }}
          >
            يرجى إضافة بنك أولاً من الإعدادات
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
              محاكاة حوالة SMS
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: "#FFFFFF",
              }}
            >
              إضافة حوالة يدوياً للاختبار
            </Text>
          </View>

          {/* Form */}
          <View style={{ padding: 16 }}>
            {/* اختيار البنك */}
            <View style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                البنك *
              </Text>
              <View style={{ gap: 8 }}>
                {banks.map((bank) => (
                  <TouchableOpacity
                    key={bank.id}
                    onPress={() => setSelectedBankId(bank.id)}
                    style={{
                      backgroundColor: selectedBankId === bank.id ? colors.primary : colors.surface,
                      borderRadius: 12,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: selectedBankId === bank.id ? colors.primary : colors.border,
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "600",
                        color: selectedBankId === bank.id ? "#FFFFFF" : colors.foreground,
                      }}
                    >
                      {bank.name}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        color: selectedBankId === bank.id ? "#FFFFFF" : colors.muted,
                        marginTop: 4,
                      }}
                    >
                      {bank.senderNumber} • {bank.keyword}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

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

            {/* نص الرسالة */}
            <View style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                نص الرسالة *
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
                  minHeight: 120,
                }}
                placeholder="مثال: تم إيداع مبلغ 1000.00 ريال في حسابك"
                placeholderTextColor={colors.muted}
                value={smsText}
                onChangeText={setSmsText}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
            </View>

            {/* معلومات إضافية */}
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
              <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                <IconSymbol name="doc.text.fill" size={20} color={colors.warning} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: colors.foreground,
                      marginBottom: 8,
                    }}
                  >
                    ملاحظة
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: colors.muted,
                      lineHeight: 20,
                    }}
                  >
                    هذه الميزة للاختبار فقط. في التطبيق الفعلي، سيتم قراءة رسائل SMS تلقائياً من النظام.
                    {"\n\n"}
                    بعد إضافة الحوالة، ستظهر في قائمة "الحوالات المعلقة" ويمكنك ربطها بالعميل المناسب.
                  </Text>
                </View>
              </View>
            </View>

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
                  {saving ? "جاري الحفظ..." : "إضافة"}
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
