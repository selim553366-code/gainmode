import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/Motion';
import { Ionicons } from '@/components/AppIcon';
import { Card } from '@/components/FitUI';
import { useColors } from '@/hooks/useColors';
import { translate, type Language } from '@/lib/i18n';

type TodayWeightBarProps = {
  language: Language;
  tracksWeight: boolean;
  onSave: (value: number) => void;
  testID?: string;
  variant?: 'default' | 'home';
};

export function TodayWeightBar({ language, tracksWeight, onSave, testID = 'add-today-weight', variant = 'default' }: TodayWeightBarProps) {
  const colors = useColors();
  const [draftWeight, setDraftWeight] = React.useState('');
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);

  if (!tracksWeight) return null;

  const saveWeight = () => {
    const value = Number(draftWeight.replace(',', '.'));
    if (value > 0) {
      onSave(value);
      setDraftWeight('');
    }
  };

  if (variant === 'home') {
    return (
      <View style={styles.wrapper}>
        <Card style={[styles.homeCard, { backgroundColor: `${colors.accent}08`, borderColor: `${colors.accent}25` }]}>
          <View style={styles.homeHeader}>
            <View style={[styles.homeIcon, { backgroundColor: `${colors.accent}18` }]}>
              <Ionicons name="scale-outline" size={18} color={colors.blue} />
            </View>
            <View style={styles.copy}>
              <Text style={[styles.title, styles.homeTitle, { color: colors.foreground }]} numberOfLines={1}>
                {t('weeklyAddWeight')}
              </Text>
              <Text style={[styles.hint, { color: colors.mutedForeground }]} numberOfLines={2}>
                {t('weeklyWeightLogHint')}
              </Text>
            </View>
          </View>
          <View style={[styles.homeInputShell, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <TextInput
              testID={`${testID}-input`}
              value={draftWeight}
              onChangeText={setDraftWeight}
              keyboardType="decimal-pad"
              placeholder={t('currentWeight')}
              placeholderTextColor={colors.mutedForeground}
              accessibilityLabel={t('currentWeight')}
              style={[styles.input, styles.homeInput, { color: colors.foreground }]}
            />
            <Pressable
              testID={testID}
              accessibilityRole="button"
              accessibilityLabel={t('add')}
              onPress={saveWeight}
              style={({ pressed }) => [styles.addButton, styles.homeAddButton, { backgroundColor: colors.blue, opacity: pressed ? 0.72 : 1 }]}
            >
              <Ionicons name="add" size={20} color={colors.accentForeground} />
            </Pressable>
          </View>
        </Card>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: `${colors.primary}18` }]}>
          <Ionicons name="scale-outline" size={17} color={colors.primary} />
        </View>
        <View style={styles.copy}>
          <Text style={[styles.title, { color: colors.foreground }]}>{t('weeklyAddWeight')}</Text>
          <Text style={[styles.hint, { color: colors.mutedForeground }]}>{t('weeklyWeightLogHint')}</Text>
        </View>
      </View>
      <Card style={styles.card}>
        <TextInput
          testID={`${testID}-input`}
          value={draftWeight}
          onChangeText={setDraftWeight}
          keyboardType="decimal-pad"
          placeholder={t('currentWeight')}
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel={t('currentWeight')}
          style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
        />
        <Pressable
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={t('add')}
          onPress={saveWeight}
          style={({ pressed }) => [styles.addButton, { backgroundColor: colors.primary, opacity: pressed ? 0.72 : 1 }]}
        >
          <Ionicons name="add" size={19} color={colors.primaryForeground} />
        </Pressable>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 9 },
  icon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  homeCard: { padding: 16, borderRadius: 24 },
  homeHeader: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 14 },
  homeIcon: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  homeTitle: { fontSize: 15, letterSpacing: -0.2 },
  homeInputShell: { minHeight: 58, borderWidth: 1, borderRadius: 19, padding: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  copy: { flex: 1, minWidth: 0 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 15 },
  hint: { fontFamily: 'Inter_400Regular', fontSize: 10, marginTop: 3 },
  card: { padding: 10, flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, height: 44, borderWidth: 1, borderRadius: 13, paddingHorizontal: 12, fontFamily: 'Inter_400Regular', fontSize: 12 },
  homeInput: { height: 44, borderWidth: 0, fontSize: 13, paddingHorizontal: 12 },
  addButton: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  homeAddButton: { width: 46, height: 46, borderRadius: 15 },
});