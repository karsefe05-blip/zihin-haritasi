import { Pressable, Text, View } from 'react-native';
import { form } from './formStyles';

type Props<T> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Yan yana birkaç seçenekten birini seçme (iOS'taki bölmeli denetim gibi). */
export function Segment<T extends string | number>({ options, value, onChange }: Props<T>) {
  return (
    <View style={form.segment}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            style={[form.segmentItem, on && form.segmentActive]}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            <Text style={[form.segmentText, on && form.segmentTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
