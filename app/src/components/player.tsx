// Building blocks of the main screen and the remote: rows, sheets, the seek bar, the cast icon, the
// next-episode countdown. Kept apart from App.tsx so that file holds the casting logic.

import { useState, type ReactNode } from 'react'
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { CastButton } from 'react-native-google-cast'
import { t } from '../lib/i18n'
import { formatClock, formatRuntime, type MediaDetails } from '../lib/meta'
import type { StreamInfo } from '../lib/stream'
import { Badge, Button, colors, styles } from './ui'

export const ICON_SIZE = 32

export function NextCountdown({
  label,
  seconds,
  total = 20,
  onPlay,
  onCancel,
}: {
  label: string
  seconds: number
  /** Length of the countdown, for the bar that runs out. */
  total?: number
  onPlay: () => void
  onCancel: () => void
}) {
  const left = Math.max(0, Math.min(1, seconds / total))
  return (
    <View
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 28,
        borderRadius: 18,
        backgroundColor: '#242733',
        borderWidth: 1,
        borderColor: colors.accent,
        padding: 14,
        gap: 10,
      }}
    >
      <Text style={[styles.muted, { fontSize: 12 }]}>{t.nextIn.replace('{s}', String(Math.max(0, seconds)))}</Text>
      <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>
        {label}
      </Text>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: '#2C303C', overflow: 'hidden' }}>
        <View style={{ height: 4, width: `${left * 100}%`, backgroundColor: colors.accent }} />
      </View>
      <View style={styles.row}>
        <Button label={t.playNow} kind="primary" style={{ flex: 1 }} onPress={onPlay} />
        <Button label={t.cancel} onPress={onCancel} />
      </View>
    </View>
  )
}

export function SubtitleRow(props: { active: boolean; onPress: () => void; lang: string; title: string; subtitle?: string }) {
  return (
    <Pressable
      onPress={props.onPress}
      style={[
        styles.row,
        {
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderRadius: 12,
          backgroundColor: props.active ? colors.accentDim : 'transparent',
          borderWidth: 1,
          borderColor: props.active ? colors.accent : 'transparent',
        },
      ]}
    >
      <Badge text={props.lang} tone={props.active ? 'accent' : 'default'} />
      <View style={{ flex: 1 }}>
        <Text style={styles.text} numberOfLines={1}>
          {props.title}
        </Text>
        {props.subtitle ? (
          <Text style={[styles.muted, { fontSize: 12 }]} numberOfLines={1}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      {props.active && <Text style={{ color: colors.accent, fontSize: 18 }}>✓</Text>}
    </Pressable>
  )
}

export function VideoInfo({ stream, details }: { stream: StreamInfo; details: MediaDetails | null }) {
  const episodeCode =
    stream.season !== undefined
      ? `S${String(stream.season).padStart(2, '0')}E${String(stream.episode ?? 0).padStart(2, '0')}`
      : undefined
  const facts = [
    details?.year ?? (stream.year ? String(stream.year) : undefined),
    formatRuntime(details?.runtimeMinutes),
    ...(details?.genres ?? []).slice(0, 2),
  ].filter(Boolean)

  return (
    <View style={{ gap: 10 }}>
      {details?.image ? (
        <Image
          source={{ uri: details.image }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: '#11131A' }}
        />
      ) : null}
      <View style={{ gap: 4 }}>
        <Text style={[styles.text, { fontSize: 19, fontWeight: '700' }]}>{details?.name ?? stream.title}</Text>
        {episodeCode ? (
          <Text style={[styles.text, { color: colors.muted }]}>
            {episodeCode}
            {details?.episodeTitle ? ` · ${details.episodeTitle}` : ''}
          </Text>
        ) : null}
        <View style={[styles.row, { flexWrap: 'wrap', gap: 8 }]}>
          {details?.rating ? (
            <View style={styles.imdb}>
              <Text style={styles.imdbText}>IMDb</Text>
              <Text style={[styles.text, { fontSize: 14, fontWeight: '700' }]}>★ {details.rating.toFixed(1)}</Text>
            </View>
          ) : null}
          {facts.length > 0 && <Text style={styles.muted}>{facts.join(' · ')}</Text>}
        </View>
      </View>
      {details?.description ? (
        <Text style={styles.muted} numberOfLines={3}>
          {details.description}
        </Text>
      ) : null}
      <Text style={[styles.muted, { fontSize: 12 }]} numberOfLines={1}>
        {stream.filename}
      </Text>
      {stream.isLocalOnly && <Text style={{ color: colors.warn }}>{t.localOnly}</Text>}
    </View>
  )
}

/** Tap anywhere on the bar to jump there. */
export function ProgressBar({ position, duration, onSeek, big }: { position: number; duration: number; onSeek: (p: number) => void; big?: boolean }) {
  const bar = big ? 10 : 6
  const knob = big ? 24 : 16
  const [width, setWidth] = useState(0)
  // While dragging, show where you are going; seek once on release.
  const [dragPos, setDragPos] = useState<number | null>(null)
  const shown = dragPos ?? position
  const progress = duration > 0 ? Math.min(1, Math.max(0, shown / duration)) : 0
  const toPos = (x: number) => (width > 0 ? Math.min(1, Math.max(0, x / width)) * duration : 0)
  return (
    <View style={{ gap: 6 }}>
      {/* The whole 48-pt high strip reacts, not just the thin bar; children don't take touches,
          so locationX is always measured from the strip's left edge. */}
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => duration > 0}
        onMoveShouldSetResponder={() => duration > 0}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => setDragPos(toPos(e.nativeEvent.locationX))}
        onResponderMove={(e) => setDragPos(toPos(e.nativeEvent.locationX))}
        onResponderRelease={(e) => {
          onSeek(toPos(e.nativeEvent.locationX))
          setDragPos(null)
        }}
        onResponderTerminate={() => setDragPos(null)}
        style={{ height: 48, justifyContent: 'center' }}
      >
        <View pointerEvents="none" style={{ height: bar, borderRadius: bar / 2, backgroundColor: '#2C303C' }}>
          <View style={{ width: `${progress * 100}%`, height: bar, borderRadius: bar / 2, backgroundColor: colors.accent }} />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: Math.max(0, Math.min(width - knob, progress * width - knob / 2)),
            width: dragPos != null ? knob + 6 : knob,
            height: dragPos != null ? knob + 6 : knob,
            borderRadius: (knob + 6) / 2,
            backgroundColor: colors.text,
          }}
        />
      </View>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={[styles.muted, { fontSize: big ? 15 : 12 }]}>{formatClock(shown)}</Text>
        {duration > 0 && (
          <Text style={[styles.muted, { fontSize: big ? 15 : 12 }]}>
            −{formatClock(duration - shown)}
          </Text>
        )}
      </View>
    </View>
  )
}

