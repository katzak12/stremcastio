Pod::Spec.new do |s|
  s.name           = 'PasteboardState'
  s.version        = '1.0.0'
  s.summary        = 'Reads UIPasteboard.changeCount (no paste prompt).'
  s.description    = 'Lets StremCastio tell whether something new was copied, without reading the clipboard.'
  s.author         = 'StremCastio'
  s.homepage       = 'https://github.com/katzak12/stremcastio'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,mm,swift}'
end
