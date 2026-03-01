import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
} from "react-native";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { PendingTransfer, Customer } from "@/lib/app-types";
import {
  getPendingTransfers,
  confirmPendingTransfer,
  rejectPendingTransfer,
  getAllCustomers,
  getBankById,
} from "@/lib/storage";

export default function PendingTransfersScreen() {
  const colors = useColors();
  const [transfers, setTransfers] = useState<PendingTransfer[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState<PendingTransfer | null>(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);

  // تحميل الحوالات المعلقة
  const loadTransfers = useCallback(async () => {
    try {
      const [transfersData, customersData] = await Promise.all([
        getPendingTransfers(),
        getAllCustomers(),
      ]);
      setTransfers(transfersData);
      setCustomers(customersData);
    } catch (error) {
      console.error("Error loading transfers:", error);
      Alert.alert("خطأ", "فشل تحميل الحوالات المعلقة");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  // تحديث القائمة
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadTransfers();
  }, [loadTransfers]);

  // فتح نافذة اختيار العميل
  const openCustomerSelection = (transfer: PendingTransfer) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTransfer(transfer);
    setShowCustomerModal(true);
  };

  // تأكيد الحوالة
  const handleConfirm = async (customerId: string) => {
    if (!selectedTransfer) return;

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await confirmPendingTransfer(selectedTransfer.id, customerId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("نجح", "تم تأكيد الحوالة بنجاح");
      setShowCustomerModal(false);
      setSelectedTransfer(null);
      loadTransfers();
    } catch (error) {
      console.error("Error confirming transfer:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("خطأ", "فشل تأكيد الحوالة");
    }
  };

  // رفض الحوالة
  const handleReject = async (transfer: PendingTransfer) => {
    Alert.alert(
      "تأكيد الرفض",
      "هل أنت متأكد من رفض هذه الحوالة؟",
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "رفض",
          style: "destructive",
          onPress: async () => {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              await rejectPendingTransfer(transfer.id);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert("نجح", "تم رفض الحوالة");
              loadTransfers();
            } catch (error) {
              console.error("Error rejecting transfer:", error);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert("خطأ", "فشل رفض الحوالة");
            }
          },
        },
      ]
    );
  };

  // عرض عنصر الحوالة
  const renderTransferItem = ({ item }: { item: PendingTransfer }) => {
    return (
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 16,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: colors.warning,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <IconSymbol name="clock.fill" size={20} color={colors.warning} />
            <Text
              style={{
                fontSize: 14,
                color: colors.warning,
                fontWeight: "600",
                marginLeft: 6,
              }}
            >
              معلقة
            </Text>
          </View>
          <Text
            style={{
              fontSize: 24,
              fontWeight: "bold",
              color: colors.success,
            }}
          >
            {item.amount.toFixed(2)} ر.س
          </Text>
        </View>

        <View
          style={{
            backgroundColor: colors.background,
            padding: 12,
            borderRadius: 8,
            marginBottom: 12,
          }}
        >
          <Text
            style={{
              fontSize: 14,
              color: colors.muted,
              lineHeight: 20,
            }}
          >
            {item.smsText}
          </Text>
        </View>

        <Text
          style={{
            fontSize: 12,
            color: colors.muted,
            marginBottom: 12,
          }}
        >
          {new Date(item.createdAt).toLocaleString("ar-SA")}
        </Text>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity
            onPress={() => openCustomerSelection(item)}
            style={{
              flex: 1,
              backgroundColor: colors.primary,
              paddingVertical: 12,
              borderRadius: 8,
              alignItems: "center",
            }}
            activeOpacity={0.8}
          >
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 16,
                fontWeight: "600",
              }}
            >
              ربط بعميل
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleReject(item)}
            style={{
              backgroundColor: colors.error,
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderRadius: 8,
              justifyContent: "center",
              alignItems: "center",
            }}
            activeOpacity={0.8}
          >
            <IconSymbol name="xmark.circle.fill" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // عرض عنصر العميل في النافذة المنبثقة
  const renderCustomerItem = ({ item }: { item: Customer }) => {
    return (
      <TouchableOpacity
        onPress={() => handleConfirm(item.id)}
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          padding: 16,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
        activeOpacity={0.7}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              color: colors.foreground,
              marginBottom: 4,
            }}
          >
            {item.name}
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: colors.muted,
            }}
          >
            {item.phone}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "700",
              color: item.balance > 0 ? colors.error : colors.success,
            }}
          >
            {Math.abs(item.balance).toFixed(2)} ر.س
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: colors.muted,
              marginTop: 2,
            }}
          >
            {item.balance > 0 ? "دين" : "رصيد"}
          </Text>
        </View>
      </TouchableOpacity>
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

  return (
    <ScreenContainer>
      <View style={{ flex: 1, padding: 16 }}>
        {/* العنوان */}
        <View style={{ marginBottom: 16 }}>
          <Text
            style={{
              fontSize: 28,
              fontWeight: "bold",
              color: colors.foreground,
              marginBottom: 8,
            }}
          >
            الحوالات المعلقة
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: colors.muted,
            }}
          >
            إجمالي الحوالات: {transfers.length}
          </Text>
        </View>

        {/* قائمة الحوالات */}
        <FlatList
          data={transfers}
          keyExtractor={(item) => item.id}
          renderItem={renderTransferItem}
          contentContainerStyle={{ paddingBottom: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", marginTop: 40 }}>
              <IconSymbol name="checkmark.circle.fill" size={64} color={colors.success} />
              <Text
                style={{
                  fontSize: 18,
                  color: colors.muted,
                  marginTop: 16,
                  textAlign: "center",
                }}
              >
                لا توجد حوالات معلقة
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.muted,
                  marginTop: 8,
                  textAlign: "center",
                }}
              >
                جميع الحوالات تم معالجتها
              </Text>
            </View>
          }
        />

        {/* نافذة اختيار العميل */}
        <Modal
          visible={showCustomerModal}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setShowCustomerModal(false)}
        >
          <ScreenContainer>
            <View
              style={{
                backgroundColor: colors.primary,
                padding: 24,
                paddingTop: 60,
              }}
            >
              <TouchableOpacity
                onPress={() => setShowCustomerModal(false)}
                style={{
                  position: "absolute",
                  top: 60,
                  right: 16,
                }}
              >
                <IconSymbol name="xmark.circle.fill" size={28} color="#FFFFFF" />
              </TouchableOpacity>

              <Text
                style={{
                  fontSize: 24,
                  fontWeight: "bold",
                  color: "#FFFFFF",
                  marginBottom: 8,
                }}
              >
                اختر العميل
              </Text>
              {selectedTransfer && (
                <Text
                  style={{
                    fontSize: 16,
                    color: "#FFFFFF",
                  }}
                >
                  المبلغ: {selectedTransfer.amount.toFixed(2)} ر.س
                </Text>
              )}
            </View>

            <FlatList
              data={customers}
              keyExtractor={(item) => item.id}
              renderItem={renderCustomerItem}
              ListEmptyComponent={
                <View style={{ alignItems: "center", marginTop: 40, padding: 16 }}>
                  <IconSymbol name="person.2.fill" size={64} color={colors.muted} />
                  <Text
                    style={{
                      fontSize: 18,
                      color: colors.muted,
                      marginTop: 16,
                      textAlign: "center",
                    }}
                  >
                    لا يوجد عملاء
                  </Text>
                </View>
              }
            />
          </ScreenContainer>
        </Modal>
      </View>
    </ScreenContainer>
  );
}