/** The Cast icon (shows connecting/connected state) with our own tap action instead of the SDK's sheet. */
export function CastIcon({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Cast" onPress={onPress} hitSlop={12}>
      <View pointerEvents="none">
        <CastButton style={{ width: ICON_SIZE, height: ICON_SIZE, tintColor: colors.text }} />
      </View>
    </Pressable>
  )
}

/** A tappable line: icon, name, current value, chevron. Opens a menu. */
export function OptionRow({ title, value, onPress, loading }: { title: string; value: string; onPress: () => void; loading?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { padding: 12, borderRadius: 12, backgroundColor: '#242733', gap: 10, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={{ color: colors.text, fontWeight: '600' }}>{title}</Text>
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 6 }}>
        {loading && <ActivityIndicator color={colors.accent} size="small" />}
        <Text style={[styles.muted, { flexShrink: 1, textAlign: 'right' }]} numberOfLines={1}>
          {value}
        </Text>
      </View>
      <Text style={[styles.muted, { fontSize: 18 }]}>›</Text>
    </Pressable>
  )
}

/** A line that unfolds its options in place (used inside the remote). */
export function Section(props: { title: string; value: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <View style={{ borderRadius: 12, backgroundColor: '#1B1E27', overflow: 'hidden' }}>
      <Pressable accessibilityRole="button" onPress={props.onToggle} style={[styles.row, { padding: 14, gap: 10 }]}>
        <Text style={{ color: colors.text, fontWeight: '600' }}>{props.title}</Text>
        <Text style={[styles.muted, { flex: 1, textAlign: 'right' }]} numberOfLines={1}>
          {props.value}
        </Text>
        <Text style={[styles.muted, { fontSize: 16 }]}>{props.open ? '⌃' : '⌄'}</Text>
      </Pressable>
      {props.open && <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 12 }}>{props.children}</View>}
    </View>
  )
}

/** A menu sliding up from the bottom. */
export function Sheet(props: { visible: boolean; title: string; onClose: () => void; right?: ReactNode; children: ReactNode }) {
  return (
    <Modal visible={props.visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={props.onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[styles.row, { justifyContent: 'space-between', padding: 16 }]}>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>{props.title}</Text>
          <View style={styles.row}>
            {props.right}
            <Button label={t.done} kind="ghost" small onPress={props.onClose} />
          </View>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40, gap: 8 }} keyboardShouldPersistTaps="handled">
          {props.children}
        </ScrollView>
      </View>
    </Modal>
  )
}

export function RoundButton({ label, onPress, size, primary }: { label: string; onPress: () => void; size: number; primary?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: primary ? colors.accent : '#242733',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ color: colors.text, fontSize: primary ? 30 : 17, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  )
}
