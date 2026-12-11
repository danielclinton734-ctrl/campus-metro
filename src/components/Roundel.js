import { Text, View } from 'react-native';

// Metro-style line badge: a coloured disc with the day's two letters.
export default function Roundel({ color, label, size = 28, textColor = '#FFFFFF', ring = undefined }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 2 : 0,
        borderColor: ring,
      }}
    >
      <Text style={{ color: textColor, fontWeight: '800', fontSize: size * 0.38, letterSpacing: 0.3 }}>{label}</Text>
    </View>
  );
}
