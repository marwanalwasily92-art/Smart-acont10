import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { addBank } from "@/lib/storage";

export default function NewBankScreen() {
  const colors = useColors();
  const router = useRouter();
  const [name, setName] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [keyword, setKeyword] = useState("");
  const [saving, setSaving] = useState(false);

  // حفظ البنك
  const handleSave = async () => {
    // التحقق من البيانات
    if (!name.trim()) {
      Alert.alert("خطأ", "يرجى إدخال اسم البنك");
      return;
    }

    if (!senderNumber.trim()) {
      Alert.alert("خطأ", "يرجى إدخال رقم المرسل");
      return;
    }

    if (!keyword.trim()) {
      Alert.alert("خطأ", "يرجى إدخال الكلمة المفتاحية");
      return;
    }

    try {
      setSaving(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      await addBank({
        name: name.trim(),
        senderNumber: senderNumber.trim(),
        keyword: keyword.trim(),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("نجح", "تم إضافة البنك بنجاح", [
        {
          text: "موافق",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error saving bank:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("خطأ", "فشل حفظ البنك");
    } finally {
      setSaving(false);
    }
  };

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
              }}
            >
              إضافة بنك جديد
            </Text>
          </View>

          {/* Form */}
          <View style={{ padding: 16 }}>
            {/* اسم البنك */}
            <View style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                اسم البنك *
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
                }}
                placeholder="مثال: البنك الأهلي"
                placeholderTextColor={colors.muted}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* رقم المرسل */}
            <View style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                رقم المرسل *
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
                }}
                placeholder="مثال: AlAhli أو 1234"
                placeholderTextColor={colors.muted}
                value={senderNumber}
                onChangeText={setSenderNumber}
              />
              <Text
                style={{
                  fontSize: 12,
                  color: colors.muted,
                  marginTop: 4,
                }}
              >
                رقم أو اسم المرسل الذي يظهر في رسائل SMS
              </Text>
            </View>

            {/* الكلمة المفتاحية */}
            <View style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                الكلمة المفتاحية *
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
                }}
                placeholder="مثال: إيداع، حوالة واردة"
                placeholderTextColor={colors.muted}
                value={keyword}
                onChangeText={setKeyword}
              />
              <Text
                style={{
                  fontSize: 12,
                  color: colors.muted,
                  marginTop: 4,
                }}
              >
                الكلمة التي تستخدم للتعرف على رسائل الحوالات
              </Text>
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
                <IconSymbol name="doc.text.fill" size={20} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: colors.foreground,
                      marginBottom: 8,
                    }}
                  >
                    كيفية معرفة رقم المرسل والكلمة المفتاحية؟
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: colors.muted,
                      lineHeight: 20,
                    }}
                  >
                    1. افتح رسالة حوالة سابقة من البنك{"\n"}
                    2. انظر إلى اسم أو رقم المرسل في الأعلى{"\n"}
                    3. ابحث عن الكلمة التي تدل على الحوالة (إيداع، حوالة، تحويل، إلخ){"\n"}
                    4. أدخل هذه المعلومات في النموذج أعلاه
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
