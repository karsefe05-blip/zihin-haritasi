import { StyleSheet } from 'react-native';
import { colors } from '../lib/theme';

/** Görev ve kişi ekleme/düzenleme ekranlarının ortak görünümü. */
export const form = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  headerTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  link: { fontSize: 17, color: colors.primary },
  bold: { fontWeight: '600' },
  disabled: { opacity: 0.4 },
  content: { padding: 16 },
  input: { backgroundColor: colors.card, borderRadius: 12, padding: 14, fontSize: 17, color: colors.text },
  hint: { color: colors.muted, marginTop: 6, marginLeft: 4 },
  // Büyük harfe çevirmiyoruz: iOS "i"yi "İ" değil "I" yapıyor.
  label: { marginTop: 24, marginBottom: 8, color: colors.muted, fontSize: 14, fontWeight: '600' },
  segment: { flexDirection: 'row', backgroundColor: colors.border, borderRadius: 10, padding: 2 },
  segmentItem: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  segmentActive: { backgroundColor: colors.card },
  segmentText: { color: colors.muted, fontWeight: '500' },
  segmentTextActive: { color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  rowText: { fontSize: 16, color: colors.text },
  delete: { marginTop: 32, padding: 14, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center' },
  deleteText: { color: colors.danger, fontSize: 16, fontWeight: '600' },
});
