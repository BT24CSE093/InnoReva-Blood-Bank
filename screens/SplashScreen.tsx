import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, FontSize, FontWeight } from '../lib/theme';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ onFinish }: { onFinish: () => void }) {
  const dropScale  = useRef(new Animated.Value(0)).current;
  const dropY      = useRef(new Animated.Value(-40)).current;
  const logoFade   = useRef(new Animated.Value(0)).current;
  const tagFade    = useRef(new Animated.Value(0)).current;
  const pulse      = useRef(new Animated.Value(1)).current;
  const ripple1    = useRef(new Animated.Value(0)).current;
  const ripple2    = useRef(new Animated.Value(0)).current;
  const exitFade   = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const rippleLoop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(ripple1, { toValue: 1, duration: 1400, useNativeDriver: true }),
          Animated.timing(ripple1, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.delay(700),
          Animated.timing(ripple2, { toValue: 1, duration: 1400, useNativeDriver: true }),
          Animated.timing(ripple2, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ])
    );

    Animated.sequence([
      Animated.parallel([
        Animated.spring(dropScale, { toValue: 1, tension: 55, friction: 6, useNativeDriver: true }),
        Animated.timing(dropY, { toValue: 0, duration: 600, useNativeDriver: true }),
        Animated.timing(logoFade, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
      Animated.timing(tagFade, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start(() => {
      rippleLoop.start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.12, duration: 800, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
        ]),
        { iterations: 3 }
      ).start(() => {
        rippleLoop.stop();
        Animated.timing(exitFade, { toValue: 0, duration: 500, useNativeDriver: true }).start(onFinish);
      });
    });
  }, []);

  const rippleStyle = (anim: Animated.Value) => ({
    position: 'absolute' as const,
    width: 200, height: 200, borderRadius: 100,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)',
    transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.5] }) }],
    opacity: anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.8, 0.4, 0] }),
  });

  return (
    <Animated.View style={[styles.container, { opacity: exitFade }]}>
      <LinearGradient colors={['#8E0000', '#C62828', '#E53935']} style={StyleSheet.absoluteFill} />

      {/* Background circles */}
      <View style={[styles.bgCircle, { width: 400, height: 400, top: -120, right: -100, opacity: 0.08 }]} />
      <View style={[styles.bgCircle, { width: 280, height: 280, bottom: 60, left: -80, opacity: 0.06 }]} />

      <View style={styles.center}>
        {/* Ripples */}
        <Animated.View style={rippleStyle(ripple1)} />
        <Animated.View style={rippleStyle(ripple2)} />

        {/* Drop logo */}
        <Animated.View style={[
          styles.logoWrap,
          { opacity: logoFade, transform: [{ scale: dropScale }, { translateY: dropY }, { scale: pulse }] },
        ]}>
          <View style={styles.logoOuter}>
            <View style={styles.logoInner}>
              <Text style={styles.dropEmoji}>🩸</Text>
            </View>
          </View>
        </Animated.View>

        {/* Name */}
        <Animated.View style={{ opacity: logoFade, alignItems: 'center', marginTop: 28 }}>
          <Text style={styles.brand}>InnoReva</Text>
          <View style={styles.subRow}>
            <View style={styles.subLine} />
            <Text style={styles.subText}>BLOOD BANK</Text>
            <View style={styles.subLine} />
          </View>
        </Animated.View>

        {/* Tagline */}
        <Animated.View style={{ opacity: tagFade, alignItems: 'center', marginTop: 20 }}>
          <Text style={styles.tagline}>Connecting Lives Through Blood</Text>
        </Animated.View>

        {/* Dots */}
        <Animated.View style={[styles.dotsRow, { opacity: tagFade }]}>
          {[0, 1, 2].map(i => <PulseDot key={i} delay={i * 220} />)}
        </Animated.View>
      </View>

      <Animated.Text style={[styles.version, { opacity: tagFade }]}>v2.0 · InnoReva Health Systems</Animated.Text>
    </Animated.View>
  );
}

const PulseDot = ({ delay }: { delay: number }) => {
  const a = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    setTimeout(() => {
      Animated.loop(Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0.3, duration: 500, useNativeDriver: true }),
      ])).start();
    }, delay);
  }, []);
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.9)', opacity: a }]} />;
};

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bgCircle: { position: 'absolute', borderRadius: 999, backgroundColor: 'white' },
  center: { alignItems: 'center' },
  logoWrap: { alignItems: 'center' },
  logoOuter: { width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  logoInner: { width: 90, height: 90, borderRadius: 45, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 12 },
  dropEmoji: { fontSize: 44 },
  brand: { fontSize: FontSize.display, fontWeight: FontWeight.black, color: Colors.white, letterSpacing: 2 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  subLine: { width: 30, height: 1.5, backgroundColor: 'rgba(255,255,255,0.5)' },
  subText: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.8)', letterSpacing: 5, fontWeight: FontWeight.semibold },
  tagline: { fontSize: FontSize.md, color: 'rgba(255,255,255,0.9)', fontWeight: FontWeight.medium, letterSpacing: 0.5 },
  dotsRow: { flexDirection: 'row', gap: 8, marginTop: 40 },
  version: { position: 'absolute', bottom: 40, fontSize: FontSize.xs, color: 'rgba(255,255,255,0.4)' },
});
