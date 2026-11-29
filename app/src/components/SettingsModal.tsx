import * as Clipboard from 'expo-clipboard'
import Constants from 'expo-constants'
import * as Linking from 'expo-linking'
import { useState } from 'react'
import { Modal, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { APP_LANGUAGES, t } from '../lib/i18n'
import { englishName, LANGUAGE_CHOICES, langName } from '../lib/languages'
import { STANDARD_LOOK, type SubtitleBackground, type SubtitleColor, type SubtitleEdge, type SubtitleFont } from '../lib/cast'
import { pingRelay } from '../lib/relay'
import { lookFromSettings, lookToSettings, SHARED_RELAY, type Settings } from '../lib/settings'
import { addonBase } from '../lib/subtitles'
import { serviceOf, STREAM_SERVICES } from '../lib/streamServices'
import { reportUrl } from '../lib/report'
import { LanguagePicker } from './LanguagePicker'
import { RealDebridCard } from './RealDebridCard'
import { SubtitlePreview } from './SubtitlePreview'
import { useOwnRelay } from './useOwnRelay'
import { Badge, Button, Card, Chips, colors, styles } from './ui'

type Props = {
  visible: boolean
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
  onClose: () => void
  /** A few lines about the TV connection, to help find casting problems. */
  diagnostics?: string
}

export function SettingsModal({ visible, settings, onChange, onClose, diagnostics }: Props) {
  const [addonInput, setAddonInput] = useState('')
  const [streamAddonInput, setStreamAddonInput] = useState('')
  const [relayInput, setRelayInput] = useState(settings.relayUrl)
  const [relayState, setRelayState] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle')
  const [picker, setPicker] = useState<'app' | 'subs' | null>(null)
  const [copiedDiag, setCopiedDiag] = useState(false)
  const [showMore, setShowMore] = useState(false)
  const [service, setService] = useState(STREAM_SERVICES[0])
  const [servicesOpen, setServicesOpen] = useState(false)
  const usingShared = !settings.relayUrl || settings.relayUrl.replace(/\/+$/, '') === SHARED_RELAY

  const openDeploy = useOwnRelay(settings.relayUrl, (found) => {
    setRelayInput(found)
    onChange({ relayUrl: found })
    setRelayState('ok')
  })

  const saveRelay = async () => {
    const value = relayInput.trim().replace(/\/+$/, '')
    onChange({ relayUrl: value })
    if (!value) return setRelayState('idle')
    setRelayState('testing')
    setRelayState((await pingRelay(value)) ? 'ok' : 'fail')
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        <View style={[styles.row, { justifyContent: 'space-between', padding: 16 }]}>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}>{t.settings}</Text>
          <Button label={t.done} kind="ghost" small onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
          <Card title={t.languagesTitle}>
            <Text style={styles.label}>{t.appLanguage}</Text>
            <Pressable
              onPress={() => setPicker('app')}
              style={({ pressed }) => [styles.row, styles.selectRow, pressed && { opacity: 0.7 }]}
            >
              <Text style={[styles.text, { flex: 1 }]}>
                {APP_LANGUAGES.find((l) => l.key === settings.appLanguage)?.name ?? 'English'}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 18 }}>›</Text>
            </Pressable>

            <Text style={[styles.label, { marginTop: 8 }]}>{t.subtitleLanguages}</Text>
            {settings.languages.map((code, i) => (
              <View key={code} style={[styles.row, styles.selectRow]}>
                <Badge text={code.toUpperCase()} tone={i === 0 ? 'accent' : 'default'} />
                <Text style={[styles.text, { flex: 1 }]}>
                  {langName(code)}
                  {i === 0 ? <Text style={styles.muted}>{`  ${t.alwaysFirst}`}</Text> : null}
                </Text>
                {code !== 'en' && (
                  <Pressable
                    accessibilityLabel={`${langName(code)} ✕`}
                    hitSlop={10}
                    onPress={() => onChange({ languages: settings.languages.filter((l) => l !== code) })}
                  >
                    <Text style={{ color: colors.muted, fontSize: 18 }}>✕</Text>
                  </Pressable>
                )}
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => setPicker('subs')}
              style={({ pressed }) => [styles.row, styles.selectRow, { borderStyle: 'dashed' }, pressed && { opacity: 0.7 }]}
            >
              <View style={styles.plus}>
                <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '700', lineHeight: 22 }}>+</Text>
              </View>
              <Text style={[styles.text, { color: colors.accent }]}>{t.addLanguage}</Text>
            </Pressable>
          </Card>

          <Card title={t.subtitleStyle}>
            <SubtitlePreview look={lookFromSettings(settings)} />
            <Text style={styles.label}>{t.size}</Text>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Button label="A−" onPress={() => onChange({ fontScale: Math.max(0.6, +(settings.fontScale - 0.1).toFixed(1)) })} />
              <Text style={styles.text}>{Math.round(settings.fontScale * 100)}%</Text>
              <Button label="A+" onPress={() => onChange({ fontScale: Math.min(2.5, +(settings.fontScale + 0.1).toFixed(1)) })} />
            </View>
            <Text style={styles.label}>{t.textColor}</Text>
            <Chips<SubtitleColor>
              options={[
                { value: 'white', label: t.white },
                { value: 'yellow', label: t.yellow },
                { value: 'cyan', label: t.cyan },
                { value: 'green', label: t.green },
              ]}
              value={settings.subtitleColor}
              onChange={(v) => onChange({ subtitleColor: v })}
            />
            <Text style={styles.label}>{t.textEdge}</Text>
            <Chips<SubtitleEdge>
              options={[
                { value: 'outline', label: t.edgeOutline },
                { value: 'dropShadow', label: t.edgeShadow },
                { value: 'raised', label: t.edgeRaised },
                { value: 'depressed', label: t.edgeDepressed },
                { value: 'none', label: t.bgNone },
              ]}
              value={settings.subtitleEdge}
              onChange={(v) => onChange({ subtitleEdge: v })}
            />
            <Text style={styles.label}>{t.background}</Text>
            <Chips<SubtitleBackground>
              options={[
                { value: 'none', label: t.bgNone },
                { value: 'semi', label: t.bgSemi },
                { value: 'solid', label: t.bgSolid },
              ]}
              value={settings.subtitleBackground}
              onChange={(v) => onChange({ subtitleBackground: v })}
            />
            <Text style={styles.label}>{t.font}</Text>
            <Chips<SubtitleFont>
              options={[
                { value: 'sansSerif', label: t.fontSans },
                { value: 'serif', label: t.fontSerif },
                { value: 'monoSansSerif', label: t.fontMono },
                { value: 'casual', label: t.fontCasual },
                { value: 'smallCaps', label: t.fontSmallCaps },
              ]}
              value={settings.subtitleFont}
              onChange={(v) => onChange({ subtitleFont: v })}
            />
            <Text style={styles.muted}>{t.styleHint}</Text>
            <Button
              label={t.resetStyle}
              kind="ghost"
              small
              disabled={JSON.stringify(lookFromSettings(settings)) === JSON.stringify(STANDARD_LOOK)}
              onPress={() => onChange(lookToSettings(STANDARD_LOOK))}
            />
          </Card>

          <Card title={t.relay}>
            <Text style={styles.muted}>{t.relayShort}</Text>
            <Text style={[styles.text, { color: colors.ok }]}>{usingShared ? t.relayShared : t.relayOwn}</Text>
            {usingShared ? (
              <>
                <Button label={t.ownRelay} onPress={openDeploy} />
                <Text style={[styles.muted, { fontSize: 12 }]}>{t.ownRelayHint}</Text>
              </>
            ) : (
              <Button
                label={t.useSharedRelay}
                small
                onPress={() => {
                  setRelayInput(SHARED_RELAY)
                  onChange({ relayUrl: SHARED_RELAY })
                }}
              />
            )}
          </Card>

          <Pressable
            accessibilityRole="button"
            onPress={() => setShowMore((v) => !v)}
            style={({ pressed }) => [styles.row, { justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 4 }, pressed && { opacity: 0.7 }]}
          >
            <Text style={[styles.text, { color: colors.accent }]}>{t.moreSettings}</Text>
            <Text style={{ color: colors.muted, fontSize: 18 }}>{showMore ? '⌃' : '⌄'}</Text>
          </Pressable>

          {showMore && (
            <>
          <Card title={t.playback}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={[styles.text, { flex: 1 }]}>{t.autoNext}</Text>
              <Switch
                value={settings.autoNext}
                onValueChange={(v) => onChange({ autoNext: v })}
                trackColor={{ true: colors.accent, false: '#2C303C' }}
              />
            </View>
          </Card>

          <Card title={t.addons}>
            <Text style={styles.muted}>{t.addonHint}</Text>
            {settings.addons.map((a) => (
              <View key={a} style={[styles.row, { justifyContent: 'space-between' }]}>
                <Text style={[styles.text, { flex: 1, fontSize: 14 }]} numberOfLines={1}>
                  {addonBase(a).replace(/^https?:\/\//, '')}
                </Text>
                <Button
                  label="✕"
                  small
                  onPress={() => onChange({ addons: settings.addons.filter((x) => x !== a) })}
                  disabled={settings.addons.length <= 1}
                />
              </View>
            ))}
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="https://…/manifest.json"
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                value={addonInput}
                onChangeText={setAddonInput}
              />
              <Button
                label={t.addAddon}
                small
                disabled={!/^(https?|stremio):\/\//i.test(addonInput.trim())}
                onPress={() => {
                  onChange({ addons: [...new Set([...settings.addons, addonInput.trim()])] })
                  setAddonInput('')
                }}
              />
            </View>
          </Card>

          <Card title={t.streamAddons}>
            <Text style={styles.muted}>{t.streamAddonHint}</Text>
            {settings.detectedAddon && (
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <Text style={[styles.text, { flex: 1, fontSize: 14 }]} numberOfLines={1}>
                  {serviceOf(settings.detectedAddon)?.name ?? addonBase(settings.detectedAddon).replace(/^https?:\/\//, '').split('/')[0]}
                  <Text style={styles.muted}>{`  ${t.foundAutomatically}`}</Text>
                </Text>
                <Button label="✕" small onPress={() => onChange({ detectedAddon: null })} />
              </View>
            )}
            {settings.streamAddons.map((a) => (
              <View key={a} style={[styles.row, { justifyContent: 'space-between' }]}>
                <Text style={[styles.text, { flex: 1, fontSize: 14 }]} numberOfLines={1}>
                  {/* Hide debrid keys and other config: show only the service or host. */}
                  {serviceOf(a)?.name ?? addonBase(a).replace(/^https?:\/\//, '').split('/')[0]}
                </Text>
                <Button label="✕" small onPress={() => onChange({ streamAddons: settings.streamAddons.filter((x) => x !== a) })} />
              </View>
            ))}

            <Text style={[styles.label, { marginTop: 4 }]}>{t.addService}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setServicesOpen((v) => !v)}
              style={({ pressed }) => [styles.row, styles.selectRow, pressed && { opacity: 0.7 }]}
            >
              <Text style={[styles.text, { flex: 1 }]}>{service.name || t.otherService}</Text>
              <Text style={{ color: colors.muted, fontSize: 18 }}>{servicesOpen ? '⌃' : '⌄'}</Text>
            </Pressable>
            {servicesOpen &&
              STREAM_SERVICES.filter((x) => x.key !== service.key).map((x) => (
                <Pressable
                  key={x.key}
                  accessibilityRole="button"
                  onPress={() => {
                    setService(x)
                    setServicesOpen(false)
                  }}
                  style={({ pressed }) => [styles.row, styles.selectRow, pressed && { opacity: 0.7 }]}
                >
                  <Text style={[styles.text, { flex: 1 }]}>{x.name || t.otherService}</Text>
                </Pressable>
              ))}
            <Text style={styles.muted}>{service.configure ? t.serviceSteps.replace('{name}', service.name) : t.otherServiceSteps}</Text>
            {service.configure && (
              <Button label={t.openServiceSetup.replace('{name}', service.name)} onPress={() => Linking.openURL(service.configure!).catch(() => {})} />
            )}
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="…/manifest.json"
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                value={streamAddonInput}
                onChangeText={setStreamAddonInput}
              />
              <Button
                label={t.addAddon}
                small
                disabled={!/^(https?|stremio):\/\//i.test(streamAddonInput.trim())}
                onPress={() => {
                  onChange({ streamAddons: [...new Set([...settings.streamAddons, streamAddonInput.trim()])] })
                  setStreamAddonInput('')
                }}
              />
            </View>
          </Card>

          <RealDebridCard rdAuth={settings.rdAuth} onChange={(rdAuth) => onChange({ rdAuth })} />

          <Card title={t.relayAddress}>
            <TextInput
              style={styles.input}
              placeholder="https://stremcastio-relay.example.workers.dev"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              value={relayInput}
              onChangeText={setRelayInput}
              onEndEditing={saveRelay}
            />
            <View style={styles.row}>
              <Button label={t.test} small onPress={saveRelay} loading={relayState === 'testing'} />
              {relayState === 'ok' && <Text style={{ color: colors.ok }}>✓ {t.relayOk}</Text>}
              {relayState === 'fail' && <Text style={{ color: colors.danger }}>✕ {t.relayFail}</Text>}
            </View>
          </Card>

          <Card title={t.howTo}>
            <Button label={t.showIntro} small onPress={() => onChange({ onboarded: false })} />
          </Card>

          <Card title="Info">
            <Text style={styles.muted} selectable>
              StremCastio {Constants.expoConfig?.version ?? '?'}
              {Platform.OS === 'ios' && Constants.expoConfig?.ios?.buildNumber ? ` (${Constants.expoConfig.ios.buildNumber})` : ''}
            </Text>
            <Text style={[styles.muted, { fontSize: 12 }]}>{t.fanProject}</Text>
            {diagnostics ? (
              <Text style={[styles.muted, { fontSize: 11 }]} selectable>
                {diagnostics}
              </Text>
            ) : null}
            <Button
              label={t.reportProblem}
              kind="primary"
              small
              onPress={() =>
                Linking.openURL(
                  reportUrl({
                    version: `${Constants.expoConfig?.version ?? '?'} (${Constants.expoConfig?.ios?.buildNumber ?? Constants.expoConfig?.android?.versionCode ?? '?'})`,
                    platform: `${Platform.OS} ${Platform.Version}`,
                    diagnostics,
                  }),
                ).catch(() => {})
              }
            />
            <Text style={[styles.muted, { fontSize: 12 }]}>{t.reportHint}</Text>
            <Button
              label={copiedDiag ? t.linkCopied : t.copyDiagnostics}
              small
              onPress={async () => {
                const version = `StremCastio ${Constants.expoConfig?.version ?? '?'} (${Constants.expoConfig?.ios?.buildNumber ?? Constants.expoConfig?.android?.versionCode ?? '?'}) ${Platform.OS}`
                await Clipboard.setStringAsync([version, diagnostics ?? ''].join('\n'))
                setCopiedDiag(true)
              }}
            />
          </Card>
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      <LanguagePicker
        visible={picker === 'app'}
        title={t.appLanguage}
        items={APP_LANGUAGES.map((l) => ({ ...l, english: englishName(l.key) }))}
        selected={[settings.appLanguage]}
        onPick={(key) => onChange({ appLanguage: key })}
        onClose={() => setPicker(null)}
      />
      <LanguagePicker
        visible={picker === 'subs'}
        title={t.addLanguage}
        items={LANGUAGE_CHOICES.filter((l) => !settings.languages.includes(l.key))}
        onPick={(key) => onChange({ languages: [...settings.languages, key] })}
        onClose={() => setPicker(null)}
      />
    </Modal>
  )
}
