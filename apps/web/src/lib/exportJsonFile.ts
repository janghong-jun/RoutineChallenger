function getCapacitor() {
  if (typeof window === 'undefined') return undefined;
  const w = window as Window & {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  return w.Capacitor;
}

/**
 * 브라우저: a[download]. Android WebView/Capacitor: Filesystem + Share(저장·공유 시트).
 */
export async function exportJsonFile(
  filename: string,
  json: string
): Promise<'download' | 'share'> {
  const cap = getCapacitor();
  if (cap?.isNativePlatform?.()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');

    await Filesystem.writeFile({
      path: filename,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    const { uri } = await Filesystem.getUri({
      directory: Directory.Cache,
      path: filename,
    });

    await Share.share({
      title: 'Routine Challenger 백업',
      text: filename,
      url: uri,
      dialogTitle: '백업 JSON 저장',
    });
    return 'share';
  }

  const blob = new Blob([json], { type: 'application/json' });
  const file = new File([blob], filename, { type: 'application/json' });

  if (typeof navigator.share === 'function') {
    const canShareFiles =
      typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
    if (canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title: 'Routine Challenger 백업',
        });
        return 'share';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          throw new Error('공유가 취소되었습니다.');
        }
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
  return 'download';
}
