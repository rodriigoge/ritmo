import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  useAnimatedValue,
} from 'react-native';
import Svg from 'react-native-svg';
import { Logo } from '../../design-system/components/Logo/Logo';
import { makeStyles } from '../../design-system/theme/ThemeProvider';
import { spacing } from '../../design-system/tokens/spacing';
import { typography } from '../../design-system/tokens/typography';
import { Pingo } from '../onboarding/illustrations/Pingo';

/**
 * Must match `imageWidth` of expo-splash-screen in app.json: the native
 * splash draws assets/icon/splash-icon.png (Pingo, scaled 4x on a 1024
 * canvas) this size at the center of the window, and this screen draws
 * Pingo in the same spot so the handover is invisible.
 */
export const SPLASH_IMAGE_SIZE = 160;
export const SPLASH_PHRASE = 'Um dia de cada vez.';

/** Long enough to read the name and the phrase on a fast start. */
const MIN_VISIBLE_MS = 1100;
const TEXT_IN_MS = 280;
const FADE_OUT_MS = 260;

/**
 * Launch screen: Pingo, the name and the phrase. Android 12+ only lets the
 * native splash show a centered icon, so the native splash shows Pingo and
 * this screen takes over with him in the same place, adds the text and
 * stays until the app is `ready` (and at least MIN_VISIBLE_MS), then fades
 * into the first screen.
 */
export function BootSplash({ ready }: { ready: boolean }) {
  const styles = useStyles();
  const text = useAnimatedValue(0);
  const opacity = useAnimatedValue(1);
  const [minElapsed, setMinElapsed] = useState(false);
  const [gone, setGone] = useState(false);
  const reduceMotion = useRef<boolean | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!active) return;
        reduceMotion.current = reduce;
        if (reduce) {
          text.setValue(1);
          return;
        }
        Animated.timing(text, {
          toValue: 1,
          duration: TEXT_IN_MS,
          delay: 120,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [text]);

  useEffect(() => {
    if (!ready || !minElapsed) return;
    if (reduceMotion.current !== false) {
      setGone(true);
      return;
    }
    Animated.timing(opacity, {
      toValue: 0,
      duration: FADE_OUT_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => setGone(true));
  }, [ready, minElapsed, opacity]);

  if (gone) return null;

  return (
    <Animated.View
      style={[styles.screen, { opacity }]}
      // Hide the native splash once this identical first frame is laid out.
      onLayout={() => {
        void SplashScreen.hideAsync().catch(() => {});
      }}
      accessible
      accessibilityLabel={`Ritmo. ${SPLASH_PHRASE} Carregando.`}
      accessibilityState={{ busy: true }}
    >
      <Svg
        width={SPLASH_IMAGE_SIZE}
        height={SPLASH_IMAGE_SIZE}
        // The native image is a 1024 canvas with Pingo scaled 4x around its
        // center: 1024 / 4 = 256 units, centered on Pingo's origin.
        viewBox="-128 -128 256 256"
      >
        <Pingo x={0} y={0} pose="wave" />
      </Svg>
      <Animated.View
        style={[
          styles.text,
          {
            opacity: text,
            transform: [
              {
                translateY: text.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Logo height={34} />
        <Text style={styles.phrase}>{SPLASH_PHRASE}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    elevation: 10,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Hangs below Pingo without pushing him off the window's center.
  text: {
    position: 'absolute',
    top: '50%',
    left: spacing.xl,
    right: spacing.xl,
    marginTop: SPLASH_IMAGE_SIZE / 2 + spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  phrase: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
}));
