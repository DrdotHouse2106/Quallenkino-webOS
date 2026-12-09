import { useFocusable } from '@noriginmedia/norigin-spatial-navigation'
import { Icon, type IconName } from '../ui/Icon'

/** Knopf in der Player-Leiste und in den Fenstern des Players (Spuren, Einschlaf-Timer). */
export function OsdButton({ focusKey, label, onPress, selected, active, icon }: { focusKey: string; label: string; onPress: () => void; selected?: boolean; active?: boolean; icon?: IconName }) {
  const { ref, focused } = useFocusable({ focusKey, onEnterPress: onPress })
  return (
    <div ref={ref} class={`qk-osd-button ${focused ? 'focused' : ''} ${selected ? 'selected' : ''} ${active ? 'active' : ''}`} onClick={onPress}>
      {selected && <Icon name="check" size={22} />}
      {icon && <Icon name={icon} size={24} />}
      <span>{label}</span>
    </div>
  )
}
