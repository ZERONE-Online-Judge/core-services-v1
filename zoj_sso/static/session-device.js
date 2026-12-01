// Display hints only. Login trust and session replacement are verified by the server.
export function currentDeviceType(browser = globalThis.navigator) {
  const agent = String(browser?.userAgent ?? '').toLowerCase();
  const platform = `${browser?.platform ?? ''} ${browser?.userAgentData?.platform ?? ''}`.toLowerCase();
  const touchPoints = Number(browser?.maxTouchPoints ?? 0);
  if (/ipad|tablet/.test(agent + ' ' + platform)) return 'tablet';
  if (/iphone|ipod/.test(agent + ' ' + platform)) return 'mobile';
  if ((/macintosh/.test(agent) || /mac/.test(platform)) && touchPoints > 1) return 'tablet';
  if (/android/.test(agent + ' ' + platform)) {
    return /mobile/.test(agent) || browser?.userAgentData?.mobile === true ? 'mobile' : 'tablet';
  }
  if (/iphone|ipod|mobile/.test(agent) || browser?.userAgentData?.mobile === true) return 'mobile';
  if (/windows|mac|linux|cros|chromeos|x11/.test(agent + ' ' + platform)) return 'desktop';
  return 'unknown';
}

export function renderDeviceIcons(icons, device) {
  for (const icon of icons) {
    icon.toggleAttribute('hidden', icon.dataset.deviceIcon !== device);
  }
}
