// First-run introduction: four pictures of the screens you'll use, with the one thing to tap lit up.
// Shown until it is finished or skipped; Settings → More settings → "Show introduction" shows it again.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { APP_LANGUAGES, t } from '../lib/i18n'
import { englishName, langName } from '../lib/languages'
import { LanguagePicker } from './LanguagePicker'
import type { Settings } from '../lib/settings'
import { Button, colors, styles } from './ui'

type Props = {
  visible: boolean
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
  onDone: () => void
}

const STEPS = 4

export function Onboarding({ visible, settings, onChange, onDone }: Props) {
  const [step, setStep] = useState(0)
  const [pickingLang, setPickingLang] = useState(false)
  const finish = () => {
    setStep(0)
    onDone()
  }
  const last = step === STEPS - 1
  const ios = Platform.OS !== 'android'

  const pages: { title: string; text: string; picture: ReactNode }[] = [
    { title: ios ? t.tourCopyTitle : t.tourOpenTitle, text: ios ? t.tourCopy : t.tourOpen, picture: <StremioPicture ios={ios} /> },
    { title: t.tourPasteTitle, text: t.tourPaste, picture: <PastePicture /> },
    { title: t.tourPickTitle, text: t.tourPick, picture: <PickPicture /> },
    { title: t.tourCastTitle, text: ios ? `${t.tourCast} ${t.tourLocalNetwork}` : t.tourCast, picture: <CastPicture /> },
  ]
  const page = pages[step]

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={finish}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        <View style={[styles.row, { justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 }]}>
          <View style={[styles.row, { gap: 6 }]}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View
                key={i}
                style={{ width: i === step ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === step ? colors.accent : '#2C303C' }}
              />
            ))}
          </View>
          {!last && <Button label={t.introSkip} kind="ghost" small onPress={finish} />}
        </View>

        <ScrollView contentContainerStyle={{ padding: 24, gap: 20, flexGrow: 1, justifyContent: 'center' }}>
          {step === 0 && (
            // Picked from the phone's language; change it here before anything else.
            <Pressable
              accessibilityRole="button"
              onPress={() => setPickingLang(true)}
              style={({ pressed }) => [styles.row, styles.selectRow, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.muted}>{t.appLanguage}</Text>
              <Text style={[styles.text, { flex: 1, textAlign: 'right', fontWeight: '700' }]}>
                {APP_LANGUAGES.find((l) => l.key === settings.appLanguage)?.name ?? 'English'}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 18 }}>›</Text>
            </Pressable>
          )}
          <Text style={[styles.muted, { textAlign: 'center', fontWeight: '700' }]}>
            {step + 1} / {STEPS}
          </Text>
          <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800', textAlign: 'center' }}>{page.title}</Text>
          {page.picture}
          <Text style={[styles.muted, { fontSize: 16, lineHeight: 23, textAlign: 'center' }]}>{page.text}</Text>
        </ScrollView>

        <View style={[styles.row, { padding: 20, gap: 12 }]}>
          {step > 0 && <Button label={t.introBack} onPress={() => setStep(step - 1)} />}
          <Button
            label={last ? t.introStart : t.introNext}
            kind="primary"
            style={{ flex: 1, minHeight: 52 }}
            onPress={() => (last ? finish() : setStep(step + 1))}
          />
        </View>
      </SafeAreaView>

      <LanguagePicker
        visible={pickingLang}
        title={t.appLanguage}
        items={APP_LANGUAGES.map((l) => ({ ...l, english: englishName(l.key) }))}
        selected={[settings.appLanguage]}
        onPick={(key) => onChange({ appLanguage: key })}
        onClose={() => setPickingLang(false)}
      />
    </Modal>
  )
}

/** A phone-screen-like frame around a picture. */
function Screen({ children }: { children: ReactNode }) {
  return (
    <View
      pointerEvents="none"
      style={{ borderRadius: 24, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.card, padding: 16, gap: 10 }}
    >
      {children}
    </View>
  )
}

/** The element to tap: lit up with a pulsing purple ring. */
function Highlight({ children }: { children: ReactNode }) {
  const pulse = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: false }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse])
  const borderColor = pulse.interpolate({ inputRange: [0, 1], outputRange: ['rgba(123,97,255,0.5)', 'rgba(123,97,255,1)'] })
  return (
    <Animated.View style={{ borderWidth: 3, borderColor, borderRadius: 16, padding: 3 }}>{children}</Animated.View>
  )
}

