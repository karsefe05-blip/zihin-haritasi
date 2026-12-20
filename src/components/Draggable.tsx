import { useRef, type ReactNode } from 'react';
import { PanResponder, View, type StyleProp, type ViewStyle } from 'react-native';

type Props = {
  id: number;
  /** Düğümün dünya koordinatlarındaki konumu (sürükleme bunun üzerine eklenir). */
  x: number;
  y: number;
  /** Haritanın o anki yakınlaştırması; parmak hareketi buna bölünür. */
  scale: number;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
  onMove: (id: number, x: number, y: number) => void;
  onDrop: (id: number, x: number, y: number) => void;
  onPress: (id: number) => void;
};

/** Sürüklenebilir harita parçası. Az hareketle bırakılırsa dokunma sayılır. */
export function Draggable(props: Props) {
  // PanResponder bir kez oluşturulur; güncel prop'lara ref üzerinden erişir.
  const latest = useRef(props);
  latest.current = props;
  const start = useRef({ x: 0, y: 0 });

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        start.current = { x: latest.current.x, y: latest.current.y };
      },
      onPanResponderMove: (_, g) => {
        const { id, scale, onMove } = latest.current;
        onMove(id, start.current.x + g.dx / scale, start.current.y + g.dy / scale);
      },
      onPanResponderRelease: (_, g) => {
        const { id, scale, onPress, onDrop } = latest.current;
        if (Math.abs(g.dx) < 4 && Math.abs(g.dy) < 4) onPress(id);
        else onDrop(id, start.current.x + g.dx / scale, start.current.y + g.dy / scale);
      },
    }),
  ).current;

  return (
    <View {...responder.panHandlers} style={props.style}>
      {props.children}
    </View>
  );
}
