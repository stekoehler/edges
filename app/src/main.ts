import './app.css'
import './lib/preferences/durationPrefs'
import './lib/preferences/glyphPrefs'
import './lib/preferences/shortcutPrefs'
import { mount } from 'svelte'
import App from './App.svelte'
import { loadStudioConfig } from './lib/studio/studioConfig'
import { initStudioTheme } from './lib/studio/studioTheme'
import { initUiScaleFromPrefs } from './lib/studio/uiScalePrefs'

initStudioTheme()
initUiScaleFromPrefs(loadStudioConfig().uiScale ?? 'default')

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
