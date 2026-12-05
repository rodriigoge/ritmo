import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../design-system/components/Button/Button';
import {
  FloatingSheet,
  type FloatingSheetHandle,
} from '../../design-system/components/FloatingSheet/FloatingSheet';
import {
  WHEEL_HEIGHT,
  WHEEL_ITEM_HEIGHT,
  WheelPicker,
} from '../../design-system/components/WheelPicker/WheelPicker';
import { makeStyles } from '../../design-system/theme/ThemeProvider';
import { controls } from '../../design-system/tokens/controls';
import { spacing } from '../../design-system/tokens/spacing';
import {
  fontFamilies,
  typography,
} from '../../design-system/tokens/typography';
import { formatReminderTime } from './reminderSettings';

const pad = (value: number) => String(value).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, hour) => pad(hour));
const MINUTES = Array.from({ length: 60 }, (_, minute) => pad(minute));

/** Common moments for a daily check-in, one tap away. */
const PRESETS = [
  { hour: 8, minute: 0 },
  { hour: 12, minute: 0 },
  { hour: 18, minute: 0 },
  { hour: 21, minute: 0 },
];

/**
 * Hour and minute wheels in the app's floating card. Nothing is saved until
 * "Salvar"; closing the card keeps the old time.
 */
export function TimePickerSheet({
  hour: initialHour,
  minute: initialMinute,
  onClose,
  onSave,
}: {
  hour: number;
  minute: number;
  onClose: () => void;
  onSave: (hour: number, minute: number) => void;
}) {
  const styles = useStyles();
  const sheet = useRef<FloatingSheetHandle>(null);
  const [hour, setHour] = useState(initialHour);
  const [minute, setMinute] = useState(initialMinute);
  const time = formatReminderTime({ enabled: true, hour, minute });

  return (
    <FloatingSheet ref={sheet} title="Horário" onClose={onClose}>
      <View style={styles.wheels}>
        <View pointerEvents="none" style={styles.band} />
        <WheelPicker
          values={HOURS}
          selectedIndex={hour}
          onChange={setHour}
          accessibilityLabel="Hora"
        />
        <Text style={styles.colon} importantForAccessibility="no">
          :
        </Text>
        <WheelPicker
          values={MINUTES}
          selectedIndex={minute}
          onChange={setMinute}
          accessibilityLabel="Minuto"
        />
      </View>

      <View style={styles.presets}>
        {PRESETS.map((preset) => {
          const label = formatReminderTime({ enabled: true, ...preset });
          const selected = preset.hour === hour && preset.minute === minute;
          return (
            <Pressable
              key={label}
              onPress={() => {
                setHour(preset.hour);
                setMinute(preset.minute);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Usar ${label}`}
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextOn]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.summary}>Todo dia às {time}</Text>

      <Button
        label="Salvar"
        onPress={() =>
          sheet.current?.close(() => {
            onClose();
            onSave(hour, minute);
          })
        }
      />
    </FloatingSheet>
  );
}

const useStyles = makeStyles((colors) => ({
  wheels: {
    height: WHEEL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: (WHEEL_HEIGHT - WHEEL_ITEM_HEIGHT) / 2,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: 18,
    backgroundColor: colors.chip,
  },
  colon: {
    fontFamily: fontFamilies.bold,
    fontSize: 34,
    lineHeight: 42,
    color: colors.ink,
    marginTop: -4,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: {
    ...typography.label,
    fontSize: 14,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  chipTextOn: { color: colors.onAction },
  pressed: { opacity: controls.pressedOpacity },
  summary: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: -spacing.xs,
  },
}));
