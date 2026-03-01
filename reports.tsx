import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { Statistics, TransactionType } from "@/lib/app-types";
import { getAllCustomers, getAllTransactions } from "@/lib/storage";

export default function ReportsScreen() {
  const colors = useColors();
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // حساب الإحصائيات
  const calculateStats = useCallback(async () => {
    try {
      const [customers, transactions] = await Promise.all([
        getAllCustomers(),
        getAllTransactions(),
      ]);

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

      // حساب الإحصائيات
      const totalCustomers = customers.length;
      const totalDebt = customers.reduce((sum, c) => sum + Math.max(0, c.balance), 0);

      const transfers = transactions.filter((t) => t.type === TransactionType.TRANSFER);
      const withdrawals = transactions.filter((t) => t.type === TransactionType.WITHDRAWAL);

      const todayTransfers = transfers.filter(
        (t) => new Date(t.createdAt) >= today
      ).reduce((sum, t) => sum + t.amount, 0);

      const todayWithdrawals = withdrawals.filter(
        (t) => new Date(t.createdAt) >= today
      ).reduce((sum, t) => sum + t.amount, 0);

      const weekTransfers = transfers.filter(
        (t) => new Date(t.createdAt) >= weekAgo
      ).reduce((sum, t) => sum + t.amount, 0);

      const weekWithdrawals = withdrawals.filter(
        (t) => new Date(t.createdAt) >= weekAgo
      ).reduce((sum, t) => sum + t.amount, 0);

      const monthTransfers = transfers.filter(
        (t) => new Date(t.createdAt) >= monthAgo
      ).reduce((sum, t) => sum + t.amount, 0);

      const monthWithdrawals = withdrawals.filter(
        (t) => new Date(t.createdAt) >= monthAgo
      ).reduce((sum, t) => sum + t.amount, 0);

      const totalTransfers = transfers.reduce((sum, t) => sum + t.amount, 0);
      const totalWithdrawals = withdrawals.reduce((sum, t) => sum + t.amount, 0);

      setStats({
        totalCustomers,
        totalDebt,
        totalTransfers,
        totalWithdrawals,
        todayTransfers,
        todayWithdrawals,
        weekTransfers,
        weekWithdrawals,
        monthTransfers,
        monthWithdrawals,
      });
    } catch (error) {
      console.error("Error calculating stats:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    calculateStats();
  }, [calculateStats]);

  // تحديث الإحصائيات
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    calculateStats();
  }, [calculateStats]);

  if (loading) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (!stats) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 16 }}>
          <IconSymbol name="chart.bar.fill" size={64} color={colors.muted} />
          <Text
            style={{
              fontSize: 18,
              color: colors.muted,
              marginTop: 16,
              textAlign: "center",
            }}
          >
            لا توجد بيانات
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={{ padding: 16 }}>
          {/* العنوان */}
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 28,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 8,
              }}
            >
              التقارير والإحصائيات
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: colors.muted,
              }}
            >
              ملخص شامل للنشاط المالي
            </Text>
          </View>

          {/* بطاقات الإحصائيات الرئيسية */}
          <View style={{ gap: 12, marginBottom: 24 }}>
            {/* إجمالي العملاء */}
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                padding: 20,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      color: colors.muted,
                      marginBottom: 8,
                    }}
                  >
                    إجمالي العملاء
                  </Text>
                  <Text
                    style={{
                      fontSize: 36,
                      fontWeight: "bold",
                      color: colors.primary,
                    }}
                  >
                    {stats.totalCustomers}
                  </Text>
                </View>
                <IconSymbol name="person.2.fill" size={48} color={colors.primary} />
              </View>
            </View>

            {/* إجمالي الديون */}
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                padding: 20,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      color: colors.muted,
                      marginBottom: 8,
                    }}
                  >
                    إجمالي الديون
                  </Text>
                  <Text
                    style={{
                      fontSize: 36,
                      fontWeight: "bold",
                      color: colors.error,
                    }}
                  >
                    {stats.totalDebt.toFixed(2)}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      color: colors.muted,
                      marginTop: 4,
                    }}
                  >
                    ريال سعودي
                  </Text>
                </View>
                <IconSymbol name="arrow.up.circle.fill" size={48} color={colors.error} />
              </View>
            </View>
          </View>

          {/* إحصائيات اليوم */}
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 12,
              }}
            >
              اليوم
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <IconSymbol name="arrow.down.circle.fill" size={24} color={colors.success} />
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  الحوالات
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: colors.success,
                  }}
                >
                  {stats.todayTransfers.toFixed(0)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  ر.س
                </Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <IconSymbol name="arrow.up.circle.fill" size={24} color={colors.error} />
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  المسحوبات
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: colors.error,
                  }}
                >
                  {stats.todayWithdrawals.toFixed(0)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  ر.س
                </Text>
              </View>
            </View>
          </View>

          {/* إحصائيات الأسبوع */}
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 12,
              }}
            >
              آخر 7 أيام
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <IconSymbol name="arrow.down.circle.fill" size={24} color={colors.success} />
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  الحوالات
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: colors.success,
                  }}
                >
                  {stats.weekTransfers.toFixed(0)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  ر.س
                </Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <IconSymbol name="arrow.up.circle.fill" size={24} color={colors.error} />
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  المسحوبات
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: colors.error,
                  }}
                >
                  {stats.weekWithdrawals.toFixed(0)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  ر.س
                </Text>
              </View>
            </View>
          </View>

          {/* إحصائيات الشهر */}
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 12,
              }}
            >
              آخر 30 يوم
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <IconSymbol name="arrow.down.circle.fill" size={24} color={colors.success} />
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  الحوالات
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: colors.success,
                  }}
                >
                  {stats.monthTransfers.toFixed(0)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  ر.س
                </Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <IconSymbol name="arrow.up.circle.fill" size={24} color={colors.error} />
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  المسحوبات
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: colors.error,
                  }}
                >
                  {stats.monthWithdrawals.toFixed(0)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  ر.س
                </Text>
              </View>
            </View>
          </View>

          {/* الإجماليات */}
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 12,
              }}
            >
              الإجماليات
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <IconSymbol name="arrow.down.circle.fill" size={24} color={colors.success} />
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  الحوالات
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: colors.success,
                  }}
                >
                  {stats.totalTransfers.toFixed(0)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  ر.س
                </Text>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <IconSymbol name="arrow.up.circle.fill" size={24} color={colors.error} />
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  المسحوبات
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: colors.error,
                  }}
                >
                  {stats.totalWithdrawals.toFixed(0)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  ر.س
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
