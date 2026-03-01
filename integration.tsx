import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  Switch,
} from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";

interface SMSIntegration {
  id: string;
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
  setupUrl?: string;
  instructions: string;
  color: string;
}

export default function SMSIntegrationScreen() {
  const colors = useColors();
  const router = useRouter();

  const [integrations, setIntegrations] = useState<SMSIntegration[]>([
    {
      id: "native-module",
      name: "Native Module (Android)",
      description: "قراءة رسائل SMS تلقائياً من النظام في الخلفية",
      icon: "phone.fill",
      enabled: false,
      instructions: `هذا الخيار يتطلب تطوير Native Module مخصص لـ Android:

1. يقرأ رسائل SMS تلقائياً من النظام
2. يعالج الرسائل في الخلفية حتى لو كان التطبيق مغلقاً
3. يحدث الأرصدة تلقائياً عند استلام حوالة
4. يرسل إشعارات فورية للمستخدم

متطلبات التطوير:
- مطور Android متخصص
- أذونات READ_SMS و RECEIVE_SMS
- Broadcast Receiver لاستقبال الرسائل
- Background Service للمعالجة المستمرة

ملاحظة: هذا الخيار يؤثر على استهلاك البطارية`,
      color: "#0066CC",
    },
    {
      id: "helper-app",
      name: "تطبيق Helper (SMS Gateway)",
      description: "تطبيق منفصل يقرأ SMS ويرسل البيانات للتطبيق الرئيسي",
      icon: "app.badge.fill",
      enabled: false,
      instructions: `تطبيق مساعد يعمل كـ SMS Gateway:

1. يعمل كتطبيق منفصل على الهاتف
2. يقرأ رسائل SMS ويرسلها إلى التطبيق الرئيسي
3. يدعم المزامنة عبر Bluetooth أو شبكة محلية
4. لا يتطلب اتصال إنترنت

المميزات:
- سهل التطوير والصيانة
- لا يؤثر على أداء التطبيق الرئيسي
- يمكن تشغيله على جهاز منفصل

متطلبات:
- تطوير تطبيق Android منفصل
- نظام اتصال بين التطبيقين (Intent أو Socket)`,
      color: "#FF6B35",
    },
    {
      id: "zapier",
      name: "Zapier / Make.com",
      description: "أتمتة متقدمة لربط SMS مع خدمات خارجية",
      icon: "bolt.fill",
      enabled: false,
      setupUrl: "https://zapier.com",
      instructions: `استخدام Zapier أو Make.com للأتمتة المتقدمة:

1. اربط تطبيقك مع خدمة SMS (Twilio, AWS SNS, إلخ)
2. أنشئ Zap يقرأ الرسائل الواردة
3. استخدم Webhook لإرسال البيانات إلى التطبيق
4. أتمتة العمليات المعقدة

خطوات الإعداد:
1. انتقل إلى zapier.com أو make.com
2. أنشئ حساب جديد
3. اختر SMS Provider (Twilio, Vonage, إلخ)
4. أنشئ Zap جديد
5. استخدم Webhook لإرسال البيانات إلى:
   https://your-app-url/api/sms/webhook
6. اختبر الاتصال

المميزات:
- لا يتطلب تطوير كود معقد
- يدعم تكاملات متعددة
- سهل التعديل والصيانة`,
      color: "#FF6B35",
    },
    {
      id: "ifttt",
      name: "IFTTT",
      description: "أتمتة بسيطة وسهلة للعمليات الأساسية",
      icon: "link.circle.fill",
      enabled: false,
      setupUrl: "https://ifttt.com",
      instructions: `استخدام IFTTT للأتمتة البسيطة:

1. اربط حسابك مع خدمة SMS
2. أنشئ Applet بسيط
3. استخدم Webhooks لإرسال البيانات

خطوات الإعداد:
1. انتقل إلى ifttt.com
2. أنشئ حساب جديد أو سجل دخول
3. انقر على "Create" لإنشاء Applet جديد
4. اختر "If This" واختر SMS Provider
5. اختر "Then That" واختر Webhooks
6. أدخل URL التطبيق:
   https://your-app-url/api/sms/webhook
7. اختبر الاتصال

المميزات:
- واجهة بسيطة وسهلة الاستخدام
- مناسب للعمليات الأساسية
- لا يتطلب معرفة تقنية عميقة`,
      color: "#4285F4",
    },
    {
      id: "custom-api",
      name: "API مخصصة",
      description: "تطوير API خاصة بك للتحكم الكامل",
      icon: "server.rack",
      enabled: false,
      instructions: `تطوير API مخصصة لمعالجة SMS:

1. أنشئ Backend Server خاص بك
2. اربط خدمة SMS مباشرة
3. معالجة الرسائل والبيانات
4. إرسال البيانات إلى التطبيق

خطوات التطوير:
1. اختر Framework (Node.js, Python, Java, إلخ)
2. اربط مع SMS Provider (Twilio, AWS SNS, إلخ)
3. أنشئ Endpoint لاستقبال الرسائل
4. معالجة الرسائل واستخراج البيانات
5. أرسل البيانات إلى التطبيق عبر API

مثال Endpoint:
POST /api/sms/receive
{
  "from": "+966501234567",
  "text": "تم إيداع 1000 ريال",
  "timestamp": "2026-02-08T10:30:00Z"
}

المميزات:
- تحكم كامل على العملية
- أمان عالي
- مرونة في المعالجة`,
      color: "#34A853",
    },
  ]);

  const toggleIntegration = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIntegrations(
      integrations.map((int) =>
        int.id === id ? { ...int, enabled: !int.enabled } : int
      )
    );
  };

  const openSetupUrl = (url: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(url).catch(() => {
      Alert.alert("خطأ", "لم يتمكن من فتح الرابط");
    });
  };

  const showInstructions = (integration: SMSIntegration) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(integration.name, integration.instructions, [
      { text: "إغلاق", style: "default" },
    ]);
  };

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
            معالجة رسائل SMS
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: "#FFFFFF",
            }}
          >
            اختر طريقة معالجة الحوالات والإيداعات
          </Text>
        </View>

        {/* Integrations List */}
        <View style={{ padding: 16 }}>
          {integrations.map((integration) => (
            <View
              key={integration.id}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                padding: 16,
                marginBottom: 16,
                borderWidth: 2,
                borderColor: integration.enabled ? integration.color : colors.border,
              }}
            >
              {/* Header */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: integration.color,
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: 12,
                    }}
                  >
                    <IconSymbol name={integration.icon as any} size={24} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 4,
                      }}
                    >
                      {integration.name}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        color: colors.muted,
                      }}
                    >
                      {integration.description}
                    </Text>
                  </View>
                </View>

                <Switch
                  value={integration.enabled}
                  onValueChange={() => toggleIntegration(integration.id)}
                  trackColor={{ false: colors.border, true: integration.color }}
                  thumbColor={integration.enabled ? "#FFFFFF" : colors.muted}
                />
              </View>

              {/* Action Buttons */}
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity
                  onPress={() => showInstructions(integration)}
                  style={{
                    flex: 1,
                    backgroundColor: colors.primary,
                    paddingVertical: 10,
                    borderRadius: 8,
                    alignItems: "center",
                  }}
                  activeOpacity={0.8}
                >
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontSize: 14,
                      fontWeight: "600",
                    }}
                  >
                    التعليمات
                  </Text>
                </TouchableOpacity>

                {integration.setupUrl && (
                  <TouchableOpacity
                    onPress={() => openSetupUrl(integration.setupUrl!)}
                    style={{
                      flex: 1,
                      backgroundColor: colors.surface,
                      paddingVertical: 10,
                      borderRadius: 8,
                      alignItems: "center",
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={{
                        color: colors.primary,
                        fontSize: 14,
                        fontWeight: "600",
                      }}
                    >
                      إعداد
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Status */}
              {integration.enabled && (
                <View
                  style={{
                    marginTop: 12,
                    paddingTop: 12,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <IconSymbol name="checkmark.circle.fill" size={16} color={colors.success} />
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.success,
                      marginLeft: 6,
                      fontWeight: "600",
                    }}
                  >
                    مفعّل
                  </Text>
                </View>
              )}
            </View>
          ))}

          {/* Info Section */}
          <View
            style={{
              backgroundColor: colors.surface,
              padding: 16,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              marginTop: 8,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
              <IconSymbol name="info.circle.fill" size={20} color={colors.primary} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: colors.foreground,
                    marginBottom: 8,
                  }}
                >
                  ملاحظات مهمة
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: colors.muted,
                    lineHeight: 20,
                  }}
                >
                  يمكنك تفعيل أكثر من خيار واحد في نفس الوقت. اختر الخيار الذي يناسب احتياجاتك:
                  {"\n\n"}
                  • Native Module: للقراءة التلقائية من النظام (يتطلب تطوير)
                  {"\n"}
                  • Helper App: لتطبيق منفصل يقرأ الرسائل
                  {"\n"}
                  • Zapier/Make: للأتمتة المتقدمة
                  {"\n"}
                  • IFTTT: للعمليات البسيطة
                  {"\n"}
                  • API مخصصة: للتحكم الكامل
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
