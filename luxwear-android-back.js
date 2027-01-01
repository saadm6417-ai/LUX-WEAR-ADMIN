import { App } from 'https://esm.sh/@capacitor/app@7.0.1';

const capacitor = window.Capacitor;
if (capacitor?.isNativePlatform?.()) {
  window.luxWearExitApp = () => App.exitApp();
  App.addListener('backButton', () => {
    window.dispatchEvent(new Event('luxwear:android-back'));
  }).catch(error => console.warn('LUX WEAR Android back listener:', error));
}
