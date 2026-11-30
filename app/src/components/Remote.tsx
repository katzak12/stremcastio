// Full-screen remote while a video plays on the TV: poster and title, seek bar, transport buttons, speed, and
// sections that unfold in place (audio, subtitles + sync, up next, sleep timer), "Stop casting" at the bottom.
// It only shows what App.tsx hands it and calls back; all casting logic stays in App.tsx.

import { useState } from 'react'
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { SleepMode } from '../lib/cast'
import { t } from '../lib/i18n'
import { NextCountdown, ProgressBar, RoundButton, Section } from './player'
import { Button, Chips, colors, styles } from './ui'

export type Choice<T extends string | number> = {
  /** Shown on the closed section. */
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}

export type RemoteProps = {
  visible: boolean
  onClose: () => void
  deviceName: string
  poster?: string
  title: string
  /** "S02E01 · Chapter One", only for episodes. */
  subtitle?: string
  position: number
  duration: number
  onSeek: (position: number) => void
  onSeekBy: (seconds: number) => void
  paused: boolean
  onPlayPause: () => void
  playbackRate: number
  onRate: (rate: number) => void
  audio: Choice<number> | null
  subtitles: (Choice<string> & { sync: { offsetMs: number; saved: boolean; onNudge: (deltaMs: number) => void } | null }) | null
  upNext: { label: string; status: 'idle' | 'preparing' | 'notfound' | 'noaddon' | 'ready'; onPlay: () => void } | null
  sleep: Choice<SleepMode>
  onStop: () => void
  /** The last seconds of an episode: "next episode" card with a countdown. */
  nextCountdown?: { label: string; seconds: number; onPlay: () => void; onCancel: () => void } | null
}

const RATES = [0.75, 1, 1.25, 1.5]
const SYNC_STEP_MS = 250

export function Remote(p: RemoteProps) {
  const [open, setOpen] = useState<'audio' | 'subs' | 'next' | 'sleep' | null>(null)
  const toggle = (k: typeof open) => setOpen((cur) => (cur === k ? null : k))

  return (
    <Modal visible={p.visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={p.onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        <View style={[styles.row, { justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10 }]}>
          <Pressable accessibilityLabel={t.done} onPress={p.onClose} hitSlop={16}>
            <Text style={{ color: colors.text, fontSize: 30, lineHeight: 34 }}>⌄</Text>
          </Pressable>
          <Text style={[styles.muted, { flex: 1, textAlign: 'center' }]} numberOfLines={1}>
            {t.casting} {p.deviceName}
          </Text>
          {/* Same width as the close button, so the TV name stays centred. "Stop casting" is at the bottom. */}
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: 60 }}>
          <View style={{ alignItems: 'center', gap: 8 }}>
            {p.poster ? <Image source={{ uri: p.poster }} style={{ width: 150, height: 225, borderRadius: 12 }} /> : null}
            <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }} numberOfLines={2}>
              {p.title}
            </Text>
            {p.subtitle ? <Text style={styles.muted}>{p.subtitle}</Text> : null}
          </View>

          <ProgressBar big position={p.position} duration={p.duration} onSeek={p.onSeek} />

          <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'center' }]}>
            <RoundButton label="−30" size={56} onPress={() => p.onSeekBy(-30)} />
            <RoundButton label="−10" size={64} onPress={() => p.onSeekBy(-10)} />
            <RoundButton label={p.paused ? '▶' : '❚❚'} size={88} primary onPress={p.onPlayPause} />
            <RoundButton label="+10" size={64} onPress={() => p.onSeekBy(10)} />
            <RoundButton label="+30" size={56} onPress={() => p.onSeekBy(30)} />
          </View>

          <Chips
            options={RATES.map((r) => ({ value: r, label: `${r}×` }))}
            value={RATES.includes(p.playbackRate) ? p.playbackRate : 1}
            onChange={p.onRate}
            center
          />

          <View style={{ gap: 10 }}>
            {p.audio && (
              <Section title={t.audio} value={p.audio.label} open={open === 'audio'} onToggle={() => toggle('audio')}>
                <Chips options={p.audio.options} value={p.audio.value} onChange={p.audio.onChange} />
              </Section>
            )}

            {p.subtitles && (
              <Section title={t.subtitlesTitle} value={p.subtitles.label} open={open === 'subs'} onToggle={() => toggle('subs')}>
                <Chips options={p.subtitles.options} value={p.subtitles.value} onChange={p.subtitles.onChange} />
                {p.subtitles.sync && (
                  <View style={{ gap: 8 }}>
                    <Text style={styles.muted}>
                      {t.syncTitle}: {p.subtitles.sync.offsetMs > 0 ? '+' : ''}
                      {(p.subtitles.sync.offsetMs / 1000).toFixed(2)}s{p.subtitles.sync.saved ? ` · ${t.saved}` : ''}
                    </Text>
                    <View style={styles.row}>
                      <Button label={`◀ ${t.earlier}`} small style={{ flex: 1 }} onPress={() => p.subtitles?.sync?.onNudge(-SYNC_STEP_MS)} />
                      <Button label={`${t.later} ▶`} small style={{ flex: 1 }} onPress={() => p.subtitles?.sync?.onNudge(SYNC_STEP_MS)} />
                    </View>
                  </View>
                )}
              </Section>
            )}

            {p.upNext && (
              <Section title={t.upNext} value={p.upNext.label} open={open === 'next'} onToggle={() => toggle('next')}>
                {p.upNext.status === 'preparing' && (
                  <View style={styles.row}>
                    <ActivityIndicator color={colors.accent} size="small" />
                    <Text style={styles.muted}>{t.preparingNext}</Text>
                  </View>
                )}
                {p.upNext.status === 'notfound' && <Text style={styles.muted}>{t.nextNotFound}</Text>}
                {p.upNext.status === 'noaddon' && <Text style={styles.muted}>{t.nextNeedsAddon}</Text>}
                {p.upNext.status !== 'preparing' && p.upNext.status !== 'noaddon' && (
                  <Button label={t.playNow} small onPress={p.upNext.onPlay} />
                )}
              </Section>
            )}

            <Section title={t.sleepTimer} value={p.sleep.label} open={open === 'sleep'} onToggle={() => toggle('sleep')}>
              <Chips<SleepMode> options={p.sleep.options} value={p.sleep.value} onChange={p.sleep.onChange} />
            </Section>
          </View>

          <Button label={t.stopCasting} onPress={p.onStop} />
        </ScrollView>
        {p.nextCountdown && <NextCountdown {...p.nextCountdown} />}
      </SafeAreaView>
    </Modal>
  )
}
