import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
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
import { Customer } from "@/lib/app-types";
import { getAllCustomers } from "@/lib/storage";

export default function CustomersScreen() {
  const colors = useColors();
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // تحميل العملاء
  const loadCustomers = useCallback(async () => {
    try {
      const data = await getAllCustomers();
      setCustomers(data);
      setFilteredCustomers(data);
    } catch (error) {
      console.error("Error loading customers:", error);
      Alert.alert("خطأ", "فشل تحميل بيانات العملاء");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  // البحث والفلترة
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredCustomers(customers);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.phone.includes(query)
      );
      setFilteredCustomers(filtered);
    }
  }, [searchQuery, customers]);

  // تحديث القائمة
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadCustomers();
  }, [loadCustomers]);

  // فتح تفاصيل العميل
  const openCustomerDetail = (customer: Customer) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/customer/${customer.id}`);
  };

  // إضافة عميل جديد
  const addNewCustomer = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/customer/new");
  };

  // عرض عنصر العميل
  const renderCustomerItem = ({ item }: { item: Customer }) => {
    const isDebt = item.balance > 0;
    const balanceColor = isDebt ? colors.error : colors.success;

    return (
      <TouchableOpacity
        onPress={() => openCustomerDetail(item)}
        style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 16,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: colors.border,
        }}
        activeOpacity={0.7}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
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
            <Text
              style={{
                fontSize: 14,
                color: colors.muted,
                marginBottom: 8,
              }}
            >
              {item.phone}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <IconSymbol
                name={isDebt ? "arrow.up.circle.fill" : "arrow.down.circle.fill"}
                size={16}
                color={balanceColor}
              />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "700",
                  color: balanceColor,
                  marginLeft: 6,
                }}
              >
                {Math.abs(item.balance).toFixed(2)} ر.س
              </Text>
            </View>
          </View>
          <IconSymbol name="chevron.right" size={24} color={colors.muted} />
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
            العملاء
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: colors.muted,
            }}
          >
            إجمالي العملاء: {customers.length}
          </Text>
        </View>

        {/* شريط البحث */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: colors.surface,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <IconSymbol name="magnifyingglass" size={20} color={colors.muted} />
          <TextInput
            style={{
              flex: 1,
              marginLeft: 8,
              fontSize: 16,
              color: colors.foreground,
              textAlign: "right",
            }}
            placeholder="ابحث عن عميل..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* قائمة العملاء */}
        <FlatList
          data={filteredCustomers}
          keyExtractor={(item) => item.id}
          renderItem={renderCustomerItem}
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
              <IconSymbol name="person.2.fill" size={64} color={colors.muted} />
              <Text
                style={{
                  fontSize: 18,
                  color: colors.muted,
                  marginTop: 16,
                  textAlign: "center",
                }}
              >
                {searchQuery ? "لا توجد نتائج" : "لا يوجد عملاء بعد"}
              </Text>
              {!searchQuery && (
                <Text
                  style={{
                    fontSize: 14,
                    color: colors.muted,
                    marginTop: 8,
                    textAlign: "center",
                  }}
                >
                  انقر على زر + لإضافة عميل جديد
                </Text>
              )}
            </View>
          }
        />

        {/* زر إضافة عميل جديد (FAB) */}
        <TouchableOpacity
          onPress={addNewCustomer}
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
