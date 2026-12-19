import React from 'react';
import { Image } from 'react-native';

export function GymBroLogo({
  size = 48,
  framed = false,
}: {
  size?: number;
  framed?: boolean;
}) {
  return (
    <Image
      source={require('../../assets/GymBro_Master_Icon_1024.png')}
      style={{
        width: size,
        height: size,
        borderRadius: framed ? Math.round(size * 0.22) : Math.round(size * 0.18),
      }}
      resizeMode="cover"
      accessibilityLabel="GymBro logo"
    />
  );
}
