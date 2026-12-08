import { useEffect, useState } from 'react'
import { canInstall, install, isInstalled, onInstallChange } from '../lib/pwa'
import { useToast } from '../components/ui'
import { Section } from './Section'

export function InstallSection() {
  const toast = useToast()
  const [, bump] = useState(0)
  useEffect(() => {
    const off = onInstallChange(() => bump((n) => n + 1))
    return () => {
      off()
    }
  }, [])
  const installed = isInstalled()
  const ua = navigator.userAgent
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)
  const ios = /iPhone|iPad|iPod/.test(ua)

  return (
    <Section id="s-install" title="Install" desc="Put Next Period in your Dock or on your home screen. It opens in its own window and works offline after the first visit.">
      {installed ? (
        <p className="text-[13.5px]">Installed. You’re using the app version.</p>
      ) : canInstall() ? (
        <button
          type="button"
          className="btn btn-primary"
          onClick={async () => {
            if (await install()) toast('Installed. Look for Next Period in your apps.')
          }}
        >
          Install Next Period
        </button>
      ) : (
        <p className="max-w-[60ch] text-[13.5px] leading-[1.6] text-muted">
          {ios
            ? 'In Safari, tap Share, then Add to Home Screen.'
            : safari
              ? 'In Safari, choose File → Add to Dock.'
              : 'Use your browser’s install button in the address bar, or its menu’s “Install Next Period” option.'}
        </p>
      )}
    </Section>
  )
}
