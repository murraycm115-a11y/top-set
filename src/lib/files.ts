import * as Picker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
export async function readPicked(): Promise<string | null> { const r = await Picker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true }); return r.canceled ? null : new File(r.assets[0].uri).text(); }
export async function shareText(name: string, text: string) { const f = new File(Paths.cache, name); if (f.exists) f.delete(); f.create(); f.write(text); await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json' }); }
