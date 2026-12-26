import * as Picker from 'expo-document-picker';
export async function readPicked(): Promise<string | null> { const r = await Picker.getDocumentAsync({ type: '*/*' }); return r.canceled ? null : r.assets[0].file!.text(); }
export async function shareText(name: string, text: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
