import 'react-native-url-polyfill/auto';
import { registerRootComponent } from 'expo';

import App from './src/App';
import { installGlobalErrorLog } from './src/lib/crashLog';

installGlobalErrorLog();

registerRootComponent(App);
