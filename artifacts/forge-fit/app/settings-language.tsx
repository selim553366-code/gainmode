'use no memo';
import React from 'react';
import { router } from 'expo-router';
import { useFit } from '@/context/FitContext';
import { translate } from '@/lib/i18n';
import { Header, Screen } from '@/components/FitUI';
import { LanguageList } from '@/components/SettingsControls';

export default function SettingsLanguageScreen() {
  const { language, languageVariant, setAppLanguage } = useFit();
  return <Screen>
    <Header title={translate(language, 'appLanguage')} subtitle={translate(language, 'languageDescription')} action="close" onAction={() => router.back()} />
    <LanguageList value={languageVariant ?? language} onChange={setAppLanguage} />
  </Screen>;
}
