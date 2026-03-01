/**
 * شاشة إعدادات معالجة SMS التلقائية
 * تفعيل/تعطيل المعالجة التلقائية للحوالات والإيداعات
 */

import { ScrollView, Text, View, Pressable, Switch, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { useNativeSMS } from "@/hooks/use-native-sms";
import { useColors } from "@/hooks/use-colors";
import * as Haptics from "expo-haptics";

export default function AutoProcessingScreen() {
  const router = useRouter();
  const colors = useColors();
  const {
    isEnabled,
    isServiceRunning,
    hasPermissions,
    error,
    lastProcessedSMS,
    requestPermissions,
    startProcessing,
    stopProcessing,
  } = useNativeSMS();

  const [isLoading, setIsLoading] = useState(false);

  /**
   * معالج تفعيل/تعطيل المعالجة التلقائية
   */
  const handleToggle = async (value: boolean) => {
    try {
      setIsLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (value) {
        // تفعيل المعالجة
        const success = await startProcessing();
        if (success) {
          Alert.alert(
            "تم التفعيل",
            "تم تفعيل معالجة SMS التلقائية بنجاح. سيتم معالجة الحوالات والإيداعات تلقائياً."
          );
        } else {
          Alert.alert(
            "خطأ",
            error || "فشل تفعيل معالجة SMS التلقائية"
          );
        }
      } else {
        // تعطيل المعالجة
        const success = await stopProcessing();
        if (success) {
          Alert.alert(
            "تم التعطيل",
            "تم تعطيل معالجة SMS التلقائية."
          );
        } else {
          Alert.alert(
            "خطأ",
            error || "فشل تعطيل معالجة SMS التلقائية"
          );
        }
      }
    } catch (err) {
      Alert.alert("خطأ", "حدث خطأ غير متوقع");
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * معالج طلب الأذونات
   */
  const handleRequestPermissions = async () => {
    try {
      setIsLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const granted = await requestPermissions();
      if (granted) {
        Alert.alert(
          "تم منح الأذونات",
          "تم منح أذونات قراءة رسائل SMS بنجاح"
        );
      } else {
        Alert.alert(
          "لم يتم منح الأذونات",
          "يجب منح أذونات قراءة رسائل SMS لتفعيل المعالجة التلقائية"
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="p-4">
        {/* رأس الشاشة */}
        <View className="mb-6">
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [
              { opacity: pressed ? 0.7 : 1 },
            ]}
            className="mb-4"
          >
            <Text className="text-lg text-primary">← رجوع</Text>
          </Pressable>
          <Text className="text-3xl font-bold text-foreground mb-2">
            معالجة SMS التلقائية
          </Text>
          <Text className="text-base text-muted">
            تفعيل المعالجة التلقائية للحوالات والإيداعات
          </Text>
        </View>

        {/* رسالة الخطأ */}
        {error && (
          <View className="bg-error/10 border border-error rounded-lg p-4 mb-6">
            <Text className="text-error font-semibold">⚠️ خطأ</Text>
            <Text className="text-error text-sm mt-1">{error}</Text>
          </View>
        )}

        {/* حالة الخدمة */}
        <View className="bg-surface rounded-lg p-4 mb-6 border border-border">
          <Text className="text-lg font-semibold text-foreground mb-4">
            حالة الخدمة
          </Text>

          {/* حالة التفعيل */}
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-1">
              <Text className="text-base font-medium text-foreground">
                المعالجة التلقائية
              </Text>
              <Text className="text-sm text-muted mt-1">
                {isEnabled ? "مفعلة" : "معطلة"}
              </Text>
            </View>
            <Switch
              value={isEnabled}
              onValueChange={handleToggle}
              disabled={isLoading || !hasPermissions}
              trackColor={{ false: "#ccc", true: colors.primary }}
            />
          </View>

          {/* حالة الخدمة */}
          <View className="flex-row items-center justify-between mb-4 pt-4 border-t border-border">
            <View className="flex-1">
              <Text className="text-base font-medium text-foreground">
                حالة الخدمة
              </Text>
              <Text className="text-sm text-muted mt-1">
                {isServiceRunning ? "تعمل في الخلفية" : "متوقفة"}
              </Text>
            </View>
            <View
              className={`w-3 h-3 rounded-full ${
                isServiceRunning ? "bg-success" : "bg-muted"
              }`}
            />
          </View>

          {/* حالة الأذونات */}
          <View className="flex-row items-center justify-between pt-4 border-t border-border">
            <View className="flex-1">
              <Text className="text-base font-medium text-foreground">
                أذونات قراءة SMS
              </Text>
              <Text className="text-sm text-muted mt-1">
                {hasPermissions ? "تم منحها" : "لم يتم منحها"}
              </Text>
            </View>
            <View
              className={`w-3 h-3 rounded-full ${
                hasPermissions ? "bg-success" : "bg-warning"
              }`}
            />
          </View>
        </View>

        {/* زر طلب الأذونات */}
        {!hasPermissions && (
          <Pressable
            onPress={handleRequestPermissions}
            disabled={isLoading}
            style={({ pressed }) => [
              {
                opacity: pressed ? 0.8 : 1,
                backgroundColor: colors.primary,
              },
            ]}
            className="rounded-lg p-4 mb-6"
          >
            <Text className="text-white font-semibold text-center">
              منح أذونات قراءة SMS
            </Text>
          </Pressable>
        )}

        {/* معلومات آخر رسالة معالجة */}
        {lastProcessedSMS && (
          <View className="bg-success/10 border border-success rounded-lg p-4 mb-6">
            <Text className="text-lg font-semibold text-success mb-3">
              ✓ تم معالجة رسالة جديدة
            </Text>
            <View className="space-y-2">
              <View className="flex-row justify-between">
                <Text className="text-foreground font-medium">المبلغ:</Text>
                <Text className="text-foreground font-bold">
                  {lastProcessedSMS.amount} ريال
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-foreground font-medium">البنك:</Text>
                <Text className="text-foreground">
                  {lastProcessedSMS.bankName}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-foreground font-medium">الوقت:</Text>
                <Text className="text-foreground">
                  {new Date(lastProcessedSMS.timestamp).toLocaleString("ar-SA")}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* شرح المميزات */}
        <View className="bg-surface rounded-lg p-4 mb-6 border border-border">
          <Text className="text-lg font-semibold text-foreground mb-4">
            ℹ️ كيفية العمل
          </Text>
          <View className="space-y-3">
            <View className="flex-row">
              <Text className="text-primary font-bold mr-3">1.</Text>
              <Text className="text-foreground flex-1">
                عند تفعيل المعالجة التلقائية، سيتم استقبال جميع رسائل SMS من البنوك
              </Text>
            </View>
            <View className="flex-row">
              <Text className="text-primary font-bold mr-3">2.</Text>
              <Text className="text-foreground flex-1">
                سيتم استخراج المبلغ تلقائياً من نص الرسالة
              </Text>
            </View>
            <View className="flex-row">
              <Text className="text-primary font-bold mr-3">3.</Text>
              <Text className="text-foreground flex-1">
                سيتم التعرف على البنك من رقم المرسل أو الكلمة المفتاحية
              </Text>
            </View>
            <View className="flex-row">
              <Text className="text-primary font-bold mr-3">4.</Text>
              <Text className="text-foreground flex-1">
                سيتم إنشاء حوالة معلقة تنتظر تأكيدك لربطها بالعميل
              </Text>
            </View>
            <View className="flex-row">
              <Text className="text-primary font-bold mr-3">5.</Text>
              <Text className="text-foreground flex-1">
                بعد تأكيدك، سيتم تحديث رصيد العميل فوراً
              </Text>
            </View>
          </View>
        </View>

        {/* ملاحظات مهمة */}
        <View className="bg-warning/10 border border-warning rounded-lg p-4">
          <Text className="text-lg font-semibold text-warning mb-3">
            ⚠️ ملاحظات مهمة
          </Text>
          <View className="space-y-2">
            <Text className="text-foreground">
              • تأكد من تسجيل جميع البنوك التي تتوقع استقبال رسائل منها
            </Text>
            <Text className="text-foreground">
              • تحقق من أن أرقام المرسلين والكلمات المفتاحية صحيحة
            </Text>
            <Text className="text-foreground">
              • المعالجة التلقائية تعمل بدون إنترنت تماماً
            </Text>
            <Text className="text-foreground">
              • الخدمة تعمل حتى لو كان التطبيق مغلقاً
            </Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
