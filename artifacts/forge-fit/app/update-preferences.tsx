'use no memo';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/Motion';
import { router } from 'expo-router';
import { Ionicons } from '@/components/AppIcon';
import { Header, Screen, triggerHaptic } from '@/components/FitUI';
import { SettingsGroup, SettingsRow } from '@/components/SettingsControls';
import { useColors } from '@/hooks/useColors';
import { useFit } from '@/context/FitContext';
import { translate } from '@/lib/i18n';
import { isProfileEditAvailable, PROFILE_EDIT_FIELDS, type ProfileEditField } from '@/lib/profileEdit';

const fieldCopy: Record<ProfileEditField, {
  tone: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: Parameters<typeof translate>[1];
  description: Parameters<typeof translate>[1];
}> = {
  name: { tone: '#2563EB', icon: 'person-add-outline', title: 'editPreferencesName', description: 'editPreferencesNameDescription' },
  equipment: { tone: '#7C5CFF', icon: 'ex-dumbbell', title: 'editPreferencesEquipment', description: 'editPreferencesEquipmentDescription' },
  body: { tone: '#0EA5A4', icon: 'scale-outline', title: 'editPreferencesBody', description: 'editPreferencesBodyDescription' },
  personal: { tone: '#64748B', icon: 'options-outline', title: 'editPreferencesPersonal', description: 'editPreferencesPersonalDescription' },
  goal: { tone: '#E39A1F', icon: 'trophy-outline', title: 'editPreferencesGoal', description: 'editPreferencesGoalDescription' },
  activity: { tone: '#16A34A', icon: 'activity', title: 'editPreferencesActivity', description: 'editPreferencesActivityDescription' },
  training: { tone: '#EF4444', icon: 'ex-biceps', title: 'editPreferencesTraining', description: 'editPreferencesTrainingDescription' },
  nutrition: { tone: '#F59E0B', icon: 'nutrition-outline', title: 'editPreferencesNutrition', description: 'editPreferencesNutritionDescription' },
};

export default function UpdatePreferencesScreen() {
  const colors = useColors();
  const { language, profileEditUsedMonth } = useFit();
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  const profileEditAvailable = isProfileEditAvailable(profileEditUsedMonth);
  const [selected, setSelected] = React.useState<ProfileEditField[]>([]);

  const toggle = (field: ProfileEditField) => {
    triggerHaptic();
    setSelected((current) => current.includes(field) ? current.filter((item) => item !== field) : [...current, field]);
  };

  const beginEdit = () => {
    if (!profileEditAvailable || selected.length === 0) return;
    triggerHaptic();
    router.replace({ pathname: '/', params: { edit: '1', fields: selected.join(',') } });
  };

  return (
    <Screen sky bottomPadding={32}>
      <Header title={t('editPreferences')} action="close" onAction={() => router.back()} />
      <View style={[styles.intro, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Image source={require('@/assets/images/coach-tab-custom.jpeg')} resizeMode="cover" style={styles.coachImage} />
        <View style={styles.introCopy}>
          <Text style={[styles.introTitle, { color: colors.foreground }]}>{t('editPreferencesChatIntro')}</Text>
          <Text style={[styles.introHint, { color: colors.mutedForeground }]}>{t('editPreferencesSelectHint')}</Text>
        </View>
      </View>
      <SettingsGroup footer={!profileEditAvailable ? t('profileEditLimitBarUsed') : t('profileEditLimitBar')}>
        {PROFILE_EDIT_FIELDS.map((field) => {
          const copy = fieldCopy[field];
          const isSelected = selected.includes(field);
          return <SettingsRow
            key={field}
            testID={`edit-field-${field}`}
            icon={copy.icon}
            tone={copy.tone}
            title={t(copy.title)}
            detail={t(copy.description)}
            chevron={false}
            onPress={profileEditAvailable ? () => toggle(field) : undefined}
            accessory={<View
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isSelected, disabled: !profileEditAvailable }}
              style={[styles.check, isSelected
                ? { backgroundColor: colors.primary, borderColor: colors.primary }
                : { borderColor: colors.border, opacity: profileEditAvailable ? 1 : 0.5 }]}
            >
              {isSelected ? <Ionicons name="checkmark" size={14} color={colors.primaryForeground} /> : null}
            </View>}
          />;
        })}
      </SettingsGroup>
      <Pressable
        accessibilityRole="button"
        disabled={selected.length === 0 || !profileEditAvailable}
        onPress={beginEdit}
        style={({ pressed }) => [styles.continueButton, { backgroundColor: colors.primary, opacity: selected.length === 0 || !profileEditAvailable ? 0.45 : pressed ? 0.78 : 1 }]}
      >
        <Text style={[styles.continueText, { color: colors.primaryForeground }]}>
          {t('editPreferencesContinue')}{selected.length > 0 ? ` · ${selected.length}` : ''}
        </Text>
      </Pressable>
      <SettingsGroup>
        <SettingsRow
          testID="profile-tell-fitbud"
          icon="coach-outline"
          tone="#0EA5A4"
          title={t('profileTellFitBud')}
          detail={t('profileTellFitBudHint')}
          onPress={() => router.push('/(tabs)/coach')}
        />
      </SettingsGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 30, borderWidth: 1, padding: 18, marginBottom: 24 },
  coachImage: { width: 60, height: 60, borderRadius: 20 },
  introCopy: { flex: 1, minWidth: 0, gap: 4 },
  introTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22, letterSpacing: -0.3 },
  introHint: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  continueButton: { minHeight: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginTop: -6, marginBottom: 24 },
  continueText: { fontFamily: 'Inter_700Bold', fontSize: 15 },
});
