import { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Pressable,
  Keyboard,
  KeyboardAvoidingView,
  ActivityIndicator,
  ScrollView,
  Platform,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import useAuthStore from '../../store/authStore';
import { useAppTheme } from '../../store/themeStore';
import {
  validateEmail,
  validatePassword,
  validateName,
  validateUsername,
} from '../../utils/validation';
import GoogleSignInButton from '../../components/GoogleSignInButton';

export default function SignupScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const register = useAuthStore((state) => state.register);
  const loading = useAuthStore((state) => state.loading);

  const nameInputRef = useRef(null);
  const usernameInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const confirmPasswordInputRef = useRef(null);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [focusedField, setFocusedField] = useState(null);

  const handleSignup = async () => {
    setErrorMessage('');

    if (!name.trim() || !username.trim() || !email.trim() || !password || !confirmPassword) {
      setErrorMessage('Please fill in all fields.');
      return;
    }

    if (!validateName(name.trim())) {
      setErrorMessage('Full Name must be at least 3 characters.');
      return;
    }

    if (!validateUsername(username.trim())) {
      setErrorMessage('Username must be at least 3 characters (letters, numbers, underscores).');
      return;
    }

    if (!validateEmail(email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!validatePassword(password)) {
      setErrorMessage('Password must be 8+ chars with uppercase, lowercase, number & special char.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify.');
      return;
    }

    const res = await register(name.trim(), username.trim(), email.trim(), password);
    if (!res.success) {
      setErrorMessage(res.message || 'Signup failed. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 24,
            paddingTop: insets.top > 0 ? insets.top + 20 : 36,
            paddingBottom: insets.bottom > 0 ? insets.bottom + 36 : 48,
          }}>
          {/* Top Brand Logo */}
          <View className="mb-6 items-center">
            <View
              className="h-16 w-24 items-center justify-center rounded-xl border overflow-hidden"
              style={{ borderColor: colors.borderStrong }}>
              <Image
                source={require('../../assets/logo-icon.png')}
                className="h-full w-full"
                resizeMode="cover"
              />
            </View>
          </View>

          <Text className="text-3xl font-bold text-center" style={{ color: colors.text }}>
            Create Account
          </Text>
          <Text
            className="mb-8 text-center text-sm font-medium"
            style={{ color: colors.textMuted }}>
            Join FitNova and kickstart your transformation
          </Text>

          {/* Full Name */}
          <Pressable
            onPress={() => nameInputRef.current?.focus()}
            className="mb-4 h-14 flex-row items-center rounded-2xl border px-4 shadow-sm"
            style={{
              backgroundColor: colors.surfaceAlt,
              borderColor: focusedField === 'name' ? colors.primary : colors.borderStrong,
            }}>
            <Ionicons
              name="person-outline"
              size={20}
              color={focusedField === 'name' ? colors.primary : colors.textMuted}
            />
            <TextInput
              ref={nameInputRef}
              placeholder="Full Name"
              placeholderTextColor={colors.textMuted}
              value={name}
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
              onChangeText={(text) => {
                setName(text);
                if (errorMessage) setErrorMessage('');
              }}
              className="flex-1 h-full ml-3 text-md"
              style={{
                color: colors.text,
                paddingTop: 0,
                paddingBottom: 0,
                marginTop: 0,
                marginBottom: 0,
                textAlignVertical: 'center',
              }}
            />
          </Pressable>

          {/* Username */}
          <Pressable
            onPress={() => usernameInputRef.current?.focus()}
            className="mb-4 h-14 flex-row items-center rounded-2xl border px-4 shadow-sm"
            style={{
              backgroundColor: colors.surfaceAlt,
              borderColor: focusedField === 'username' ? colors.primary : colors.borderStrong,
            }}>
            <Ionicons
              name="at-outline"
              size={20}
              color={focusedField === 'username' ? colors.primary : colors.textMuted}
            />
            <TextInput
              ref={usernameInputRef}
              placeholder="Username"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              value={username}
              onFocus={() => setFocusedField('username')}
              onBlur={() => setFocusedField(null)}
              onChangeText={(text) => {
                setUsername(text);
                if (errorMessage) setErrorMessage('');
              }}
              className="flex-1 h-full ml-3 text-md"
              style={{
                color: colors.text,
                paddingTop: 0,
                paddingBottom: 0,
                marginTop: 0,
                marginBottom: 0,
                textAlignVertical: 'center',
              }}
            />
          </Pressable>

          {/* Email */}
          <Pressable
            onPress={() => emailInputRef.current?.focus()}
            className="mb-4 h-14 flex-row items-center rounded-2xl border px-4 shadow-sm"
            style={{
              backgroundColor: colors.surfaceAlt,
              borderColor: focusedField === 'email' ? colors.primary : colors.borderStrong,
            }}>
            <Ionicons
              name="mail-outline"
              size={20}
              color={focusedField === 'email' ? colors.primary : colors.textMuted}
            />
            <TextInput
              ref={emailInputRef}
              placeholder="Email address"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              onChangeText={(text) => {
                setEmail(text);
                if (errorMessage) setErrorMessage('');
              }}
              className="flex-1 h-full ml-3 text-md"
              style={{
                color: colors.text,
                paddingTop: 0,
                paddingBottom: 0,
                marginTop: 0,
                marginBottom: 0,
                textAlignVertical: 'center',
              }}
            />
          </Pressable>

          {/* Password */}
          <Pressable
            onPress={() => passwordInputRef.current?.focus()}
            className="mb-4 h-14 flex-row items-center rounded-2xl border px-4 shadow-sm"
            style={{
              backgroundColor: colors.surfaceAlt,
              borderColor: focusedField === 'password' ? colors.primary : colors.borderStrong,
            }}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color={focusedField === 'password' ? colors.primary : colors.textMuted}
            />
            <TextInput
              ref={passwordInputRef}
              placeholder="Password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showPassword}
              value={password}
              onFocus={() => setFocusedField('password')}
              onBlur={() => setFocusedField(null)}
              onChangeText={(text) => {
                setPassword(text);
                if (errorMessage) setErrorMessage('');
              }}
              className="flex-1 h-full ml-3 text-md"
              style={{
                color: colors.text,
                paddingTop: 0,
                paddingBottom: 0,
                marginTop: 0,
                marginBottom: 0,
                textAlignVertical: 'center',
              }}
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              className="p-1">
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={focusedField === 'password' ? colors.primary : colors.textMuted}
              />
            </TouchableOpacity>
          </Pressable>

          {/* Confirm Password */}
          <Pressable
            onPress={() => confirmPasswordInputRef.current?.focus()}
            className="mb-4 h-14 flex-row items-center rounded-2xl border px-4 shadow-sm"
            style={{
              backgroundColor: colors.surfaceAlt,
              borderColor:
                focusedField === 'confirmPassword' ? colors.primary : colors.borderStrong,
            }}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={focusedField === 'confirmPassword' ? colors.primary : colors.textMuted}
            />
            <TextInput
              ref={confirmPasswordInputRef}
              placeholder="Confirm Password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showConfirmPassword}
              value={confirmPassword}
              onFocus={() => setFocusedField('confirmPassword')}
              onBlur={() => setFocusedField(null)}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errorMessage) setErrorMessage('');
              }}
              className="flex-1 h-full ml-3 text-md"
              style={{
                color: colors.text,
                paddingTop: 0,
                paddingBottom: 0,
                marginTop: 0,
                marginBottom: 0,
                textAlignVertical: 'center',
              }}
            />
            <TouchableOpacity
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              className="p-1">
              <Ionicons
                name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={focusedField === 'confirmPassword' ? colors.primary : colors.textMuted}
              />
            </TouchableOpacity>
          </Pressable>

          {/* Inline Error Message */}
          {errorMessage ? (
            <View className="mb-4 flex-row items-center rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 shadow-xs">
              <Ionicons name="alert-circle" size={18} color="#EF4444" />
              <Text className="ml-2.5 flex-1 text-xs font-semibold text-red-400">
                {errorMessage}
              </Text>
            </View>
          ) : null}

          {/* Sign Up Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSignup}
            disabled={loading}
            className="items-center rounded-2xl bg-[#2D9CDB] py-4 shadow-lg shadow-[#2D9CDB]/30 border border-[#2D9CDB]/40 mt-2">
            {loading ? (
              <ActivityIndicator color="#121417" />
            ) : (
              <Text className="text-base font-black text-[#121417]">Sign Up</Text>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View className="my-6 flex-row items-center">
            <View className="flex-1 h-[1px]" style={{ backgroundColor: colors.borderStrong }} />
            <Text
              className="mx-4 text-xs font-semibold uppercase tracking-wider"
              style={{ color: colors.textMuted }}>
              or
            </Text>
            <View className="flex-1 h-[1px]" style={{ backgroundColor: colors.borderStrong }} />
          </View>

          {/* Google Sign-In Button */}
          <GoogleSignInButton
            text="Sign up with Google"
            onError={(msg) => setErrorMessage(msg)}
          />

          <TouchableOpacity onPress={() => navigation.navigate('Login')} className="mt-6 mb-8">
            <Text
              className="text-center text-sm font-medium"
              style={{ color: colors.textMuted }}>
              Already have an account?{' '}
              <Text className="font-bold" style={{ color: colors.primary }}>
                Login
              </Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}
