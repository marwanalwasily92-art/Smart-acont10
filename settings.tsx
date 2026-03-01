              onPress={openSMSSimulation}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderWidth: 1,
                borderColor: colors.border,
              }}
              activeOpacity={0.7}
            >
              <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                <IconSymbol name="envelope.fill" size={24} color={colors.warning} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "600",
                      color: colors.foreground,
                      marginBottom: 2,
                    }}
                  >
                    محاكاة حوالة SMS
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      color: colors.muted,
                    }}
                  >
                    إضافة حوالة يدوياً للاختبار
                  </Text>
                </View>
              </View>
              <IconSymbol name="chevron.right" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>

          {/* قسم النسخ الاحتياطي */}
          <View style={{ marginBottom: 24 }}>