/** Parts of the picture you don't need to tap. */
function Dim({ children }: { children: ReactNode }) {
  return <View style={{ opacity: 0.35, gap: 10 }}>{children}</View>
}

function Row({ title, value }: { title: string; value?: string }) {
  return (
    <View style={[styles.row, { padding: 12, borderRadius: 12, backgroundColor: '#242733', gap: 10 }]}>
      <Text style={{ color: colors.text, fontWeight: '600' }}>{title}</Text>
      <Text style={[styles.muted, { flex: 1, textAlign: 'right' }]} numberOfLines={1}>
        {value ?? ''}
      </Text>
      <Text style={[styles.muted, { fontSize: 18 }]}>›</Text>
    </View>
  )
}

function PillButton({ label }: { label: string }) {
  return (
    <View style={{ backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 12, paddingHorizontal: 22, alignItems: 'center' }}>
      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 16 }}>{label}</Text>
    </View>
  )
}

function StremioPicture({ ios }: { ios: boolean }) {
  // Looks like Stremio's stream list after a long-press: a small menu over the stream, "Copy video download link" lit up.
  return (
    <Screen>
      <View style={{ borderRadius: 16, backgroundColor: '#242733', padding: 6, gap: 2, marginHorizontal: 24 }}>
        <Dim>
          <View style={[styles.row, { gap: 12, padding: 10 }]}>
            <PlayIcon />
            <Text style={[styles.text, { fontSize: 16 }]}>{t.tourPlay}</Text>
          </View>
        </Dim>
        <Highlight>
          <View style={[styles.row, { gap: 12, padding: 8 }]}>
            <CopyIcon />
            <Text style={[styles.text, { fontSize: 16, fontWeight: '700', flex: 1 }]}>{ios ? t.tourCopyMenu : t.tourOpenWith}</Text>
          </View>
        </Highlight>
      </View>
      <Dim>
        <View style={[styles.row, { borderRadius: 16, backgroundColor: '#11131A', padding: 14, gap: 12 }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>4K · Remux</Text>
            <Text style={styles.muted}>HEVC · Dolby Vision</Text>
            <Text style={styles.muted}>Atmos · DD+ 5.1</Text>
            <Text style={styles.muted}>58 GB · [RD]</Text>
          </View>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <PlayIcon />
          </View>
        </View>
      </Dim>
    </Screen>
  )
}

/** A small white play triangle, drawn with borders (no emoji or icon font). */
function PlayIcon() {
  return (
    <View
      style={{
        width: 0,
        height: 0,
        marginLeft: 3,
        borderTopWidth: 8,
        borderBottomWidth: 8,
        borderLeftWidth: 13,
        borderTopColor: 'transparent',
        borderBottomColor: 'transparent',
        borderLeftColor: '#FFFFFF',
      }}
    />
  )
}

/** Two overlapping sheets: the usual "copy" symbol. */
function CopyIcon() {
  return (
    <View style={{ width: 18, height: 20 }}>
      <View style={{ position: 'absolute', right: 0, top: 0, width: 12, height: 15, borderRadius: 3, backgroundColor: '#FFFFFF' }} />
      <View
        style={{ position: 'absolute', left: 0, bottom: 0, width: 12, height: 15, borderRadius: 3, borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#242733' }}
      />
    </View>
  )
}

function PastePicture() {
  return (
    <Screen>
      <Dim>
        <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>StremCastio</Text>
        <Text style={styles.muted}>{t.tagline}</Text>
      </Dim>
      <View style={{ alignItems: 'flex-start' }}>
        <Highlight>
          <PillButton label={t.pasteLink} />
        </Highlight>
      </View>
    </Screen>
  )
}

function PickPicture() {
  const en = langName('en')
  return (
    <Screen>
      <Dim>
        <View style={{ height: 90, borderRadius: 12, backgroundColor: '#242733' }} />
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>{t.tourExampleTitle}</Text>
      </Dim>
      <Highlight>
        <View style={{ gap: 8 }}>
          <Row title={t.audio} value={`${en} · DD+ 5.1`} />
          <Row title={t.subtitlesTitle} value={en} />
        </View>
      </Highlight>
    </Screen>
  )
}

function CastPicture() {
  return (
    <Screen>
      <Dim>
        <View style={{ height: 90, borderRadius: 12, backgroundColor: '#242733' }} />
        <Row title={t.subtitlesTitle} value={langName('en')} />
      </Dim>
      <Highlight>
        <PillButton label={t.castButton} />
      </Highlight>
    </Screen>
  )
}
