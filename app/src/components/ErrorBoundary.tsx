import * as Linking from 'expo-linking'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Platform, Text, View } from 'react-native'
import { appVersion } from '../lib/appVersion'
import { lastError, saveError } from '../lib/crashLog'
import { t } from '../lib/i18n'
import { reportUrl } from '../lib/report'
import { Button, colors, styles } from './ui'

/** A rendering error shows a message with "Try again" instead of closing the app; the error is saved for Info. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    saveError(new Error(`${error.message}\n${(info.componentStack ?? '').split('\n').slice(0, 4).join('\n')}`), 'render')
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700', textAlign: 'center' }}>{t.somethingWrong}</Text>
        <Text style={[styles.muted, { textAlign: 'center' }]}>{t.somethingWrongHint}</Text>
        <Button label={t.tryAgain} kind="primary" onPress={() => this.setState({ failed: false })} />
        <Button
          label={t.reportProblem}
          kind="ghost"
          onPress={async () => {
            const error = await lastError()
            Linking.openURL(reportUrl({ version: appVersion(), platform: `${Platform.OS} ${Platform.Version}`, error })).catch(() => {})
          }}
        />
      </View>
    )
  }
}
