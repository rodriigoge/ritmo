import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  View,
  useAnimatedValue,
} from 'react-native';
import { makeStyles } from '../../theme/ThemeProvider';
import { fontFamilies } from '../../tokens/typography';

/** Height of one row; the selected row sits in the middle of the wheel. */
export const WHEEL_ITEM_HEIGHT = 52;
/** Rows visible at once (odd, so one is centered). */
export const WHEEL_VISIBLE_ITEMS = 5;
export const WHEEL_HEIGHT = WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE_ITEMS;

const PAD = WHEEL_ITEM_HEIGHT * Math.floor(WHEEL_VISIBLE_ITEMS / 2);

/**
 * A scrolling column of values that snaps to one row, with the rows
 * fading and shrinking away from the center. It draws no selection band:
 * the parent paints one behind all its wheels (see WHEEL_ITEM_HEIGHT).
 * Screen readers get it as one adjustable control (swipe up / down).
 */
export function WheelPicker({
  values,
  selectedIndex,
  onChange,
  accessibilityLabel,
  width = 88,
}: {
  values: readonly string[];
  selectedIndex: number;
  onChange: (index: number) => void;
  accessibilityLabel: string;
  width?: number;
}) {
  const styles = useStyles();
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useAnimatedValue(selectedIndex * WHEEL_ITEM_HEIGHT);
  const current = useRef(selectedIndex);
  // True while the wheel moves because of code (a preset, a screen reader
  // action), so it neither buzzes nor reports the rows it passes over.
  const silent = useRef(false);
  const last = values.length - 1;

  function scrollToIndex(index: number, animated: boolean) {
    scrollRef.current?.scrollTo({ y: index * WHEEL_ITEM_HEIGHT, animated });
  }

  // Follows changes made outside the wheel.
  useEffect(() => {
    if (selectedIndex === current.current) return;
    current.current = selectedIndex;
    silent.current = true;
    scrollToIndex(selectedIndex, true);
  }, [selectedIndex]);

  function select(index: number) {
    const next = Math.min(last, Math.max(0, index));
    if (next === current.current) return;
    current.current = next;
    onChange(next);
  }

  // The offset is driven on the native thread; this listener only tracks
  // which row is centered, to tick and report it while the user scrolls.
  const report = useRef(onChange);
  useEffect(() => {
    report.current = onChange;
  });
  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      if (silent.current) return;
      const index = Math.min(
        last,
        Math.max(0, Math.round(value / WHEEL_ITEM_HEIGHT)),
      );
      if (index === current.current) return;
      current.current = index;
      void Haptics.selectionAsync().catch(() => {});
      report.current(index);
    });
    return () => scrollY.removeListener(id);
  }, [scrollY, last]);

  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
      }),
    [scrollY],
  );

  function step(delta: number) {
    const next = Math.min(last, Math.max(0, current.current + delta));
    if (next === current.current) return;
    silent.current = true;
    select(next);
    scrollToIndex(next, true);
  }

  return (
    <View
      style={[styles.wheel, { width }]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: values[selectedIndex] }}
      accessibilityActions={[
        { name: 'increment', label: 'Aumentar' },
        { name: 'decrement', label: 'Diminuir' },
      ]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment') step(1);
        if (event.nativeEvent.actionName === 'decrement') step(-1);
      }}
    >
      <Animated.ScrollView
        ref={scrollRef}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        decelerationRate="fast"
        scrollEventThrottle={16}
        contentOffset={{ x: 0, y: selectedIndex * WHEEL_ITEM_HEIGHT }}
        contentContainerStyle={styles.content}
        onLayout={() => scrollToIndex(current.current, false)}
        onScrollBeginDrag={() => {
          silent.current = false;
        }}
        onScroll={onScroll}
      >
        {values.map((value, index) => {
          const center = index * WHEEL_ITEM_HEIGHT;
          const range = [
            center - 2 * WHEEL_ITEM_HEIGHT,
            center - WHEEL_ITEM_HEIGHT,
            center,
            center + WHEEL_ITEM_HEIGHT,
            center + 2 * WHEEL_ITEM_HEIGHT,
          ];
          return (
            <Pressable
              key={value}
              accessible={false}
              importantForAccessibility="no"
              onPress={() => {
                silent.current = true;
                select(index);
                scrollToIndex(index, true);
              }}
              style={styles.item}
            >
              <Animated.Text
                style={[
                  styles.text,
                  {
                    opacity: scrollY.interpolate({
                      inputRange: range,
                      outputRange: [0.18, 0.42, 1, 0.42, 0.18],
                      extrapolate: 'clamp',
                    }),
                    transform: [
                      {
                        scale: scrollY.interpolate({
                          inputRange: range,
                          outputRange: [0.78, 0.88, 1, 0.88, 0.78],
                          extrapolate: 'clamp',
                        }),
                      },
                    ],
                  },
                ]}
              >
                {value}
              </Animated.Text>
            </Pressable>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wheel: { height: WHEEL_HEIGHT },
  content: { paddingVertical: PAD },
  item: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: fontFamilies.bold,
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -0.6,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
}));
