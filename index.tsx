import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { Bank } from "@/lib/app-types";
import { getAllBanks, updateBank, deleteBank } from "@/lib/storage";

export default function BanksScreen() {
  const colors = useColors();
  const router = useRouter();
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // تحميل البنوك
  const loadBanks = useCallback(async () => {
    try {
      const data = await getAllBanks();
      setBanks(data);
    } catch (error) {
      console.error("Error loading banks:", error);
      Alert.alert("خطأ", "فشل تحميل بيانات البنوك");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBanks();
  }, [loadBanks]);

  // تحديث القائمة
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadBanks();
  }, [loadBanks]);

  // تفعيل/تعطيل بنك
  const toggleBankStatus = async (bank: Bank) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await updateBank(bank.id, { isActive: !bank.isActive });
      loadBanks();
    } catch (error) {
      console.error("Error toggling bank status:", error);
      Alert.alert("خطأ", "فشل تحديث حالة البنك");
    }
  };

  // حذف بنك
  const handleDeleteBank = (bank: Bank) => {
    Alert.alert(
      "تأكيد الحذف",
      `هل أنت متأكد من حذف بنك "${bank.name}"؟`,
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: async () => {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              await deleteBank(bank.id);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert("نجح", "تم حذف البنك");
              loadBanks();
            } catch (error) {
              console.error("Error deleting bank:", error);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert("خطأ", "فشل حذف البنك");
            }
          },
        },
      ]
    );
  };

  // إضافة بنك جديد
  const addNewBank = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/banks/new" as any);
  };

  // عرض عنصر البنك
  const renderBankItem = ({ item }: { item: Bank }) => {
    return (
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 16,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: item.isActive ? colors.success : colors.border,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "600",
                color: colors.foreground,
                marginBottom: 4,
              }}
            >
              {item.name}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
              <IconSymbol name="phone.fill" size={14} color={colors.muted} />
              <Text
                style={{
                  fontSize: 14,
                  color: colors.muted,
                  marginLeft: 6,
                }}
              >
                {item.senderNumber}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: colors.background,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
                alignSelf: "flex-start",
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: colors.muted,
                }}
              >
                الكلمة المفتاحية: {item.keyword}
              </Text>
            </View>
          </View>

          <View
            style={{
              backgroundColor: item.isActive ? colors.success : colors.muted,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 12,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: "#FFFFFF",
              }}
            >
              {item.isActive ? "نشط" : "معطل"}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity
            onPress={() => toggleBankStatus(item)}
            style={{
              flex: 1,
              backgroundColor: item.isActive ? colors.warning : colors.success,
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
              {item.isActive ? "تعطيل" : "تفعيل"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleDeleteBank(item)}
            style={{
              backgroundColor: colors.error,
              paddingHorizontal: 16,
              paddingVertical: 10,
              borderRadius: 8,
              justifyContent: "center",
              alignItems: "center",
            }}
            activeOpacity={0.8}
          >
            <IconSymbol name="trash.fill" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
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

  return (
    <ScreenContainer>
      <View style={{ flex: 1, padding: 16 }}>
        {/* Header */}
        <View
          style={{
            backgroundColor: colors.primary,
            marginHorizontal: -16,
            marginTop: -16,
            padding: 24,
            paddingTop: 60,
            marginBottom: 16,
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
            إدارة البنوك
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: "#FFFFFF",
            }}
          >
            إجمالي البنوك: {banks.length}
          </Text>
        </View>

        {/* قائمة البنوك */}
        <FlatList
          data={banks}
          keyExtractor={(item) => item.id}
          renderItem={renderBankItem}
          contentContainerStyle={{ paddingBottom: 80 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", marginTop: 40 }}>
              <IconSymbol name="building.columns.fill" size={64} color={colors.muted} />
              <Text
                style={{
                  fontSize: 18,
                  color: colors.muted,
                  marginTop: 16,
                  textAlign: "center",
                }}
              >
                لا توجد بنوك مسجلة
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.muted,
                  marginTop: 8,
                  textAlign: "center",
                }}
              >
                انقر على زر + لإضافة بنك جديد
              </Text>
            </View>
          }
        />

        {/* زر إضافة بنك جديد (FAB) */}
        <TouchableOpacity
          onPress={addNewBank}
          style={{
            position: "absolute",
            bottom: 16,
            right: 16,
            backgroundColor: colors.primary,
            width: 56,
            height: 56,
            borderRadius: 28,
            justifyContent: "center",
            alignItems: "center",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 4,
            elevation: 8,
          }}
          activeOpacity={0.8}
        >
          <IconSymbol name="plus.circle.fill" size={32} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}
