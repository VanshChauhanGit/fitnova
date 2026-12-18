import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  View,
  Alert,
  TurboModuleRegistry,
  NativeModules,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as Crypto from 'expo-crypto';

import API from '../api/axios';
import useAuthStore from '../store/authStore';

const PRODUCTION_GOOGLE_CALLBACK = 'https://fitnova-b.vercel.app/api/auth/google/callback';

function getGoogleRedirectUri() {
  const explicit = process.env.EXPO_PUBLIC_GOOGLE_REDIRECT_URI?.trim();
  if (explicit) {
    return explicit;
  }

  const base = (API.defaults.baseURL || 'https://fitnova-b.vercel.app/api').replace(/\/+$/, '');
  // Google OAuth Web Client IDs reject private LAN IP redirect URIs (e.g. http://192.168.x.x)
  const isPrivateIp = /^http:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(base);
  if (isPrivateIp) {
    return PRODUCTION_GOOGLE_CALLBACK;
  }
  return `${base}/auth/google/callback`;
}

function parseAuthParams(url) {
  const params = {};
  if (!url) return params;
  const [beforeHash, hashPart] = url.split('#');
  const queryPart = beforeHash.includes('?') ? beforeHash.split('?').slice(1).join('?') : '';
  for (const part of [queryPart, hashPart]) {
    if (!part) continue;
    const searchParams = new URLSearchParams(part);
    searchParams.forEach((value, key) => {
      params[key] = value;
    });
  }
  return params;
}

WebBrowser.maybeCompleteAuthSession();

// Safely check if native @react-native-google-signin/google-signin is registered in binary
let cachedNativeModule = undefined;
function getNativeGoogleSignin() {
  if (cachedNativeModule !== undefined) {
    return cachedNativeModule;
  }
  try {
    // Use non-throwing .get(...) check so Expo Go doesn't trigger getEnforcing
    const isRegistered =
      Boolean(TurboModuleRegistry?.get?.('RNGoogleSignin')) ||
      Boolean(NativeModules?.RNGoogleSignin);

    if (isRegistered) {
      const mod = require('@react-native-google-signin/google-signin');
      if (mod && mod.GoogleSignin) {
        cachedNativeModule = mod;
        return cachedNativeModule;
      }
    }
  } catch (_e) {
    // Failsafe in case of any native registry anomalies
  }
  cachedNativeModule = null;
  return null;
}

function GoogleIcon({ size = 20 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.79l7.97-6.2z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <Path fill="none" d="M0 0h48v48H0z" />
    </Svg>
  );
}

export default function GoogleSignInButton({
  text = 'Continue with Google',
  onError,
  onSuccess,
  style,
}) {
  const googleLogin = useAuthStore((state) => state.googleLogin);
  const storeLoading = useAuthStore((state) => state.loading);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const webClientId =
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || undefined;
  const iosClientId =
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || undefined;

  // Initialize native GoogleSignin if available in binary
  useEffect(() => {
    const nativeMod = getNativeGoogleSignin();
    if (nativeMod?.GoogleSignin) {
      try {
        nativeMod.GoogleSignin.configure({
          webClientId,
          iosClientId,
          offlineAccess: false,
        });
      } catch (e) {
        console.warn('GoogleSignin configure warning:', e);
      }
    }
  }, [webClientId, iosClientId]);

  const handlePress = async () => {
    if (!webClientId) {
      Alert.alert(
        'Google Client ID Required',
        'Please configure EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in your frontend .env file.'
      );
      return;
    }

    const nativeMod = getNativeGoogleSignin();

    setIsSubmitting(true);
    try {
      if (nativeMod?.GoogleSignin) {
        // Native build path
        await nativeMod.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const res = await nativeMod.GoogleSignin.signIn();

        const success = nativeMod.isSuccessResponse ? nativeMod.isSuccessResponse(res) : Boolean(res?.data);
        if (success) {
          const { idToken, user } = res.data || res;
          const loginRes = await googleLogin({
            idToken,
            user: {
              id: user?.id,
              email: user?.email,
              name: user?.name,
              photo: user?.photo,
            },
          });

          if (!loginRes?.success) {
            onError?.(loginRes?.message || 'Google Sign-In failed.');
          } else {
            onSuccess?.();
          }
        }
      } else {
        // Expo Go / Web fallback path via HTTPS backend OAuth callback proxy
        const returnUrl = AuthSession.makeRedirectUri();
        const redirectUri = getGoogleRedirectUri();
        const nonce = Crypto.randomUUID();
        const csrfState = Crypto.randomUUID();
        const state = JSON.stringify({ r: returnUrl, s: csrfState });

        const authParams = new URLSearchParams({
          client_id: webClientId,
          redirect_uri: redirectUri,
          response_type: 'id_token token',
          scope: 'openid profile email',
          nonce,
          state,
          prompt: 'select_account',
        });

        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`;
        const result = await WebBrowser.openAuthSessionAsync(authUrl, returnUrl);

        if (result.type === 'success' && result.url) {
          const params = parseAuthParams(result.url);

          if (params.error) {
            onError?.(params.error_description || params.error || 'Google Sign-In failed.');
            return;
          }

          let returnedCsrf = '';
          try {
            returnedCsrf = JSON.parse(params.state || '{}')?.s || '';
          } catch (_e) {}

          if (returnedCsrf !== csrfState) {
            onError?.('Google Sign-In state verification failed. Please try again.');
            return;
          }

          const loginRes = await googleLogin({
            idToken: params.id_token,
            accessToken: params.access_token,
          });

          if (!loginRes?.success) {
            onError?.(loginRes?.message || 'Google Sign-In failed.');
          } else {
            onSuccess?.();
          }
        } else if (result.type !== 'cancel' && result.type !== 'dismiss') {
          onError?.('Google Sign-In was interrupted.');
        }
      }
    } catch (err) {
      const nativeMod = getNativeGoogleSignin();
      if (nativeMod?.isErrorWithCode && nativeMod.isErrorWithCode(err)) {
        switch (err.code) {
          case nativeMod.statusCodes.SIGN_IN_CANCELLED:
            break;
          case nativeMod.statusCodes.IN_PROGRESS:
            onError?.('Google Sign-In is already in progress.');
            break;
          case nativeMod.statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
            onError?.('Google Play Services is not available or outdated.');
            break;
          default:
            onError?.(err.message || 'Google Sign-In failed.');
        }
      } else {
        const msg = err?.message || '';
        if (
          msg.includes('turboModule') ||
          msg.includes('null') ||
          msg.includes('NativeModule') ||
          msg.includes('RNGoogleSignin')
        ) {
          Alert.alert(
            'Standalone Build Required',
            'Native Google Sign-In requires an Android APK or Development Build and cannot run inside standard Expo Go.\n\nRun "npx eas build -p android --profile preview" to generate your installable APK.'
          );
        } else {
          onError?.(msg || 'An error occurred during Google Sign-In.');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = storeLoading || isSubmitting;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      disabled={isLoading}
      className="flex-row items-center justify-center h-14 rounded-2xl border border-[#2D333B] bg-[#1F2328] px-4 shadow-sm"
      style={style}>
      {isLoading ? (
        <ActivityIndicator color="#E8EAED" size="small" />
      ) : (
        <>
          <View className="mr-3">
            <GoogleIcon size={20} />
          </View>
          <Text className="text-base font-semibold text-[#E8EAED]">
            {text}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}
