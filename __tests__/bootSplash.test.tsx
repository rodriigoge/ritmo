import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import { AccessibilityInfo } from 'react-native';
import { BootSplash, SPLASH_PHRASE } from '../src/features/boot/BootSplash';

jest.mock('expo-splash-screen', () => ({
  hideAsync: jest.fn(async () => {}),
}));

const LABEL = `Ritmo. ${SPLASH_PHRASE} Carregando.`;

describe('Launch screen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(SplashScreen.hideAsync).mockClear();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('shows Pingo, the name and the phrase, then takes over from the native splash', async () => {
    await render(<BootSplash ready={false} />);
    expect(screen.getByText(SPLASH_PHRASE)).toBeOnTheScreen();
    // Read out as one element: name, phrase and that it is loading.
    expect(screen.getByLabelText(LABEL)).toBeOnTheScreen();

    expect(SplashScreen.hideAsync).not.toHaveBeenCalled();
    await fireEvent(screen.getByLabelText(LABEL), 'layout', {
      nativeEvent: { layout: { width: 400, height: 800, x: 0, y: 0 } },
    });
    expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
  });

  it('stays until the app is ready and for a minimum time', async () => {
    const view = await render(<BootSplash ready={false} />);
    await act(async () => jest.advanceTimersByTime(5000));
    // Still loading: stays however long it takes.
    expect(screen.getByLabelText(LABEL)).toBeOnTheScreen();

    await view.rerender(<BootSplash ready />);
    expect(screen.queryByLabelText(LABEL)).not.toBeOnTheScreen();
  });

  it('does not vanish before the phrase can be read on a fast start', async () => {
    await render(<BootSplash ready />);
    await act(async () => jest.advanceTimersByTime(500));
    expect(screen.getByLabelText(LABEL)).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(700));
    expect(screen.queryByLabelText(LABEL)).not.toBeOnTheScreen();
  });
});
