/* eslint-disable import/first */
import { LogBox } from 'react-native';

// Suppress known third-party library deprecation warnings (e.g. NativeWind / react-native-css-interop)
LogBox.ignoreLogs([
  'ImageBackground is deprecated',
  '`ImagePicker.MediaTypeOptions` have been deprecated',
]);

const _originalWarn = console.warn;
console.warn = (...args) => {
  const message = typeof args[0] === 'string' ? args[0] : '';
  if (
    message.includes('ImageBackground is deprecated') ||
    message.includes('MediaTypeOptions')
  ) {
    return;
  }
  _originalWarn(...args);
};

import registerRootComponent from 'expo/src/launch/registerRootComponent';
import App from './App';

registerRootComponent(App);
