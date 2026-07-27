import '../src/app.css'
import '../src/lib/preferences/glyphPrefs'
import '../src/rinkside/rinksideTouch.css'
import { mount } from 'svelte'
import { initStorageBoot } from '../src/lib/document/storage/storageBoot'
import { loadStudioConfig } from '../src/lib/studio/studioConfig'
import { initStudioTheme } from '../src/lib/studio/studioTheme'
import { initUiScaleFromPrefs } from '../src/lib/studio/uiScalePrefs'
import RinksideApp from './RinksideApp.svelte'

initStudioTheme()
initUiScaleFromPrefs(loadStudioConfig().uiScale ?? 'default')

document.documentElement.classList.add('rinkside-root')
document.body.classList.add('rinkside-root')

void initStorageBoot()

mount(RinksideApp, {
  target: document.getElementById('app')!,
})
